import { useEffect, useState } from 'react';
import { Plus, Building2 } from 'lucide-react';
import { hrApi } from '../../api/hrApi';
import { useAuth } from '../../context/AuthContext';
import { useRealtime } from '../../context/RealtimeContext';
import PageHeader from '../../components/PageHeader';
import AlertBanner from '../../components/AlertBanner';
import DataTable from '../../components/DataTable';
import StatusBadge from '../../components/StatusBadge';
import Modal from '../../components/Modal';
import TableActions from '../../components/TableActions';
import { TextInput, SelectInput, TextAreaInput } from '../../components/FormFields';
import { formatCurrency } from '../../utils/formatters';
import { downloadRecordReport } from '../../utils/downloadRecord';
import { cleanPayload, extractErrorMessage } from '../../utils/payload';

const EMPTY_DEPT = {
  name: '',
  code: '',
  headEmployeeId: '',
  headName: '',
  budget: 1000000,
  location: 'Bengaluru HQ',
  description: '',
  status: 'Active',
};

export default function DepartmentsPage() {
  const { can } = useAuth();
  const { syncTick } = useRealtime();
  const canCreate = can('departments', 'create');
  const canUpdate = can('departments', 'update');
  const canDelete = can('departments', 'delete');

  const [rows, setRows] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [viewDept, setViewDept] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_DEPT);
  const [feedback, setFeedback] = useState({ error: '', success: '' });
  const [saving, setSaving] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [depts, emps] = await Promise.all([
        hrApi.departments.list(),
        hrApi.employees.list().catch(() => []),
      ]);
      setRows(depts);
      setEmployees(emps);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [syncTick]);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_DEPT);
    setModalOpen(true);
  };

  const openEdit = (row) => {
    setEditingId(row._id);
    setForm({
      ...EMPTY_DEPT,
      ...row,
      headEmployeeId: row.headEmployeeId?._id || row.headEmployeeId || '',
    });
    setModalOpen(true);
  };

  const handleHeadSelect = (empId) => {
    const emp = employees.find((e) => e._id === empId);
    setForm((prev) => ({
      ...prev,
      headEmployeeId: empId,
      headName: emp ? `${emp.firstName} ${emp.lastName}` : prev.headName,
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFeedback({ error: '', success: '' });
    setSaving(true);
    try {
      const payload = cleanPayload(form);
      if (!payload.headEmployeeId) delete payload.headEmployeeId;
      if (editingId) {
        await hrApi.departments.update(editingId, payload);
        setFeedback({ error: '', success: 'Department updated.' });
      } else {
        await hrApi.departments.create(payload);
        setFeedback({ error: '', success: 'Department created.' });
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
    if (!window.confirm('Delete this department?')) return;
    try {
      await hrApi.departments.remove(id);
      setFeedback({ error: '', success: 'Department deleted.' });
      loadData();
    } catch (err) {
      setFeedback({ error: extractErrorMessage(err), success: '' });
    }
  };

  const filtered = rows.filter((r) =>
    `${r.name} ${r.code} ${r.headName}`.toLowerCase().includes(search.toLowerCase())
  );

  const columns = [
    {
      key: 'name',
      header: 'Department',
      render: (r) => (
        <div>
          <div style={{ fontWeight: 700 }}>{r.name}</div>
          <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-muted)' }}>{r.description || '—'}</div>
        </div>
      ),
    },
    { key: 'code', header: 'Code', render: (r) => <span className="badge badge-primary">{r.code}</span> },
    {
      key: 'headName',
      header: 'Department Head',
      render: (r) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {r.headEmployeeId?.avatarUrl && <img src={r.headEmployeeId.avatarUrl} alt={r.headName} className="selfie-thumb" style={{ width: 28, height: 28 }} />}
          <span>{r.headName || (r.headEmployeeId ? `${r.headEmployeeId.firstName} ${r.headEmployeeId.lastName}` : '—')}</span>
        </div>
      ),
    },
    { key: 'location', header: 'Location' },
    { key: 'budget', header: 'Annual Budget', render: (r) => <strong>{formatCurrency(r.budget)}</strong> },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge value={r.status} /> },
    {
      key: 'actions',
      header: 'Actions',
      render: (r) => (
        <TableActions
          onView={() => setViewDept(r)}
          viewTitle="View Department Team"
          onDownload={() =>
            downloadRecordReport(
              `department-${r.code || r._id}.txt`,
              `Department Report — ${r.name}`,
              [
                ['Department Name', r.name],
                ['Code', r.code],
                ['Head', r.headName || (r.headEmployeeId ? `${r.headEmployeeId.firstName} ${r.headEmployeeId.lastName}` : '—')],
                ['Location', r.location],
                ['Annual Budget', formatCurrency(r.budget)],
                ['Status', r.status],
                ['Description', r.description || '—'],
              ]
            )
          }
          downloadTitle="Download Department"
          onEdit={canUpdate ? () => openEdit(r) : undefined}
          onDelete={canDelete ? () => handleDelete(r._id) : undefined}
        />
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Departments"
        subtitle="Manage organizational units, department heads, locations, and annual budgets."
        actions={
          canCreate && (
            <button type="button" className="btn btn-primary" onClick={openCreate}>
              <Plus size={16} /> New Department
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
        searchPlaceholder="Search departments..."
      />

      <Modal
        open={Boolean(viewDept)}
        onClose={() => setViewDept(null)}
        title={viewDept ? `${viewDept.name} (${viewDept.code})` : 'Department Details'}
        size="lg"
        footer={
          <button type="button" className="btn btn-secondary" onClick={() => setViewDept(null)}>
            Close
          </button>
        }
      >
        {viewDept && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: 14, borderRadius: 10, background: 'var(--bg-subtle)', border: '1px solid var(--border)' }}>
              <div>
                <div style={{ fontWeight: 700 }}>Head: {viewDept.headName || 'Unassigned'}</div>
                <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-muted)' }}>Location: {viewDept.location}</div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontWeight: 700, color: 'var(--success)' }}>{formatCurrency(viewDept.budget)}</div>
                <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-muted)' }}>Annual Budget</div>
              </div>
            </div>
            <div style={{ fontSize: 'var(--fs-sm)', fontWeight: 700 }}>
              Team Members ({employees.filter((e) => (e.departmentId?._id || e.departmentId) === viewDept._id).length})
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {employees
                .filter((e) => (e.departmentId?._id || e.departmentId) === viewDept._id)
                .map((e) => (
                  <div key={e._id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 12px', borderRadius: 8, border: '1px solid var(--border)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      {e.avatarUrl && <img src={e.avatarUrl} alt={e.firstName} className="selfie-thumb" style={{ width: 30, height: 30 }} />}
                      <div>
                        <div style={{ fontWeight: 600, fontSize: 'var(--fs-sm)' }}>{e.firstName} {e.lastName}</div>
                        <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-muted)' }}>{e.designationId?.title || e.employeeCode}</div>
                      </div>
                    </div>
                    <StatusBadge value={e.status} />
                  </div>
                ))}
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Department' : 'Create Department'}
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" form="dept-form" className="btn btn-primary" disabled={saving}>
              <Building2 size={15} /> {saving ? 'Saving...' : editingId ? 'Save' : 'Create'}
            </button>
          </>
        }
      >
        <form id="dept-form" onSubmit={handleSave} className="form-grid">
          <TextInput label="Department Name" value={form.name} onChange={(v) => setForm({ ...form, name: v })} required />
          <TextInput label="Code" value={form.code} onChange={(v) => setForm({ ...form, code: v })} required placeholder="ENG" />
          {employees.length > 0 && (
            <SelectInput
              label="Select Department Head"
              value={form.headEmployeeId}
              onChange={handleHeadSelect}
              options={employees.map((e) => ({ value: e._id, label: `${e.firstName} ${e.lastName} (${e.employeeCode})` }))}
            />
          )}
          <TextInput label="Head Name" value={form.headName} onChange={(v) => setForm({ ...form, headName: v })} />
          <TextInput label="Annual Budget (INR)" type="number" value={form.budget} onChange={(v) => setForm({ ...form, budget: v })} />
          <TextInput label="Location" value={form.location} onChange={(v) => setForm({ ...form, location: v })} />
          <SelectInput label="Status" value={form.status} onChange={(v) => setForm({ ...form, status: v })} options={['Active', 'Inactive']} />
          <TextAreaInput label="Description" value={form.description} onChange={(v) => setForm({ ...form, description: v })} />
        </form>
      </Modal>
    </div>
  );
}
