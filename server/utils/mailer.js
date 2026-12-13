const nodemailer = require('nodemailer');
const { EmailLog, User } = require('../models');
const { emitRealtime } = require('./realtime');

function isSmtpConfigured() {
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
}

function createTransporter() {
  if (isSmtpConfigured()) {
    return nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 587),
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
  }
  return nodemailer.createTransport({ jsonTransport: true });
}

async function sendSystemMail({ to, subject, category, text, html, metadata = {} }) {
  const recipients = Array.isArray(to) ? to.filter(Boolean) : [to].filter(Boolean);
  if (recipients.length === 0) return null;

  const from = process.env.SMTP_FROM || process.env.SMTP_USER || 'NexusHR Payroll <no-reply@nexushr.io>';
  const deliveryMode = isSmtpConfigured() ? 'SMTP' : 'Local Stream';

  let status = 'Sent';
  let errorMessage = '';

  try {
    const transporter = createTransporter();
    await transporter.sendMail({
      from,
      to: recipients.join(', '),
      subject,
      text,
      html: html || `<div style="font-family:Inter,Arial,sans-serif;line-height:1.5;color:#0f172a">${text.replace(/\n/g, '<br/>')}</div>`,
    });
  } catch (err) {
    status = 'Failed';
    errorMessage = err.message;
    console.error('Mail delivery error:', err.message);
  }

  const log = await EmailLog.create({
    to: recipients,
    subject,
    category,
    text,
    html: html || '',
    deliveryMode,
    status,
    errorMessage,
    metadata,
  });

  emitRealtime('mail:sent', {
    id: String(log._id),
    to: recipients,
    subject,
    category,
    deliveryMode,
    status,
    message: `Mail (${category}) → ${recipients.join(', ')}: ${subject}`,
  });

  return log;
}

async function getAdminAndHrRecipients() {
  const admins = await User.find({
    role: { $in: ['Super Admin', 'HR Admin'] },
    status: 'Active',
  })
    .select('email')
    .lean();

  const set = new Set(admins.map((a) => a.email));
  if (process.env.SUPER_ADMIN_EMAIL) set.add(process.env.SUPER_ADMIN_EMAIL.trim().toLowerCase());
  if (process.env.HR_ADMIN_EMAIL) set.add(process.env.HR_ADMIN_EMAIL.trim().toLowerCase());
  return Array.from(set).filter(Boolean);
}

async function sendOtpEmail({ to, name, role, otpCode }) {
  const subject = `[NexusHR] Your ${role} Registration OTP: ${otpCode}`;
  const text = `Hello ${name},\n\nYour One-Time Password (OTP) to verify and register your ${role} account on NexusHR is: ${otpCode}\n\nThis OTP expires in 10 minutes.\n\nRegards,\nNexusHR Security Team`;
  const html = `
    <div style="font-family:Inter,Arial,sans-serif;max-width:520px;padding:20px;border:1px solid #e2e8f0;border-radius:12px;">
      <h2 style="color:#4f46e5;margin:0 0 8px;">Verify Your Email Address</h2>
      <p>Hello <strong>${name}</strong>,</p>
      <p>Use the 6-digit OTP below to complete your <strong>${role}</strong> registration on NexusHR:</p>
      <div style="font-size:28px;font-weight:800;letter-spacing:6px;padding:14px 20px;background:#eef2ff;color:#4f46e5;border-radius:10px;text-align:center;margin:16px 0;">
        ${otpCode}
      </div>
      <p style="font-size:12px;color:#64748b;">Valid for 10 minutes. Do not share this code with anyone.</p>
    </div>`;

  return sendSystemMail({
    to,
    subject,
    category: 'OTP',
    text,
    html,
    metadata: { otpCode, role },
  });
}

async function sendPasswordResetOtpEmail({ to, name, role, otpCode }) {
  const subject = `[HRM Portal] Password Reset Verification OTP: ${otpCode}`;
  const text = `Hello ${name},\n\nWe received a request to reset the password for your ${role} account (${to}).\nYour 6-digit password reset OTP is: ${otpCode}\n\nThis code expires in 10 minutes. If you did not request a password reset, please ignore this email.\n\nRegards,\nHRM Security Team`;
  const html = `
    <div style="font-family:Inter,Arial,sans-serif;max-width:520px;padding:20px;border:1px solid #e2e8f0;border-radius:12px;">
      <h2 style="color:#4f46e5;margin:0 0 8px;">Password Reset OTP</h2>
      <p>Hello <strong>${name}</strong>,</p>
      <p>Use this 6-digit OTP to reset the password for your <strong>${role}</strong> account:</p>
      <div style="font-size:28px;font-weight:800;letter-spacing:6px;padding:14px 20px;background:#eef2ff;color:#4f46e5;border-radius:10px;text-align:center;margin:16px 0;">
        ${otpCode}
      </div>
      <p style="font-size:12px;color:#64748b;">Valid for 10 minutes. Do not share this code with anyone.</p>
    </div>`;

  return sendSystemMail({
    to,
    subject,
    category: 'OTP',
    text,
    html,
    metadata: { otpCode, role, purpose: 'reset' },
  });
}

