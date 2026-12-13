const express = require('express');
const { Notification } = require('../models');
const { authenticate, requirePermission } = require('../middleware/auth');
const { createCrudHandlers } = require('../controllers/crudFactory');
const { emitRealtime } = require('../utils/realtime');
const { writeAudit } = require('../utils/audit');
const { sendAnnouncementEmail } = require('../utils/mailer');

const router = express.Router();
const crud = createCrudHandlers({
  collectionName: 'notifications',
  model: Notification,
  populate: [{ path: 'employeeId', select: 'firstName lastName employeeCode' }],
  sort: { createdAt: -1 },
});

router.use(authenticate);

// PATCH /api/notifications/mark-all-read
router.patch('/mark-all-read', requirePermission('notifications', 'update'), async (req, res) => {
  try {
    await Notification.updateMany({ isRead: false }, { isRead: true });
    emitRealtime('db:change', { collection: 'notifications', action: 'update', actor: req.user.name });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/', requirePermission('notifications', 'read'), crud.list);
router.get('/:id', requirePermission('notifications', 'read'), crud.getById);

// POST /api/notifications - create & broadcast announcement email to employees
router.post('/', requirePermission('notifications', 'create'), async (req, res) => {
  try {
    const created = await Notification.create(req.body);
    await writeAudit({
      req,
      action: 'CREATE',
      collectionName: 'notifications',
      documentId: created._id,
      summary: `Broadcasted ${created.type}: "${created.title}"`,
    });

    await sendAnnouncementEmail({
      title: created.title,
      message: created.message,
      type: created.type,
      recipientRole: created.recipientRole,
    });

    emitRealtime('db:change', {
      collection: 'notifications',
      action: 'create',
      id: String(created._id),
      actor: req.user.name,
      message: `${created.type}: "${created.title}" emailed to ${created.recipientRole}`,
    });

    res.status(201).json(created);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.put('/:id', requirePermission('notifications', 'update'), crud.update);
router.patch('/:id', requirePermission('notifications', 'update'), crud.update);
router.delete('/:id', requirePermission('notifications', 'delete'), crud.remove);

module.exports = router;
