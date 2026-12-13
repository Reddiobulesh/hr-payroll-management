const express = require('express');
const { Leave } = require('../models');
const { authenticate, requirePermission } = require('../middleware/auth');
const { createCrudHandlers } = require('../controllers/crudFactory');
const { writeAudit } = require('../utils/audit');
const { emitRealtime } = require('../utils/realtime');
const { sendLeaveRequestEmail, sendLeaveDecisionEmail } = require('../utils/mailer');

const router = express.Router();
const crud = createCrudHandlers({
  collectionName: 'leaves',
  model: Leave,
  populate: [{ path: 'employeeId', select: 'firstName lastName employeeCode email' }],
  sort: { createdAt: -1 },
});

router.use(authenticate);

router.get('/', requirePermission('leaves', 'read'), crud.list);
router.get('/:id', requirePermission('leaves', 'read'), crud.getById);

// POST /api/leaves - create leave & email HR Admin + Super Admin in real time
router.post('/', requirePermission('leaves', 'create'), async (req, res) => {
  try {
    const payload = { ...req.body };
    if (req.rbac?.selfScoped) {
      if (!req.user.employeeId) {
        return res.status(403).json({ message: 'No employee profile linked to your user account.' });
      }
      payload.employeeId = req.user.employeeId;
    }

    const created = await Leave.create(payload);
    const populated = await Leave.findById(created._id).populate(
      'employeeId',
      'firstName lastName employeeCode email'
    );

    const empName = populated.employeeId
      ? `${populated.employeeId.firstName} ${populated.employeeId.lastName}`
      : req.user.name;
    const empEmail = populated.employeeId?.email || req.user.email;

    await writeAudit({
      req,
      action: 'CREATE',
      collectionName: 'leaves',
      documentId: created._id,
      summary: `${empName} submitted ${created.leaveType} leave (${created.days}d)`,
    });

    await sendLeaveRequestEmail({
      employeeName: empName,
      employeeEmail: empEmail,
      leaveType: created.leaveType,
      startDate: created.startDate,
      endDate: created.endDate,
      days: created.days,
      reason: created.reason,
    });

    emitRealtime('db:change', {
      collection: 'leaves',
      action: 'create',
      id: String(created._id),
      actor: req.user.name,
      message: `${empName} applied for ${created.leaveType} leave (${created.days}d) — email sent to HR & Admin`,
    });

    res.status(201).json(populated);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.put('/:id', requirePermission('leaves', 'update'), crud.update);
router.delete('/:id', requirePermission('leaves', 'delete'), crud.remove);

// PATCH /api/leaves/:id/approve - approve & email employee
router.patch('/:id/approve', requirePermission('leaves', 'approve'), async (req, res) => {
  try {
    const leave = await Leave.findByIdAndUpdate(
      req.params.id,
      { status: 'Approved', approvedBy: req.user.name },
      { new: true }
    ).populate('employeeId', 'firstName lastName employeeCode email');

    if (!leave) return res.status(404).json({ message: 'Leave request not found' });

    const empName = leave.employeeId
      ? `${leave.employeeId.firstName} ${leave.employeeId.lastName}`
      : 'Employee';

    await writeAudit({
      req,
      action: 'APPROVE',
      collectionName: 'leaves',
      documentId: leave._id,
      summary: `Approved ${leave.leaveType} leave (${leave.days}d) for ${empName}`,
    });

    if (leave.employeeId?.email) {
      await sendLeaveDecisionEmail({
        to: leave.employeeId.email,
        employeeName: empName,
        leaveType: leave.leaveType,
        startDate: leave.startDate,
        endDate: leave.endDate,
        days: leave.days,
        status: 'Approved',
        approvedBy: req.user.name,
      });
    }

    emitRealtime('db:change', {
      collection: 'leaves',
      action: 'approve',
      id: String(leave._id),
      actor: req.user.name,
      message: `${req.user.name} approved ${empName}'s leave — approval email sent`,
    });

    res.json(leave);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// PATCH /api/leaves/:id/reject - reject & email employee
router.patch('/:id/reject', requirePermission('leaves', 'approve'), async (req, res) => {
  try {
    const leave = await Leave.findByIdAndUpdate(
      req.params.id,
      { status: 'Rejected', approvedBy: req.user.name },
      { new: true }
    ).populate('employeeId', 'firstName lastName employeeCode email');

    if (!leave) return res.status(404).json({ message: 'Leave request not found' });

    const empName = leave.employeeId
      ? `${leave.employeeId.firstName} ${leave.employeeId.lastName}`
      : 'Employee';

    await writeAudit({
      req,
      action: 'REJECT',
      collectionName: 'leaves',
      documentId: leave._id,
      summary: `Rejected ${leave.leaveType} leave (${leave.days}d) for ${empName}`,
    });

    if (leave.employeeId?.email) {
      await sendLeaveDecisionEmail({
        to: leave.employeeId.email,
        employeeName: empName,
        leaveType: leave.leaveType,
        startDate: leave.startDate,
        endDate: leave.endDate,
        days: leave.days,
        status: 'Rejected',
        approvedBy: req.user.name,
      });
    }

    emitRealtime('db:change', {
      collection: 'leaves',
      action: 'reject',
      id: String(leave._id),
      actor: req.user.name,
      message: `${req.user.name} rejected ${empName}'s leave — email notification sent`,
    });

    res.json(leave);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

module.exports = router;
