import { useEffect, useState } from 'react';
import { Activity, Clock, ShieldCheck, Users } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useRealtime } from '../context/RealtimeContext';

export default function Footer() {
  const { user } = useAuth();
  const { connected, onlineCount, lastEvent } = useRealtime();
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const liveClock = now.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
  const liveDate = now.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  const syncDate = lastEvent?.timestamp ? new Date(lastEvent.timestamp) : now;
  const syncedTime = syncDate.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  return (
    <footer className="app-footer no-print">
      <div className="footer-inner">
        <div className="footer-brand">
          <img src="/hrm-logo.png" alt="HRM Logo" className="footer-logo" />
          <div>
            <div className="footer-title">
              HRM Suite &mdash; Human Resource &amp; Payroll Management
            </div>
            <div className="footer-copy">
              &copy; {now.getFullYear()} HRM Technologies Pvt. Ltd. &bull; All rights reserved
            </div>
          </div>
        </div>

        <div className="footer-realtime">
          <span className={`rt-badge ${connected ? 'online' : 'offline'}`} title="Socket.IO real-time sync">
            <span className="rt-dot" />
            {connected ? 'Live Sync' : 'Reconnecting'}
          </span>

          <span className="rt-chip" title="Active connected sessions">
            <Users size={12} color="var(--primary)" />
            {onlineCount} online
          </span>

          <span
            className="rt-chip rt-activity"
            title={lastEvent?.message || `Last database sync at ${syncedTime}`}
          >
            <Activity size={12} color="var(--success)" />
            {lastEvent?.collection ? `Synced ${lastEvent.collection} • ${syncedTime}` : `Synced ${syncedTime}`}
          </span>

          <span className="rt-chip" title="Current portal role">
            <ShieldCheck size={12} color="var(--primary)" />
            {user?.role || 'Authorized'}
          </span>

          <span className="rt-chip rt-clock" title="Real-time server clock">
            <Clock size={12} color="var(--primary)" />
            {liveDate} &bull; {liveClock}
          </span>
        </div>
      </div>
    </footer>
  );
}
