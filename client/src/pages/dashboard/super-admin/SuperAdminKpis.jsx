import { Users, Wallet, CalendarOff, UserPlus } from 'lucide-react';
import StatCard from '../../../components/StatCard';
import { formatCurrency } from '../../../utils/formatters';

export default function SuperAdminKpis({ kpis }) {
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
        label="Latest Net Payroll"
        value={formatCurrency(kpis.monthlyPayrollNet)}
        hint={`Gross: ${formatCurrency(kpis.monthlyPayrollGross)}`}
        icon={Wallet}
        tone="success"
      />
      <StatCard
        index={2}
        label="Pending Approvals"
        value={kpis.pendingLeavesCount + kpis.pendingReimbursementsCount}
        hint={`${kpis.pendingLeavesCount} leaves • ${kpis.pendingReimbursementsCount} claims`}
        icon={CalendarOff}
        tone="warning"
      />
      <StatCard
        index={3}
        label="Hiring & Work Updates"
        value={`${kpis.openCandidatesCount} / ${kpis.workUpdatesCount}`}
        hint="Open candidates / recent work logs"
        icon={UserPlus}
        tone="info"
      />
    </div>
  );
}
