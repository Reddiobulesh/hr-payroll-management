import { useEffect, useState } from 'react';
import { Plus, UserCog } from 'lucide-react';
import { hrApi } from '../../api/hrApi';
import { useAuth } from '../../context/AuthContext';
import { useRealtime } from '../../context/RealtimeContext';
import PageHeader from '../../components/PageHeader';
import AlertBanner from '../../components/AlertBanner';
import DataTable from '../../components/DataTable';
import StatusBadge from '../../components/StatusBadge';
import Modal from '../../components/Modal';
import RecordDetailModal from '../../components/RecordDetailModal';
import TableActions from '../../components/TableActions';
import { TextInput, SelectInput } from '../../components/FormFields';
import { formatDateTime, employeeFullName } from '../../utils/formatters';
import { downloadRecordReport } from '../../utils/downloadRecord';
import { extractErrorMessage } from '../../utils/payload';

const EMPTY_USER = {
  name: '',
  email: '',
  password: '',
  role: 'Employee',
  employeeId: '',
  status: 'Active',
};

export default function UsersPage() {
  const { can } = useAuth();
  const { syncTick } = useRealtime();
  const canCreate = can('users', 'create');
  const canUpdate = can('users', 'update');
  const canDelete = can('users', 'delete');
  const [rows, setRows] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [viewItem, setViewItem] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_USER);
  const [feedback, setFeedback] = useState({ error: '', success: '' });
  const [saving, setSaving] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [users, emps] = await Promise.all([
        hrApi.users.list(),
        hrApi.employees.list().catch(() => []),
      ]);
      setRows(users);
      setEmployees(emps);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [syncTick]);

  const handleToggleStatus = async (row) => {
    const next = row.status === 'Active' ? 'Suspended' : 'Active';
    try {
      await hrApi.users.update(row._id, { status: next });
      setFeedback({ error: '', success: `${row.name} is now ${next}.` });
      loadData();
    } catch (err) {
      setFeedback({ error: extractErrorMessage(err), success: '' });
    }
  };

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_USER);
    setModalOpen(true);
  };

  const openEdit = (row) => {
    setEditingId(row._id);
    setForm({
      name: row.name,
      email: row.email,
      password: '',
      role: row.role,
      employeeId: row.employeeId?._id || row.employeeId || '',
      status: row.status,
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFeedback({ error: '', success: '' });
    setSaving(true);
    try {
      const payload = { ...form };
      if (!payload.employeeId) delete payload.employeeId;
      if (!payload.password) delete payload.password;
      if (editingId) {
        await hrApi.users.update(editingId, payload);
        setFeedback({ error: '', success: 'User account updated.' });
      } else {
        await hrApi.users.create(payload);
        setFeedback({ error: '', success: 'User account created.' });
      }
      setModalOpen(false);
      loadData();
    } catch (err) {
      setFeedback({ error: extractErrorMessage(err), success: '' });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this user account?')) return;
    try {
      await hrApi.users.remove(id);
      setFeedback({ error: '', success: 'User account deleted.' });
      loadData();
    } catch (err) {
      setFeedback({ error: extractErrorMessage(err), success: '' });
    }
  };

  const filtered = rows.filter((r) => {
    const matchesSearch = `${r.name} ${r.email} ${r.role}`.toLowerCase().includes(search.toLowerCase());
    const matchesRole = !roleFilter || r.role === roleFilter;
    return matchesSearch && matchesRole;
  });

  const columns = [
    {
      key: 'name',
      header: 'User Account',
      render: (r) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {r.lastLoginSelfie && <img src={r.lastLoginSelfie} alt={r.name} className="selfie-thumb" />}
          <div>
            <div style={{ fontWeight: 600 }}>{r.name}</div>
            <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-muted)' }}>{r.email}</div>
          </div>
        </div>
      ),
    },
    { key: 'role', header: 'Role', render: (r) => <span className="badge badge-primary">{r.role}</span> },
    { key: 'employee', header: 'Linked Employee', render: (r) => employeeFullName(r.employeeId) },
    { key: 'lastLogin', header: 'Last Login', render: (r) => formatDateTime(r.lastLogin) },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge value={r.status} /> },
    {
      key: 'actions',
      header: 'Actions',
      render: (r) => (
        <TableActions
          onView={() => setViewItem(r)}
          viewTitle="View User"
          onDownload={() =>
            downloadRecordReport(
              `user-${r.name || r._id}.txt`,
              `User Account — ${r.name}`,
              [
                ['Name', r.name],
                ['Email', r.email],
                ['Role', r.role],
                ['Linked Employee', employeeFullName(r.employeeId)],
                ['Status', r.status],
                ['Last Login', formatDateTime(r.lastLogin)],
                ['Bio', r.bio || '—'],
              ]
            )
          }
          downloadTitle="Download User Details"
          onEdit={canUpdate ? () => openEdit(r) : undefined}
          onDelete={canDelete ? () => handleDelete(r._id) : undefined}
          extra={
            canUpdate ? (
              <button type="button" className="btn btn-sm btn-secondary" onClick={() => handleToggleStatus(r)}>
                {r.status === 'Active' ? 'Suspend' : 'Activate'}
              </button>
            ) : null
          }
        />
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Users & Access Control"
        subtitle="Manage portal login accounts, RBAC roles, and linked employee identities."
        actions={
          canCreate && (
            <button type="button" className="btn btn-primary" onClick={openCreate}>
              <Plus size={16} /> Add User
            </button>
          )
        }
      />

      <AlertBanner
        error={feedback.error}
        success={feedback.success}
        onClear={() => setFeedback({ error: '', success: '' })}
      />

      <DataTable
        columns={columns}
        rows={filtered}
        loading={loading}
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search users by name, email, or role..."
        toolbarExtra={
          <select className="form-control" value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}>
            <option value="">All Roles</option>
            <option value="Super Admin">Super Admin</option>
            <option value="HR Admin">HR Admin</option>
            <option value="Employee">Employee</option>
          </select>
        }
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit User Account' : 'Create User Account'}
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" form="user-form" className="btn btn-primary" disabled={saving}>
              <UserCog size={15} /> {saving ? 'Saving...' : editingId ? 'Save' : 'Create User'}
            </button>
          </>
        }
      >
        <form id="user-form" onSubmit={handleSave} className="form-grid">
          <TextInput label="Full Name" value={form.name} onChange={(v) => setForm({ ...form, name: v })} required />
          <TextInput label="Email" type="email" value={form.email} onChange={(v) => setForm({ ...form, email: v })} required />
          <SelectInput
            label="Role"
            value={form.role}
            onChange={(v) => setForm({ ...form, role: v })}
            options={['Super Admin', 'HR Admin', 'Employee']}
            required
          />
          <SelectInput label="Status" value={form.status} onChange={(v) => setForm({ ...form, status: v })} options={['Active', 'Inactive', 'Suspended']} />
          <SelectInput
            label="Linked Employee"
            value={form.employeeId}
            onChange={(v) => setForm({ ...form, employeeId: v })}
            options={employees.map((e) => ({ value: e._id, label: `${e.firstName} ${e.lastName} (${e.employeeCode})` }))}
          />
          <TextInput
            label={editingId ? 'New Password (optional)' : 'Password'}
            type="password"
            value={form.password}
            onChange={(v) => setForm({ ...form, password: v })}
            placeholder={editingId ? 'Leave blank to keep existing' : 'Default: Welcome@123'}
          />
        </form>
      </Modal>

      <RecordDetailModal
        open={Boolean(viewItem)}
        onClose={() => setViewItem(null)}
        title={viewItem ? `User Account — ${viewItem.name}` : 'User Details'}
        fields={
          viewItem
            ? [
                ['Name', viewItem.name],
                ['Email', viewItem.email],
                ['Role', viewItem.role],
                ['Linked Employee', employeeFullName(viewItem.employeeId)],
                ['Status', viewItem.status],
                ['Last Login', formatDateTime(viewItem.lastLogin)],
                ['Bio', viewItem.bio || '—'],
              ]
            : []
        }
        onDownload={
          viewItem
            ? () =>
                downloadRecordReport(
                  `user-${viewItem.name || viewItem._id}.txt`,
                  `User Account — ${viewItem.name}`,
                  [
                    ['Name', viewItem.name],
                    ['Email', viewItem.email],
                    ['Role', viewItem.role],
                    ['Linked Employee', employeeFullName(viewItem.employeeId)],
                    ['Status', viewItem.status],
                    ['Last Login', formatDateTime(viewItem.lastLogin)],
                    ['Bio', viewItem.bio || '—'],
                  ]
                )
            : undefined
        }
      />
    </div>
  );
}
