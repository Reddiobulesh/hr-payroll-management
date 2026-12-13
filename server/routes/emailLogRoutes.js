const express = require('express');
const { EmailLog } = require('../models');
const { authenticate, requirePermission } = require('../middleware/auth');
const { writeAudit } = require('../utils/audit');
const { emitRealtime } = require('../utils/realtime');

const router = express.Router();

router.use(authenticate);

// GET /api/emailLogs - Super Admin & HR Admin see all; Employee sees emails addressed to their email
router.get('/', requirePermission('emailLogs', 'read'), async (req, res) => {
  try {
    const filter = req.rbac?.selfScoped
      ? { to: req.user.email }
      : {};
    if (req.query.category) filter.category = req.query.category;

    const logs = await EmailLog.find(filter).sort({ createdAt: -1 }).limit(100);
    res.json(logs);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// DELETE /api/emailLogs/:id
router.delete('/:id', requirePermission('emailLogs', 'delete'), async (req, res) => {
  try {
    const doc = await EmailLog.findByIdAndDelete(req.params.id);
    if (!doc) return res.status(404).json({ message: 'Email log not found' });

    await writeAudit({
      req,
      action: 'DELETE',
      collectionName: 'emailLogs',
      documentId: doc._id,
      summary: `Deleted email log to ${doc.to}: ${doc.subject}`,
    });

    emitRealtime('data:changed', { collection: 'emailLogs', action: 'delete', documentId: String(doc._id) });
    res.json({ deleted: true, id: req.params.id });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
