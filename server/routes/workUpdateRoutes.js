const express = require('express');
const { WorkUpdate, User } = require('../models');
const { authenticate, requirePermission } = require('../middleware/auth');
const { createCrudHandlers } = require('../controllers/crudFactory');
const { writeAudit } = require('../utils/audit');
const { emitRealtime } = require('../utils/realtime');
const { sendWorkUpdateEmail } = require('../utils/mailer');

const router = express.Router();
const crud = createCrudHandlers({
  collectionName: 'workUpdates',
  model: WorkUpdate,
  populate: [{ path: 'employeeId', select: 'firstName lastName employeeCode email' }],
  sort: { date: -1, createdAt: -1 },
});

router.use(authenticate);

router.get('/', requirePermission('workUpdates', 'read'), crud.list);
router.get('/:id', requirePermission('workUpdates', 'read'), crud.getById);

router.post('/', requirePermission('workUpdates', 'create'), async (req, res) => {
  try {
    const payload = { ...req.body };
    if (req.rbac?.selfScoped) {
      if (!req.user.employeeId) {
        return res.status(403).json({ message: 'No employee profile linked to your user account.' });
      }
      payload.employeeId = req.user.employeeId;
    }

    const created = await WorkUpdate.create(payload);
    const populated = await WorkUpdate.findById(created._id).populate(
      'employeeId',
      'firstName lastName employeeCode email'
    );

    const empName = populated.employeeId
      ? `${populated.employeeId.firstName} ${populated.employeeId.lastName}`
      : req.user.name;

    await writeAudit({
      req,
      action: 'CREATE',
      collectionName: 'workUpdates',
      documentId: created._id,
      summary: `${empName} posted work update "${created.title}"`,
    });

    const hrAdmins = await User.find({ role: { $in: ['Super Admin', 'HR Admin'] }, status: 'Active' })
      .select('email')
      .lean();
    const toList = hrAdmins.map((u) => u.email);
    if (toList.length > 0) {
      await sendWorkUpdateEmail({
        to: toList,
        subject: `[Work Update] ${empName}: ${created.title}`,
        title: `${empName} submitted a daily work update`,
        summary: `Tasks: ${created.tasksCompleted}\nHours: ${created.hoursSpent}h | Progress: ${created.progressPercent}%\nBlockers: ${created.blockers}`,
      });
    }

    emitRealtime('db:change', {
      collection: 'workUpdates',
      action: 'create',
      id: String(created._id),
      actor: req.user.name,
      message: `${empName} posted work update "${created.title}"`,
    });

    res.status(201).json(populated);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.put('/:id', requirePermission('workUpdates', 'update'), crud.update);
router.delete('/:id', requirePermission('workUpdates', 'delete'), crud.remove);

// PATCH /api/workUpdates/:id/review
router.patch('/:id/review', requirePermission('workUpdates', 'approve'), async (req, res) => {
  try {
    const updated = await WorkUpdate.findByIdAndUpdate(
      req.params.id,
      { status: 'Reviewed', reviewedBy: req.user.name },
      { new: true }
    ).populate('employeeId', 'firstName lastName employeeCode email');

    if (!updated) return res.status(404).json({ message: 'Work update not found' });

    await writeAudit({
      req,
      action: 'APPROVE',
      collectionName: 'workUpdates',
      documentId: updated._id,
      summary: `Reviewed work update "${updated.title}"`,
    });

    if (updated.employeeId?.email) {
      await sendWorkUpdateEmail({
        to: updated.employeeId.email,
        subject: `[Work Update Reviewed] "${updated.title}" reviewed by ${req.user.name}`,
        title: `Your work update was reviewed by ${req.user.name}`,
        summary: `Update: ${updated.title}\nStatus: Reviewed\nHours: ${updated.hoursSpent}h`,
      });
    }

    emitRealtime('db:change', {
      collection: 'workUpdates',
      action: 'update',
      id: String(updated._id),
      actor: req.user.name,
      message: `${req.user.name} reviewed work update "${updated.title}"`,
    });

    res.json(updated);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

module.exports = router;
