import axiosClient from './axiosClient';

export const createCollectionApi = (collection) => ({
  list: (params) => axiosClient.get(`/${collection}`, { params }).then((r) => r.data),
  get: (id) => axiosClient.get(`/${collection}/${id}`).then((r) => r.data),
  create: (data) => axiosClient.post(`/${collection}`, data).then((r) => r.data),
  update: (id, data) => axiosClient.put(`/${collection}/${id}`, data).then((r) => r.data),
  remove: (id) => axiosClient.delete(`/${collection}/${id}`).then((r) => r.data),
});

export const hrApi = {
  getHealth: () => axiosClient.get('/health').then((r) => r.data),
  getDashboard: () => axiosClient.get('/dashboard').then((r) => r.data),
  getRbacMatrix: () => axiosClient.get('/rbac/matrix').then((r) => r.data),

  login: (credentials) => axiosClient.post('/auth/login', credentials).then((r) => r.data),
  logout: () => axiosClient.post('/auth/logout').then((r) => r.data),
  sendOtp: (payload) => axiosClient.post('/auth/send-otp', payload).then((r) => r.data),
  verifyOtp: (payload) => axiosClient.post('/auth/verify-otp', payload).then((r) => r.data),
  forgotPassword: (payload) => axiosClient.post('/auth/forgot-password', payload).then((r) => r.data),
  resetPassword: (payload) => axiosClient.post('/auth/reset-password', payload).then((r) => r.data),
  getMe: () => axiosClient.get('/auth/me').then((r) => r.data),
  updateProfile: (payload) => axiosClient.put('/auth/profile', payload).then((r) => r.data),
  getDemoUsers: () => axiosClient.get('/auth/demo-users').then((r) => r.data),

  generatePayroll: (payload) => axiosClient.post('/payrolls/generate', payload).then((r) => r.data),
  markPayrollPaid: (id, payload) => axiosClient.post(`/payrolls/${id}/mark-paid`, payload).then((r) => r.data),
  generateSinglePayslip: (payload) => axiosClient.post('/payslips/generate-single', payload).then((r) => r.data),
  sendPayslipMail: (id) => axiosClient.post(`/payslips/${id}/send-mail`).then((r) => r.data),

  clockIn: (payload) => axiosClient.post('/attendance/clock-in', payload).then((r) => r.data),
  startBreak: (payload) => axiosClient.post('/attendance/break-start', payload).then((r) => r.data),
  endBreak: (payload) => axiosClient.post('/attendance/break-end', payload).then((r) => r.data),
  clockOut: (payload) => axiosClient.post('/attendance/clock-out', payload).then((r) => r.data),

  approveLeave: (id) => axiosClient.patch(`/leaves/${id}/approve`).then((r) => r.data),
  rejectLeave: (id) => axiosClient.patch(`/leaves/${id}/reject`).then((r) => r.data),

  approveReimbursement: (id) => axiosClient.patch(`/reimbursements/${id}/approve`).then((r) => r.data),
  rejectReimbursement: (id) => axiosClient.patch(`/reimbursements/${id}/reject`).then((r) => r.data),
  payReimbursement: (id) => axiosClient.patch(`/reimbursements/${id}/pay`).then((r) => r.data),

  markAllNotificationsRead: () => axiosClient.patch('/notifications/mark-all-read').then((r) => r.data),
  reviewWorkUpdate: (id) => axiosClient.patch(`/workUpdates/${id}/review`).then((r) => r.data),

  users: createCollectionApi('users'),
  employees: createCollectionApi('employees'),
  departments: createCollectionApi('departments'),
  designations: createCollectionApi('designations'),
  attendance: createCollectionApi('attendance'),
  leaves: createCollectionApi('leaves'),
  shifts: createCollectionApi('shifts'),
  salaryStructures: createCollectionApi('salaryStructures'),
  payrolls: createCollectionApi('payrolls'),
  payslips: createCollectionApi('payslips'),
  candidates: createCollectionApi('candidates'),
  performanceReviews: createCollectionApi('performanceReviews'),
  reimbursements: createCollectionApi('reimbursements'),
  documents: createCollectionApi('documents'),
  notifications: createCollectionApi('notifications'),
  auditLogs: createCollectionApi('auditLogs'),
  workUpdates: createCollectionApi('workUpdates'),
  emailLogs: createCollectionApi('emailLogs'),
  holidays: createCollectionApi('holidays'),
};
