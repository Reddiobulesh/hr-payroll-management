const express = require('express');
const { Attendance, User } = require('../models');
const { authenticate, requirePermission } = require('../middleware/auth');
const { createCrudHandlers } = require('../controllers/crudFactory');
const { writeAudit } = require('../utils/audit');
const { emitRealtime } = require('../utils/realtime');

const router = express.Router();
const crud = createCrudHandlers({
  collectionName: 'attendance',
  model: Attendance,
  populate: [{ path: 'employeeId', select: 'firstName lastName employeeCode avatarUrl' }],
  sort: { date: -1, createdAt: -1 },
});

function getTodayRange() {
  const now = new Date();
  const dateStr = now.toISOString().split('T')[0];
  const todayStart = new Date(`${dateStr}T00:00:00.000Z`);
  const todayEnd = new Date(`${dateStr}T23:59:59.999Z`);
  return { now, todayStart, todayEnd };
}

router.use(authenticate);

router.get('/', requirePermission('attendance', 'read'), crud.list);
router.get('/:id', requirePermission('attendance', 'read'), crud.getById);
router.post('/', requirePermission('attendance', 'create'), crud.create);
router.put('/:id', requirePermission('attendance', 'update'), crud.update);
router.delete('/:id', requirePermission('attendance', 'delete'), crud.remove);

