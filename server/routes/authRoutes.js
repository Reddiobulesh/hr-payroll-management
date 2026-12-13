const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const {
  User,
  Attendance,
  OtpCode,
  Employee,
  Department,
  Designation,
  Shift,
  SalaryStructure,
} = require('../models');
const { PERMISSIONS_MATRIX, ROLES } = require('../config/rbac');
const { JWT_SECRET, authenticate } = require('../middleware/auth');
const { writeAudit } = require('../utils/audit');
const { emitRealtime } = require('../utils/realtime');
const {
  sendOtpEmail,
  sendPasswordResetOtpEmail,
  isSmtpConfigured,
} = require('../utils/mailer');

const router = express.Router();

function sanitizeUser(userDoc) {
  return {
    _id: userDoc._id,
    name: userDoc.name,
    email: userDoc.email,
    phone: userDoc.phone || '',
    bio: userDoc.bio || '',
    role: userDoc.role,
    status: userDoc.status,
    isEmailVerified: userDoc.isEmailVerified,
    employeeId: userDoc.employeeId || null,
    lastLogin: userDoc.lastLogin,
    lastLogout: userDoc.lastLogout,
    lastLoginSelfie: userDoc.lastLoginSelfie || '',
  };
}

// GET /api/auth/demo-users
router.get('/demo-users', async (req, res) => {
  try {
    const users = await User.find({ status: 'Active' })
      .select('name email role employeeId lastLoginSelfie phone')
      .sort({ createdAt: 1 })
      .lean();
    res.json(users);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/auth/send-otp - Register step 1: validate details & send 6-digit OTP to email
router.post('/send-otp', async (req, res) => {
  try {
    const { name, email, phone, password, role = 'Employee' } = req.body;
    const cleanEmail = String(email || '').toLowerCase().trim();

    if (!name || !cleanEmail || !password) {
      return res.status(400).json({ message: 'Name, email, and password are required.' });
    }
    if (!ROLES.includes(role)) {
      return res.status(400).json({ message: `Invalid role. Choose from: ${ROLES.join(', ')}` });
    }
    if (String(password).length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters.' });
    }

    const existingUser = await User.findOne({ email: cleanEmail });
    if (existingUser) {
      return res.status(409).json({ message: 'An account with this email already exists. Please sign in.' });
    }

    const otpCode = String(Math.floor(100000 + Math.random() * 900000));
    const passwordHash = await bcrypt.hash(password, 10);
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    await OtpCode.deleteMany({ email: cleanEmail, verified: false, purpose: 'register' });
    await OtpCode.create({
      email: cleanEmail,
      otpCode,
      purpose: 'register',
      role,
      name: name.trim(),
      phone: String(phone || '').trim(),
      passwordHash,
      expiresAt,
    });

    const mailLog = await sendOtpEmail({
      to: cleanEmail,
      name: name.trim(),
      role,
      otpCode,
    });

    const smtpActive = isSmtpConfigured();

    res.json({
      ok: true,
      email: cleanEmail,
      deliveryMode: mailLog?.deliveryMode || 'Local Stream',
      message: smtpActive
        ? `6-digit OTP sent to ${cleanEmail}. Check your inbox.`
        : `6-digit OTP generated & logged for ${cleanEmail} (configure SMTP in .env for external email delivery).`,
      previewOtp: smtpActive ? undefined : otpCode,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/auth/verify-otp - Register step 2: verify OTP, create Employee & User, return JWT
router.post('/verify-otp', async (req, res) => {
  try {
    const { email, otpCode, selfieUrl = '' } = req.body;
    const cleanEmail = String(email || '').toLowerCase().trim();

    if (!cleanEmail || !otpCode) {
      return res.status(400).json({ message: 'Email and OTP code are required.' });
    }

    const record = await OtpCode.findOne({ email: cleanEmail, verified: false, purpose: { $ne: 'reset' } }).sort({ createdAt: -1 });
    if (!record) {
      return res.status(400).json({ message: 'No pending OTP found for this email. Please request a new OTP.' });
    }
    if (record.expiresAt < new Date()) {
      return res.status(400).json({ message: 'OTP has expired. Please request a new OTP.' });
    }
    if (record.otpCode !== String(otpCode).trim()) {
      return res.status(400).json({ message: 'Invalid OTP code. Please check and try again.' });
    }

    record.verified = true;
    await record.save();

    // Link existing Employee with same email, or create a new Employee profile
    let employee = await Employee.findOne({ email: cleanEmail });
    if (!employee) {
      const [dept, desig, shift, struct, empCount] = await Promise.all([
        Department.findOne(),
        Designation.findOne(),
        Shift.findOne(),
        SalaryStructure.findOne(),
        Employee.countDocuments(),
      ]);

      if (dept && desig) {
        const parts = record.name.split(' ').filter(Boolean);
        const firstName = parts[0] || record.name;
        const lastName = parts.slice(1).join(' ') || 'Member';
        employee = await Employee.create({
          employeeCode: `EMP-${1001 + empCount}`,
          firstName,
          lastName,
          email: cleanEmail,
          phone: record.phone,
          departmentId: dept._id,
          designationId: desig._id,
          shiftId: shift?._id || null,
          salaryStructureId: struct?._id || null,
          ctc: 900000,
          employmentType: 'Full-Time',
          status: 'Active',
        });
      }
    }

    const user = await User.create({
      name: record.name,
      email: cleanEmail,
      phone: record.phone,
      passwordHash: record.passwordHash,
      role: record.role,
      employeeId: employee?._id || null,
      isEmailVerified: true,
      status: 'Active',
      lastLogin: new Date(),
      lastLoginSelfie: selfieUrl || '',
    });

    const populatedUser = await User.findById(user._id).populate('employeeId');

    const token = jwt.sign(
      { id: user._id, email: user.email, role: user.role, name: user.name },
      JWT_SECRET,
      { expiresIn: rememberMe ? '30d' : '1d' }
    );

    await writeAudit({
      actorName: user.name,
      actorRole: user.role,
      action: 'CREATE',
      collectionName: 'users',
      documentId: user._id,
      summary: `Verified email OTP & registered ${user.role} account (${user.email})`,
      req,
    });

    emitRealtime('db:change', {
      collection: 'users',
      action: 'create',
      actor: user.name,
      message: `New ${user.role} registered via OTP: ${user.name}`,
    });

    res.status(201).json({
      token,
      user: sanitizeUser(populatedUser),
      permissions: PERMISSIONS_MATRIX[user.role] || {},
    });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { email, password, selfieUrl = '', clockInOnLogin = false, expectedRole = '', rememberMe = false } = req.body;
    const user = await User.findOne({ email: String(email || '').toLowerCase().trim() }).populate('employeeId');
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }
    if (expectedRole && user.role !== expectedRole) {
      return res.status(403).json({
        message: `Selected role "${expectedRole}" does not match this account's role ("${user.role}").`,
      });
    }
    if (user.status !== 'Active') {
      return res.status(403).json({ message: `Account is ${user.status}.` });
    }

    const valid = await bcrypt.compare(password || '', user.passwordHash);
    if (!valid) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const now = new Date();
    user.lastLogin = now;
    if (selfieUrl) {
      user.lastLoginSelfie = selfieUrl;
    }
    await user.save();

    if (user.employeeId && (clockInOnLogin || selfieUrl)) {
      const todayStart = new Date(now.toISOString().split('T')[0]);
      const openSession = await Attendance.findOne({
        employeeId: user.employeeId._id || user.employeeId,
        date: { $gte: todayStart },
        checkOut: '--',
      });

      if (!openSession) {
        const timeStr = now.toTimeString().slice(0, 5);
        await Attendance.create({
          employeeId: user.employeeId._id || user.employeeId,
          date: todayStart,
          checkIn: timeStr,
          checkOut: '--',
          loginTime: now,
          hoursWorked: 0,
          overtimeHours: 0,
          selfieUrl: selfieUrl || user.lastLoginSelfie || '',
          status: 'Present',
          notes: selfieUrl ? 'Selfie verified at login' : 'Checked in at portal login',
        });
        emitRealtime('db:change', {
          collection: 'attendance',
          action: 'create',
          actor: user.name,
          message: `${user.name} logged in with selfie verification`,
        });
      } else if (selfieUrl && !openSession.selfieUrl) {
        openSession.selfieUrl = selfieUrl;
        await openSession.save();
      }
    }

    const token = jwt.sign(
      { id: user._id, email: user.email, role: user.role, name: user.name },
      JWT_SECRET,
      { expiresIn: rememberMe ? '30d' : '1d' }
    );

    await writeAudit({
      actorName: user.name,
      actorRole: user.role,
      action: 'LOGIN',
      collectionName: 'users',
      documentId: user._id,
      summary: `${user.name} (${user.role}) signed in${selfieUrl ? ' with selfie' : ''}`,
      req,
    });

    emitRealtime('presence:login', {
      name: user.name,
      role: user.role,
      hasSelfie: Boolean(selfieUrl),
    });

    res.json({
      token,
      user: sanitizeUser(user),
      permissions: PERMISSIONS_MATRIX[user.role] || {},
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/auth/logout
router.post('/logout', authenticate, async (req, res) => {
  try {
    const now = new Date();
    await User.findByIdAndUpdate(req.user._id, { lastLogout: now });

    await writeAudit({
      req,
      action: 'UPDATE',
      collectionName: 'users',
      documentId: req.user._id,
      summary: `${req.user.name} (${req.user.role}) logged out`,
    });

    emitRealtime('presence:logout', { name: req.user.name, role: req.user.role });
    res.json({ ok: true, logoutTime: now });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/auth/me
router.get('/me', authenticate, async (req, res) => {
  const fullUser = await User.findById(req.user._id).select('-passwordHash').populate('employeeId').lean();
  res.json({
    user: sanitizeUser(fullUser),
    permissions: PERMISSIONS_MATRIX[fullUser.role] || {},
  });
});

// PUT /api/auth/profile - update own profile (name, phone, bio, photo, workLocation) for any role
router.put('/profile', authenticate, async (req, res) => {
  try {
    const { name, phone, bio, avatarUrl, workLocation } = req.body;
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    if (name !== undefined && String(name).trim()) user.name = String(name).trim();
    if (phone !== undefined) user.phone = String(phone).trim();
    if (bio !== undefined) user.bio = String(bio);
    if (avatarUrl !== undefined) user.lastLoginSelfie = avatarUrl;
    await user.save();

    if (user.employeeId) {
      const empUpdate = {};
      if (name !== undefined && String(name).trim()) {
        const parts = String(name).trim().split(' ').filter(Boolean);
        empUpdate.firstName = parts[0] || user.name;
        empUpdate.lastName = parts.slice(1).join(' ') || empUpdate.firstName;
      }
      if (phone !== undefined) empUpdate.phone = String(phone).trim();
      if (bio !== undefined) empUpdate.bio = String(bio);
      if (avatarUrl !== undefined) empUpdate.avatarUrl = avatarUrl;
      if (workLocation !== undefined) empUpdate.workLocation = String(workLocation).trim();
      await Employee.findByIdAndUpdate(user.employeeId, empUpdate);
    }

    const updated = await User.findById(user._id).select('-passwordHash').populate('employeeId').lean();

    await writeAudit({
      req,
      action: 'UPDATE',
      collectionName: 'users',
      documentId: user._id,
      summary: `${updated.name} updated their profile settings`,
    });

    emitRealtime('db:change', {
      collection: 'users',
      action: 'update',
      id: String(user._id),
      actor: updated.name,
      message: `${updated.name} updated their profile`,
    });

    res.json({
      user: sanitizeUser(updated),
      permissions: PERMISSIONS_MATRIX[updated.role] || {},
    });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// POST /api/auth/forgot-password - send 6-digit password reset OTP to registered email
router.post('/forgot-password', async (req, res) => {
  try {
    const cleanEmail = String(req.body?.email || '').toLowerCase().trim();
    if (!cleanEmail) {
      return res.status(400).json({ message: 'Please enter your registered email address.' });
    }

    const user = await User.findOne({ email: cleanEmail });
    if (!user) {
      return res.status(404).json({ message: 'No account found with that email address.' });
    }
    if (user.status !== 'Active') {
      return res.status(403).json({ message: 'This account is inactive or suspended. Contact Super Admin.' });
    }

    const otpCode = String(Math.floor(100000 + Math.random() * 900000));
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    await OtpCode.deleteMany({ email: cleanEmail, verified: false, purpose: 'reset' });
    await OtpCode.create({
      email: cleanEmail,
      otpCode,
      purpose: 'reset',
      role: user.role,
      name: user.name,
      expiresAt,
    });

    const mailLog = await sendPasswordResetOtpEmail({
      to: cleanEmail,
      name: user.name,
      role: user.role,
      otpCode,
    });

    const smtpActive = isSmtpConfigured();

    res.json({
      ok: true,
      email: cleanEmail,
      deliveryMode: mailLog?.deliveryMode || 'Local Stream',
      message: smtpActive
        ? `6-digit password reset OTP sent to ${cleanEmail}. Check your inbox.`
        : `6-digit password reset OTP generated for ${cleanEmail} (viewable in Mail Center).`,
      previewOtp: smtpActive ? undefined : otpCode,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/auth/reset-password - verify reset OTP & update password
router.post('/reset-password', async (req, res) => {
  try {
    const { email, otpCode, newPassword } = req.body;
    const cleanEmail = String(email || '').toLowerCase().trim();

    if (!cleanEmail || !otpCode || !newPassword) {
      return res.status(400).json({ message: 'Email, OTP code, and new password are required.' });
    }
    if (String(newPassword).length < 6) {
      return res.status(400).json({ message: 'New password must be at least 6 characters.' });
    }

    const record = await OtpCode.findOne({
      email: cleanEmail,
      verified: false,
      purpose: 'reset',
    }).sort({ createdAt: -1 });

    if (!record) {
      return res.status(400).json({ message: 'No pending reset OTP found. Please request a new OTP.' });
    }
    if (record.expiresAt < new Date()) {
      return res.status(400).json({ message: 'Reset OTP has expired. Please request a new one.' });
    }
    if (record.otpCode !== String(otpCode).trim()) {
      return res.status(400).json({ message: 'Invalid OTP code. Please check and try again.' });
    }

    const user = await User.findOne({ email: cleanEmail });
    if (!user) {
      return res.status(404).json({ message: 'User account not found.' });
    }

    user.passwordHash = await bcrypt.hash(String(newPassword), 10);
    await user.save();

    record.verified = true;
    await record.save();

    await writeAudit({
      actorName: user.name,
      actorRole: user.role,
      action: 'UPDATE',
      collectionName: 'users',
      documentId: user._id,
      summary: `${user.name} reset their password via email OTP`,
      req,
    });

    emitRealtime('db:change', {
      collection: 'users',
      action: 'update',
      id: String(user._id),
      actor: user.name,
      message: `${user.name} completed password reset`,
    });

    res.json({
      ok: true,
      message: 'Password has been reset successfully. You can now sign in with your new password.',
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
