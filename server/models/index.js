const User = require('./User');
const Employee = require('./Employee');
const Department = require('./Department');
const Designation = require('./Designation');
const Attendance = require('./Attendance');
const Leave = require('./Leave');
const Shift = require('./Shift');
const SalaryStructure = require('./SalaryStructure');
const Payroll = require('./Payroll');
const Payslip = require('./Payslip');
const Candidate = require('./Candidate');
const PerformanceReview = require('./PerformanceReview');
const Reimbursement = require('./Reimbursement');
const Document = require('./Document');
const Notification = require('./Notification');
const AuditLog = require('./AuditLog');
const WorkUpdate = require('./WorkUpdate');
const OtpCode = require('./OtpCode');
const EmailLog = require('./EmailLog');
const Holiday = require('./Holiday');

const COLLECTION_NAMES = [
  'users',
  'employees',
  'departments',
  'designations',
  'attendance',
  'leaves',
  'shifts',
  'salaryStructures',
  'payrolls',
  'payslips',
  'candidates',
  'performanceReviews',
  'reimbursements',
  'documents',
  'notifications',
  'auditLogs',
  'workUpdates',
  'otpCodes',
  'emailLogs',
  'holidays',
];

module.exports = {
  User,
  Employee,
  Department,
  Designation,
  Attendance,
  Leave,
  Shift,
  SalaryStructure,
  Payroll,
  Payslip,
  Candidate,
  PerformanceReview,
  Reimbursement,
  Document,
  Notification,
  AuditLog,
  WorkUpdate,
  OtpCode,
  EmailLog,
  Holiday,
  COLLECTION_NAMES,
};
