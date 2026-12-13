const { AuditLog } = require('../models');

async function writeAudit({ req, actorName, actorRole, action, collectionName, documentId = '', summary }) {
  if (collectionName === 'auditLogs') return;
  try {
    await AuditLog.create({
      actorName: actorName || req?.user?.name || req?.headers?.['x-actor-name'] || 'System',
      actorRole: actorRole || req?.user?.role || req?.headers?.['x-actor-role'] || 'Admin',
      action,
      collectionName,
      documentId: String(documentId || ''),
      summary,
      ipAddress: req?.ip || req?.socket?.remoteAddress || '127.0.0.1',
    });
  } catch (err) {
    console.error('Audit log write failed:', err.message);
  }
}

module.exports = { writeAudit };
