import { useEffect, useState } from 'react';
import { Plus, UserPlus, Star, UserCheck } from 'lucide-react';
import { hrApi } from '../../api/hrApi';
import { useAuth } from '../../context/AuthContext';
import { useRealtime } from '../../context/RealtimeContext';
import PageHeader from '../../components/PageHeader';
import AlertBanner from '../../components/AlertBanner';
import DataTable from '../../components/DataTable';
import StatusBadge from '../../components/StatusBadge';
import Modal from '../../components/Modal';
import TableActions from '../../components/TableActions';
import { TextInput, SelectInput } from '../../components/FormFields';
import { formatCurrency, formatDate, formatDateInput } from '../../utils/formatters';
import { downloadRecordReport } from '../../utils/downloadRecord';
import { cleanPayload, extractErrorMessage } from '../../utils/payload';

const EMPTY_CAND = {
  fullName: '',
  email: '',
  phone: '',
  position: '',
  departmentId: '',
  experienceYears: 3,
  expectedSalary: 1200000,
  source: 'LinkedIn',
  stage: 'Applied',
  interviewDate: '',
  rating: 4,
};

export default function CandidatesPage() {
  const { can } = useAuth();
  const { syncTick } = useRealtime();
  const canCreate = can('candidates', 'create');
  const canUpdate = can('candidates', 'update');
  const canDelete = can('candidates', 'delete');
  const canHireEmployee = can('employees', 'create');
  const [rows, setRows] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [designations, setDesignations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [stageFilter, setStageFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [viewCand, setViewCand] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_CAND);
  const [feedback, setFeedback] = useState({ error: '', success: '' });
  const [saving, setSaving] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [cands, depts, desigs] = await Promise.all([
        hrApi.candidates.list(),
        hrApi.departments.list().catch(() => []),
        hrApi.designations.list().catch(() => []),
      ]);
      setRows(cands);
      setDepartments(depts);
      setDesignations(desigs);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [syncTick]);

  const openCreate = () => {
    setEditingId(null);
    setForm({ ...EMPTY_CAND, departmentId: departments[0]?._id || '' });
    setModalOpen(true);
  };

  const openEdit = (row) => {
    setEditingId(row._id);
    setForm({
      ...EMPTY_CAND,
      ...row,
      departmentId: row.departmentId?._id || row.departmentId || '',
      interviewDate: formatDateInput(row.interviewDate),
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFeedback({ error: '', success: '' });
    setSaving(true);
    try {
      const payload = cleanPayload(form);
      if (!payload.departmentId) delete payload.departmentId;
      if (!payload.interviewDate) delete payload.interviewDate;
      if (editingId) {
        await hrApi.candidates.update(editingId, payload);
        setFeedback({ error: '', success: 'Candidate updated.' });
      } else {
        await hrApi.candidates.create(payload);
        setFeedback({ error: '', success: 'Candidate added.' });
      }
      setModalOpen(false);
      loadData();
    } catch (err) {
      setFeedback({ error: extractErrorMessage(err), success: '' });
    } finally {
      setSaving(false);
    }
  };

  const handleStageChange = async (id, stage) => {
    setFeedback({ error: '', success: '' });
    try {
      await hrApi.candidates.update(id, { stage });
      setFeedback({ error: '', success: `Candidate moved to ${stage}.` });
      loadData();
    } catch (err) {
      setFeedback({ error: extractErrorMessage(err), success: '' });
    }
  };

  const handleConvertToEmployee = async (cand) => {
    if (!window.confirm(`Onboard ${cand.fullName} as a new Employee?`)) return;
    setFeedback({ error: '', success: '' });
    try {
      const parts = (cand.fullName || '').split(' ').filter(Boolean);
      const deptId = cand.departmentId?._id || cand.departmentId || departments[0]?._id;
      const desig = designations.find((d) => (d.departmentId?._id || d.departmentId) === deptId) || designations[0];
      await hrApi.employees.create({
        employeeCode: `EMP-${Math.floor(1100 + Math.random() * 8900)}`,
        firstName: parts[0] || cand.fullName,
        lastName: parts.slice(1).join(' ') || 'Hire',
        email: cand.email,
        phone: cand.phone,
        departmentId: deptId,
        designationId: desig?._id,
        ctc: cand.expectedSalary || 1000000,
        avatarUrl: cand.avatarUrl || '',
        status: 'Active',
      });
      if (cand.stage !== 'Hired') {
        await hrApi.candidates.update(cand._id, { stage: 'Hired' });
      }
      setFeedback({ error: '', success: `${cand.fullName} onboarded to Employees Directory.` });
      loadData();
    } catch (err) {
      setFeedback({ error: extractErrorMessage(err), success: '' });
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this candidate?')) return;
    try {
      await hrApi.candidates.remove(id);
      setFeedback({ error: '', success: 'Candidate removed.' });
      loadData();
    } catch (err) {
      setFeedback({ error: extractErrorMessage(err), success: '' });
    }
  };

  const filtered = rows.filter((r) => {
    const matchesSearch = `${r.fullName} ${r.position} ${r.email}`.toLowerCase().includes(search.toLowerCase());
    const matchesStage = !stageFilter || r.stage === stageFilter;
    return matchesSearch && matchesStage;
  });

  const columns = [
    {
      key: 'fullName',
      header: 'Candidate',
      render: (r) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {r.avatarUrl && <img src={r.avatarUrl} alt={r.fullName} className="selfie-thumb" />}
          <div>
            <div style={{ fontWeight: 600 }}>{r.fullName}</div>
            <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-muted)' }}>{r.email} • {r.phone}</div>
          </div>
        </div>
      ),
    },
    {
      key: 'position',
      header: 'Role & Department',
      render: (r) => (
        <div>
          <div style={{ fontWeight: 600 }}>{r.position}</div>
          <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{r.departmentId?.name || 'General'}</div>
        </div>
      ),
    },
    { key: 'experienceYears', header: 'Experience', render: (r) => `${r.experienceYears} yrs (${r.source})` },
    { key: 'expectedSalary', header: 'Expected CTC', render: (r) => formatCurrency(r.expectedSalary) },
    { key: 'interviewDate', header: 'Interview', render: (r) => formatDate(r.interviewDate) },
    {
      key: 'rating',
      header: 'Rating',
      render: (r) => (
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontWeight: 600 }}>
          <Star size={14} fill="#f59e0b" color="#f59e0b" /> {r.rating}/5
        </span>
      ),
    },
    {
      key: 'stage',
      header: 'Stage',
      render: (r) =>
        canUpdate ? (
          <select
            className="form-control"
            style={{ padding: '4px 8px', fontSize: 'var(--fs-xs)' }}
            value={r.stage}
            onChange={(e) => handleStageChange(r._id, e.target.value)}
          >
            {['Applied', 'Screening', 'Interview', 'Offer', 'Hired', 'Rejected'].map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        ) : (
          <StatusBadge value={r.stage} />
        ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (r) => (
        <TableActions
          onView={() => setViewCand(r)}
          viewTitle="View Candidate"
          onDownload={() =>
            downloadRecordReport(
              `candidate-${r.fullName?.replace(/\s+/g, '-') || r._id}.txt`,
              `Candidate Profile — ${r.fullName}`,
              [
                ['Full Name', r.fullName],
                ['Email', r.email],
                ['Phone', r.phone],
                ['Position', r.position],
                ['Department', r.departmentId?.name || '—'],
                ['Experience', `${r.experienceYears || 0} years`],
                ['Expected Salary', formatCurrency(r.expectedSalary)],
                ['Source', r.source],
                ['Stage', r.stage],
                ['Interview Date', r.interviewDate ? formatDate(r.interviewDate) : '—'],
                ['Rating', `${r.rating || 0}/5`],
              ]
            )
          }
          downloadTitle="Download Candidate"
          onEdit={canUpdate ? () => openEdit(r) : undefined}
          onDelete={canDelete ? () => handleDelete(r._id) : undefined}
          extra={
            canHireEmployee && ['Offer', 'Hired'].includes(r.stage) ? (
              <button
                type="button"
                className="btn btn-sm btn-success"
                onClick={() => handleConvertToEmployee(r)}
                title="Convert to Employee"
              >
                <UserCheck size={13} /> Onboard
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
        title="Recruitment & Candidates"
        subtitle="Track applicant pipeline from screening and interviews through offers and onboarding."
        actions={
          canCreate && (
            <button type="button" className="btn btn-primary" onClick={openCreate}>
              <Plus size={16} /> Add Candidate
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
        searchPlaceholder="Search candidates..."
        toolbarExtra={
          <div className="filter-pills">
            {['', 'Applied', 'Screening', 'Interview', 'Offer', 'Hired', 'Rejected'].map((st) => (
              <button
                key={st || 'all'}
                type="button"
                className={`pill-btn ${stageFilter === st ? 'active' : ''}`}
                onClick={() => setStageFilter(st)}
              >
                {st || 'All'}
              </button>
            ))}
          </div>
        }
      />

      <Modal
        open={Boolean(viewCand)}
        onClose={() => setViewCand(null)}
        title="Candidate Profile"
        footer={
          <button type="button" className="btn btn-secondary" onClick={() => setViewCand(null)}>
            Close
          </button>
        }
      >
        {viewCand && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, fontSize: 'var(--fs-sm)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
              {viewCand.avatarUrl && <img src={viewCand.avatarUrl} alt={viewCand.fullName} style={{ width: 56, height: 56, borderRadius: '50%', objectFit: 'cover' }} />}
              <div>
                <div style={{ fontWeight: 700, fontSize: 'var(--fs-md)' }}>{viewCand.fullName}</div>
                <div style={{ color: 'var(--text-muted)' }}>{viewCand.position} • {viewCand.departmentId?.name || 'General'}</div>
              </div>
            </div>
            <div><strong>Email:</strong> {viewCand.email} • <strong>Phone:</strong> {viewCand.phone || '—'}</div>
            <div><strong>Experience:</strong> {viewCand.experienceYears} yrs • <strong>Expected CTC:</strong> {formatCurrency(viewCand.expectedSalary)}</div>
            <div><strong>Stage:</strong> <StatusBadge value={viewCand.stage} /> • <strong>Rating:</strong> {viewCand.rating}/5</div>
            {viewCand.notes && <div style={{ padding: 10, borderRadius: 8, background: 'var(--bg-subtle)' }}><strong>Notes:</strong> {viewCand.notes}</div>}
          </div>
        )}
      </Modal>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Update Candidate' : 'Add Candidate'}
        size="lg"
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" form="cand-form" className="btn btn-primary" disabled={saving}>
              <UserPlus size={15} /> {saving ? 'Saving...' : 'Save Candidate'}
            </button>
          </>
        }
      >
        <form id="cand-form" onSubmit={handleSave} className="form-grid">
          <TextInput label="Full Name" value={form.fullName} onChange={(v) => setForm({ ...form, fullName: v })} required />
          <TextInput label="Email" type="email" value={form.email} onChange={(v) => setForm({ ...form, email: v })} required />
          <TextInput label="Phone" value={form.phone} onChange={(v) => setForm({ ...form, phone: v })} />
          <TextInput label="Position" value={form.position} onChange={(v) => setForm({ ...form, position: v })} required />
          <SelectInput
            label="Department"
            value={form.departmentId}
            onChange={(v) => setForm({ ...form, departmentId: v })}
            options={departments.map((d) => ({ value: d._id, label: d.name }))}
          />
          <SelectInput
            label="Pipeline Stage"
            value={form.stage}
            onChange={(v) => setForm({ ...form, stage: v })}
            options={['Applied', 'Screening', 'Interview', 'Offer', 'Hired', 'Rejected']}
          />
          <TextInput label="Experience (Years)" type="number" value={form.experienceYears} onChange={(v) => setForm({ ...form, experienceYears: v })} />
          <TextInput label="Expected CTC (INR)" type="number" value={form.expectedSalary} onChange={(v) => setForm({ ...form, expectedSalary: v })} />
          <SelectInput label="Source" value={form.source} onChange={(v) => setForm({ ...form, source: v })} options={['LinkedIn', 'Referral', 'Job Portal', 'Direct']} />
          <TextInput label="Interview Date" type="date" value={form.interviewDate} onChange={(v) => setForm({ ...form, interviewDate: v })} />
          <TextInput label="Rating (1-5)" type="number" value={form.rating} onChange={(v) => setForm({ ...form, rating: v })} />
        </form>
      </Modal>
    </div>
  );
}
