const mongoose = require('mongoose');

const auditLogSchema = new mongoose.Schema(
  {
    actorName: { type: String, required: true },
    actorRole: { type: String, default: 'Admin' },
    action: {
      type: String,
      enum: ['CREATE', 'UPDATE', 'DELETE', 'APPROVE', 'REJECT', 'RUN_PAYROLL', 'LOGIN'],
      required: true,
    },
    collectionName: { type: String, required: true },
    documentId: { type: String, default: '' },
    summary: { type: String, required: true },
    ipAddress: { type: String, default: '127.0.0.1' },
  },
  { timestamps: true, collection: 'auditLogs' }
);

module.exports = mongoose.model('AuditLog', auditLogSchema);
