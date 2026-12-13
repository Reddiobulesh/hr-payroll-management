const express = require('express');
const { Payroll, Employee, Payslip, Notification, Attendance, Leave } = require('../models');
const { authenticate, requirePermission } = require('../middleware/auth');
const { createCrudHandlers } = require('../controllers/crudFactory');
const { writeAudit } = require('../utils/audit');
const { emitRealtime } = require('../utils/realtime');
const { sendSalaryCreditedEmail } = require('../utils/mailer');
const { computeMonthlySalary } = require('../utils/salaryCalculator');

const router = express.Router();
const crud = createCrudHandlers({
  collectionName: 'payrolls',
  model: Payroll,
  sort: { year: -1, month: -1 },
});

router.use(authenticate);

router.get('/', requirePermission('payrolls', 'read'), crud.list);
router.get('/:id', requirePermission('payrolls', 'read'), crud.getById);
router.post('/', requirePermission('payrolls', 'create'), crud.create);
router.put('/:id', requirePermission('payrolls', 'update'), crud.update);
router.delete('/:id', requirePermission('payrolls', 'delete'), crud.remove);

// POST /api/payrolls/generate
router.post('/generate', requirePermission('payrolls', 'generate'), async (req, res) => {
  try {
    const month = Number(req.body.month) || new Date().getMonth() + 1;
    const year = Number(req.body.year) || new Date().getFullYear();
    const processedBy = req.body.processedBy || req.user.name;
    const monthNames = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December',
    ];
    const periodLabel = `${monthNames[month - 1] || 'Month'} ${year}`;
    const periodStart = new Date(Date.UTC(year, month - 1, 1));
    const periodEnd = new Date(Date.UTC(year, month, 0, 23, 59, 59));

    const [employees, attendanceRows, unpaidLeaves] = await Promise.all([
      Employee.find({ status: { $ne: 'Terminated' } }).populate('salaryStructureId'),
      Attendance.find({ date: { $gte: periodStart, $lte: periodEnd } }).lean(),
      Leave.find({
        leaveType: 'Unpaid',
        status: 'Approved',
        startDate: { $lte: periodEnd },
        endDate: { $gte: periodStart },
      }).lean(),
    ]);

    if (!employees.length) {
      return res.status(400).json({ message: 'No active employees found to run payroll.' });
    }

    const otByEmp = {};
    for (const a of attendanceRows) {
      const id = String(a.employeeId);
      otByEmp[id] = (otByEmp[id] || 0) + Number(a.overtimeHours || 0);
    }

    const unpaidByEmp = {};
    for (const l of unpaidLeaves) {
      const id = String(l.employeeId);
      unpaidByEmp[id] = (unpaidByEmp[id] || 0) + Number(l.days || 0);
    }

    let totalGross = 0;
    let totalDeductions = 0;
    let totalNetPay = 0;

    const payroll = await Payroll.create({
      month,
      year,
      periodLabel,
      runDate: new Date(),
      totalEmployees: employees.length,
      totalGross: 0,
      totalDeductions: 0,
      totalNetPay: 0,
      status: 'Processed',
      processedBy,
    });

    const payslipsToInsert = employees.map((emp) => {
      const id = String(emp._id);
      const calc = computeMonthlySalary({
        employee: emp,
        salaryStructure: emp.salaryStructureId,
        overtimeHours: otByEmp[id] || 0,
        unpaidLeaveDays: unpaidByEmp[id] || 0,
        month,
        year,
      });

      totalGross += calc.grossSalary;
      totalDeductions += calc.totalDeductions;
      totalNetPay += calc.netSalary;

      return {
        payrollId: payroll._id,
        employeeId: emp._id,
        month,
        year,
        ...calc,
        paymentStatus: 'Pending',
      };
    });

    const insertedSlips = await Payslip.insertMany(payslipsToInsert);

    payroll.totalGross = totalGross;
    payroll.totalDeductions = totalDeductions;
    payroll.totalNetPay = totalNetPay;
    await payroll.save();

    await Notification.create({
      title: `${periodLabel} Payroll Generated`,
      message: `Processed ${employees.length} payslips totaling ₹${totalNetPay.toLocaleString('en-IN')} net pay.`,
      type: 'Payroll',
      recipientRole: 'All',
      isRead: false,
    });

    await Promise.all(
      insertedSlips.map((slip, idx) => {
        const emp = employees[idx];
        if (!emp?.email) return Promise.resolve();
        return sendSalaryCreditedEmail({
          to: emp.email,
          employeeName: `${emp.firstName} ${emp.lastName}`,
          periodLabel,
          payslipNumber: slip.payslipNumber,
          grossSalary: slip.grossSalary,
          deductions: (slip.pfDeduction || 0) + (slip.taxDeduction || 0) + (slip.leaveDeduction || 0) + (slip.otherDeductions || 0),
          netSalary: slip.netSalary,
          paymentStatus: 'Processed',
        });
      })
    );

    await writeAudit({
      req,
      action: 'RUN_PAYROLL',
      collectionName: 'payrolls',
      documentId: payroll._id,
      summary: `Generated ${periodLabel} payroll run for ${employees.length} employees & emailed payslips`,
    });

    emitRealtime('db:change', {
      collection: 'payrolls',
      action: 'generate',
      id: String(payroll._id),
      actor: req.user.name,
      message: `${periodLabel} payroll generated — salary mails sent to ${employees.length} employees`,
    });

    res.status(201).json(payroll);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/payrolls/:id/mark-paid
router.post('/:id/mark-paid', requirePermission('payrolls', 'markPaid'), async (req, res) => {
  try {
    const payroll = await Payroll.findByIdAndUpdate(req.params.id, { status: 'Paid' }, { new: true });
    if (!payroll) return res.status(404).json({ message: 'Payroll run not found' });

    await Payslip.updateMany(
      { payrollId: payroll._id },
      { paymentStatus: 'Paid', paidDate: new Date() }
    );

    const slips = await Payslip.find({ payrollId: payroll._id }).populate(
      'employeeId',
      'firstName lastName email employeeCode'
    );

    await Promise.all(
      slips.map((slip) => {
        const emp = slip.employeeId;
        if (!emp?.email) return Promise.resolve();
        const payslipNumber = slip.payslipNumber || `PS-${slip.year}${String(slip.month).padStart(2, '0')}-${emp.employeeCode}`;
        const deductions = (slip.pfDeduction || 0) + (slip.taxDeduction || 0) + (slip.leaveDeduction || 0) + (slip.otherDeductions || 0);
        return sendSalaryCreditedEmail({
          to: emp.email,
          employeeName: `${emp.firstName} ${emp.lastName}`,
          periodLabel: payroll.periodLabel,
          payslipNumber,
          grossSalary: slip.grossSalary,
          deductions,
          netSalary: slip.netSalary,
          paymentStatus: 'Paid',
        });
      })
    );

    await writeAudit({
      req,
      action: 'APPROVE',
      collectionName: 'payrolls',
      documentId: payroll._id,
      summary: `Marked ${payroll.periodLabel} payroll Paid & emailed salary confirmation to employees`,
    });

    emitRealtime('db:change', {
      collection: 'payrolls',
      action: 'markPaid',
      id: String(payroll._id),
      actor: req.user.name,
      message: `${payroll.periodLabel} salary credited — emails dispatched to all employees`,
    });

    res.json(payroll);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