// POST /api/attendance/clock-in (one check-in per day, stores captured selfie)
router.post('/clock-in', requirePermission('attendance', 'create'), async (req, res) => {
  try {
    const employeeId = req.rbac?.selfScoped ? req.user.employeeId : req.body.employeeId || req.user.employeeId;
    if (!employeeId) {
      return res.status(400).json({ message: 'No employee profile linked to this account.' });
    }

    const { now, todayStart, todayEnd } = getTodayRange();
    const existingToday = await Attendance.findOne({
      employeeId,
      date: { $gte: todayStart, $lte: todayEnd },
    }).sort({ createdAt: -1 });

    if (existingToday) {
      if (existingToday.checkOut === '--') {
        return res.status(400).json({ message: 'You are already checked in for today.' });
      }
      return res.status(409).json({
        message: 'You have already checked out today. Re-check-in is locked until tomorrow.',
      });
    }

    const timeStr = now.toTimeString().slice(0, 5);
    const selfieUrl = req.body.selfieUrl || '';

    const record = await Attendance.create({
      employeeId,
      date: todayStart,
      checkIn: timeStr,
      checkOut: '--',
      loginTime: now,
      breaks: [],
      isOnBreak: false,
      totalBreakMinutes: 0,
      hoursWorked: 0,
      overtimeHours: 0,
      selfieUrl,
      status: req.body.workFromHome ? 'Work From Home' : 'Present',
      notes: req.body.notes || (selfieUrl ? 'Camera selfie verified at check-in' : 'Checked in via dashboard'),
    });

    if (selfieUrl) {
      await User.findByIdAndUpdate(req.user._id, { lastLoginSelfie: selfieUrl });
    }

    const populated = await Attendance.findById(record._id).populate(
      'employeeId',
      'firstName lastName employeeCode avatarUrl'
    );

    await writeAudit({
      req,
      action: 'CREATE',
      collectionName: 'attendance',
      documentId: record._id,
      summary: `Checked in at ${timeStr}${selfieUrl ? ' with camera selfie' : ''}`,
    });

    emitRealtime('db:change', {
      collection: 'attendance',
      action: 'create',
      id: String(record._id),
      actor: req.user.name,
      message: `${req.user.name} checked in at ${timeStr}`,
    });

    res.status(201).json(populated);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// POST /api/attendance/break-start
router.post('/break-start', requirePermission('attendance', 'create'), async (req, res) => {
  try {
    const employeeId = req.rbac?.selfScoped ? req.user.employeeId : req.body.employeeId || req.user.employeeId;
    if (!employeeId) return res.status(400).json({ message: 'Employee ID required.' });

    const { now, todayStart, todayEnd } = getTodayRange();
    const session = await Attendance.findOne({
      employeeId,
      date: { $gte: todayStart, $lte: todayEnd },
      checkOut: '--',
    }).sort({ createdAt: -1 });

    if (!session) {
      return res.status(404).json({ message: 'No active check-in found for today.' });
    }
    if (session.isOnBreak) {
      return res.status(400).json({ message: 'You are already on a break.' });
    }

    session.breaks.push({ startTime: now, endTime: null, durationMinutes: 0 });
    session.isOnBreak = true;
    await session.save();

    const populated = await Attendance.findById(session._id).populate(
      'employeeId',
      'firstName lastName employeeCode avatarUrl'
    );

    await writeAudit({
      req,
      action: 'UPDATE',
      collectionName: 'attendance',
      documentId: session._id,
      summary: `Started break at ${now.toTimeString().slice(0, 5)}`,
    });

    emitRealtime('db:change', {
      collection: 'attendance',
      action: 'update',
      id: String(session._id),
      actor: req.user.name,
      message: `${req.user.name} started a break`,
    });

    res.json(populated);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// POST /api/attendance/break-end
router.post('/break-end', requirePermission('attendance', 'create'), async (req, res) => {
  try {
    const employeeId = req.rbac?.selfScoped ? req.user.employeeId : req.body.employeeId || req.user.employeeId;
    if (!employeeId) return res.status(400).json({ message: 'Employee ID required.' });

    const { now, todayStart, todayEnd } = getTodayRange();
    const session = await Attendance.findOne({
      employeeId,
      date: { $gte: todayStart, $lte: todayEnd },
      checkOut: '--',
    }).sort({ createdAt: -1 });

    if (!session || !session.isOnBreak) {
      return res.status(400).json({ message: 'No active break found.' });
    }

    const lastBreak = session.breaks[session.breaks.length - 1];
    if (lastBreak && !lastBreak.endTime) {
      lastBreak.endTime = now;
      lastBreak.durationMinutes = Math.max(
        1,
        Math.round((now.getTime() - new Date(lastBreak.startTime).getTime()) / 60000)
      );
    }

    session.totalBreakMinutes = session.breaks.reduce((sum, b) => sum + (b.durationMinutes || 0), 0);
    session.isOnBreak = false;
    await session.save();

    const populated = await Attendance.findById(session._id).populate(
      'employeeId',
      'firstName lastName employeeCode avatarUrl'
    );

    await writeAudit({
      req,
      action: 'UPDATE',
      collectionName: 'attendance',
      documentId: session._id,
      summary: `Resumed from break (total break: ${session.totalBreakMinutes}m)`,
    });

    emitRealtime('db:change', {
      collection: 'attendance',
      action: 'update',
      id: String(session._id),
      actor: req.user.name,
      message: `${req.user.name} resumed work from break`,
    });

    res.json(populated);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// POST /api/attendance/clock-out
router.post('/clock-out', requirePermission('attendance', 'create'), async (req, res) => {
  try {
    const employeeId = req.rbac?.selfScoped ? req.user.employeeId : req.body.employeeId || req.user.employeeId;
    if (!employeeId) {
      return res.status(400).json({ message: 'Employee ID is required to clock out.' });
    }

    const { now } = getTodayRange();
    const latest = await Attendance.findOne({ employeeId, checkOut: '--' }).sort({ createdAt: -1 });
    if (!latest) {
      return res.status(404).json({ message: 'No active check-in found to check out.' });
    }

    // Close any open break automatically
    if (latest.isOnBreak && latest.breaks.length > 0) {
      const lastBreak = latest.breaks[latest.breaks.length - 1];
      if (!lastBreak.endTime) {
        lastBreak.endTime = now;
        lastBreak.durationMinutes = Math.max(
          1,
          Math.round((now.getTime() - new Date(lastBreak.startTime).getTime()) / 60000)
        );
      }
      latest.totalBreakMinutes = latest.breaks.reduce((sum, b) => sum + (b.durationMinutes || 0), 0);
      latest.isOnBreak = false;
    }

    const timeStr = now.toTimeString().slice(0, 5);
    const startMs = latest.loginTime
      ? new Date(latest.loginTime).getTime()
      : now.getTime() - 60000;
    const totalMinutes = Math.max(1, (now.getTime() - startMs) / 60000);
    const netMinutes = Math.max(1, totalMinutes - (latest.totalBreakMinutes || 0));
    const diffHours = Number((netMinutes / 60).toFixed(2));

    latest.checkOut = timeStr;
    latest.logoutTime = now;
    latest.hoursWorked = diffHours;
    latest.overtimeHours = diffHours > 9 ? Number((diffHours - 9).toFixed(2)) : 0;
    await latest.save();

    const populated = await Attendance.findById(latest._id).populate(
      'employeeId',
      'firstName lastName employeeCode avatarUrl'
    );

    await writeAudit({
      req,
      action: 'UPDATE',
      collectionName: 'attendance',
      documentId: latest._id,
      summary: `Checked out at ${timeStr} (${diffHours}h worked, ${latest.totalBreakMinutes || 0}m break)`,
    });

    emitRealtime('db:change', {
      collection: 'attendance',
      action: 'update',
      id: String(latest._id),
      actor: req.user.name,
      message: `${req.user.name} checked out at ${timeStr} (${diffHours}h)`,
    });

    res.json(populated);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

module.exports = router;
