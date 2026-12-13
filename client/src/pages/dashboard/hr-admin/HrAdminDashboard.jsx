import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Users, CalendarOff, UserPlus, Wallet } from 'lucide-react';
import PageHeader from '../../../components/PageHeader';
import SelfieCheckInWidget from '../../../components/SelfieCheckInWidget';
import AttendanceLeaveCalendar from '../../../components/AttendanceLeaveCalendar';
import HrAdminKpis from './HrAdminKpis';
import SelfiesAndAnnouncementsGrid from '../shared/SelfiesAndAnnouncementsGrid';
import PayrollChartsSection from '../shared/PayrollChartsSection';
import PendingApprovalsSection from '../shared/PendingApprovalsSection';

export default function HrAdminDashboard({
  user,
  can,
  data,
  onRefresh,
  onQuickLeave,
  onQuickReimbursement,
}) {
  const [calEmpId, setCalEmpId] = useState('');
  const {
    activeAttendance,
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
        title="HR Admin Operations Dashboard"
        subtitle="Real-time workforce operations, leave & claim approvals, hiring pipeline, selfie attendance, and payroll cycles."
        actions={
          <>
            {can('employees', 'read') && (
              <Link to="/employees" className="btn btn-secondary">
                <Users size={15} /> Directory
              </Link>
            )}
            {can('leaves', 'read') && (
              <Link to="/leaves" className="btn btn-secondary">
                <CalendarOff size={15} /> Leave Queue
              </Link>
            )}
            {can('candidates', 'read') && (
              <Link to="/candidates" className="btn btn-secondary">
                <UserPlus size={15} /> Recruitment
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

      <SelfieCheckInWidget activeAttendance={activeAttendance} user={user} onUpdated={onRefresh} />

      <HrAdminKpis kpis={kpis} />

      <AttendanceLeaveCalendar
        attendance={calendarAttendance}
        leaves={calendarLeaves}
        holidays={calendarHolidays}
        employees={calendarEmployees}
        selectedEmployeeId={calEmpId}
        onSelectEmployee={setCalEmpId}
        title="Team Work, Leave & Holiday Calendar"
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
