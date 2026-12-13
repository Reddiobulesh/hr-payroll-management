import { useEffect, useState } from 'react';
import { Plus, Award, Star, CheckCircle2 } from 'lucide-react';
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
import { employeeFullName } from '../../utils/formatters';
import { downloadRecordReport } from '../../utils/downloadRecord';
import { cleanPayload, extractErrorMessage } from '../../utils/payload';

const EMPTY_REV = {
  employeeId: '',
  reviewerName: 'Aarav Sharma',
  cycle: 'H2 2026',
  rating: 4,
  kpiScore: 88,
  goalsAchieved: '',
  strengths: '',
  improvements: '',
  status: 'Submitted',
};

export default function PerformanceReviewsPage() {
  const { can } = useAuth();
  const { syncTick } = useRealtime();
  const canCreate = can('performanceReviews', 'create');
  const canUpdate = can('performanceReviews', 'update');
  const canDelete = can('performanceReviews', 'delete');
  const [rows, setRows] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [viewReview, setViewReview] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_REV);
  const [feedback, setFeedback] = useState({ error: '', success: '' });
  const [saving, setSaving] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [revs, emps] = await Promise.all([
        hrApi.performanceReviews.list(),
        can('employees', 'read') ? hrApi.employees.list().catch(() => []) : Promise.resolve([]),
      ]);
      setRows(revs);
      setEmployees(emps);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [syncTick]);

  const handleAcknowledge = async (id) => {
    setFeedback({ error: '', success: '' });
    try {
      await hrApi.performanceReviews.update(id, { status: 'Acknowledged' });
      setFeedback({ error: '', success: 'Review acknowledged.' });
      loadData();
    } catch (err) {
      setFeedback({ error: extractErrorMessage(err), success: '' });
    }
  };

  const openCreate = () => {
    setEditingId(null);
    setForm({ ...EMPTY_REV, employeeId: employees[0]?._id || '' });
    setModalOpen(true);
  };

  const openEdit = (row) => {
    setEditingId(row._id);
    setForm({ ...EMPTY_REV, ...row, employeeId: row.employeeId?._id || row.employeeId || '' });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFeedback({ error: '', success: '' });
    setSaving(true);
    try {
      const payload = cleanPayload(form);
      if (editingId) {
        await hrApi.performanceReviews.update(editingId, payload);
        setFeedback({ error: '', success: 'Performance review updated.' });
      } else {
        await hrApi.performanceReviews.create(payload);
        setFeedback({ error: '', success: 'Performance review created.' });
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
    if (!window.confirm('Delete this performance review?')) return;
    try {
      await hrApi.performanceReviews.remove(id);
      setFeedback({ error: '', success: 'Performance review deleted.' });
      loadData();
    } catch (err) {
      setFeedback({ error: extractErrorMessage(err), success: '' });
    }
  };

  const filtered = rows.filter((r) => {
    const matchesSearch = `${employeeFullName(r.employeeId)} ${r.reviewerName} ${r.cycle}`
      .toLowerCase()
      .includes(search.toLowerCase());
    const matchesStatus = !statusFilter || r.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const columns = [
    { key: 'employee', header: 'Employee', render: (r) => <strong>{employeeFullName(r.employeeId)}</strong> },
    { key: 'cycle', header: 'Appraisal Cycle', render: (r) => <span className="badge badge-primary">{r.cycle}</span> },
    { key: 'reviewerName', header: 'Reviewer' },
    {
      key: 'kpiScore',
      header: 'KPI Score',
      render: (r) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div style={{ width: 70, height: 7, background: '#e2e8f0', borderRadius: 999, overflow: 'hidden' }}>
            <div style={{ width: `${r.kpiScore || 0}%`, height: '100%', background: 'var(--primary)' }} />
          </div>
          <strong>{r.kpiScore}%</strong>
        </div>
      ),
    },
    {
      key: 'rating',
      header: 'Rating',
      render: (r) => (
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontWeight: 700 }}>
          <Star size={14} fill="#f59e0b" color="#f59e0b" /> {r.rating}/5
        </span>
      ),
    },
    { key: 'goalsAchieved', header: 'Highlights', render: (r) => <span style={{ fontSize: 12.5 }}>{r.goalsAchieved}</span> },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge value={r.status} /> },
    {
      key: 'actions',
      header: 'Actions',
      render: (r) => (
        <TableActions
          onView={() => setViewReview(r)}
          viewTitle="View Review"
          onDownload={() =>
            downloadRecordReport(
              `review-${r.cycle?.replace(/\s+/g, '-') || 'perf'}-${r._id.slice(-5)}.txt`,
              `Performance Review — ${employeeFullName(r.employeeId)}`,
              [
                ['Employee', employeeFullName(r.employeeId)],
                ['Appraisal Cycle', r.cycle],
                ['Reviewer', r.reviewerName],
                ['KPI Score', `${r.kpiScore}%`],
                ['Rating', `${r.rating}/5`],
                ['Goals Achieved', r.goalsAchieved || '—'],
                ['Strengths', r.strengths || '—'],
                ['Improvements', r.improvements || '—'],
                ['Status', r.status],
              ]
            )
          }
          downloadTitle="Download Review"
          onEdit={canCreate && canUpdate ? () => openEdit(r) : undefined}
          onDelete={canDelete ? () => handleDelete(r._id) : undefined}
          extra={
            canUpdate && r.status === 'Submitted' ? (
              <button
                type="button"
                className="btn btn-sm btn-success"
                onClick={() => handleAcknowledge(r._id)}
                title="Acknowledge"
              >
                <CheckCircle2 size={13} /> Acknowledge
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
        title="Performance Reviews"
        subtitle="Manage appraisal cycles, KPI evaluations, manager feedback, and employee acknowledgements."
        actions={
          canCreate && (
            <button type="button" className="btn btn-primary" onClick={openCreate}>
              <Plus size={16} /> New Review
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
        searchPlaceholder="Search reviews..."
        toolbarExtra={
          <div className="filter-pills">
            {['', 'Draft', 'Submitted', 'Acknowledged'].map((st) => (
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
        open={Boolean(viewReview)}
        onClose={() => setViewReview(null)}
        title="Performance Appraisal Details"
        footer={
          <button type="button" className="btn btn-secondary" onClick={() => setViewReview(null)}>
            Close
          </button>
        }
      >
        {viewReview && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, fontSize: 'var(--fs-sm)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
              <strong>{employeeFullName(viewReview.employeeId)} • {viewReview.cycle}</strong>
              <StatusBadge value={viewReview.status} />
            </div>
            <div><strong>Reviewer:</strong> {viewReview.reviewerName} • <strong>KPI Score:</strong> {viewReview.kpiScore}% • <strong>Rating:</strong> {viewReview.rating}/5</div>
            <div style={{ padding: 12, borderRadius: 8, background: 'var(--bg-subtle)' }}>
              <div><strong>Goals Achieved:</strong> {viewReview.goalsAchieved}</div>
              <div style={{ marginTop: 6 }}><strong>Strengths:</strong> {viewReview.strengths}</div>
              <div style={{ marginTop: 6 }}><strong>Improvements:</strong> {viewReview.improvements}</div>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Performance Review' : 'Create Performance Review'}
        size="lg"
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" form="rev-form" className="btn btn-primary" disabled={saving}>
              <Award size={15} /> {saving ? 'Saving...' : 'Save Review'}
            </button>
          </>
        }
      >
        <form id="rev-form" onSubmit={handleSave} className="form-grid">
          {can('employees', 'read') && (
            <SelectInput
              label="Employee"
              value={form.employeeId}
              onChange={(v) => setForm({ ...form, employeeId: v })}
              options={employees.map((e) => ({ value: e._id, label: `${e.firstName} ${e.lastName}` }))}
              required
            />
          )}
          <TextInput label="Reviewer Name" value={form.reviewerName} onChange={(v) => setForm({ ...form, reviewerName: v })} required />
          <TextInput label="Appraisal Cycle" value={form.cycle} onChange={(v) => setForm({ ...form, cycle: v })} required />
          <SelectInput label="Status" value={form.status} onChange={(v) => setForm({ ...form, status: v })} options={['Draft', 'Submitted', 'Acknowledged']} />
          <TextInput label="Rating (1-5)" type="number" value={form.rating} onChange={(v) => setForm({ ...form, rating: v })} />
          <TextInput label="KPI Score (0-100)" type="number" value={form.kpiScore} onChange={(v) => setForm({ ...form, kpiScore: v })} />
          <TextAreaInput label="Goals Achieved" value={form.goalsAchieved} onChange={(v) => setForm({ ...form, goalsAchieved: v })} rows={2} />
          <TextAreaInput label="Strengths" value={form.strengths} onChange={(v) => setForm({ ...form, strengths: v })} rows={2} />
          <TextAreaInput label="Areas for Improvement" value={form.improvements} onChange={(v) => setForm({ ...form, improvements: v })} rows={2} />
        </form>
      </Modal>
    </div>
  );
}
