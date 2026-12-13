import { useEffect, useState } from 'react';
import { Plus, Timer } from 'lucide-react';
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
import { downloadRecordReport } from '../../utils/downloadRecord';
import { cleanPayload, extractErrorMessage } from '../../utils/payload';

const EMPTY_SHIFT = {
  name: '',
  code: '',
  startTime: '09:00',
  endTime: '18:00',
  graceMinutes: 15,
  breakMinutes: 60,
  workDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
  isNightShift: false,
  status: 'Active',
};

export default function ShiftsPage() {
  const { can } = useAuth();
  const { syncTick } = useRealtime();
  const canCreate = can('shifts', 'create');
  const canUpdate = can('shifts', 'update');
  const canDelete = can('shifts', 'delete');
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [viewItem, setViewItem] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_SHIFT);
  const [feedback, setFeedback] = useState({ error: '', success: '' });
  const [saving, setSaving] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      setRows(await hrApi.shifts.list());
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [syncTick]);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_SHIFT);
    setModalOpen(true);
  };

  const openEdit = (row) => {
    setEditingId(row._id);
    setForm({ ...EMPTY_SHIFT, ...row });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFeedback({ error: '', success: '' });
    setSaving(true);
    try {
      const payload = cleanPayload(form);
      if (editingId) {
        await hrApi.shifts.update(editingId, payload);
        setFeedback({ error: '', success: 'Shift updated.' });
      } else {
        await hrApi.shifts.create(payload);
        setFeedback({ error: '', success: 'Shift created.' });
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
    if (!window.confirm('Delete this shift?')) return;
    try {
      await hrApi.shifts.remove(id);
      setFeedback({ error: '', success: 'Shift deleted.' });
      loadData();
    } catch (err) {
      setFeedback({ error: extractErrorMessage(err), success: '' });
    }
  };

  const filtered = rows.filter((r) => `${r.name} ${r.code}`.toLowerCase().includes(search.toLowerCase()));

  const columns = [
    { key: 'name', header: 'Shift Name', render: (r) => <strong>{r.name}</strong> },
    { key: 'code', header: 'Code', render: (r) => <span className="badge badge-primary">{r.code}</span> },
    { key: 'timing', header: 'Shift Hours', render: (r) => `${r.startTime} – ${r.endTime}` },
    { key: 'graceMinutes', header: 'Grace / Break', render: (r) => `${r.graceMinutes}m grace • ${r.breakMinutes}m break` },
    { key: 'workDays', header: 'Work Days', render: (r) => (r.workDays || []).join(', ') },
    {
      key: 'night',
      header: 'Type',
      render: (r) => <span className={`badge ${r.isNightShift ? 'badge-warning' : 'badge-info'}`}>{r.isNightShift ? 'Night Shift' : 'Day Shift'}</span>,
    },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge value={r.status} /> },
    {
      key: 'actions',
      header: 'Actions',
      render: (r) => (
        <TableActions
          onView={() => setViewItem(r)}
          viewTitle="View Shift"
          onDownload={() =>
            downloadRecordReport(
              `shift-${r.code || r._id}.txt`,
              `Shift Schedule — ${r.name}`,
              [
                ['Shift Name', r.name],
                ['Code', r.code],
                ['Shift Hours', `${r.startTime} - ${r.endTime}`],
                ['Grace Period', `${r.graceMinutes} mins`],
                ['Break Allowance', `${r.breakMinutes} mins`],
                ['Work Days', (r.workDays || []).join(', ')],
                ['Type', r.isNightShift ? 'Night Shift' : 'Day Shift'],
                ['Status', r.status],
              ]
            )
          }
          downloadTitle="Download Shift"
          onEdit={canUpdate ? () => openEdit(r) : undefined}
          onDelete={canDelete ? () => handleDelete(r._id) : undefined}
        />
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Work Shifts & Schedules"
        subtitle="Configure core working hours, grace windows, break allowances, and night shifts."
        actions={
          canCreate && (
            <button type="button" className="btn btn-primary" onClick={openCreate}>
              <Plus size={16} /> New Shift
            </button>
          )
        }
      />

      <AlertBanner
        error={feedback.error}
        success={feedback.success}
        onClear={() => setFeedback({ error: '', success: '' })}
      />

      <DataTable columns={columns} rows={filtered} loading={loading} searchValue={search} onSearchChange={setSearch} searchPlaceholder="Search shifts..." />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Shift' : 'Create Shift'}
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" form="shift-form" className="btn btn-primary" disabled={saving}>
              <Timer size={15} /> {saving ? 'Saving...' : editingId ? 'Save' : 'Create Shift'}
            </button>
          </>
        }
      >
        <form id="shift-form" onSubmit={handleSave} className="form-grid">
          <TextInput label="Shift Name" value={form.name} onChange={(v) => setForm({ ...form, name: v })} required />
          <TextInput label="Code" value={form.code} onChange={(v) => setForm({ ...form, code: v })} required />
          <TextInput label="Start Time" value={form.startTime} onChange={(v) => setForm({ ...form, startTime: v })} placeholder="09:00" required />
          <TextInput label="End Time" value={form.endTime} onChange={(v) => setForm({ ...form, endTime: v })} placeholder="18:00" required />
          <TextInput label="Grace Period (mins)" type="number" value={form.graceMinutes} onChange={(v) => setForm({ ...form, graceMinutes: v })} />
          <TextInput label="Break Duration (mins)" type="number" value={form.breakMinutes} onChange={(v) => setForm({ ...form, breakMinutes: v })} />
          <SelectInput
            label="Night Shift?"
            value={String(form.isNightShift)}
            onChange={(v) => setForm({ ...form, isNightShift: v === 'true' })}
            options={[
              { value: 'false', label: 'No (Day/Overlap)' },
              { value: 'true', label: 'Yes (Night Shift)' },
            ]}
          />
          <SelectInput label="Status" value={form.status} onChange={(v) => setForm({ ...form, status: v })} options={['Active', 'Inactive']} />
          <div className="form-group full">
            <label className="form-label">Work Days</label>
            <div className="filter-pills">
              {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day) => {
                const active = (form.workDays || []).includes(day);
                return (
                  <button
                    key={day}
                    type="button"
                    className={`pill-btn ${active ? 'active' : ''}`}
                    onClick={() =>
                      setForm((prev) => ({
                        ...prev,
                        workDays: active
                          ? (prev.workDays || []).filter((d) => d !== day)
                          : [...(prev.workDays || []), day],
                      }))
                    }
                  >
                    {day}
                  </button>
                );
              })}
            </div>
          </div>
        </form>
      </Modal>

      <RecordDetailModal
        open={Boolean(viewItem)}
        onClose={() => setViewItem(null)}
        title={viewItem ? `Shift — ${viewItem.name}` : 'Shift Details'}
        fields={
          viewItem
            ? [
                ['Shift Name', viewItem.name],
                ['Code', viewItem.code],
                ['Shift Hours', `${viewItem.startTime} - ${viewItem.endTime}`],
                ['Grace Period', `${viewItem.graceMinutes} mins`],
                ['Break Allowance', `${viewItem.breakMinutes} mins`],
                ['Work Days', (viewItem.workDays || []).join(', ')],
                ['Type', viewItem.isNightShift ? 'Night Shift' : 'Day Shift'],
                ['Status', viewItem.status],
              ]
            : []
        }
        onDownload={
          viewItem
            ? () =>
                downloadRecordReport(
                  `shift-${viewItem.code || viewItem._id}.txt`,
                  `Shift Schedule — ${viewItem.name}`,
                  [
                    ['Shift Name', viewItem.name],
                    ['Code', viewItem.code],
                    ['Shift Hours', `${viewItem.startTime} - ${viewItem.endTime}`],
                    ['Grace Period', `${viewItem.graceMinutes} mins`],
                    ['Break Allowance', `${viewItem.breakMinutes} mins`],
                    ['Work Days', (viewItem.workDays || []).join(', ')],
                    ['Type', viewItem.isNightShift ? 'Night Shift' : 'Day Shift'],
                    ['Status', viewItem.status],
                  ]
                )
            : undefined
        }
      />
    </div>
  );
}
