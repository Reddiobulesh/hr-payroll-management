import { Link } from 'react-router-dom';
import { Megaphone } from 'lucide-react';

export default function EmployeeProfileCard({ user, myProfile, activeAttendance, announcements = [] }) {
  const avatarSrc = user?.lastLoginSelfie || myProfile?.avatarUrl || activeAttendance?.selfieUrl;

  return (
    <div className="grid-2">
      {/* My Profile & Selfie Verification Card */}
      <div className="card card-interactive">
        <div className="card-header">
          <div>
            <h3 className="card-title">My Profile & Login Selfie</h3>
            <p className="card-subtitle">Verified employee identity & shift assignment</p>
          </div>
          <Link to="/settings" className="btn btn-sm btn-secondary">
            My Profile
          </Link>
        </div>
        <div className="card-body" style={{ display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap' }}>
          {avatarSrc ? (
            <img
              src={avatarSrc}
              alt={user?.name}
              style={{
                width: 74,
                height: 74,
                borderRadius: '50%',
                objectFit: 'cover',
                border: '3px solid var(--primary)',
              }}
            />
          ) : (
            <div className="brand-logo" style={{ width: 68, height: 68, borderRadius: '50%' }}>
              {user?.name?.[0] || 'E'}
            </div>
          )}
          <div style={{ flex: '1 1 180px', minWidth: 0 }}>
            <div style={{ fontSize: 'var(--fs-md)', fontWeight: 700 }}>{user?.name}</div>
            <div style={{ fontSize: 'var(--fs-sm)', color: 'var(--text-secondary)', marginTop: 2 }}>
              {myProfile?.designationId?.title || 'Team Member'} • {myProfile?.departmentId?.name || 'Department'}
            </div>
            <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-muted)', marginTop: 4 }}>
              Code: <strong>{myProfile?.employeeCode || '—'}</strong> • Shift:{' '}
              {myProfile?.shiftId?.name || 'General'} ({myProfile?.shiftId?.startTime || '09:00'} -{' '}
              {myProfile?.shiftId?.endTime || '18:00'})
            </div>
          </div>
        </div>
      </div>

      {/* Company Announcements */}
      <div className="card card-interactive">
        <div className="card-header">
          <div>
            <h3 className="card-title">Company Announcements</h3>
            <p className="card-subtitle">Latest HR & leadership broadcasts</p>
          </div>
          <Link to="/notifications" className="btn btn-sm btn-secondary">
            <Megaphone size={13} /> View All
          </Link>
        </div>
        <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {announcements.length === 0 ? (
            <p style={{ color: 'var(--text-muted)' }}>No active announcements.</p>
          ) : (
            announcements.map((a) => (
              <div
                key={a._id}
                className="hover-block"
                style={{
                  padding: '10px 12px',
                  borderRadius: 10,
                  background: 'var(--primary-soft)',
                  border: '1px solid #c7d2fe',
                }}
              >
                <div style={{ fontSize: 'var(--fs-sm)', fontWeight: 700, color: 'var(--primary)' }}>
                  {a.title}
                </div>
                <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-secondary)', marginTop: 3 }}>
                  {a.message}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
