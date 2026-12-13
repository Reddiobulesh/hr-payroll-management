const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '.env') });
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const {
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
} = require('./models');

function makePortraitSvg(initials, shirtColor, bgStart, bgEnd, skin = '#f5cba7', hair = '#1e293b') {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${bgStart}"/>
        <stop offset="100%" stop-color="${bgEnd}"/>
      </linearGradient>
    </defs>
    <rect width="128" height="128" rx="64" fill="url(#g)"/>
    <path d="M22 128 C22 92, 106 92, 106 128 Z" fill="${shirtColor}"/>
    <circle cx="64" cy="52" r="24" fill="${skin}"/>
    <path d="M40 48 C40 24, 88 24, 88 48 C82 36, 46 36, 40 48 Z" fill="${hair}"/>
    <circle cx="55" cy="53" r="2.6" fill="#0f172a"/>
    <circle cx="73" cy="53" r="2.6" fill="#0f172a"/>
    <path d="M56 64 Q64 70 72 64" stroke="#7c2d12" stroke-width="2.4" fill="none" stroke-linecap="round"/>
    <rect x="78" y="88" width="40" height="22" rx="11" fill="#0f172a" opacity="0.82"/>
    <text x="98" y="103" text-anchor="middle" fill="#fff" font-family="Arial,sans-serif" font-size="11" font-weight="bold">${initials}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

async function ensureCollections() {
  const db = mongoose.connection.db;
  const existing = await db.listCollections().toArray();
  const existingNames = new Set(existing.map((c) => c.name));

  for (const name of COLLECTION_NAMES) {
    if (!existingNames.has(name)) {
      await db.createCollection(name);
      console.log(`Created collection: ${name}`);
    }
  }
}

async function seedDatabase({ clearExisting = true } = {}) {
  await connectDB();
  await ensureCollections();

  if (clearExisting) {
    await Promise.all([
      User.deleteMany({}),
      Employee.deleteMany({}),
      Department.deleteMany({}),
      Designation.deleteMany({}),
      Attendance.deleteMany({}),
      Leave.deleteMany({}),
      Shift.deleteMany({}),
      SalaryStructure.deleteMany({}),
      Payroll.deleteMany({}),
      Payslip.deleteMany({}),
      Candidate.deleteMany({}),
      PerformanceReview.deleteMany({}),
      Reimbursement.deleteMany({}),
      Document.deleteMany({}),
      Notification.deleteMany({}),
      AuditLog.deleteMany({}),
      WorkUpdate.deleteMany({}),
      OtpCode.deleteMany({}),
      EmailLog.deleteMany({}),
    ]);
  }

  // 1. Departments
  const departments = await Department.insertMany([
    { name: 'Engineering', code: 'ENG', headName: 'Aarav Sharma', budget: 5400000, location: 'Bengaluru HQ - Floor 4', description: 'Core product engineering, platform & QA', status: 'Active' },
    { name: 'Human Resources', code: 'HR', headName: 'Meera Nair', budget: 1400000, location: 'Bengaluru HQ - Floor 2', description: 'Talent acquisition, people operations & compliance', status: 'Active' },
    { name: 'Finance & Payroll', code: 'FIN', headName: 'Rohan Kulkarni', budget: 1800000, location: 'Bengaluru HQ - Floor 2', description: 'Payroll disbursements, tax compliance & accounting', status: 'Active' },
    { name: 'Product & Design', code: 'PRD', headName: 'Ananya Verma', budget: 2400000, location: 'Bengaluru HQ - Floor 3', description: 'Product strategy, UI/UX design & research', status: 'Active' },
    { name: 'Sales & Growth', code: 'SLS', headName: 'Vikram Patel', budget: 2900000, location: 'Mumbai Regional Office', description: 'Enterprise sales, partnerships & customer success', status: 'Active' },
    { name: 'Customer Support', code: 'SUP', headName: 'Nandini Iyer', budget: 1600000, location: 'Hyderabad Hub - Floor 1', description: '24/7 customer onboarding & technical support', status: 'Active' },
  ]);

  // 2. Designations
  const designations = await Designation.insertMany([
    { title: 'VP of Engineering', code: 'VPE', departmentId: departments[0]._id, level: 'Executive', minSalary: 2800000, maxSalary: 4500000 },
    { title: 'Senior Software Engineer', code: 'SSE', departmentId: departments[0]._id, level: 'Senior', minSalary: 1400000, maxSalary: 2400000 },
    { title: 'Software Engineer', code: 'SWE', departmentId: departments[0]._id, level: 'Mid', minSalary: 800000, maxSalary: 1400000 },
    { title: 'QA Automation Engineer', code: 'QAE', departmentId: departments[0]._id, level: 'Mid', minSalary: 700000, maxSalary: 1200000 },
    { title: 'HR Business Partner', code: 'HRBP', departmentId: departments[1]._id, level: 'Manager', minSalary: 1000000, maxSalary: 1800000 },
    { title: 'Talent Acquisition Specialist', code: 'TAS', departmentId: departments[1]._id, level: 'Mid', minSalary: 650000, maxSalary: 1100000 },
    { title: 'Payroll Specialist', code: 'PAYS', departmentId: departments[2]._id, level: 'Senior', minSalary: 900000, maxSalary: 1600000 },
    { title: 'Lead Product Designer', code: 'LPD', departmentId: departments[3]._id, level: 'Lead', minSalary: 1500000, maxSalary: 2500000 },
    { title: 'Account Executive', code: 'AE', departmentId: departments[4]._id, level: 'Mid', minSalary: 700000, maxSalary: 1500000 },
    { title: 'Customer Success Lead', code: 'CSL', departmentId: departments[5]._id, level: 'Lead', minSalary: 950000, maxSalary: 1650000 },
  ]);

  // 3. Shifts
  const shifts = await Shift.insertMany([
    { name: 'General Day Shift', code: 'GEN', startTime: '09:00', endTime: '18:00', graceMinutes: 15, breakMinutes: 60, workDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'], isNightShift: false },
    { name: 'Flexible Core Shift', code: 'FLX', startTime: '10:30', endTime: '19:30', graceMinutes: 30, breakMinutes: 60, workDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'], isNightShift: false },
    { name: 'EMEA Overlap Shift', code: 'EMEA', startTime: '13:30', endTime: '22:30', graceMinutes: 15, breakMinutes: 60, workDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'], isNightShift: false },
    { name: 'US Night Support', code: 'USN', startTime: '21:00', endTime: '06:00', graceMinutes: 10, breakMinutes: 45, workDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], isNightShift: true },
  ]);

  // 4. Salary Structures
  const salaryStructures = await SalaryStructure.insertMany([
    { name: 'Standard Tech Grade', code: 'TECH-STD', basicPercent: 45, hraPercent: 20, conveyanceAllowance: 2400, medicalAllowance: 1800, specialAllowancePercent: 25, pfDeductionPercent: 12, professionalTax: 200, tdsPercent: 10, description: 'Standard compensation template for engineering and product teams' },
    { name: 'Leadership Executive Grade', code: 'EXEC-01', basicPercent: 50, hraPercent: 25, conveyanceAllowance: 5000, medicalAllowance: 3000, specialAllowancePercent: 20, pfDeductionPercent: 12, professionalTax: 200, tdsPercent: 20, description: 'Executive compensation structure with higher HRA & TDS bracket' },
    { name: 'Operations & Sales Grade', code: 'OPS-SLS', basicPercent: 40, hraPercent: 20, conveyanceAllowance: 3000, medicalAllowance: 1500, specialAllowancePercent: 30, pfDeductionPercent: 12, professionalTax: 200, tdsPercent: 8, description: 'Compensation structure for operations, HR & sales staff' },
    { name: 'Internship Stipend Grade', code: 'INTERN-01', basicPercent: 60, hraPercent: 0, conveyanceAllowance: 1500, medicalAllowance: 500, specialAllowancePercent: 30, pfDeductionPercent: 0, professionalTax: 0, tdsPercent: 0, description: 'Tax-exempt stipend structure for interns & trainees' },
  ]);

  // 5. Employees (12 employees with portrait avatars)
  const employees = await Employee.insertMany([
    { employeeCode: 'EMP-1001', firstName: 'Aarav', lastName: 'Sharma', email: 'aarav.sharma@nexushr.io', phone: '+91 98450 11201', departmentId: departments[0]._id, designationId: designations[0]._id, shiftId: shifts[1]._id, salaryStructureId: salaryStructures[1]._id, ctc: 3600000, joinDate: new Date('2023-03-15'), employmentType: 'Full-Time', workLocation: 'Bengaluru HQ', bankName: 'HDFC Bank', bankAccountLast4: '9042', panNumber: 'ABCPS1234K', avatarUrl: makePortraitSvg('AS', '#312e81', '#4f46e5', '#6366f1'), status: 'Active' },
    { employeeCode: 'EMP-1002', firstName: 'Meera', lastName: 'Nair', email: 'meera.nair@nexushr.io', phone: '+91 98450 11202', departmentId: departments[1]._id, designationId: designations[4]._id, shiftId: shifts[0]._id, salaryStructureId: salaryStructures[2]._id, ctc: 1560000, joinDate: new Date('2023-07-01'), employmentType: 'Full-Time', workLocation: 'Bengaluru HQ', bankName: 'ICICI Bank', bankAccountLast4: '3318', panNumber: 'BCDPN5678L', avatarUrl: makePortraitSvg('MN', '#065f46', '#059669', '#10b981', '#f3c6a5', '#0f172a'), status: 'Active' },
    { employeeCode: 'EMP-1003', firstName: 'Rohan', lastName: 'Kulkarni', email: 'rohan.kulkarni@nexushr.io', phone: '+91 98450 11203', departmentId: departments[2]._id, designationId: designations[6]._id, shiftId: shifts[0]._id, salaryStructureId: salaryStructures[2]._id, ctc: 1440000, joinDate: new Date('2024-01-10'), employmentType: 'Full-Time', workLocation: 'Bengaluru HQ', bankName: 'Axis Bank', bankAccountLast4: '7720', panNumber: 'CDEPK9012M', avatarUrl: makePortraitSvg('RK', '#075985', '#0284c7', '#38bdf8'), status: 'Active' },
    { employeeCode: 'EMP-1004', firstName: 'Ananya', lastName: 'Verma', email: 'ananya.verma@nexushr.io', phone: '+91 98450 11204', departmentId: departments[3]._id, designationId: designations[7]._id, shiftId: shifts[1]._id, salaryStructureId: salaryStructures[0]._id, ctc: 2160000, joinDate: new Date('2024-04-22'), employmentType: 'Full-Time', workLocation: 'Bengaluru HQ', bankName: 'HDFC Bank', bankAccountLast4: '5514', panNumber: 'DEFPV3456N', avatarUrl: makePortraitSvg('AV', '#6d28d9', '#7c3aed', '#a78bfa', '#f5d0b5', '#27272a'), status: 'Active' },
    { employeeCode: 'EMP-1005', firstName: 'Kabir', lastName: 'Menon', email: 'kabir.menon@nexushr.io', phone: '+91 98450 11205', departmentId: departments[0]._id, designationId: designations[1]._id, shiftId: shifts[1]._id, salaryStructureId: salaryStructures[0]._id, ctc: 1920000, joinDate: new Date('2024-09-02'), employmentType: 'Full-Time', workLocation: 'Remote - Kochi', bankName: 'SBI', bankAccountLast4: '1190', panNumber: 'EFGPM7890P', avatarUrl: makePortraitSvg('KM', '#115e59', '#0d9488', '#2dd4bf'), status: 'Active' },
    { employeeCode: 'EMP-1006', firstName: 'Priya', lastName: 'Deshmukh', email: 'priya.deshmukh@nexushr.io', phone: '+91 98450 11206', departmentId: departments[0]._id, designationId: designations[2]._id, shiftId: shifts[2]._id, salaryStructureId: salaryStructures[0]._id, ctc: 1200000, joinDate: new Date('2025-02-17'), employmentType: 'Full-Time', workLocation: 'Pune Hybrid', bankName: 'Kotak Bank', bankAccountLast4: '6401', panNumber: 'FGHPD2345Q', avatarUrl: makePortraitSvg('PD', '#9d174d', '#db2777', '#f472b6'), status: 'On Leave' },
    { employeeCode: 'EMP-1007', firstName: 'Vikram', lastName: 'Patel', email: 'vikram.patel@nexushr.io', phone: '+91 98450 11207', departmentId: departments[4]._id, designationId: designations[8]._id, shiftId: shifts[0]._id, salaryStructureId: salaryStructures[2]._id, ctc: 1320000, joinDate: new Date('2025-06-05'), employmentType: 'Full-Time', workLocation: 'Mumbai Regional', bankName: 'HDFC Bank', bankAccountLast4: '8823', panNumber: 'GHIPP6789R', avatarUrl: makePortraitSvg('VP', '#9a3412', '#ea580c', '#fb923c'), status: 'Active' },
    { employeeCode: 'EMP-1008', firstName: 'Siddharth', lastName: 'Rao', email: 'siddharth.rao@nexushr.io', phone: '+91 98450 11208', departmentId: departments[0]._id, designationId: designations[2]._id, shiftId: shifts[3]._id, salaryStructureId: salaryStructures[0]._id, ctc: 960000, joinDate: new Date('2026-09-14'), employmentType: 'Full-Time', workLocation: 'Bengaluru HQ', bankName: 'ICICI Bank', bankAccountLast4: '4099', panNumber: 'HIJPR4321S', avatarUrl: makePortraitSvg('SR', '#1e40af', '#2563eb', '#60a5fa'), status: 'Probation' },
    { employeeCode: 'EMP-1009', firstName: 'Nandini', lastName: 'Iyer', email: 'nandini.iyer@nexushr.io', phone: '+91 98450 11209', departmentId: departments[5]._id, designationId: designations[9]._id, shiftId: shifts[2]._id, salaryStructureId: salaryStructures[2]._id, ctc: 1380000, joinDate: new Date('2024-11-12'), employmentType: 'Full-Time', workLocation: 'Hyderabad Hub', bankName: 'HDFC Bank', bankAccountLast4: '2217', panNumber: 'IJKPI8765T', avatarUrl: makePortraitSvg('NI', '#854d0e', '#ca8a04', '#facc15'), status: 'Active' },
    { employeeCode: 'EMP-1010', firstName: 'Aditya', lastName: 'Bhat', email: 'aditya.bhat@nexushr.io', phone: '+91 98450 11210', departmentId: departments[0]._id, designationId: designations[3]._id, shiftId: shifts[0]._id, salaryStructureId: salaryStructures[0]._id, ctc: 1080000, joinDate: new Date('2025-08-04'), employmentType: 'Full-Time', workLocation: 'Bengaluru HQ', bankName: 'Axis Bank', bankAccountLast4: '5190', panNumber: 'JKLPA3344U', avatarUrl: makePortraitSvg('AB', '#3f6212', '#65a30d', '#a3e635'), status: 'Active' },
    { employeeCode: 'EMP-1011', firstName: 'Sneha', lastName: 'Kamat', email: 'sneha.kamat@nexushr.io', phone: '+91 98450 11211', departmentId: departments[1]._id, designationId: designations[5]._id, shiftId: shifts[0]._id, salaryStructureId: salaryStructures[2]._id, ctc: 900000, joinDate: new Date('2025-10-15'), employmentType: 'Full-Time', workLocation: 'Bengaluru HQ', bankName: 'ICICI Bank', bankAccountLast4: '7834', panNumber: 'KLMPK9988V', avatarUrl: makePortraitSvg('SK', '#86198f', '#c026d3', '#e879f9'), status: 'Active' },
    { employeeCode: 'EMP-1012', firstName: 'Raghav', lastName: 'Jain', email: 'raghav.jain@nexushr.io', phone: '+91 98450 11212', departmentId: departments[0]._id, designationId: designations[2]._id, shiftId: shifts[1]._id, salaryStructureId: salaryStructures[3]._id, ctc: 480000, joinDate: new Date('2026-10-01'), employmentType: 'Intern', workLocation: 'Remote - Jaipur', bankName: 'SBI', bankAccountLast4: '1044', panNumber: 'LMNPJ1122W', avatarUrl: makePortraitSvg('RJ', '#334155', '#475569', '#94a3b8'), status: 'Probation' },
  ]);

  // Link Department heads to Employee IDs
  await Promise.all([
    Department.findByIdAndUpdate(departments[0]._id, { headEmployeeId: employees[0]._id }),
    Department.findByIdAndUpdate(departments[1]._id, { headEmployeeId: employees[1]._id }),
    Department.findByIdAndUpdate(departments[2]._id, { headEmployeeId: employees[2]._id }),
    Department.findByIdAndUpdate(departments[3]._id, { headEmployeeId: employees[3]._id }),
    Department.findByIdAndUpdate(departments[4]._id, { headEmployeeId: employees[6]._id }),
    Department.findByIdAndUpdate(departments[5]._id, { headEmployeeId: employees[8]._id }),
  ]);

  // 6. Users (3 RBAC Roles using .env defaults)
  const superAdminEmail = (process.env.SUPER_ADMIN_EMAIL || 'aarav.sharma@nexushr.io').toLowerCase().trim();
  const superAdminPass = await bcrypt.hash(process.env.SUPER_ADMIN_PASSWORD || 'Admin@123', 10);
  const hrAdminEmail = (process.env.HR_ADMIN_EMAIL || 'meera.nair@nexushr.io').toLowerCase().trim();
  const hrAdminPass = await bcrypt.hash(process.env.HR_ADMIN_PASSWORD || 'Admin@123', 10);
  const defaultPassHash = await bcrypt.hash('Admin@123', 10);

  await User.insertMany([
    { name: process.env.SUPER_ADMIN_NAME || 'Aarav Sharma', email: superAdminEmail, phone: process.env.SUPER_ADMIN_PHONE || '+91 98450 11201', passwordHash: superAdminPass, role: 'Super Admin', employeeId: employees[0]._id, isEmailVerified: true, status: 'Active', lastLogin: new Date('2026-12-04T09:15:00Z'), lastLoginSelfie: employees[0].avatarUrl },
    { name: process.env.HR_ADMIN_NAME || 'Meera Nair', email: hrAdminEmail, phone: process.env.HR_ADMIN_PHONE || '+91 98450 11202', passwordHash: hrAdminPass, role: 'HR Admin', employeeId: employees[1]._id, isEmailVerified: true, status: 'Active', lastLogin: new Date('2026-12-04T09:02:00Z'), lastLoginSelfie: employees[1].avatarUrl },
    { name: 'Rohan Kulkarni', email: 'rohan.kulkarni@nexushr.io', phone: '+91 98450 11203', passwordHash: defaultPassHash, role: 'HR Admin', employeeId: employees[2]._id, isEmailVerified: true, status: 'Active', lastLogin: new Date('2026-12-03T17:40:00Z'), lastLoginSelfie: employees[2].avatarUrl },
    { name: 'Ananya Verma', email: 'ananya.verma@nexushr.io', phone: '+91 98450 11204', passwordHash: defaultPassHash, role: 'Employee', employeeId: employees[3]._id, isEmailVerified: true, status: 'Active', lastLogin: new Date('2026-12-03T11:20:00Z'), lastLoginSelfie: employees[3].avatarUrl },
    { name: 'Kabir Menon', email: 'kabir.menon@nexushr.io', phone: '+91 98450 11205', passwordHash: defaultPassHash, role: 'Employee', employeeId: employees[4]._id, isEmailVerified: true, status: 'Active', lastLogin: new Date('2026-12-04T08:55:00Z'), lastLoginSelfie: employees[4].avatarUrl },
    { name: 'Nandini Iyer', email: 'nandini.iyer@nexushr.io', phone: '+91 98450 11209', passwordHash: defaultPassHash, role: 'Employee', employeeId: employees[8]._id, isEmailVerified: true, status: 'Active', lastLogin: new Date('2026-12-04T09:10:00Z'), lastLoginSelfie: employees[8].avatarUrl },
  ]);

  // 7. Attendance (12 records; primary demo accounts have yesterday history so today is ready for live Camera Check-In)
  const today = new Date('2026-12-04T00:00:00Z');
  const yesterday = new Date('2026-12-03T00:00:00Z');
  await Attendance.insertMany([
    { employeeId: employees[0]._id, date: yesterday, checkIn: '09:12', checkOut: '18:30', loginTime: new Date('2026-12-03T03:42:00Z'), totalBreakMinutes: 45, hoursWorked: 8.5, overtimeHours: 0, selfieUrl: employees[0].avatarUrl, status: 'Present', notes: 'Camera selfie verified' },
    { employeeId: employees[1]._id, date: yesterday, checkIn: '08:58', checkOut: '18:05', loginTime: new Date('2026-12-03T03:28:00Z'), totalBreakMinutes: 30, hoursWorked: 8.6, overtimeHours: 0, selfieUrl: employees[1].avatarUrl, status: 'Present', notes: 'On-site HR desk' },
    { employeeId: employees[4]._id, date: yesterday, checkIn: '09:15', checkOut: '18:20', loginTime: new Date('2026-12-03T03:45:00Z'), totalBreakMinutes: 30, hoursWorked: 8.5, overtimeHours: 0, selfieUrl: employees[4].avatarUrl, status: 'Work From Home', notes: 'Remote sprint' },
    { employeeId: employees[2]._id, date: today, checkIn: '09:05', checkOut: '18:45', loginTime: new Date('2026-12-04T03:35:00Z'), totalBreakMinutes: 30, hoursWorked: 9.1, overtimeHours: 0.1, selfieUrl: employees[2].avatarUrl, status: 'Present', notes: 'Payroll closing' },
    { employeeId: employees[3]._id, date: today, checkIn: '10:42', checkOut: '19:30', loginTime: new Date('2026-12-04T05:12:00Z'), totalBreakMinutes: 20, hoursWorked: 8.5, overtimeHours: 0, selfieUrl: employees[3].avatarUrl, status: 'Late', notes: 'Traffic delay' },
    { employeeId: employees[5]._id, date: today, checkIn: '--', checkOut: '--', hoursWorked: 0, overtimeHours: 0, status: 'Absent', notes: 'Approved annual leave' },
    { employeeId: employees[6]._id, date: today, checkIn: '09:02', checkOut: '18:20', loginTime: new Date('2026-12-04T03:32:00Z'), totalBreakMinutes: 35, hoursWorked: 8.7, overtimeHours: 0, selfieUrl: employees[6].avatarUrl, status: 'Present', notes: 'Mumbai client review' },
    { employeeId: employees[8]._id, date: today, checkIn: '13:30', checkOut: '--', loginTime: new Date(), isOnBreak: true, totalBreakMinutes: 15, hoursWorked: 0, overtimeHours: 0, selfieUrl: employees[8].avatarUrl, status: 'Work From Home', notes: 'EMEA overlap shift active' },
    { employeeId: employees[9]._id, date: today, checkIn: '09:00', checkOut: '18:00', totalBreakMinutes: 40, hoursWorked: 8.3, overtimeHours: 0, selfieUrl: employees[9].avatarUrl, status: 'Present', notes: 'Regression testing' },
    { employeeId: employees[10]._id, date: today, checkIn: '09:10', checkOut: '13:30', totalBreakMinutes: 0, hoursWorked: 4.3, overtimeHours: 0, selfieUrl: employees[10].avatarUrl, status: 'Half Day', notes: 'Afternoon appointment' },
    { employeeId: employees[7]._id, date: yesterday, checkIn: '21:04', checkOut: '06:10', totalBreakMinutes: 45, hoursWorked: 8.4, overtimeHours: 0, selfieUrl: employees[7].avatarUrl, status: 'Present', notes: 'Night shift coverage' },
    { employeeId: employees[11]._id, date: yesterday, checkIn: '10:30', checkOut: '19:00', totalBreakMinutes: 30, hoursWorked: 8.0, overtimeHours: 0, selfieUrl: employees[11].avatarUrl, status: 'Work From Home', notes: 'Onboarding training' },
  ]);

  // 8. Leaves (8 records)
  await Leave.insertMany([
    { employeeId: employees[5]._id, leaveType: 'Annual', startDate: new Date('2026-12-03'), endDate: new Date('2026-12-05'), days: 3, reason: 'Family wedding travel in Nagpur', status: 'Approved', approvedBy: 'Aarav Sharma' },
    { employeeId: employees[4]._id, leaveType: 'Sick', startDate: new Date('2026-12-07'), endDate: new Date('2026-12-08'), days: 2, reason: 'Dental surgery recovery', status: 'Pending', approvedBy: '' },
    { employeeId: employees[6]._id, leaveType: 'Casual', startDate: new Date('2026-12-10'), endDate: new Date('2026-12-10'), days: 1, reason: 'Personal bank paperwork', status: 'Pending', approvedBy: '' },
    { employeeId: employees[9]._id, leaveType: 'Annual', startDate: new Date('2026-12-21'), endDate: new Date('2026-12-24'), days: 4, reason: 'Year-end family vacation', status: 'Pending', approvedBy: '' },
    { employeeId: employees[3]._id, leaveType: 'Annual', startDate: new Date('2026-11-18'), endDate: new Date('2026-11-20'), days: 3, reason: 'Short mountain break', status: 'Approved', approvedBy: 'Meera Nair' },
    { employeeId: employees[8]._id, leaveType: 'Casual', startDate: new Date('2026-11-12'), endDate: new Date('2026-11-12'), days: 1, reason: 'Home shifting', status: 'Approved', approvedBy: 'Meera Nair' },
    { employeeId: employees[7]._id, leaveType: 'Unpaid', startDate: new Date('2026-11-25'), endDate: new Date('2026-11-25'), days: 1, reason: 'Relocation logistics', status: 'Rejected', approvedBy: 'Aarav Sharma' },
    { employeeId: employees[10]._id, leaveType: 'Sick', startDate: new Date('2026-11-05'), endDate: new Date('2026-11-06'), days: 2, reason: 'Viral fever', status: 'Approved', approvedBy: 'Meera Nair' },
  ]);

  // 9. Payrolls (4 monthly runs)
  const totalMonthlyGross = employees.reduce((s, e) => s + Math.round(e.ctc / 12), 0);
  const totalMonthlyDed = Math.round(totalMonthlyGross * 0.165);
  const totalMonthlyNet = totalMonthlyGross - totalMonthlyDed;

  const payrolls = await Payroll.insertMany([
    { month: 9, year: 2026, periodLabel: 'September 2026', runDate: new Date('2026-09-30'), totalEmployees: 10, totalGross: totalMonthlyGross - 130000, totalDeductions: totalMonthlyDed - 21000, totalNetPay: totalMonthlyNet - 109000, status: 'Paid', processedBy: 'Rohan Kulkarni' },
    { month: 10, year: 2026, periodLabel: 'October 2026', runDate: new Date('2026-10-31'), totalEmployees: 12, totalGross: totalMonthlyGross, totalDeductions: totalMonthlyDed, totalNetPay: totalMonthlyNet, status: 'Paid', processedBy: 'Rohan Kulkarni' },
    { month: 11, year: 2026, periodLabel: 'November 2026', runDate: new Date('2026-11-30'), totalEmployees: 12, totalGross: totalMonthlyGross, totalDeductions: totalMonthlyDed, totalNetPay: totalMonthlyNet, status: 'Paid', processedBy: 'Rohan Kulkarni' },
    { month: 12, year: 2026, periodLabel: 'December 2026', runDate: new Date('2026-12-04'), totalEmployees: 12, totalGross: totalMonthlyGross + 2500, totalDeductions: totalMonthlyDed, totalNetPay: totalMonthlyNet + 2500, status: 'Processed', processedBy: 'Rohan Kulkarni' },
  ]);

  // 10. Payslips (24 itemized slips for Nov & Dec)
  const payslipDocs = [];
  for (const emp of employees) {
    const monthlyGross = Math.round(emp.ctc / 12);
    const basicPay = Math.round(monthlyGross * 0.45);
    const hra = Math.round(monthlyGross * 0.20);
    const conveyanceAllowance = 2400;
    const medicalAllowance = 1800;
    const specialAllowance = Math.max(0, monthlyGross - basicPay - hra - conveyanceAllowance - medicalAllowance);
    const allowances = conveyanceAllowance + medicalAllowance + specialAllowance;
    const pfDeduction = Math.round(basicPay * 0.12);
    const taxDeduction = Math.round(monthlyGross * 0.10);
    const otherDeductions = 200;
    const netSalary = monthlyGross - pfDeduction - taxDeduction - otherDeductions;

    payslipDocs.push({
      payslipNumber: `PS-202611-${emp.employeeCode}`,
      payrollId: payrolls[2]._id,
      employeeId: emp._id,
      month: 11,
      year: 2026,
      basicPay,
      hra,
      conveyanceAllowance,
      medicalAllowance,
      specialAllowance,
      allowances,
      overtimeHours: 0,
      overtimePay: 0,
      grossSalary: monthlyGross,
      pfDeduction,
      taxDeduction,
      unpaidLeaveDays: 0,
      leaveDeduction: 0,
      otherDeductions,
      netSalary,
      paymentStatus: 'Paid',
      paidDate: new Date('2026-11-30'),
    });
    payslipDocs.push({
      payslipNumber: `PS-202612-${emp.employeeCode}`,
      payrollId: payrolls[3]._id,
      employeeId: emp._id,
      month: 12,
      year: 2026,
      basicPay,
      hra,
      conveyanceAllowance,
      medicalAllowance,
      specialAllowance,
      allowances,
      overtimeHours: emp.employeeCode === 'EMP-1003' ? 0.6 : 0,
      overtimePay: emp.employeeCode === 'EMP-1003' ? 2500 : 0,
      grossSalary: monthlyGross + (emp.employeeCode === 'EMP-1003' ? 2500 : 0),
      pfDeduction,
      taxDeduction,
      unpaidLeaveDays: 0,
      leaveDeduction: 0,
      otherDeductions,
      netSalary: netSalary + (emp.employeeCode === 'EMP-1003' ? 2500 : 0),
      paymentStatus: 'Pending',
      paidDate: null,
    });
  }
  await Payslip.insertMany(payslipDocs);

  // 11. Candidates (8 candidates across all stages with photos)
  await Candidate.insertMany([
    { fullName: 'Ishaan Chatterjee', email: 'ishaan.c@gmail.com', phone: '+91 98201 44110', position: 'Senior Backend Engineer', departmentId: departments[0]._id, experienceYears: 6, expectedSalary: 2200000, source: 'LinkedIn', stage: 'Interview', interviewDate: new Date('2026-12-06'), rating: 5, avatarUrl: makePortraitSvg('IC', '#3730a3', '#4f46e5', '#818cf8'), notes: 'Strong distributed systems background' },
    { fullName: 'Neha Kapoor', email: 'neha.kapoor@outlook.com', phone: '+91 98112 77820', position: 'Product Designer', departmentId: departments[3]._id, experienceYears: 4, expectedSalary: 1650000, source: 'Referral', stage: 'Offer', interviewDate: new Date('2026-12-02'), rating: 5, avatarUrl: makePortraitSvg('NK', '#701a75', '#a21caf', '#e879f9'), notes: 'Portfolio & design system test scored 95%' },
    { fullName: 'Arjun Reddy', email: 'arjun.reddy@yahoo.com', phone: '+91 97001 55391', position: 'Payroll Analyst', departmentId: departments[2]._id, experienceYears: 3, expectedSalary: 1050000, source: 'Job Portal', stage: 'Screening', interviewDate: new Date('2026-12-08'), rating: 4, avatarUrl: makePortraitSvg('AR', '#0369a1', '#0284c7', '#7dd3fc'), notes: 'Experienced in PF/TDS compliance' },
    { fullName: 'Tanvi Joshi', email: 'tanvi.joshi@gmail.com', phone: '+91 99876 31204', position: 'Enterprise Sales Lead', departmentId: departments[4]._id, experienceYears: 7, expectedSalary: 2400000, source: 'LinkedIn', stage: 'Hired', interviewDate: new Date('2026-11-24'), rating: 5, avatarUrl: makePortraitSvg('TJ', '#047857', '#059669', '#6ee7b7'), notes: 'Joining Dec 15' },
    { fullName: 'Devansh Malhotra', email: 'devansh.m@gmail.com', phone: '+91 98765 00192', position: 'QA Automation Engineer', departmentId: departments[0]._id, experienceYears: 2, expectedSalary: 950000, source: 'Direct', stage: 'Applied', interviewDate: null, rating: 3, avatarUrl: makePortraitSvg('DM', '#4338ca', '#6366f1', '#a5b4fc'), notes: 'Playwright & Jest skills' },
    { fullName: 'Zoya Khan', email: 'zoya.khan@gmail.com', phone: '+91 98330 88211', position: 'HR Generalist', departmentId: departments[1]._id, experienceYears: 4, expectedSalary: 1100000, source: 'Referral', stage: 'Interview', interviewDate: new Date('2026-12-07'), rating: 4, avatarUrl: makePortraitSvg('ZK', '#9f1239', '#e11d48', '#fda4af'), notes: 'Great employee engagement track record' },
    { fullName: 'Karan Bedi', email: 'karan.bedi@gmail.com', phone: '+91 98180 11229', position: 'Customer Support Specialist', departmentId: departments[5]._id, experienceYears: 3, expectedSalary: 720000, source: 'Job Portal', stage: 'Screening', interviewDate: new Date('2026-12-09'), rating: 4, avatarUrl: makePortraitSvg('KB', '#b45309', '#d97706', '#fcd34d'), notes: 'Fluent in SaaS ticketing workflows' },
    { fullName: 'Rhea Sen', email: 'rhea.sen@gmail.com', phone: '+91 98300 44123', position: 'Frontend Developer', departmentId: departments[0]._id, experienceYears: 1, expectedSalary: 750000, source: 'LinkedIn', stage: 'Rejected', interviewDate: new Date('2026-11-28'), rating: 2, avatarUrl: makePortraitSvg('RS', '#475569', '#64748b', '#cbd5e1'), notes: 'Keep in talent pool for junior openings' },
  ]);

  // 12. Performance Reviews (6 reviews)
  await PerformanceReview.insertMany([
    { employeeId: employees[0]._id, reviewerName: 'Board Committee', cycle: 'H2 2026', rating: 5, kpiScore: 96, goalsAchieved: 'Delivered v3 multi-tenant payroll engine ahead of schedule', strengths: 'Technical architecture, cross-team leadership', improvements: 'Delegate more hiring panels', status: 'Acknowledged' },
    { employeeId: employees[1]._id, reviewerName: 'Aarav Sharma', cycle: 'H2 2026', rating: 5, kpiScore: 95, goalsAchieved: 'Scaled engineering & product hiring by 40% with 94% offer acceptance', strengths: 'People operations, policy governance', improvements: 'Expand L&D mentorship tracks', status: 'Acknowledged' },
    { employeeId: employees[2]._id, reviewerName: 'Meera Nair', cycle: 'H2 2026', rating: 5, kpiScore: 94, goalsAchieved: '100% zero-error statutory filings and TDS compliance', strengths: 'Precision, financial governance', improvements: 'Automate vendor payout reconciliations', status: 'Acknowledged' },
    { employeeId: employees[3]._id, reviewerName: 'Aarav Sharma', cycle: 'H2 2026', rating: 4, kpiScore: 89, goalsAchieved: 'Redesigned employee self-service portal & payslip UX', strengths: 'Visual craft, user research', improvements: 'Faster design handoff documentation', status: 'Submitted' },
    { employeeId: employees[4]._id, reviewerName: 'Aarav Sharma', cycle: 'H2 2026', rating: 4, kpiScore: 87, goalsAchieved: 'Reduced API latency by 42% on attendance sync', strengths: 'Problem solving, reliability', improvements: 'Mentor junior engineers', status: 'Submitted' },
    { employeeId: employees[8]._id, reviewerName: 'Meera Nair', cycle: 'H2 2026', rating: 4, kpiScore: 91, goalsAchieved: 'Achieved 98.2% CSAT across enterprise onboarding tickets', strengths: 'Customer empathy, escalation handling', improvements: 'Publish quarterly self-help playbooks', status: 'Draft' },
  ]);

  // 13. Reimbursements (6 claims)
  await Reimbursement.insertMany([
    { employeeId: employees[6]._id, title: 'Mumbai-Delhi Client Summit Flight', category: 'Travel', amount: 14800, expenseDate: new Date('2026-11-28'), receiptRef: 'INV-TRV-8891', notes: 'Round trip Indigo economy', status: 'Approved' },
    { employeeId: employees[4]._id, title: 'Ergonomic Mechanical Keyboard & Stand', category: 'Equipment', amount: 7500, expenseDate: new Date('2026-12-01'), receiptRef: 'INV-EQP-4412', notes: 'WFH workstation setup', status: 'Pending' },
    { employeeId: employees[3]._id, title: 'Design Team Offsite Lunch', category: 'Meals', amount: 4200, expenseDate: new Date('2026-11-22'), receiptRef: 'INV-MEL-1290', notes: 'Quarterly sprint retro', status: 'Reimbursed' },
    { employeeId: employees[5]._id, title: 'Broadband Fiber Monthly Plan', category: 'Internet', amount: 1499, expenseDate: new Date('2026-12-01'), receiptRef: 'INV-NET-7721', notes: 'Hybrid work internet allowance', status: 'Pending' },
    { employeeId: employees[8]._id, title: 'Annual Health Checkup Package', category: 'Medical', amount: 3500, expenseDate: new Date('2026-11-19'), receiptRef: 'INV-MED-3004', notes: 'Preventive diagnostics', status: 'Approved' },
    { employeeId: employees[9]._id, title: 'ISTQB Certification Exam Fee', category: 'Other', amount: 11200, expenseDate: new Date('2026-11-15'), receiptRef: 'INV-EDU-9910', notes: 'Approved L&D budget', status: 'Reimbursed' },
  ]);

  // 14. Documents (8 documents with readable content for preview & download)
  await Document.insertMany([
    { employeeId: employees[0]._id, title: 'Executive Employment Agreement', category: 'Contract', fileName: 'aarav_sharma_contract_2023.txt', fileSize: '42 KB', mimeType: 'text/plain', fileContent: 'NEXUSHR TECHNOLOGIES PVT. LTD.\nEXECUTIVE EMPLOYMENT AGREEMENT\n\nEmployee: Aarav Sharma (EMP-1001)\nRole: VP of Engineering\nEffective Date: 15-Mar-2023\nAnnual CTC: INR 36,00,000\nLocation: Bengaluru HQ\n\nSigned & Verified by HR Operations.', uploadedBy: 'Meera Nair', status: 'Verified' },
    { employeeId: employees[2]._id, title: 'Form 16 FY 2025-26', category: 'Tax Form', fileName: 'rohan_kulkarni_form16.txt', fileSize: '36 KB', mimeType: 'text/plain', fileContent: 'FORM 16 — CERTIFICATE UNDER SECTION 203 OF INCOME TAX ACT\nEmployee: Rohan Kulkarni (EMP-1003)\nPAN: CDEPK9012M\nAssessment Year: 2026-27\nGross Salary: INR 14,40,000\nTax Deducted at Source (TDS): INR 1,44,000\nStatus: Verified & Filed.', uploadedBy: 'Rohan Kulkarni', status: 'Verified' },
    { employeeId: employees[7]._id, title: 'PAN & Aadhaar Verification Pack', category: 'ID Proof', fileName: 'siddharth_rao_kyc.txt', fileSize: '28 KB', mimeType: 'text/plain', fileContent: 'KYC IDENTITY VERIFICATION RECORD\nEmployee: Siddharth Rao (EMP-1008)\nPAN: HIJPR4321S\nAadhaar: XXXX-XXXX-8421\nVerification Status: Pending HR Sign-off.', uploadedBy: 'Meera Nair', status: 'Pending' },
    { employeeId: null, title: 'Employee Handbook & Leave Policy 2026', category: 'Policy', fileName: 'nexushr_policy_2026.txt', fileSize: '84 KB', mimeType: 'text/plain', fileContent: 'NEXUSHR EMPLOYEE HANDBOOK & LEAVE POLICY 2026\n\n1. Annual Leave Entitlement: 18 working days/year\n2. Sick Leave Entitlement: 10 working days/year\n3. Casual Leave Entitlement: 8 working days/year\n4. Selfie Attendance Check-In: Required on login for hybrid/remote shifts.\n5. Payroll Disbursement Date: Last working day of every month.', uploadedBy: 'Meera Nair', status: 'Verified' },
    { employeeId: employees[4]._id, title: 'Signed Offer Letter — Kabir Menon', category: 'Offer Letter', fileName: 'kabir_menon_offer.txt', fileSize: '31 KB', mimeType: 'text/plain', fileContent: 'OFFER OF EMPLOYMENT\n\nDear Kabir Menon,\nWe are delighted to offer you the position of Senior Software Engineer (EMP-1005) at NexusHR Technologies.\nAnnual CTC: INR 19,20,000\nJoining Date: 02-Sep-2024\nWork Mode: Remote - Kochi.', uploadedBy: 'Meera Nair', status: 'Verified' },
    { employeeId: employees[3]._id, title: 'Signed Offer Letter — Ananya Verma', category: 'Offer Letter', fileName: 'ananya_verma_offer.txt', fileSize: '30 KB', mimeType: 'text/plain', fileContent: 'OFFER OF EMPLOYMENT\n\nDear Ananya Verma,\nPosition: Lead Product Designer (EMP-1004)\nAnnual CTC: INR 21,60,000\nLocation: Bengaluru HQ.', uploadedBy: 'Meera Nair', status: 'Verified' },
    { employeeId: null, title: 'POSH & Workplace Ethics Policy', category: 'Policy', fileName: 'posh_ethics_policy.txt', fileSize: '52 KB', mimeType: 'text/plain', fileContent: 'NEXUSHR WORKPLACE ETHICS & ZERO-TOLERANCE POLICY\n\nAll employees, contractors, and leadership commit to an inclusive, respectful, and safe workplace environment.', uploadedBy: 'Meera Nair', status: 'Verified' },
    { employeeId: employees[4]._id, title: 'November 2026 Payslip Archive', category: 'Payslip Archive', fileName: 'kabir_nov_2026_payslip.txt', fileSize: '19 KB', mimeType: 'text/plain', fileContent: 'PAYSLIP ARCHIVE COPY — NOVEMBER 2026\nPayslip #: PS-202611-EMP-1005\nEmployee: Kabir Menon\nGross: INR 1,60,000 | Net Paid: INR 1,35,160.', uploadedBy: 'Rohan Kulkarni', status: 'Verified' },
  ]);

  // 15. Notifications & Company Announcements
  await Notification.insertMany([
    { title: 'Q4 All-Hands Townhall & Year-End Celebration', message: 'Join us on Dec 18 at 4:00 PM IST for our annual townhall, performance awards, and Q1 roadmap reveal.', type: 'Announcement', recipientRole: 'All', isRead: false },
    { title: 'Updated Hybrid Work & Selfie Check-In Policy', message: 'All employees clocking in remotely or on-site should verify login with a quick selfie check-in and submit daily work updates by 6:30 PM.', type: 'Announcement', recipientRole: 'All', isRead: false },
    { title: 'Year-End Holiday Calendar 2026-27 Published', message: 'Office will remain closed on Dec 25 (Christmas) and Jan 1 (New Year). Optional floating holidays are open in the Leaves module.', type: 'Announcement', recipientRole: 'All', isRead: false },
    { title: 'December 2026 Payroll Ready for Final Disbursement', message: '12 employee payslips are processed and awaiting final bank transfer confirmation.', type: 'Payroll', recipientRole: 'HR Admin', isRead: false },
    { title: '3 Leave Requests Pending Approval', message: 'Kabir Menon, Vikram Patel, and Aditya Bhat have pending leave applications awaiting HR Admin action.', type: 'Leave', recipientRole: 'HR Admin', isRead: false },
    { title: 'KYC Document Verification Pending', message: 'Siddharth Rao uploaded PAN & Aadhaar verification pack for onboarding review.', type: 'Action Required', recipientRole: 'HR Admin', employeeId: employees[7]._id, isRead: false },
    { title: 'November 2026 Payslips Dispatched', message: 'All 12 payslips for November 2026 have been marked Paid and emailed.', type: 'Info', recipientRole: 'All', isRead: true },
  ]);

  // 16. Work Updates (6 entries)
  await WorkUpdate.insertMany([
    { employeeId: employees[4]._id, date: today, title: 'REST API RBAC & Socket.IO Sync', tasksCompleted: 'Implemented role-based permissions middleware, live Socket.IO event emitters, and unit checks.', blockers: 'None', hoursSpent: 7.5, progressPercent: 95, status: 'Submitted' },
    { employeeId: employees[3]._id, date: today, title: 'Employee Self-Service Portal UI', tasksCompleted: 'Designed unified typography tokens, animated KPI cards, and selfie login preview widget.', blockers: 'Awaiting final icon set approval', hoursSpent: 8, progressPercent: 100, status: 'Reviewed', reviewedBy: 'Aarav Sharma' },
    { employeeId: employees[8]._id, date: today, title: 'Enterprise Customer Onboarding Queue', tasksCompleted: 'Resolved 14 high-priority onboarding tickets and hosted 2 live walkthrough sessions.', blockers: 'None', hoursSpent: 8, progressPercent: 100, status: 'Submitted' },
    { employeeId: employees[9]._id, date: today, title: 'Automated Regression Suite for Payroll', tasksCompleted: 'Added 28 integration test assertions for overtime & unpaid leave deduction formulas.', blockers: 'Staging DB snapshot refresh needed', hoursSpent: 7, progressPercent: 85, status: 'In Progress' },
    { employeeId: employees[6]._id, date: yesterday, title: 'Enterprise Account Renewals', tasksCompleted: 'Completed 4 Q4 renewal calls and shared updated SLA proposals.', blockers: 'None', hoursSpent: 8.5, progressPercent: 100, status: 'Reviewed', reviewedBy: 'Meera Nair' },
    { employeeId: employees[11]._id, date: yesterday, title: 'React Component Accessibility Audit', tasksCompleted: 'Added keyboard focus states and aria-labels across modals and table controls.', blockers: 'None', hoursSpent: 6.5, progressPercent: 100, status: 'Reviewed', reviewedBy: 'Aarav Sharma' },
  ]);

  // 17. Audit Logs (8 entries)
  await AuditLog.insertMany([
    { actorName: 'Rohan Kulkarni', actorRole: 'HR Admin', action: 'RUN_PAYROLL', collectionName: 'payrolls', documentId: String(payrolls[3]._id), summary: 'Generated December 2026 payroll run for 12 active employees', ipAddress: '10.0.14.22' },
    { actorName: 'Aarav Sharma', actorRole: 'Super Admin', action: 'APPROVE', collectionName: 'leaves', documentId: 'LV-1001', summary: 'Approved 3 days Annual Leave for Priya Deshmukh', ipAddress: '10.0.14.10' },
    { actorName: 'Meera Nair', actorRole: 'HR Admin', action: 'CREATE', collectionName: 'employees', documentId: String(employees[11]._id), summary: 'Onboarded new intern Raghav Jain (EMP-1012)', ipAddress: '10.0.14.15' },
    { actorName: 'Rohan Kulkarni', actorRole: 'HR Admin', action: 'UPDATE', collectionName: 'reimbursements', documentId: 'RMB-201', summary: 'Approved travel reimbursement of ₹14,800 for Vikram Patel', ipAddress: '10.0.14.22' },
    { actorName: 'Meera Nair', actorRole: 'HR Admin', action: 'CREATE', collectionName: 'notifications', documentId: 'ANN-01', summary: 'Broadcasted Q4 All-Hands Townhall announcement to all employees', ipAddress: '10.0.14.15' },
    { actorName: 'Kabir Menon', actorRole: 'Employee', action: 'CREATE', collectionName: 'workUpdates', documentId: 'WU-01', summary: 'Submitted daily work update "REST API RBAC & Socket.IO Sync"', ipAddress: '10.0.14.44' },
    { actorName: 'Kabir Menon', actorRole: 'Employee', action: 'LOGIN', collectionName: 'users', documentId: 'USR-05', summary: 'Employee signed in with selfie verification', ipAddress: '10.0.14.44' },
    { actorName: 'Aarav Sharma', actorRole: 'Super Admin', action: 'LOGIN', collectionName: 'users', documentId: 'USR-01', summary: 'Super Admin signed into HR & Payroll Portal', ipAddress: '127.0.0.1' },
  ]);

  // 18. Email Logs (6 entries)
  await EmailLog.insertMany([
    { to: [superAdminEmail, hrAdminEmail], subject: '[Leave Request] Kabir Menon applied for Sick Leave (2d)', category: 'Leave Request', text: 'Kabir Menon requested Sick Leave from 07/12/2026 to 08/12/2026 (2 days).', deliveryMode: 'SMTP', status: 'Sent' },
    { to: ['priya.deshmukh@nexushr.io'], subject: '[Leave Approved] Your Annual Leave Request has been Approved', category: 'Leave Decision', text: 'Your Annual leave request (3 days) has been Approved by Aarav Sharma.', deliveryMode: 'SMTP', status: 'Sent' },
    { to: ['kabir.menon@nexushr.io'], subject: '[Salary Paid] November 2026 Salary ₹1,35,160 — Payslip #PS-202611-EMP-1005', category: 'Salary Credited', text: 'You got your salary update for November 2026. Net Salary: ₹1,35,160. Payslip #PS-202611-EMP-1005.', deliveryMode: 'SMTP', status: 'Sent' },
    { to: ['ananya.verma@nexushr.io', 'kabir.menon@nexushr.io', 'nandini.iyer@nexushr.io'], subject: '[Announcement] Q4 All-Hands Townhall & Year-End Celebration', category: 'Announcement', text: 'Join us on Dec 18 at 4:00 PM IST for our annual townhall and awards.', deliveryMode: 'SMTP', status: 'Sent' },
    { to: [hrAdminEmail], subject: '[Work Update] Kabir Menon: REST API RBAC & Socket.IO Sync', category: 'Work Update', text: 'Tasks: Implemented role-based permissions middleware and live Socket.IO event emitters.', deliveryMode: 'SMTP', status: 'Sent' },
    { to: ['kabir.menon@nexushr.io'], subject: '[NexusHR] Your Employee Registration OTP: 482910', category: 'OTP', text: 'Your One-Time Password (OTP) is 482910.', deliveryMode: 'SMTP', status: 'Sent' },
  ]);

  const db = mongoose.connection.db;
  const cols = await db.listCollections().toArray();
  console.log('\nSeeded hr_payroll_db successfully!');
  console.log(`Total collections in MongoDB (${cols.length}):`, cols.map((c) => c.name).sort().join(', '));
}

async function ensureDefaultHolidays() {
  const count = await Holiday.countDocuments();
  if (count > 0) return;

  await Holiday.insertMany([
    { name: 'New Year Day', date: new Date('2026-01-01T00:00:00.000Z'), type: 'National', location: 'All Locations', description: 'Annual New Year public holiday', status: 'Active' },
    { name: 'Republic Day', date: new Date('2026-01-26T00:00:00.000Z'), type: 'National', location: 'All Locations', description: 'National Republic Day of India', status: 'Active' },
    { name: 'Holi Festival', date: new Date('2026-03-04T00:00:00.000Z'), type: 'National', location: 'All Locations', description: 'Festival of Colors', status: 'Active' },
    { name: 'Good Friday', date: new Date('2026-04-03T00:00:00.000Z'), type: 'Regional', location: 'All Locations', description: 'Observed public holiday', status: 'Active' },
    { name: 'Independence Day', date: new Date('2026-08-15T00:00:00.000Z'), type: 'National', location: 'All Locations', description: 'Indian Independence Day', status: 'Active' },
    { name: 'Gandhi Jayanti', date: new Date('2026-10-02T00:00:00.000Z'), type: 'National', location: 'All Locations', description: 'Birth anniversary of Mahatma Gandhi', status: 'Active' },
    { name: 'Dussehra', date: new Date('2026-10-20T00:00:00.000Z'), type: 'Regional', location: 'All Locations', description: 'Vijayadashami festive holiday', status: 'Active' },
    { name: 'Diwali (Deepavali)', date: new Date('2026-11-08T00:00:00.000Z'), type: 'National', location: 'All Locations', description: 'Festival of Lights', status: 'Active' },
    { name: 'Company Founder Day', date: new Date('2026-12-11T00:00:00.000Z'), type: 'Company', location: 'All Locations', description: 'Annual HRM Technologies celebration & paid holiday', status: 'Active' },
    { name: 'Christmas Day', date: new Date('2026-12-25T00:00:00.000Z'), type: 'National', location: 'All Locations', description: 'Christmas public holiday', status: 'Active' },
    { name: 'Year-End Optional Day', date: new Date('2026-12-31T00:00:00.000Z'), type: 'Optional', location: 'All Locations', description: 'Optional floating year-end holiday', status: 'Active' },
  ]);
  console.log('Seeded default 2026 company & national holidays');
}

async function ensureDefaultEnvAccounts() {
  const defaults = [
    {
      role: 'Super Admin',
      name: process.env.SUPER_ADMIN_NAME || 'Aarav Sharma',
      email: (process.env.SUPER_ADMIN_EMAIL || '').toLowerCase().trim(),
      password: process.env.SUPER_ADMIN_PASSWORD || 'Admin@123',
      phone: process.env.SUPER_ADMIN_PHONE || '',
    },
    {
      role: 'HR Admin',
      name: process.env.HR_ADMIN_NAME || 'Meera Nair',
      email: (process.env.HR_ADMIN_EMAIL || '').toLowerCase().trim(),
      password: process.env.HR_ADMIN_PASSWORD || 'Admin@123',
      phone: process.env.HR_ADMIN_PHONE || '',
    },
  ];

  for (const acc of defaults) {
    if (!acc.email) continue;
    const exists = await User.findOne({ email: acc.email });
    if (!exists) {
      const passwordHash = await bcrypt.hash(acc.password, 10);
      await User.create({
        name: acc.name,
        email: acc.email,
        phone: acc.phone,
        passwordHash,
        role: acc.role,
        isEmailVerified: true,
        status: 'Active',
      });
      console.log(`Provisioned .env ${acc.role} account: ${acc.email}`);
    }
  }
}

if (require.main === module) {
  seedDatabase({ clearExisting: true })
    .then(async () => {
      await mongoose.disconnect();
      process.exit(0);
    })
    .catch((err) => {
      console.error('Seed error:', err);
      process.exit(1);
    });
}

module.exports = { seedDatabase, ensureCollections, ensureDefaultEnvAccounts, ensureDefaultHolidays };
