const express = require('express');
const mongoose = require('mongoose');
const {
  User,
  Employee,
  Department,
  Designation,
  Shift,
  SalaryStructure,
  Payslip,
  Candidate,
  PerformanceReview,
  Document,
  AuditLog,
  Attendance,
  Leave,
  Payroll,
  Reimbursement,
  Notification,
  WorkUpdate,
  OtpCode,
  EmailLog,
  Holiday,
  COLLECTION_NAMES,
} = require('../models');
const { createCrudRouter } = require('../controllers/crudFactory');
const authRoutes = require('./authRoutes');
const rbacRoutes = require('./rbacRoutes');
const dashboardRoutes = require('./dashboardRoutes');
const payrollRoutes = require('./payrollRoutes');
const attendanceRoutes = require('./attendanceRoutes');
const leaveRoutes = require('./leaveRoutes');
const reimbursementRoutes = require('./reimbursementRoutes');
const notificationRoutes = require('./notificationRoutes');
const workUpdateRoutes = require('./workUpdateRoutes');
const emailLogRoutes = require('./emailLogRoutes');
const payslipRoutes = require('./payslipRoutes');

const router = express.Router();

const MODEL_MAP = {
  users: User,
  employees: Employee,
  departments: Department,
  designations: Designation,
  attendance: Attendance,
  leaves: Leave,
  shifts: Shift,
  salaryStructures: SalaryStructure,
  payrolls: Payroll,
  payslips: Payslip,
  candidates: Candidate,
  performanceReviews: PerformanceReview,
  reimbursements: Reimbursement,
  documents: Document,
  notifications: Notification,
  auditLogs: AuditLog,
  workUpdates: WorkUpdate,
  otpCodes: OtpCode,
  emailLogs: EmailLog,
  holidays: Holiday,
};

router.get('/health', async (req, res) => {
  try {
    const db = mongoose.connection.db;
    const cols = await db.listCollections().toArray();
    const counts = {};
    for (const name of COLLECTION_NAMES) {
      counts[name] = await MODEL_MAP[name].countDocuments();
    }
    res.json({
      status: 'ok',
      database: db.databaseName,
      collectionsCount: cols.length,
      collections: cols.map((c) => c.name).sort(),
      counts,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.use('/auth', authRoutes);
router.use('/rbac', rbacRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/payrolls', payrollRoutes);
router.use('/attendance', attendanceRoutes);
router.use('/leaves', leaveRoutes);
router.use('/reimbursements', reimbursementRoutes);
router.use('/notifications', notificationRoutes);
router.use('/workUpdates', workUpdateRoutes);
router.use('/emailLogs', emailLogRoutes);
router.use('/payslips', payslipRoutes);

router.use(
  '/users',
  createCrudRouter({
    collectionName: 'users',
    model: User,
    select: '-passwordHash',
    populate: [{ path: 'employeeId', select: 'firstName lastName employeeCode avatarUrl' }],
    sort: { createdAt: -1 },
  })
);

router.use(
  '/employees',
  createCrudRouter({
    collectionName: 'employees',
    model: Employee,
    populate: [
      { path: 'departmentId', select: 'name code' },
      { path: 'designationId', select: 'title code level' },
      { path: 'shiftId', select: 'name code startTime endTime' },
      { path: 'salaryStructureId', select: 'name code' },
    ],
    sort: { employeeCode: 1 },
  })
);

router.use(
  '/departments',
  createCrudRouter({
    collectionName: 'departments',
    model: Department,
    populate: [{ path: 'headEmployeeId', select: 'firstName lastName employeeCode avatarUrl' }],
    sort: { name: 1 },
  })
);

router.use(
  '/designations',
  createCrudRouter({
    collectionName: 'designations',
    model: Designation,
    populate: [{ path: 'departmentId', select: 'name code' }],
    sort: { title: 1 },
  })
);

router.use(
  '/shifts',
  createCrudRouter({
    collectionName: 'shifts',
    model: Shift,
    sort: { name: 1 },
  })
);

router.use(
  '/salaryStructures',
  createCrudRouter({
    collectionName: 'salaryStructures',
    model: SalaryStructure,
    sort: { name: 1 },
  })
);

// /payslips mounted via dedicated payslipRoutes above

router.use(
  '/candidates',
  createCrudRouter({
    collectionName: 'candidates',
    model: Candidate,
    populate: [{ path: 'departmentId', select: 'name code' }],
    sort: { createdAt: -1 },
  })
);

router.use(
  '/performanceReviews',
  createCrudRouter({
    collectionName: 'performanceReviews',
    model: PerformanceReview,
    populate: [{ path: 'employeeId', select: 'firstName lastName employeeCode avatarUrl' }],
    sort: { createdAt: -1 },
  })
);

router.use(
  '/documents',
  createCrudRouter({
    collectionName: 'documents',
    model: Document,
    populate: [{ path: 'employeeId', select: 'firstName lastName employeeCode avatarUrl' }],
    sort: { createdAt: -1 },
  })
);

router.use(
  '/auditLogs',
  createCrudRouter({
    collectionName: 'auditLogs',
    model: AuditLog,
    sort: { createdAt: -1 },
  })
);

router.use(
  '/holidays',
  createCrudRouter({
    collectionName: 'holidays',
    model: Holiday,
    sort: { date: 1 },
  })
);

module.exports = router;
