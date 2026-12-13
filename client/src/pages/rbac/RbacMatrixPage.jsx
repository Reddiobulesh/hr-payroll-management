import { useEffect, useState } from 'react';
import { Shield, CheckCircle2, Lock } from 'lucide-react';
import { hrApi } from '../../api/hrApi';
import { useAuth } from '../../context/AuthContext';
import PageHeader from '../../components/PageHeader';

const DEMO_ACCOUNTS = [
  { email: 'aarav.sharma@nexushr.io', role: 'Super Admin' },
  { email: 'meera.nair@nexushr.io', role: 'HR Admin' },
  { email: 'kabir.menon@nexushr.io', role: 'Employee' },
];

export default function RbacMatrixPage() {
  const { user, switchDemoAccount } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadMatrix = async () => {
    setLoading(true);
    setError('');
    try {
      setData(await hrApi.getRbacMatrix());
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load RBAC matrix.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMatrix();
  }, [user?.role]);

  const handleRoleSwitch = async (email) => {
    await switchDemoAccount(email);
  };

  const roles = data?.roles || [];
  const matrix = data?.matrix || {};
  const resources = Array.from(new Set(roles.flatMap((r) => Object.keys(matrix[r] || {}))));

  return (
    <div>
      <PageHeader
        title="Role-Based Access Control (RBAC)"
        subtitle="Permissions matrix for Super Admin, HR Admin, and Employee across all 17 MongoDB collections."
      />

      <div className="card card-body" style={{ marginBottom: 20 }}>
        <div style={{ fontSize: 'var(--fs-sm)', fontWeight: 700, marginBottom: 10 }}>
          Active Session: <span className="badge badge-primary">{user?.name} ({user?.role})</span>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          {DEMO_ACCOUNTS.map((acc) => {
            const isCurrent = user?.role === acc.role;
            return (
              <button
                key={acc.role}
                type="button"
                className={`btn btn-sm ${isCurrent ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => handleRoleSwitch(acc.email)}
              >
                <Shield size={13} /> {acc.role}
              </button>
            );
          })}
        </div>
      </div>

      {error ? (
        <div className="card card-body" style={{ color: 'var(--danger)' }}>
          <Lock size={16} style={{ verticalAlign: 'middle', marginRight: 6 }} />
          {error}
        </div>
      ) : loading ? (
        <div className="card card-body">Loading RBAC permissions matrix...</div>
      ) : (
        <div className="card">
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Resource / Collection</th>
                  {roles.map((r) => (
                    <th key={r}>
                      {r} {r === user?.role && <span className="badge badge-success">You</span>}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {resources.map((resName) => (
                  <tr key={resName}>
                    <td>
                      <code>{resName}</code>
                    </td>
                    {roles.map((role) => {
                      const perms = matrix[role]?.[resName] || [];
                      return (
                        <td key={role}>
                          {perms.length === 0 ? (
                            <span style={{ color: 'var(--text-muted)', fontSize: 'var(--fs-xs)' }}>No Access</span>
                          ) : (
                            <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                              {perms.map((p) => (
                                <span
                                  key={p}
                                  className={`badge ${
                                    p.includes(':self') ? 'badge-warning' : 'badge-success'
                                  }`}
                                  style={{ fontSize: 11 }}
                                >
                                  <CheckCircle2 size={11} /> {p}
                                </span>
                              ))}
                            </div>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
