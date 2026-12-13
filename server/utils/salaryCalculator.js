function computeMonthlySalary({ employee, salaryStructure, overtimeHours = 0, unpaidLeaveDays = 0, month, year }) {
  const struct = salaryStructure || {
    basicPercent: 45,
    hraPercent: 20,
    conveyanceAllowance: 2000,
    medicalAllowance: 1500,
    specialAllowancePercent: 25,
    pfDeductionPercent: 12,
    professionalTax: 200,
    tdsPercent: 10,
  };

  const baseMonthlyGross = Math.round((employee.ctc || 600000) / 12);
  const basicPay = Math.round((baseMonthlyGross * (struct.basicPercent ?? 45)) / 100);
  const hra = Math.round((baseMonthlyGross * (struct.hraPercent ?? 20)) / 100);
  const conveyanceAllowance = Number(struct.conveyanceAllowance ?? 2000);
  const medicalAllowance = Number(struct.medicalAllowance ?? 1500);
  const specialAllowance = Math.max(0, baseMonthlyGross - basicPay - hra - conveyanceAllowance - medicalAllowance);
  const allowances = conveyanceAllowance + medicalAllowance + specialAllowance;

  const hourlyRate = Math.round(baseMonthlyGross / 160);
  const overtimePay = Math.round(Number(overtimeHours || 0) * hourlyRate * 1.5);
  const grossSalary = baseMonthlyGross + overtimePay;

  const pfDeduction = Math.round((basicPay * (struct.pfDeductionPercent ?? 12)) / 100);
  const taxDeduction = Math.round((grossSalary * (struct.tdsPercent ?? 10)) / 100);
  const dailyRate = Math.round(baseMonthlyGross / 30);
  const leaveDeduction = Math.round(Number(unpaidLeaveDays || 0) * dailyRate);
  const otherDeductions = Number(struct.professionalTax ?? 200);

  const totalDeductions = pfDeduction + taxDeduction + leaveDeduction + otherDeductions;
  const netSalary = Math.max(0, grossSalary - totalDeductions);
  const payslipNumber = `PS-${year}${String(month).padStart(2, '0')}-${employee.employeeCode || 'EMP'}`;

  return {
    payslipNumber,
    basicPay,
    hra,
    conveyanceAllowance,
    medicalAllowance,
    specialAllowance,
    allowances,
    overtimeHours: Number(overtimeHours || 0),
    overtimePay,
    grossSalary,
    pfDeduction,
    taxDeduction,
    unpaidLeaveDays: Number(unpaidLeaveDays || 0),
    leaveDeduction,
    otherDeductions,
    totalDeductions,
    netSalary,
  };
}

module.exports = { computeMonthlySalary };
