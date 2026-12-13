const mongoose = require('mongoose');

const employeeSchema = new mongoose.Schema(
  {
    employeeCode: { type: String, required: true, unique: true, uppercase: true, trim: true },
    firstName: { type: String, required: true, trim: true },
    lastName: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, default: '' },
    departmentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Department', required: true },
    designationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Designation', required: true },
    shiftId: { type: mongoose.Schema.Types.ObjectId, ref: 'Shift', default: null },
    salaryStructureId: { type: mongoose.Schema.Types.ObjectId, ref: 'SalaryStructure', default: null },
    ctc: { type: Number, required: true, default: 600000 },
    joinDate: { type: Date, default: Date.now },
    employmentType: {
      type: String,
      enum: ['Full-Time', 'Part-Time', 'Contract', 'Intern'],
      default: 'Full-Time',
    },
    workLocation: { type: String, default: 'Bengaluru HQ' },
    bankName: { type: String, default: 'HDFC Bank' },
    bankAccountLast4: { type: String, default: '4821' },
    panNumber: { type: String, default: '' },
    avatarUrl: { type: String, default: '' },
    bio: { type: String, default: '' },
    status: {
      type: String,
      enum: ['Active', 'On Leave', 'Probation', 'Terminated'],
      default: 'Active',
    },
  },
  { timestamps: true, collection: 'employees' }
);

module.exports = mongoose.model('Employee', employeeSchema);
