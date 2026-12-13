const express = require('express');
const { Payslip, Employee, Payroll, Attendance, Leave } = require('../models');
const { authenticate, requirePermission } = require('../middleware/auth');
const { createCrudHandlers } = require('../controllers/crudFactory');
const { computeMonthlySalary } = require('../utils/salaryCalculator');
const { sendSalaryCreditedEmail } = require('../utils/mailer');
const { writeAudit } = require('../utils/audit');
const { emitRealtime } = require('../utils/realtime');

const router = express.Router();
const crud = createCrudHandlers({
  collectionName: 'payslips',
  model: Payslip,
  populate: [
    { path: 'employeeId', select: 'firstName lastName employeeCode email bankName bankAccountLast4' },
    { path: 'payrollId', select: 'periodLabel status' },
  ],
  sort: { year: -1, month: -1, createdAt: -1 },
});

router.use(authenticate);

router.get('/', requirePermission('payslips', 'read'), crud.list);
router.get('/:id', requirePermission('payslips', 'read'), crud.getById);
router.post('/', requirePermission('payslips', 'create'), crud.create);
router.put('/:id', requirePermission('payslips', 'update'), crud.update);
router.delete('/:id', requirePermission('payslips', 'delete'), crud.remove);

// POST /api/payslips/generate-single - generate payslip for a single employee
router.post('/generate-single', requirePermission('payslips', 'create'), async (req, res) => {
  try {
    const { employeeId, month, year, sendEmail = true } = req.body;
    const m = Number(month) || new Date().getMonth() + 1;
    const y = Number(year) || new Date().getFullYear();

    const employee = await Employee.findById(employeeId).populate('salaryStructureId');
    if (!employee) return res.status(404).json({ message: 'Employee not found' });

    const monthNames = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December',
    ];
    const periodLabel = `${monthNames[m - 1] || 'Month'} ${y}`;

    let payroll = await Payroll.findOne({ month: m, year: y });
    if (!payroll) {
      payroll = await Payroll.create({
        month: m,
        year: y,
        periodLabel,
        runDate: new Date(),
        totalEmployees: 0,
        totalGross: 0,
        totalDeductions: 0,
        totalNetPay: 0,
        status: 'Processed',
        processedBy: req.user.name,
      });
    }

    const periodStart = new Date(Date.UTC(y, m - 1, 1));
    const periodEnd = new Date(Date.UTC(y, m, 0, 23, 59, 59));
    const [attRows, leaveRows] = await Promise.all([
      Attendance.find({ employeeId: employee._id, date: { $gte: periodStart, $lte: periodEnd } }).lean(),
      Leave.find({
        employeeId: employee._id,
        leaveType: 'Unpaid',
        status: 'Approved',
        startDate: { $lte: periodEnd },
        endDate: { $gte: periodStart },
      }).lean(),
    ]);

    const overtimeHours = attRows.reduce((s, a) => s + Number(a.overtimeHours || 0), 0);
    const unpaidLeaveDays = leaveRows.reduce((s, l) => s + Number(l.days || 0), 0);

    const calc = computeMonthlySalary({
      employee,
      salaryStructure: employee.salaryStructureId,
      overtimeHours,
      unpaidLeaveDays,
      month: m,
      year: y,
    });

    const slip = await Payslip.create({
      payrollId: payroll._id,
      employeeId: employee._id,
      month: m,
      year: y,
      ...calc,
      paymentStatus: 'Pending',
    });

    const allSlips = await Payslip.find({ payrollId: payroll._id }).lean();
    payroll.totalEmployees = allSlips.length;
    payroll.totalGross = allSlips.reduce((s, x) => s + (x.grossSalary || 0), 0);
    payroll.totalNetPay = allSlips.reduce((s, x) => s + (x.netSalary || 0), 0);
    payroll.totalDeductions = Math.max(0, payroll.totalGross - payroll.totalNetPay);
    await payroll.save();

    const populated = await Payslip.findById(slip._id)
      .populate('employeeId', 'firstName lastName employeeCode email bankName bankAccountLast4')
      .populate('payrollId', 'periodLabel status');

    if (sendEmail && employee.email) {
      await sendSalaryCreditedEmail({
        to: employee.email,
        employeeName: `${employee.firstName} ${employee.lastName}`,
        periodLabel,
        payslipNumber: calc.payslipNumber,
        grossSalary: calc.grossSalary,
        deductions: calc.totalDeductions,
        netSalary: calc.netSalary,
        paymentStatus: 'Processed',
      });
    }

    await writeAudit({
      req,
      action: 'CREATE',
      collectionName: 'payslips',
      documentId: slip._id,
      summary: `Generated payslip ${calc.payslipNumber} for ${employee.firstName} ${employee.lastName}`,
    });

    emitRealtime('db:change', {
      collection: 'payslips',
      action: 'create',
      id: String(slip._id),
      actor: req.user.name,
      message: `Generated payslip ${calc.payslipNumber} for ${employee.firstName} ${employee.lastName}`,
    });

    res.status(201).json(populated);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// POST /api/payslips/:id/send-mail - email payslip directly to employee
router.post('/:id/send-mail', requirePermission('payslips', 'update'), async (req, res) => {
  try {
    const slip = await Payslip.findById(req.params.id)
      .populate('employeeId', 'firstName lastName employeeCode email')
      .populate('payrollId', 'periodLabel');
    if (!slip) return res.status(404).json({ message: 'Payslip not found' });

    const emp = slip.employeeId;
    if (!emp?.email) return res.status(400).json({ message: 'Employee has no email address.' });

    const payslipNumber =
      slip.payslipNumber || `PS-${slip.year}${String(slip.month).padStart(2, '0')}-${emp.employeeCode}`;
    const periodLabel = slip.payrollId?.periodLabel || `${slip.month}/${slip.year}`;
    const deductions =
      (slip.pfDeduction || 0) +
      (slip.taxDeduction || 0) +
      (slip.leaveDeduction || 0) +
      (slip.otherDeductions || 0);

    const log = await sendSalaryCreditedEmail({
      to: emp.email,
      employeeName: `${emp.firstName} ${emp.lastName}`,
      periodLabel,
      payslipNumber,
      grossSalary: slip.grossSalary,
      deductions,
      netSalary: slip.netSalary,
      paymentStatus: slip.paymentStatus,
    });

    res.json({ ok: true, emailLogId: log?._id, to: emp.email });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
