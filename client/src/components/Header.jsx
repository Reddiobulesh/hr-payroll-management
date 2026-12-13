import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Bell, Calendar, Clock, Menu, Radio, Settings } from 'lucide-react';
import { hrApi } from '../api/hrApi';
import { useAuth } from '../context/AuthContext';
import { useRealtime } from '../context/RealtimeContext';
import { getInitials } from '../utils/formatters';

const ROUTE_TITLES = {
  '/': 'Executive Dashboard',
  '/work-updates': 'Daily Work Updates',
  '/notifications': 'Announcements & Alerts',
  '/mail-center': 'Real-Time Mail Center',
  '/settings': 'Profile & Account Settings',
  '/employees': 'Employee Profiles',
  '/departments': 'Departments',
  '/designations': 'Designations & Pay Grades',
  '/users': 'Users & Access Control',
  '/rbac': 'Roles & RBAC Matrix',
  '/attendance': 'Attendance & Selfies',
  '/leaves': 'Leave Applications',
  '/calendar': 'Work & Leave Calendar',
  '/holidays': 'Holiday Calendar',
  '/shifts': 'Work Shifts',
  '/salary-structures': 'Salary Structures & Calculator',
  '/payrolls': 'Payroll Runs',
  '/payslips': 'Payslip Generation',
  '/reimbursements': 'Expense Reimbursements',
  '/candidates': 'Recruitment & Candidates',
  '/performance-reviews': 'Performance Reviews',
  '/documents': 'Documents Vault',
  '/audit-logs': 'Compliance Audit Logs',
};

export default function Header({ onToggleSidebar }) {
  const { user } = useAuth();
  const { connected, onlineCount, syncTick } = useRealtime();
  const location = useLocation();
  const [health, setHealth] = useState(null);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    hrApi.getHealth().then(setHealth).catch(() => setHealth(null));
  }, [syncTick]);

  useEffect(() => {
    const timer = setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const pageTitle = ROUTE_TITLES[location.pathname] || 'Human Resource & Payroll Console';
  const dateStr = now.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  const timeStr = now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' });

  return (
    <header className="topbar">
      <div className="topbar-left">
        <button
          type="button"
          className="btn-icon mobile-menu-btn"
          onClick={onToggleSidebar}
          aria-label="Open menu"
        >
          <Menu size={20} />
        </button>
        <Link to="/" style={{ display: 'flex', alignItems: 'center', textDecoration: 'none' }}>
          <img
            src="/hrm-logo.png"
            alt="HRM"
            className="header-logo"
          />
        </Link>
        <div style={{ minWidth: 0, overflow: 'hidden' }}>
          <div className="header-title">{pageTitle}</div>
          <div className="header-subtitle">
            <span>Human Resource & Payroll Management</span>
            <span className="header-sep">•</span>
            <span className="badge badge-primary" style={{ padding: '1px 8px', fontSize: 11 }}>
              {user?.role || 'Guest'}
            </span>
          </div>
        </div>
      </div>

      <div className="topbar-right">
        <div className="header-clock-pill" title="Current Local Time">
          <Calendar size={13} color="var(--primary)" />
          <span>{dateStr}</span>
          <span className="header-sep">•</span>
          <Clock size={13} color="var(--primary)" />
          <span style={{ fontVariantNumeric: 'tabular-nums', fontWeight: 600 }}>{timeStr}</span>
        </div>

        <div
          className="db-badge"
          title={health ? `${health.database} (${health.collectionsCount} collections)` : 'Real-Time Sync'}
          style={
            !connected
              ? { background: 'var(--warning-soft)', color: 'var(--warning)', borderColor: '#fde68a' }
              : undefined
          }
        >
          <span className="db-dot" style={!connected ? { background: 'var(--warning)' } : undefined} />
          <Radio size={13} />
          <span>{connected ? `Live (${onlineCount})` : 'Syncing...'}</span>
        </div>

        <Link to="/notifications" className="btn-icon" title="Announcements & Notifications">
          <Bell size={18} />
        </Link>

        <Link to="/settings" className="header-user-chip" title="Open Profile & Settings">
          <div className="header-user-avatar">
            {user?.lastLoginSelfie ? (
              <img src={user.lastLoginSelfie} alt={user.name} />
            ) : (
              getInitials(user?.name)
            )}
          </div>
          <div className="header-user-info">
            <div className="header-user-name">{user?.name || 'User'}</div>
            <div className="header-user-role">Profile & Settings</div>
          </div>
          <Settings size={14} color="var(--text-muted)" />
        </Link>
      </div>
    </header>
  );
}
