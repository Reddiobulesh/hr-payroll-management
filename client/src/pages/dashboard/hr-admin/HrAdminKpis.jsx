import { Users, Wallet, CalendarOff, UserPlus } from 'lucide-react';
import StatCard from '../../../components/StatCard';
import { formatCurrency } from '../../../utils/formatters';

export default function HrAdminKpis({ kpis }) {
  return (
    <div className="stats-grid">
      <StatCard
        index={0}
        label="Active Workforce"
        value={kpis.activeEmployees}
        hint={`${kpis.totalEmployees} total across ${kpis.totalDepartments} departments`}
        icon={Users}
        tone="primary"
      />
      <StatCard
        index={1}
        label="Pending Approvals"
        value={kpis.pendingLeavesCount + kpis.pendingReimbursementsCount}
        hint={`${kpis.pendingLeavesCount} leaves • ${kpis.pendingReimbursementsCount} claims`}
        icon={CalendarOff}
        tone="warning"
      />
      <StatCard
        index={2}
        label="Monthly Net Payroll"
        value={formatCurrency(kpis.monthlyPayrollNet)}
        hint={`Gross: ${formatCurrency(kpis.monthlyPayrollGross)}`}
        icon={Wallet}
        tone="success"
      />
      <StatCard
        index={3}
        label="Recruitment Pipeline"
        value={kpis.openCandidatesCount}
        hint={`${kpis.workUpdatesCount} team work logs submitted`}
        icon={UserPlus}
        tone="info"
      />
    </div>
  );
}
