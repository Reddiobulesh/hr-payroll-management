const express = require('express');
const bcrypt = require('bcryptjs');
const { authenticate, requirePermission } = require('../middleware/auth');
const { writeAudit } = require('../utils/audit');
const { emitRealtime } = require('../utils/realtime');

function buildSelfFilter(collectionName, user) {
  if (!user.employeeId) {
    return { _id: null };
  }
  if (collectionName === 'employees') {
    return { _id: user.employeeId };
  }
  if (collectionName === 'documents') {
    return { $or: [{ employeeId: user.employeeId }, { employeeId: null }] };
  }
  return { employeeId: user.employeeId };
}

function createCrudHandlers({
  collectionName,
  model,
  populate = [],
  sort = { createdAt: -1 },
  select = null,
}) {
  const applyPopulate = (query) => {
    let q = query;
    if (select) q = q.select(select);
    for (const pop of populate) {
      q = q.populate(pop);
    }
    return q;
  };

  const list = async (req, res) => {
    try {
      const filter = req.rbac?.selfScoped ? buildSelfFilter(collectionName, req.user) : {};
      if (req.query.status) filter.status = req.query.status;
      if (req.query.departmentId) filter.departmentId = req.query.departmentId;
      if (req.query.employeeId && !req.rbac?.selfScoped) filter.employeeId = req.query.employeeId;

      const items = await applyPopulate(model.find(filter).sort(sort)).exec();
      res.json(items);
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  };

  const getById = async (req, res) => {
    try {
      const item = await applyPopulate(model.findById(req.params.id)).exec();
      if (!item) return res.status(404).json({ message: 'Record not found' });

      if (req.rbac?.selfScoped) {
        const ownerId =
          collectionName === 'employees'
            ? String(item._id)
            : String(item.employeeId?._id || item.employeeId || '');
        const allowedNullDoc = collectionName === 'documents' && !item.employeeId;
        if (!allowedNullDoc && ownerId !== String(req.user.employeeId || '')) {
          return res.status(403).json({ message: 'Forbidden: You can only view your own record.' });
        }
      }

      res.json(item);
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  };

  const create = async (req, res) => {
    try {
      const payload = { ...req.body };

      if (req.rbac?.selfScoped && collectionName !== 'employees') {
        if (!req.user.employeeId) {
          return res.status(403).json({ message: 'No employee profile linked to your user account.' });
        }
        payload.employeeId = req.user.employeeId;
      }

      if (collectionName === 'users') {
        const rawPassword = payload.password || 'Welcome@123';
        payload.passwordHash = await bcrypt.hash(rawPassword, 10);
        delete payload.password;
      }

      const created = await model.create(payload);
      const populated = await applyPopulate(model.findById(created._id)).exec();

      await writeAudit({
        req,
        action: 'CREATE',
        collectionName,
        documentId: created._id,
        summary: `Created record in ${collectionName}`,
      });

      emitRealtime('db:change', {
        collection: collectionName,
        action: 'create',
        id: String(created._id),
        actor: req.user?.name,
        message: `${req.user?.name || 'System'} added a new record in ${collectionName}`,
      });

      res.status(201).json(populated);
    } catch (err) {
      res.status(400).json({ message: err.message });
    }
  };

  const update = async (req, res) => {
    try {
      const existing = await model.findById(req.params.id);
      if (!existing) return res.status(404).json({ message: 'Record not found' });

      if (req.rbac?.selfScoped) {
        const ownerId =
          collectionName === 'employees'
            ? String(existing._id)
            : String(existing.employeeId || '');
        if (ownerId !== String(req.user.employeeId || '')) {
          return res.status(403).json({ message: 'Forbidden: You can only update your own record.' });
        }
      }

      const payload = { ...req.body };
      if (collectionName === 'users') {
        if (payload.password) {
          payload.passwordHash = await bcrypt.hash(payload.password, 10);
        }
        delete payload.password;
      }

      const updated = await applyPopulate(
        model.findByIdAndUpdate(req.params.id, payload, { new: true, runValidators: true })
      ).exec();

      await writeAudit({
        req,
        action: 'UPDATE',
        collectionName,
        documentId: updated._id,
        summary: `Updated record in ${collectionName}`,
      });

      emitRealtime('db:change', {
        collection: collectionName,
        action: 'update',
        id: String(updated._id),
        actor: req.user?.name,
        message: `${req.user?.name || 'System'} updated ${collectionName}`,
      });

      res.json(updated);
    } catch (err) {
      res.status(400).json({ message: err.message });
    }
  };

  const remove = async (req, res) => {
    try {
      const deleted = await model.findByIdAndDelete(req.params.id);
      if (!deleted) return res.status(404).json({ message: 'Record not found' });

      await writeAudit({
        req,
        action: 'DELETE',
        collectionName,
        documentId: req.params.id,
        summary: `Deleted record from ${collectionName}`,
      });

      emitRealtime('db:change', {
        collection: collectionName,
        action: 'delete',
        id: String(req.params.id),
        actor: req.user?.name,
      });

      res.json({ deleted: true, id: req.params.id });
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  };

  return { list, getById, create, update, remove };
}

function createCrudRouter(options) {
  const router = express.Router();
  const { collectionName } = options;
  const handlers = createCrudHandlers(options);

  router.use(authenticate);
  router.get('/', requirePermission(collectionName, 'read'), handlers.list);
  router.get('/:id', requirePermission(collectionName, 'read'), handlers.getById);
  router.post('/', requirePermission(collectionName, 'create'), handlers.create);
  router.put('/:id', requirePermission(collectionName, 'update'), handlers.update);
  router.patch('/:id', requirePermission(collectionName, 'update'), handlers.update);
  router.delete('/:id', requirePermission(collectionName, 'delete'), handlers.remove);

  return router;
}

module.exports = {
  createCrudHandlers,
  createCrudRouter,
};
