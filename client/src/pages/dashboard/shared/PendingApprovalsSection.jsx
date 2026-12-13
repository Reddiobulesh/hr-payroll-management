import { Link } from 'react-router-dom';
import { Check, ShieldCheck } from 'lucide-react';
import StatusBadge from '../../../components/StatusBadge';
import { formatCurrency, formatDate, employeeFullName } from '../../../utils/formatters';

export default function PendingApprovalsSection({
  can,
  pendingLeaves = [],
  workUpdates = [],
  recentAuditLogs = [],
  pendingReimbursements = [],
  onQuickLeave,
  onQuickReimbursement,
}) {
  return (
    <>
      <div className="grid-2">
        <div className="card card-interactive">
          <div className="card-header">
            <h3 className="card-title">Pending Leave Approvals</h3>
            <Link to="/leaves" className="btn btn-sm btn-secondary">
              All Leaves
            </Link>
          </div>
          <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {pendingLeaves.length === 0 ? (
              <p style={{ color: 'var(--text-muted)' }}>All leave requests are cleared.</p>
            ) : (
              pendingLeaves.map((lv) => (
                <div
                  key={lv._id}
                  className="hover-block"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: 12,
                    padding: '10px 12px',
                    borderRadius: 10,
                    background: 'var(--bg-subtle)',
                    border: '1px solid var(--border)',
                  }}
                >
                  <div>
                    <div style={{ fontSize: 'var(--fs-sm)', fontWeight: 600 }}>
                      {employeeFullName(lv.employeeId)} • {lv.leaveType} ({lv.days}d)
                    </div>
                    <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-muted)' }}>
                      {formatDate(lv.startDate)} → {formatDate(lv.endDate)} • {lv.reason}
                    </div>
                  </div>
                  {can('leaves', 'approve') && (
                    <button
                      type="button"
                      className="btn btn-sm btn-success"
                      onClick={() => onQuickLeave(lv._id, 'Approved')}
                    >
                      <Check size={13} /> Approve
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </div>

        <div className="card card-interactive">
          <div className="card-header">
            <h3 className="card-title">
              {can('auditLogs', 'read') ? 'Recent Employee Work Updates & Audit' : 'Recent Employee Work Updates'}
            </h3>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <Link to="/work-updates" className="btn btn-sm btn-secondary">
                Work Updates
              </Link>
              {can('auditLogs', 'read') && (
                <Link to="/audit-logs" className="btn btn-sm btn-secondary">
                  <ShieldCheck size={13} /> Audit
                </Link>
              )}
            </div>
          </div>
          <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {workUpdates.slice(0, 3).map((w) => (
              <div
                key={w._id}
                className="hover-block"
                style={{
                  padding: '8px 10px',
                  borderRadius: 8,
                  background: 'var(--bg-subtle)',
                  border: '1px solid var(--border)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, fontSize: 'var(--fs-sm)' }}>
                  <strong>
                    {employeeFullName(w.employeeId)} — {w.title}
                  </strong>
                  <StatusBadge value={w.status} />
                </div>
                <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-muted)', marginTop: 2 }}>
                  {w.tasksCompleted}
                </div>
              </div>
            ))}
            {can('auditLogs', 'read') && recentAuditLogs.slice(0, 3).map((log) => (
              <div
                key={log._id}
                className="hover-block"
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: 10,
                  padding: '7px 10px',
                  borderRadius: 8,
                  border: '1px solid var(--border)',
                  fontSize: 'var(--fs-xs)',
                }}
              >
                <span>
                  <strong>{log.actorName}</strong>: {log.summary}
                </span>
                <StatusBadge value={log.action} />
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Pending Expense Reimbursements</h3>
          <Link to="/reimbursements" className="btn btn-sm btn-secondary">
            Manage Claims
          </Link>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Employee</th>
                <th>Title</th>
                <th>Category</th>
                <th>Date</th>
                <th>Amount</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {pendingReimbursements.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
                    No pending reimbursement claims.
                  </td>
                </tr>
              ) : (
                pendingReimbursements.map((r) => (
                  <tr key={r._id}>
                    <td style={{ fontWeight: 600 }}>{employeeFullName(r.employeeId)}</td>
                    <td>{r.title}</td>
                    <td>{r.category}</td>
                    <td>{formatDate(r.expenseDate)}</td>
                    <td style={{ fontWeight: 600 }}>{formatCurrency(r.amount)}</td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <StatusBadge value={r.status} />
                        {can('reimbursements', 'approve') && r.status === 'Pending' && (
                          <button
                            type="button"
                            className="btn btn-sm btn-success"
                            onClick={() => onQuickReimbursement(r._id)}
                          >
                            <Check size={12} /> Approve
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
