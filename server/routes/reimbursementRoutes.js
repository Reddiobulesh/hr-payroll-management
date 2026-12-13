const express = require('express');
const { Reimbursement } = require('../models');
const { authenticate, requirePermission } = require('../middleware/auth');
const { createCrudHandlers } = require('../controllers/crudFactory');
const { writeAudit } = require('../utils/audit');
const { emitRealtime } = require('../utils/realtime');

const router = express.Router();
const crud = createCrudHandlers({
  collectionName: 'reimbursements',
  model: Reimbursement,
  populate: [{ path: 'employeeId', select: 'firstName lastName employeeCode' }],
  sort: { createdAt: -1 },
});

router.use(authenticate);

router.get('/', requirePermission('reimbursements', 'read'), crud.list);
router.get('/:id', requirePermission('reimbursements', 'read'), crud.getById);
router.post('/', requirePermission('reimbursements', 'create'), crud.create);
router.put('/:id', requirePermission('reimbursements', 'update'), crud.update);
router.delete('/:id', requirePermission('reimbursements', 'delete'), crud.remove);

// PATCH /api/reimbursements/:id/approve
router.patch('/:id/approve', requirePermission('reimbursements', 'approve'), async (req, res) => {
  try {
    const updated = await Reimbursement.findByIdAndUpdate(
      req.params.id,
      { status: 'Approved' },
      { new: true }
    ).populate('employeeId', 'firstName lastName employeeCode');
    if (!updated) return res.status(404).json({ message: 'Reimbursement claim not found' });

    await writeAudit({
      req,
      action: 'APPROVE',
      collectionName: 'reimbursements',
      documentId: updated._id,
      summary: `Approved reimbursement "${updated.title}" (₹${updated.amount})`,
    });

    emitRealtime('db:change', {
      collection: 'reimbursements',
      action: 'approve',
      id: String(updated._id),
      actor: req.user.name,
      message: `${req.user.name} approved reimbursement "${updated.title}"`,
    });

    res.json(updated);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// PATCH /api/reimbursements/:id/reject
router.patch('/:id/reject', requirePermission('reimbursements', 'approve'), async (req, res) => {
  try {
    const updated = await Reimbursement.findByIdAndUpdate(
      req.params.id,
      { status: 'Rejected' },
      { new: true }
    ).populate('employeeId', 'firstName lastName employeeCode');
    if (!updated) return res.status(404).json({ message: 'Reimbursement claim not found' });

    await writeAudit({
      req,
      action: 'REJECT',
      collectionName: 'reimbursements',
      documentId: updated._id,
      summary: `Rejected reimbursement "${updated.title}"`,
    });

    emitRealtime('db:change', {
      collection: 'reimbursements',
      action: 'reject',
      id: String(updated._id),
      actor: req.user.name,
      message: `${req.user.name} rejected reimbursement "${updated.title}"`,
    });

    res.json(updated);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// PATCH /api/reimbursements/:id/pay
router.patch('/:id/pay', requirePermission('reimbursements', 'approve'), async (req, res) => {
  try {
    const updated = await Reimbursement.findByIdAndUpdate(
      req.params.id,
      { status: 'Reimbursed' },
      { new: true }
    ).populate('employeeId', 'firstName lastName employeeCode');
    if (!updated) return res.status(404).json({ message: 'Reimbursement claim not found' });

    await writeAudit({
      req,
      action: 'UPDATE',
      collectionName: 'reimbursements',
      documentId: updated._id,
      summary: `Marked reimbursement "${updated.title}" as Reimbursed`,
    });

    emitRealtime('db:change', {
      collection: 'reimbursements',
      action: 'update',
      id: String(updated._id),
      actor: req.user.name,
      message: `${req.user.name} marked reimbursement "${updated.title}" as paid`,
    });

    res.json(updated);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

module.exports = router;
