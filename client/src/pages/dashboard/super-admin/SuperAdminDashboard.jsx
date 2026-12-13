import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Users, Wallet, ShieldCheck, UserCog } from 'lucide-react';
import PageHeader from '../../../components/PageHeader';
import AttendanceLeaveCalendar from '../../../components/AttendanceLeaveCalendar';
import SuperAdminKpis from './SuperAdminKpis';
import SelfiesAndAnnouncementsGrid from '../shared/SelfiesAndAnnouncementsGrid';
import PayrollChartsSection from '../shared/PayrollChartsSection';
import PendingApprovalsSection from '../shared/PendingApprovalsSection';

export default function SuperAdminDashboard({
  can,
  data,
  onQuickLeave,
  onQuickReimbursement,
}) {
  const [calEmpId, setCalEmpId] = useState('');
  const {
    kpis,
    payrollTrend = [],
    departmentBreakdown = [],
    pendingLeaves = [],
    pendingReimbursements = [],
    announcements = [],
    workUpdates = [],
    recentSelfies = [],
    recentAuditLogs = [],
    calendarAttendance = [],
    calendarLeaves = [],
    calendarHolidays = [],
    calendarEmployees = [],
  } = data;

  return (
    <div>
      <PageHeader
        title="Super Admin Executive Dashboard"
        subtitle="Complete governance across users, RBAC, selfie attendance, payroll runs, approvals, and audit trails."
        actions={
          <>
            {can('users', 'read') && (
              <Link to="/users" className="btn btn-secondary">
                <UserCog size={15} /> Users &amp; Roles
              </Link>
            )}
            {can('auditLogs', 'read') && (
              <Link to="/audit-logs" className="btn btn-secondary">
                <ShieldCheck size={15} /> Audit Trail
              </Link>
            )}
            {can('employees', 'read') && (
              <Link to="/employees" className="btn btn-secondary">
                <Users size={15} /> Directory
              </Link>
            )}
            {can('payrolls', 'generate') && (
              <Link to="/payrolls" className="btn btn-primary">
                <Wallet size={15} /> Run Payroll
              </Link>
            )}
          </>
        }
      />

      <SuperAdminKpis kpis={kpis} />

      <AttendanceLeaveCalendar
        attendance={calendarAttendance}
        leaves={calendarLeaves}
        holidays={calendarHolidays}
        employees={calendarEmployees}
        selectedEmployeeId={calEmpId}
        onSelectEmployee={setCalEmpId}
        title="Organization Work, Leave & Holiday Calendar"
      />

      <SelfiesAndAnnouncementsGrid recentSelfies={recentSelfies} announcements={announcements} />

      <PayrollChartsSection payrollTrend={payrollTrend} departmentBreakdown={departmentBreakdown} />

      <PendingApprovalsSection
        can={can}
        pendingLeaves={pendingLeaves}
        workUpdates={workUpdates}
        recentAuditLogs={recentAuditLogs}
        pendingReimbursements={pendingReimbursements}
        onQuickLeave={onQuickLeave}
        onQuickReimbursement={onQuickReimbursement}
      />
    </div>
  );
}
