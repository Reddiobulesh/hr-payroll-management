import { NavLink, Link } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  UserCog,
  Building2,
  Briefcase,
  Clock,
  CalendarDays,
  CalendarHeart,
  CalendarOff,
  Timer,
  Layers,
  Wallet,
  ReceiptText,
  UserPlus,
  Award,
  CreditCard,
  FileText,
  Bell,
  ShieldCheck,
  Shield,
  ClipboardCheck,
  Mail,
  Settings,
  LogOut,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getInitials } from '../utils/formatters';

export const NAV_SECTIONS = [
  {
    label: 'Overview',
    items: [
      { to: '/', label: 'Dashboard', icon: LayoutDashboard, resource: 'dashboard' },
      { to: '/work-updates', label: 'Work Updates', icon: ClipboardCheck, resource: 'workUpdates' },
      { to: '/notifications', label: 'Announcements & Alerts', icon: Bell, resource: 'notifications' },
      { to: '/mail-center', label: 'Mail Center', icon: Mail, resource: 'emailLogs' },
      { to: '/settings', label: 'Profile & Settings', icon: Settings, resource: 'profile' },
    ],
  },
  {
    label: 'People & Organization',
    items: [
      { to: '/employees', label: 'Employees', icon: Users, resource: 'employees' },
      { to: '/departments', label: 'Departments', icon: Building2, resource: 'departments' },
      { to: '/designations', label: 'Designations', icon: Briefcase, resource: 'designations' },
      { to: '/users', label: 'Users & Access', icon: UserCog, resource: 'users' },
      { to: '/rbac', label: 'Roles & RBAC', icon: Shield, resource: 'rbac' },
    ],
  },
  {
    label: 'Time & Attendance',
    items: [
      { to: '/attendance', label: 'Attendance & Selfies', icon: Clock, resource: 'attendance' },
      { to: '/leaves', label: 'Leaves', icon: CalendarOff, resource: 'leaves' },
      { to: '/calendar', label: 'Work & Leave Calendar', icon: CalendarDays, resource: 'attendance' },
      { to: '/holidays', label: 'Holiday Calendar', icon: CalendarHeart, resource: 'holidays' },
      { to: '/shifts', label: 'Shifts', icon: Timer, resource: 'shifts' },
    ],
  },
  {
    label: 'Compensation & Payroll',
    items: [
      { to: '/salary-structures', label: 'Salary Structures', icon: Layers, resource: 'salaryStructures' },
      { to: '/payrolls', label: 'Payrolls', icon: Wallet, resource: 'payrolls' },
      { to: '/payslips', label: 'Payslips', icon: ReceiptText, resource: 'payslips' },
      { to: '/reimbursements', label: 'Reimbursements', icon: CreditCard, resource: 'reimbursements' },
    ],
  },
  {
    label: 'Talent & Governance',
    items: [
      { to: '/candidates', label: 'Recruitment & Candidates', icon: UserPlus, resource: 'candidates' },
      { to: '/performance-reviews', label: 'Performance Reviews', icon: Award, resource: 'performanceReviews' },
      { to: '/documents', label: 'Documents', icon: FileText, resource: 'documents' },
      { to: '/audit-logs', label: 'Audit Logs', icon: ShieldCheck, resource: 'auditLogs' },
    ],
  },
];

export default function Sidebar({ isOpen, onClose }) {
  const { user, logout, can } = useAuth();

  return (
    <aside className={`sidebar ${isOpen ? 'open' : ''}`}>
      <div className="sidebar-brand">
        <img
          src="/hrm-logo.png"
          alt="HRM Logo"
          style={{
            height: 44,
            width: 'auto',
            borderRadius: 10,
            background: '#ffffff',
            padding: '3px 6px',
            objectFit: 'contain',
            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.25)',
            flexShrink: 0,
          }}
        />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="brand-title">HRM Suite</div>
          <div className="brand-sub">HR & Payroll</div>
        </div>
        {isOpen && (
          <button
            type="button"
            className="btn-icon mobile-menu-btn"
            style={{ color: '#cbd5e1' }}
            onClick={onClose}
            aria-label="Close navigation"
          >
            <X size={18} />
          </button>
        )}
      </div>

      <nav className="sidebar-nav">
        {NAV_SECTIONS.map((section) => {
          const visibleItems = section.items.filter((item) => can(item.resource, 'read'));
          if (visibleItems.length === 0) return null;

          return (
            <div key={section.label}>
              <div className="nav-section-label">{section.label}</div>
              {visibleItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to === '/'}
                    className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                    onClick={onClose}
                  >
                    <Icon size={17} />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </div>
          );
        })}
      </nav>

      <div className="sidebar-footer">
        <Link
          to="/settings"
          className="user-pill"
          onClick={onClose}
          style={{ textDecoration: 'none', flex: 1 }}
          title="Open Profile & Settings"
        >
          <div className="user-avatar">
            {user?.lastLoginSelfie ? (
              <img src={user.lastLoginSelfie} alt={user.name} />
            ) : (
              getInitials(user?.name)
            )}
          </div>
          <div style={{ minWidth: 0 }}>
            <div
              style={{
                fontSize: 'var(--fs-sm)',
                fontWeight: 600,
                color: '#f8fafc',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {user?.name || 'Admin'}
            </div>
            <div style={{ fontSize: 11, color: '#94a3b8' }}>{user?.role || 'Super Admin'} • Settings</div>
          </div>
        </Link>
        <button
          type="button"
          className="btn-icon"
          onClick={logout}
          title="Sign out"
          style={{ color: '#94a3b8' }}
        >
          <LogOut size={16} />
        </button>
      </div>
    </aside>
  );
}
