import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Lock } from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { RealtimeProvider } from './context/RealtimeContext';
import Layout from './components/Layout';
import LoginPage from './pages/auth/LoginPage';
import DashboardPage from './pages/dashboard/DashboardPage';
import EmployeesPage from './pages/employees/EmployeesPage';
import DepartmentsPage from './pages/departments/DepartmentsPage';
import DesignationsPage from './pages/designations/DesignationsPage';
import UsersPage from './pages/users/UsersPage';
import RbacMatrixPage from './pages/rbac/RbacMatrixPage';
import AttendancePage from './pages/attendance/AttendancePage';
import LeavesPage from './pages/leaves/LeavesPage';
import ShiftsPage from './pages/shifts/ShiftsPage';
import SalaryStructuresPage from './pages/salary-structures/SalaryStructuresPage';
import PayrollsPage from './pages/payrolls/PayrollsPage';
import PayslipsPage from './pages/payslips/PayslipsPage';
import CandidatesPage from './pages/candidates/CandidatesPage';
import PerformanceReviewsPage from './pages/performance-reviews/PerformanceReviewsPage';
import ReimbursementsPage from './pages/reimbursements/ReimbursementsPage';
import DocumentsPage from './pages/documents/DocumentsPage';
import NotificationsPage from './pages/notifications/NotificationsPage';
import AuditLogsPage from './pages/audit-logs/AuditLogsPage';
import WorkUpdatesPage from './pages/work-updates/WorkUpdatesPage';
import MailLogsPage from './pages/mail-center/MailLogsPage';
import ProfileSettingsPage from './pages/settings/ProfileSettingsPage';
import CalendarPage from './pages/calendar/CalendarPage';
import HolidaysPage from './pages/holidays/HolidaysPage';

function ProtectedRoutes() {
  const { user, initializing } = useAuth();
  if (initializing) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div className="card card-body">Verifying JWT session & RBAC permissions...</div>
      </div>
    );
  }
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  return <Layout />;
}

function RequirePermission({ resource, action = 'read', children }) {
  const { can, user } = useAuth();
  if (!can(resource, action)) {
    return (
      <div className="card card-body" style={{ textAlign: 'center', padding: 48 }}>
        <Lock size={32} color="var(--danger)" style={{ marginBottom: 12 }} />
        <h2 style={{ fontSize: 20, marginBottom: 8 }}>403 — Access Restricted</h2>
        <p style={{ color: 'var(--text-muted)', fontSize: 'var(--fs-sm)' }}>
          Your current role (<strong>{user?.role}</strong>) does not have <code>{action}</code> permission on{' '}
          <code>{resource}</code>.
        </p>
      </div>
    );
  }
  return children;
}

export default function App() {
  return (
    <AuthProvider>
      <RealtimeProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route element={<ProtectedRoutes />}>
              <Route path="/" element={<RequirePermission resource="dashboard"><DashboardPage /></RequirePermission>} />
              <Route path="/work-updates" element={<RequirePermission resource="workUpdates"><WorkUpdatesPage /></RequirePermission>} />
              <Route path="/employees" element={<RequirePermission resource="employees"><EmployeesPage /></RequirePermission>} />
              <Route path="/departments" element={<RequirePermission resource="departments"><DepartmentsPage /></RequirePermission>} />
              <Route path="/designations" element={<RequirePermission resource="designations"><DesignationsPage /></RequirePermission>} />
              <Route path="/users" element={<RequirePermission resource="users"><UsersPage /></RequirePermission>} />
              <Route path="/rbac" element={<RequirePermission resource="rbac"><RbacMatrixPage /></RequirePermission>} />
              <Route path="/attendance" element={<RequirePermission resource="attendance"><AttendancePage /></RequirePermission>} />
              <Route path="/leaves" element={<RequirePermission resource="leaves"><LeavesPage /></RequirePermission>} />
              <Route path="/calendar" element={<RequirePermission resource="attendance"><CalendarPage /></RequirePermission>} />
              <Route path="/holidays" element={<RequirePermission resource="holidays"><HolidaysPage /></RequirePermission>} />
              <Route path="/shifts" element={<RequirePermission resource="shifts"><ShiftsPage /></RequirePermission>} />
              <Route path="/salary-structures" element={<RequirePermission resource="salaryStructures"><SalaryStructuresPage /></RequirePermission>} />
              <Route path="/payrolls" element={<RequirePermission resource="payrolls"><PayrollsPage /></RequirePermission>} />
              <Route path="/payslips" element={<RequirePermission resource="payslips"><PayslipsPage /></RequirePermission>} />
              <Route path="/candidates" element={<RequirePermission resource="candidates"><CandidatesPage /></RequirePermission>} />
              <Route path="/performance-reviews" element={<RequirePermission resource="performanceReviews"><PerformanceReviewsPage /></RequirePermission>} />
              <Route path="/reimbursements" element={<RequirePermission resource="reimbursements"><ReimbursementsPage /></RequirePermission>} />
              <Route path="/documents" element={<RequirePermission resource="documents"><DocumentsPage /></RequirePermission>} />
              <Route path="/notifications" element={<RequirePermission resource="notifications"><NotificationsPage /></RequirePermission>} />
              <Route path="/mail-center" element={<RequirePermission resource="emailLogs"><MailLogsPage /></RequirePermission>} />
              <Route path="/settings" element={<RequirePermission resource="profile"><ProfileSettingsPage /></RequirePermission>} />
              <Route path="/audit-logs" element={<RequirePermission resource="auditLogs"><AuditLogsPage /></RequirePermission>} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </RealtimeProvider>
    </AuthProvider>
  );
}
