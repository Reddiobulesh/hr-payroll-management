import { Clock, ReceiptText, CalendarOff, ClipboardCheck } from 'lucide-react';
import StatCard from '../../../components/StatCard';
import LiveShiftTimer from '../shared/LiveShiftTimer';
import { formatCurrency } from '../../../utils/formatters';

export default function EmployeeOverviewStats({ activeAttendance, latestSlip, kpis }) {
  return (
    <div className="stats-grid">
      <StatCard
        index={0}
        label="Active Shift Timer"
        value={
          activeAttendance?.checkOut === '--' && activeAttendance?.loginTime ? (
            <LiveShiftTimer loginTime={activeAttendance.loginTime} />
          ) : (
            activeAttendance?.hoursWorked ? `${activeAttendance.hoursWorked} hrs` : 'Checked Out'
          )
        }
        hint={
          activeAttendance
            ? `Checked in at ${activeAttendance.checkIn} (${activeAttendance.status})`
            : 'No shift logged today'
        }
        icon={Clock}
        tone="success"
      />
      <StatCard
        index={1}
        label="Latest Net Payslip"
        value={latestSlip ? formatCurrency(latestSlip.netSalary) : '—'}
        hint={
          latestSlip
            ? `${latestSlip.payrollId?.periodLabel || ''} • ${latestSlip.paymentStatus}`
            : 'No payslips yet'
        }
        icon={ReceiptText}
        tone="primary"
      />
      <StatCard
        index={2}
        label="Pending Leaves"
        value={kpis.pendingLeavesCount}
        hint="Awaiting HR Admin review"
        icon={CalendarOff}
        tone="warning"
      />
      <StatCard
        index={3}
        label="Work Updates"
        value={kpis.workUpdatesCount}
        hint="Daily progress logs submitted"
        icon={ClipboardCheck}
        tone="info"
      />
    </div>
  );
}