async function sendLeaveRequestEmail({ employeeName, employeeEmail, leaveType, startDate, endDate, days, reason }) {
  const recipients = await getAdminAndHrRecipients();
  const sDate = new Date(startDate).toLocaleDateString('en-IN');
  const eDate = new Date(endDate).toLocaleDateString('en-IN');
  const subject = `[Leave Request] ${employeeName} applied for ${leaveType} Leave (${days}d)`;
  const text = `Hello HR / Admin,\n\n${employeeName} (${employeeEmail}) has submitted a ${leaveType} leave request.\nDuration: ${sDate} to ${eDate} (${days} day(s))\nReason: ${reason}\n\nPlease review and approve/reject in the NexusHR Leave Management portal.`;

  return sendSystemMail({
    to: recipients,
    subject,
    category: 'Leave Request',
    text,
    metadata: { employeeName, leaveType, days },
  });
}

async function sendLeaveDecisionEmail({ to, employeeName, leaveType, startDate, endDate, days, status, approvedBy }) {
  const sDate = new Date(startDate).toLocaleDateString('en-IN');
  const eDate = new Date(endDate).toLocaleDateString('en-IN');
  const subject = `[Leave ${status}] Your ${leaveType} Leave Request has been ${status}`;
  const text = `Hello ${employeeName},\n\nYour ${leaveType} leave request from ${sDate} to ${eDate} (${days} day(s)) has been ${status} by ${approvedBy}.\n\nCheck your NexusHR Leaves dashboard for details.`;

  return sendSystemMail({
    to,
    subject,
    category: 'Leave Decision',
    text,
    metadata: { status, approvedBy, leaveType },
  });
}

async function sendSalaryCreditedEmail({ to, employeeName, periodLabel, payslipNumber, grossSalary, deductions, netSalary, paymentStatus }) {
  const netStr = `₹${Number(netSalary || 0).toLocaleString('en-IN')}`;
  const grossStr = `₹${Number(grossSalary || 0).toLocaleString('en-IN')}`;
  const dedStr = `₹${Number(deductions || 0).toLocaleString('en-IN')}`;
  const subject = `[Salary ${paymentStatus}] ${periodLabel} Salary ${netStr} — Payslip #${payslipNumber}`;
  const text = `Hello ${employeeName},\n\nYou got your salary update for ${periodLabel}! Please check your payslip details below:\n\nPayslip Number: ${payslipNumber}\nGross Salary: ${grossStr}\nTotal Deductions: ${dedStr}\nNet Salary: ${netStr}\nPayment Status: ${paymentStatus}\n\nLog in to NexusHR → Payslips to view or print your itemized payslip.`;

  return sendSystemMail({
    to,
    subject,
    category: 'Salary Credited',
    text,
    metadata: { payslipNumber, periodLabel, netSalary, paymentStatus },
  });
}

async function sendAnnouncementEmail({ title, message, type, recipientRole = 'All' }) {
  const query = { status: 'Active' };
  if (recipientRole && recipientRole !== 'All') {
    query.role = recipientRole;
  }
  const users = await User.find(query).select('email').lean();
  const recipients = Array.from(new Set(users.map((u) => u.email))).filter(Boolean);
  if (recipients.length === 0) return null;

  const subject = `[${type}] ${title}`;
  const text = `${title}\n\n${message}\n\n— NexusHR Broadcast`;

  return sendSystemMail({
    to: recipients,
    subject,
    category: 'Announcement',
    text,
    metadata: { type, recipientRole },
  });
}

async function sendWorkUpdateEmail({ to, subject, title, summary }) {
  return sendSystemMail({
    to,
    subject,
    category: 'Work Update',
    text: `${title}\n\n${summary}`,
    metadata: { title },
  });
}

module.exports = {
  isSmtpConfigured,
  sendSystemMail,
  sendOtpEmail,
  sendPasswordResetOtpEmail,
  sendLeaveRequestEmail,
  sendLeaveDecisionEmail,
  sendSalaryCreditedEmail,
  sendAnnouncementEmail,
  sendWorkUpdateEmail,
};
