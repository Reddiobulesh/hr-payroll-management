import { useEffect, useState } from 'react';
import { Plus, CheckCircle2, ClipboardCheck } from 'lucide-react';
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
import { TextInput, SelectInput, TextAreaInput } from '../../components/FormFields';
import { formatDate, formatDateInput, employeeFullName } from '../../utils/formatters';
import { downloadRecordReport } from '../../utils/downloadRecord';
import { cleanPayload, extractErrorMessage } from '../../utils/payload';

const EMPTY_UPDATE = {
  employeeId: '',
  date: formatDateInput(new Date()),
  title: '',
  tasksCompleted: '',
  blockers: 'None',
  hoursSpent: 8,
  progressPercent: 100,
  status: 'Submitted',
};

export default function WorkUpdatesPage() {
  const { can, isSelfScoped, user } = useAuth();
  const { syncTick } = useRealtime();
  const canCreate = can('workUpdates', 'create');
  const canUpdate = can('workUpdates', 'update');
  const canApprove = can('workUpdates', 'approve');
  const canDelete = can('workUpdates', 'delete');
  const selfScoped = isSelfScoped('workUpdates', 'create');

  const [rows, setRows] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [viewItem, setViewItem] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_UPDATE);
  const [feedback, setFeedback] = useState({ error: '', success: '' });
  const [saving, setSaving] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [updates, emps] = await Promise.all([
        hrApi.workUpdates.list(),
        can('employees', 'read') ? hrApi.employees.list().catch(() => []) : Promise.resolve([]),
      ]);
      setRows(updates);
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
    const defaultEmp = user?.employeeId?._id || user?.employeeId || employees[0]?._id || '';
    setForm({ ...EMPTY_UPDATE, employeeId: defaultEmp });
    setModalOpen(true);
  };

  const openEdit = (row) => {
    setEditingId(row._id);
    setForm({
      ...EMPTY_UPDATE,
      ...row,
      employeeId: row.employeeId?._id || row.employeeId || '',
      date: formatDateInput(row.date),
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFeedback({ error: '', success: '' });
    setSaving(true);
    try {
      const payload = cleanPayload(form);
      if (editingId) {
        await hrApi.workUpdates.update(editingId, payload);
        setFeedback({ error: '', success: 'Work update saved.' });
      } else {
        await hrApi.workUpdates.create(payload);
        setFeedback({ error: '', success: 'Work update submitted.' });
      }
      setModalOpen(false);
      loadData();
    } catch (err) {
      setFeedback({ error: extractErrorMessage(err), success: '' });
    } finally {
      setSaving(false);
    }
  };

  const handleReview = async (id) => {
    try {
      await hrApi.reviewWorkUpdate(id);
      setFeedback({ error: '', success: 'Work update marked Reviewed & employee notified.' });
      loadData();
    } catch (err) {
      setFeedback({ error: extractErrorMessage(err), success: '' });
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this work update?')) return;
    try {
      await hrApi.workUpdates.remove(id);
      setFeedback({ error: '', success: 'Work update deleted.' });
      loadData();
    } catch (err) {
      setFeedback({ error: extractErrorMessage(err), success: '' });
    }
  };

  const filtered = rows.filter((r) => {
    const matchesSearch = `${employeeFullName(r.employeeId)} ${r.title} ${r.tasksCompleted}`
      .toLowerCase()
      .includes(search.toLowerCase());
    const matchesStatus = !statusFilter || r.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const columns = [
    {
      key: 'employee',
      header: 'Employee',
      render: (r) => (
        <div>
          <div style={{ fontWeight: 600 }}>{employeeFullName(r.employeeId)}</div>
          <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-muted)' }}>
            {formatDate(r.date)}
          </div>
        </div>
      ),
    },
    {
      key: 'title',
      header: 'Work Summary',
      render: (r) => (
        <div>
          <div style={{ fontWeight: 600 }}>{r.title}</div>
          <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-secondary)', marginTop: 2 }}>
            {r.tasksCompleted}
          </div>
        </div>
      ),
    },
    {
      key: 'progressPercent',
      header: 'Progress',
      render: (r) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div style={{ width: 64, height: 7, background: '#e2e8f0', borderRadius: 999, overflow: 'hidden' }}>
            <div style={{ width: `${r.progressPercent || 0}%`, height: '100%', background: 'var(--success)' }} />
          </div>
          <strong>{r.progressPercent}%</strong>
        </div>
      ),
    },
    { key: 'hoursSpent', header: 'Hours', render: (r) => `${r.hoursSpent}h` },
    { key: 'blockers', header: 'Blockers' },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge value={r.status} /> },
    {
      key: 'actions',
      header: 'Actions',
      render: (r) => (
        <TableActions
          onView={() => setViewItem(r)}
          viewTitle="View Update"
          onDownload={() =>
            downloadRecordReport(
              `work-update-${formatDateInput(r.date)}-${r._id.slice(-5)}.txt`,
              `Daily Work Update — ${employeeFullName(r.employeeId)}`,
              [
                ['Employee', employeeFullName(r.employeeId)],
                ['Date', formatDate(r.date)],
                ['Title', r.title],
                ['Tasks Completed', r.tasksCompleted || '—'],
                ['Hours Spent', `${r.hoursSpent || 0}h`],
                ['Progress', `${r.progressPercent || 0}%`],
                ['Blockers', r.blockers || 'None'],
                ['Status', r.status],
              ]
            )
          }
          downloadTitle="Download Work Update"
          onEdit={canUpdate ? () => openEdit(r) : undefined}
          onDelete={canDelete ? () => handleDelete(r._id) : undefined}
          extra={
            canApprove && r.status !== 'Reviewed' ? (
              <button type="button" className="btn btn-sm btn-success" onClick={() => handleReview(r._id)}>
                <CheckCircle2 size={13} /> Review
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
        title="Daily Work Updates"
        subtitle="Submit daily task progress, hours logged, and blockers in real time."
        actions={
          canCreate && user?.role !== 'Super Admin' && (
            <button type="button" className="btn btn-primary" onClick={openCreate}>
              <Plus size={16} /> Post Work Update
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
        searchPlaceholder="Search updates..."
        toolbarExtra={
          <div className="filter-pills">
            {['', 'In Progress', 'Submitted', 'Reviewed'].map((st) => (
              <button
                key={st || 'all'}
                type="button"
                className={`pill-btn ${statusFilter === st ? 'active' : ''}`}
                onClick={() => setStatusFilter(st)}
              >
                {st || 'All'}
              </button>
            ))}
          </div>
        }
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Work Update' : 'Submit Daily Work Update'}
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" form="wu-form" className="btn btn-primary" disabled={saving}>
              <ClipboardCheck size={15} /> {saving ? 'Submitting...' : 'Submit Update'}
            </button>
          </>
        }
      >
        <form id="wu-form" onSubmit={handleSave} className="form-grid">
          {!selfScoped && (
            <SelectInput
              label="Employee"
              value={form.employeeId}
              onChange={(v) => setForm({ ...form, employeeId: v })}
              options={employees.map((e) => ({ value: e._id, label: `${e.firstName} ${e.lastName}` }))}
              required
            />
          )}
          <TextInput label="Date" type="date" value={form.date} onChange={(v) => setForm({ ...form, date: v })} required />
          <TextInput label="Update Title" value={form.title} onChange={(v) => setForm({ ...form, title: v })} full required placeholder="Sprint tasks & deliverables" />
          <TextAreaInput label="Tasks Completed" value={form.tasksCompleted} onChange={(v) => setForm({ ...form, tasksCompleted: v })} rows={3} />
          <TextInput label="Hours Spent" type="number" value={form.hoursSpent} onChange={(v) => setForm({ ...form, hoursSpent: v })} />
          <TextInput label="Progress (%)" type="number" value={form.progressPercent} onChange={(v) => setForm({ ...form, progressPercent: v })} />
          <TextInput label="Blockers" value={form.blockers} onChange={(v) => setForm({ ...form, blockers: v })} full />
        </form>
      </Modal>

      <RecordDetailModal
        open={Boolean(viewItem)}
        onClose={() => setViewItem(null)}
        title={viewItem ? `Work Update — ${employeeFullName(viewItem.employeeId)}` : 'Work Update Details'}
        fields={
          viewItem
            ? [
                ['Employee', employeeFullName(viewItem.employeeId)],
                ['Date', formatDate(viewItem.date)],
                ['Title', viewItem.title],
                ['Tasks Completed', viewItem.tasksCompleted || '—'],
                ['Hours Spent', `${viewItem.hoursSpent || 0}h`],
                ['Progress', `${viewItem.progressPercent || 0}%`],
                ['Blockers', viewItem.blockers || 'None'],
                ['Status', viewItem.status],
              ]
            : []
        }
        onDownload={
          viewItem
            ? () =>
                downloadRecordReport(
                  `work-update-${formatDateInput(viewItem.date)}-${viewItem._id.slice(-5)}.txt`,
                  `Daily Work Update — ${employeeFullName(viewItem.employeeId)}`,
                  [
                    ['Employee', employeeFullName(viewItem.employeeId)],
                    ['Date', formatDate(viewItem.date)],
                    ['Title', viewItem.title],
                    ['Tasks Completed', viewItem.tasksCompleted || '—'],
                    ['Hours Spent', `${viewItem.hoursSpent || 0}h`],
                    ['Progress', `${viewItem.progressPercent || 0}%`],
                    ['Blockers', viewItem.blockers || 'None'],
                    ['Status', viewItem.status],
                  ]
                )
            : undefined
        }
      />
    </div>
  );
}
