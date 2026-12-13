const express = require('express');
const {
  Employee,
  Department,
  Payroll,
  Payslip,
  Leave,
  Reimbursement,
  Attendance,
  Candidate,
  Notification,
  AuditLog,
  WorkUpdate,
  Holiday,
} = require('../models');
const { authenticate, requirePermission } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate);

router.get('/', requirePermission('dashboard', 'read'), async (req, res) => {
  try {
    const isEmployeeRole = req.user.role === 'Employee';
    const empId = req.user.employeeId || null;
    const empScope = isEmployeeRole && empId ? { employeeId: empId } : {};

    const [
      employees,
      departments,
      payrolls,
      payslips,
      leaves,
      reimbursements,
      attendance,
      candidates,
      notifications,
      auditLogs,
      workUpdates,
      holidays,
    ] = await Promise.all([
      isEmployeeRole && empId
        ? Employee.find({ _id: empId }).populate('departmentId designationId shiftId')
        : Employee.find().populate('departmentId', 'name code'),
      Department.find(),
      isEmployeeRole ? Promise.resolve([]) : Payroll.find().sort({ year: 1, month: 1 }),
      isEmployeeRole && empId
        ? Payslip.find({ employeeId: empId }).populate('payrollId', 'periodLabel status').sort({ year: -1, month: -1 }).limit(6)
        : Promise.resolve([]),
      Leave.find(empScope).populate('employeeId', 'firstName lastName employeeCode avatarUrl').sort({ createdAt: -1 }),
      Reimbursement.find(empScope).populate('employeeId', 'firstName lastName employeeCode avatarUrl').sort({ createdAt: -1 }),
      Attendance.find(empScope).populate('employeeId', 'firstName lastName employeeCode avatarUrl').sort({ date: -1, createdAt: -1 }),
      isEmployeeRole ? Promise.resolve([]) : Candidate.find(),
      Notification.find().sort({ createdAt: -1 }).limit(8),
      isEmployeeRole ? Promise.resolve([]) : AuditLog.find().sort({ createdAt: -1 }).limit(8),
      WorkUpdate.find(empScope).populate('employeeId', 'firstName lastName employeeCode avatarUrl').sort({ date: -1, createdAt: -1 }).limit(6),
      Holiday.find({ status: 'Active' }).sort({ date: 1 }),
    ]);

    const activeEmployees = employees.filter((e) => e.status !== 'Terminated');
    const latestPayroll = payrolls[payrolls.length - 1] || null;
    const pendingLeaves = leaves.filter((l) => l.status === 'Pending');
    const pendingReimbursements = reimbursements.filter((r) => r.status === 'Pending');

    const deptCountsMap = {};
    for (const dept of departments) {
      deptCountsMap[String(dept._id)] = { name: dept.name, code: dept.code, employees: 0, budget: dept.budget };
    }
    for (const emp of employees) {
      const deptId = emp.departmentId ? String(emp.departmentId._id || emp.departmentId) : null;
      if (deptId && deptCountsMap[deptId]) {
        deptCountsMap[deptId].employees += 1;
      }
    }

    const attendanceSummary = attendance.reduce(
      (acc, rec) => {
        acc[rec.status] = (acc[rec.status] || 0) + 1;
        return acc;
      },
      { Present: 0, 'Work From Home': 0, Late: 0, Absent: 0, 'Half Day': 0 }
    );

    const candidateStages = candidates.reduce((acc, c) => {
      acc[c.stage] = (acc[c.stage] || 0) + 1;
      return acc;
    }, {});

    const announcements = notifications.filter((n) => n.type === 'Announcement');
    const dateStr = new Date().toISOString().split('T')[0];
    const todayStart = new Date(`${dateStr}T00:00:00.000Z`);
    const todayEnd = new Date(`${dateStr}T23:59:59.999Z`);
    const myTodayRows = empId
      ? attendance.filter((a) => {
          const idMatch = String(a.employeeId?._id || a.employeeId) === String(empId);
          const dt = new Date(a.date);
          return idMatch && dt >= todayStart && dt <= todayEnd;
        })
      : [];
    const activeAttendance = myTodayRows.find((a) => a.checkOut === '--') || myTodayRows[0] || null;

    res.json({
      role: req.user.role,
      myProfile: isEmployeeRole ? employees[0] || null : null,
      myPayslips: payslips,
      activeAttendance,
      kpis: {
        totalEmployees: employees.length,
        activeEmployees: activeEmployees.length,
        totalDepartments: departments.length,
        monthlyPayrollNet: latestPayroll ? latestPayroll.totalNetPay : 0,
        monthlyPayrollGross: latestPayroll ? latestPayroll.totalGross : 0,
        pendingLeavesCount: pendingLeaves.length,
        pendingReimbursementsCount: pendingReimbursements.length,
        openCandidatesCount: candidates.filter((c) => !['Hired', 'Rejected'].includes(c.stage)).length,
        unreadNotificationsCount: notifications.filter((n) => !n.isRead).length,
        workUpdatesCount: workUpdates.length,
      },
      payrollTrend: payrolls.map((p) => ({
        period: p.periodLabel,
        gross: p.totalGross,
        netPay: p.totalNetPay,
        deductions: p.totalDeductions,
      })),
      departmentBreakdown: Object.values(deptCountsMap),
      attendanceSummary,
      candidateStages,
      pendingLeaves: pendingLeaves.slice(0, 5),
      pendingReimbursements: pendingReimbursements.slice(0, 5),
      announcements,
      notifications,
      workUpdates,
      recentSelfies: attendance.filter((a) => Boolean(a.selfieUrl)).slice(0, 6),
      recentAuditLogs: auditLogs,
      calendarAttendance: attendance,
      calendarLeaves: leaves,
      calendarHolidays: holidays,
      calendarEmployees: employees.map((e) => ({
        _id: e._id,
        firstName: e.firstName,
        lastName: e.lastName,
        employeeCode: e.employeeCode,
      })),
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
