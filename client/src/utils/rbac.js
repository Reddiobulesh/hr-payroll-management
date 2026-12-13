export const FALLBACK_PERMISSIONS = {
  'Super Admin': {
    dashboard: ['read'],
    profile: ['read', 'update'],
    users: ['read', 'create', 'update', 'delete'],
    employees: ['read', 'create', 'update', 'delete'],
    departments: ['read', 'create', 'update', 'delete'],
    designations: ['read', 'create', 'update', 'delete'],
    attendance: ['read', 'create', 'update', 'delete'],
    leaves: ['read', 'create', 'update', 'delete', 'approve'],
    holidays: ['read', 'create', 'update', 'delete'],
    shifts: ['read', 'create', 'update', 'delete'],
    salaryStructures: ['read', 'create', 'update', 'delete'],
    payrolls: ['read', 'create', 'update', 'delete', 'generate', 'markPaid'],
    payslips: ['read', 'create', 'update', 'delete'],
    candidates: ['read', 'create', 'update', 'delete'],
    performanceReviews: ['read', 'create', 'update', 'delete'],
    reimbursements: ['read', 'create', 'update', 'delete', 'approve'],
    documents: ['read', 'create', 'update', 'delete'],
    notifications: ['read', 'create', 'update', 'delete'],
    workUpdates: ['read', 'create', 'update', 'delete', 'approve'],
    emailLogs: ['read', 'create', 'delete'],
    auditLogs: ['read', 'delete'],
    rbac: ['read'],
  },
  'HR Admin': {
    dashboard: ['read'],
    profile: ['read', 'update'],
    employees: ['read', 'create', 'update', 'delete'],
    departments: ['read', 'create', 'update', 'delete'],
    designations: ['read', 'create', 'update', 'delete'],
    attendance: ['read', 'create', 'update', 'delete'],
    leaves: ['read', 'create', 'update', 'delete', 'approve'],
    holidays: ['read', 'create', 'update', 'delete'],
    shifts: ['read', 'create', 'update', 'delete'],
    salaryStructures: ['read', 'create', 'update', 'delete'],
    payrolls: ['read', 'create', 'update', 'delete', 'generate', 'markPaid'],
    payslips: ['read', 'create', 'update', 'delete'],
    candidates: ['read', 'create', 'update', 'delete'],
    performanceReviews: ['read', 'create', 'update', 'delete'],
    reimbursements: ['read', 'create', 'update', 'delete', 'approve'],
    documents: ['read', 'create', 'update', 'delete'],
    notifications: ['read', 'create', 'update', 'delete'],
    workUpdates: ['read', 'create', 'update', 'delete', 'approve'],
    emailLogs: ['read', 'delete'],
  },
  Employee: {
    dashboard: ['read'],
    profile: ['read', 'update'],
    attendance: ['read:self', 'create:self', 'update:self'],
    leaves: ['read:self', 'create:self'],
    holidays: ['read'],
    payslips: ['read:self'],
    performanceReviews: ['read:self', 'update:self'],
    reimbursements: ['read:self', 'create:self'],
    documents: ['read:self'],
    notifications: ['read', 'update'],
    workUpdates: ['read:self', 'create:self', 'update:self'],
    emailLogs: ['read:self'],
  },
};

export function canPerform(permissions, role, resource, action = 'read') {
  const map = permissions && Object.keys(permissions).length ? permissions : FALLBACK_PERMISSIONS[role] || {};
  const list = map[resource] || [];
  return list.includes(action) || list.includes(`${action}:self`);
}

export function isSelfOnly(permissions, role, resource, action = 'read') {
  const map = permissions && Object.keys(permissions).length ? permissions : FALLBACK_PERMISSIONS[role] || {};
  const list = map[resource] || [];
  return !list.includes(action) && list.includes(`${action}:self`);
}
