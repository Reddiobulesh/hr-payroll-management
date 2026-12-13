const mongoose = require('mongoose');

const breakPeriodSchema = new mongoose.Schema(
  {
    startTime: { type: Date, required: true },
    endTime: { type: Date, default: null },
    durationMinutes: { type: Number, default: 0 },
  },
  { _id: false }
);

const attendanceSchema = new mongoose.Schema(
  {
    employeeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', required: true },
    date: { type: Date, required: true },
    checkIn: { type: String, default: '09:05' },
    checkOut: { type: String, default: '--' },
    loginTime: { type: Date, default: null },
    logoutTime: { type: Date, default: null },
    breaks: { type: [breakPeriodSchema], default: [] },
    isOnBreak: { type: Boolean, default: false },
    totalBreakMinutes: { type: Number, default: 0 },
    hoursWorked: { type: Number, default: 0 },
    overtimeHours: { type: Number, default: 0 },
    selfieUrl: { type: String, default: '' },
    status: {
      type: String,
      enum: ['Present', 'Absent', 'Late', 'Half Day', 'Work From Home'],
      default: 'Present',
    },
    notes: { type: String, default: '' },
  },
  { timestamps: true, collection: 'attendance' }
);

module.exports = mongoose.model('Attendance', attendanceSchema);
