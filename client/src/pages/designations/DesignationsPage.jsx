import { useEffect, useState } from 'react';
import { Plus, Briefcase } from 'lucide-react';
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
import { formatCurrency } from '../../utils/formatters';
import { downloadRecordReport } from '../../utils/downloadRecord';
import { cleanPayload, extractErrorMessage } from '../../utils/payload';

const EMPTY_DESIG = {
  title: '',
  code: '',
  departmentId: '',
  level: 'Mid',
  minSalary: 600000,
  maxSalary: 1400000,
  status: 'Active',
};

export default function DesignationsPage() {
  const { can } = useAuth();
  const { syncTick } = useRealtime();
  const canCreate = can('designations', 'create');
  const canUpdate = can('designations', 'update');
  const canDelete = can('designations', 'delete');
  const [rows, setRows] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [viewItem, setViewItem] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_DESIG);
  const [feedback, setFeedback] = useState({ error: '', success: '' });
  const [saving, setSaving] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [desigs, depts] = await Promise.all([
        hrApi.designations.list(),
        hrApi.departments.list().catch(() => []),
      ]);
      setRows(desigs);
      setDepartments(depts);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [syncTick]);

  const openCreate = () => {
    setEditingId(null);
    setForm({ ...EMPTY_DESIG, departmentId: departments[0]?._id || '' });
    setModalOpen(true);
  };

  const openEdit = (row) => {
    setEditingId(row._id);
    setForm({ ...EMPTY_DESIG, ...row, departmentId: row.departmentId?._id || row.departmentId || '' });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFeedback({ error: '', success: '' });
    setSaving(true);
    try {
      const payload = cleanPayload(form);
      if (editingId) {
        await hrApi.designations.update(editingId, payload);
        setFeedback({ error: '', success: 'Designation updated.' });
      } else {
        await hrApi.designations.create(payload);
        setFeedback({ error: '', success: 'Designation created.' });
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
    if (!window.confirm('Delete this designation?')) return;
    try {
      await hrApi.designations.remove(id);
      setFeedback({ error: '', success: 'Designation deleted.' });
      loadData();
    } catch (err) {
      setFeedback({ error: extractErrorMessage(err), success: '' });
    }
  };

  const filtered = rows.filter((r) => {
    const matchesSearch = `${r.title} ${r.code} ${r.level} ${r.departmentId?.name || ''}`
      .toLowerCase()
      .includes(search.toLowerCase());
    const matchesDept = !deptFilter || (r.departmentId?._id || r.departmentId) === deptFilter;
    return matchesSearch && matchesDept;
  });

  const columns = [
    { key: 'title', header: 'Designation Title', render: (r) => <strong>{r.title}</strong> },
    { key: 'code', header: 'Code', render: (r) => <span className="badge badge-primary">{r.code}</span> },
    { key: 'department', header: 'Department', render: (r) => r.departmentId?.name || '—' },
    { key: 'level', header: 'Grade Level', render: (r) => <span className="badge badge-info">{r.level}</span> },
    {
      key: 'band',
      header: 'CTC Pay Band',
      render: (r) => `${formatCurrency(r.minSalary)} – ${formatCurrency(r.maxSalary)}`,
    },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge value={r.status} /> },
    {
      key: 'actions',
      header: 'Actions',
      render: (r) => (
        <TableActions
          onView={() => setViewItem(r)}
          viewTitle="View Designation"
          onDownload={() =>
            downloadRecordReport(
              `designation-${r.code || r._id}.txt`,
              `Designation — ${r.title}`,
              [
                ['Title', r.title],
                ['Code', r.code],
                ['Department', r.departmentId?.name || '—'],
                ['Grade Level', r.level],
                ['Minimum Salary', formatCurrency(r.minSalary)],
                ['Maximum Salary', formatCurrency(r.maxSalary)],
                ['Status', r.status],
              ]
            )
          }
          downloadTitle="Download Designation"
          onEdit={canUpdate ? () => openEdit(r) : undefined}
          onDelete={canDelete ? () => handleDelete(r._id) : undefined}
        />
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Designations & Pay Grades"
        subtitle="Define job titles, career levels, and compensation bands per department."
        actions={
          canCreate && (
            <button type="button" className="btn btn-primary" onClick={openCreate}>
              <Plus size={16} /> Add Designation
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
        searchPlaceholder="Search designations..."
        toolbarExtra={
          <select className="form-control" value={deptFilter} onChange={(e) => setDeptFilter(e.target.value)}>
            <option value="">All Departments</option>
            {departments.map((d) => (
              <option key={d._id} value={d._id}>
                {d.name}
              </option>
            ))}
          </select>
        }
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Designation' : 'New Designation'}
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" form="desig-form" className="btn btn-primary" disabled={saving}>
              <Briefcase size={15} /> {saving ? 'Saving...' : editingId ? 'Save' : 'Create'}
            </button>
          </>
        }
      >
        <form id="desig-form" onSubmit={handleSave} className="form-grid">
          <TextInput label="Title" value={form.title} onChange={(v) => setForm({ ...form, title: v })} required />
          <TextInput label="Code" value={form.code} onChange={(v) => setForm({ ...form, code: v })} required />
          <SelectInput
            label="Department"
            value={form.departmentId}
            onChange={(v) => setForm({ ...form, departmentId: v })}
            options={departments.map((d) => ({ value: d._id, label: d.name }))}
            required
          />
          <SelectInput
            label="Level"
            value={form.level}
            onChange={(v) => setForm({ ...form, level: v })}
            options={['Junior', 'Mid', 'Senior', 'Lead', 'Manager', 'Executive']}
          />
          <TextInput label="Min Salary (INR)" type="number" value={form.minSalary} onChange={(v) => setForm({ ...form, minSalary: v })} />
          <TextInput label="Max Salary (INR)" type="number" value={form.maxSalary} onChange={(v) => setForm({ ...form, maxSalary: v })} />
          <SelectInput label="Status" value={form.status} onChange={(v) => setForm({ ...form, status: v })} options={['Active', 'Inactive']} />
        </form>
      </Modal>

      <RecordDetailModal
        open={Boolean(viewItem)}
        onClose={() => setViewItem(null)}
        title={viewItem ? `Designation — ${viewItem.title}` : 'Designation Details'}
        fields={
          viewItem
            ? [
                ['Title', viewItem.title],
                ['Code', viewItem.code],
                ['Department', viewItem.departmentId?.name || '—'],
                ['Grade Level', viewItem.level],
                ['Minimum Salary', formatCurrency(viewItem.minSalary)],
                ['Maximum Salary', formatCurrency(viewItem.maxSalary)],
                ['Status', viewItem.status],
              ]
            : []
        }
        onDownload={
          viewItem
            ? () =>
                downloadRecordReport(
                  `designation-${viewItem.code || viewItem._id}.txt`,
                  `Designation — ${viewItem.title}`,
                  [
                    ['Title', viewItem.title],
                    ['Code', viewItem.code],
                    ['Department', viewItem.departmentId?.name || '—'],
                    ['Grade Level', viewItem.level],
                    ['Minimum Salary', formatCurrency(viewItem.minSalary)],
                    ['Maximum Salary', formatCurrency(viewItem.maxSalary)],
                    ['Status', viewItem.status],
                  ]
                )
            : undefined
        }
      />
    </div>
  );
}
