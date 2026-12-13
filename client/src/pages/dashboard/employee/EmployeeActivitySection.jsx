import { Link } from 'react-router-dom';
import StatusBadge from '../../../components/StatusBadge';
import { formatCurrency } from '../../../utils/formatters';

export default function EmployeeActivitySection({ workUpdates = [], myPayslips = [] }) {
  return (
    <div className="grid-2">
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">My Recent Work Updates</h3>
          <Link to="/work-updates" className="btn btn-sm btn-secondary">
            Manage
          </Link>
        </div>
        <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {workUpdates.length === 0 ? (
            <p style={{ color: 'var(--text-muted)' }}>No work updates posted yet.</p>
          ) : (
            workUpdates.map((w) => (
              <div
                key={w._id}
                className="hover-block"
                style={{
                  padding: '10px 12px',
                  borderRadius: 10,
                  background: 'var(--bg-subtle)',
                  border: '1px solid var(--border)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                  <strong style={{ fontSize: 'var(--fs-sm)' }}>{w.title}</strong>
                  <StatusBadge value={w.status} />
                </div>
                <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-muted)', marginTop: 4 }}>
                  {w.tasksCompleted} • {w.hoursSpent}h ({w.progressPercent}%)
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h3 className="card-title">My Payslips</h3>
          <Link to="/payslips" className="btn btn-sm btn-secondary">
            All Payslips
          </Link>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Period</th>
                <th>Gross</th>
                <th>Net Pay</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {myPayslips.map((s) => (
                <tr key={s._id}>
                  <td style={{ fontWeight: 600 }}>{s.payrollId?.periodLabel || `${s.month}/${s.year}`}</td>
                  <td>{formatCurrency(s.grossSalary)}</td>
                  <td style={{ fontWeight: 700, color: 'var(--success)' }}>{formatCurrency(s.netSalary)}</td>
                  <td>
                    <StatusBadge value={s.paymentStatus} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
