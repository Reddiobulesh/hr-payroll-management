import { Link } from 'react-router-dom';
import { Camera, Megaphone } from 'lucide-react';
import { employeeFullName } from '../../../utils/formatters';

export default function SelfiesAndAnnouncementsGrid({ recentSelfies = [], announcements = [] }) {
  return (
    <div className="grid-2">
      <div className="card card-interactive">
        <div className="card-header">
          <div>
            <h3 className="card-title">Live Login Selfies & Check-Ins</h3>
            <p className="card-subtitle">Real-time attendance selfie verifications</p>
          </div>
          <Link to="/attendance" className="btn btn-sm btn-secondary">
            <Camera size={13} /> Attendance
          </Link>
        </div>
        <div
          className="card-body"
          style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(175px, 1fr))', gap: 10 }}
        >
          {recentSelfies.map((a) => (
            <div
              key={a._id}
              className="hover-block"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                padding: '8px 10px',
                borderRadius: 10,
                background: 'var(--bg-subtle)',
                border: '1px solid var(--border)',
              }}
            >
              <img src={a.selfieUrl} alt={employeeFullName(a.employeeId)} className="selfie-thumb" />
              <div style={{ minWidth: 0 }}>
                <div
                  style={{
                    fontSize: 'var(--fs-xs)',
                    fontWeight: 700,
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {employeeFullName(a.employeeId)}
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                  In: {a.checkIn} • {a.isOnBreak ? 'On Break' : `Brk: ${a.totalBreakMinutes || 0}m`} • Out: {a.checkOut}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="card card-interactive">
        <div className="card-header">
          <div>
            <h3 className="card-title">Company Announcements</h3>
            <p className="card-subtitle">Broadcasted to all employees in real time</p>
          </div>
          <Link to="/notifications" className="btn btn-sm btn-secondary">
            <Megaphone size={13} /> Broadcast
          </Link>
        </div>
        <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {announcements.map((a) => (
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
              <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-secondary)', marginTop: 2 }}>
                {a.message}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
