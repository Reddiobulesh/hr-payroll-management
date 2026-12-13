import { useEffect, useState } from 'react';
import { Plus, Check, X, CreditCard, Wallet, Clock, CheckCircle2 } from 'lucide-react';
import { hrApi } from '../../api/hrApi';
import { useAuth } from '../../context/AuthContext';
import { useRealtime } from '../../context/RealtimeContext';
import PageHeader from '../../components/PageHeader';
import AlertBanner from '../../components/AlertBanner';
import StatCard from '../../components/StatCard';
import DataTable from '../../components/DataTable';
import StatusBadge from '../../components/StatusBadge';
import Modal from '../../components/Modal';
import TableActions from '../../components/TableActions';
import { TextInput, SelectInput, TextAreaInput } from '../../components/FormFields';
import { formatCurrency, formatDate, formatDateInput, employeeFullName } from '../../utils/formatters';
import { downloadRecordReport } from '../../utils/downloadRecord';
import { cleanPayload, extractErrorMessage } from '../../utils/payload';

const EMPTY_REIMB = {
  employeeId: '',
  title: '',
  category: 'Travel',
  amount: 2500,
  expenseDate: formatDateInput(new Date()),
  receiptRef: '',
  notes: '',
  status: 'Pending',
};

export default function ReimbursementsPage() {
  const { can, isSelfScoped, user } = useAuth();
  const { syncTick } = useRealtime();
  const canCreate = can('reimbursements', 'create');
  const canApprove = can('reimbursements', 'approve');
  const canDelete = can('reimbursements', 'delete');
  const selfScoped = isSelfScoped('reimbursements', 'create');
  const [rows, setRows] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [catFilter, setCatFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [viewClaim, setViewClaim] = useState(null);
  const [form, setForm] = useState(EMPTY_REIMB);
  const [feedback, setFeedback] = useState({ error: '', success: '' });
  const [saving, setSaving] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [reimbs, emps] = await Promise.all([
        hrApi.reimbursements.list(),
        can('employees', 'read') ? hrApi.employees.list().catch(() => []) : Promise.resolve([]),
      ]);
      setRows(reimbs);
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
    setForm({ ...EMPTY_REIMB, employeeId: defaultEmp });
    setModalOpen(true);
  };

  const openEdit = (row) => {
    setEditingId(row._id);
    setForm({
      ...EMPTY_REIMB,
      ...row,
      employeeId: row.employeeId?._id || row.employeeId || '',
      expenseDate: formatDateInput(row.expenseDate),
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
        await hrApi.reimbursements.update(editingId, payload);
        setFeedback({ error: '', success: 'Expense claim updated.' });
      } else {
        await hrApi.reimbursements.create(payload);
        setFeedback({ error: '', success: 'Expense claim submitted.' });
      }
      setModalOpen(false);
      loadData();
    } catch (err) {
      setFeedback({ error: extractErrorMessage(err), success: '' });
    } finally {
      setSaving(false);
    }
  };

  const handleStatus = async (id, status) => {
    setFeedback({ error: '', success: '' });
    try {
      if (status === 'Approved') await hrApi.approveReimbursement(id);
      else if (status === 'Rejected') await hrApi.rejectReimbursement(id);
      else await hrApi.payReimbursement(id);
      setFeedback({ error: '', success: `Claim marked as ${status}.` });
      loadData();
    } catch (err) {
      setFeedback({ error: extractErrorMessage(err), success: '' });
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this expense claim?')) return;
    try {
      await hrApi.reimbursements.remove(id);
      setFeedback({ error: '', success: 'Expense claim deleted.' });
      loadData();
    } catch (err) {
      setFeedback({ error: extractErrorMessage(err), success: '' });
    }
  };

  const pendingAmt = rows.filter((r) => r.status === 'Pending').reduce((s, r) => s + Number(r.amount || 0), 0);
  const paidAmt = rows.filter((r) => ['Approved', 'Reimbursed'].includes(r.status)).reduce((s, r) => s + Number(r.amount || 0), 0);

  const filtered = rows.filter((r) => {
    const matchesSearch = `${employeeFullName(r.employeeId)} ${r.title} ${r.category}`
      .toLowerCase()
      .includes(search.toLowerCase());
    const matchesStatus = !statusFilter || r.status === statusFilter;
    const matchesCat = !catFilter || r.category === catFilter;
    return matchesSearch && matchesStatus && matchesCat;
  });

  const columns = [
    { key: 'employee', header: 'Employee', render: (r) => <strong>{employeeFullName(r.employeeId)}</strong> },
    {
      key: 'title',
      header: 'Expense Title',
      render: (r) => (
        <div>
          <div style={{ fontWeight: 600 }}>{r.title}</div>
          <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Ref: {r.receiptRef || 'N/A'}</div>
        </div>
      ),
    },
    { key: 'category', header: 'Category', render: (r) => <span className="badge badge-info">{r.category}</span> },
    { key: 'expenseDate', header: 'Date', render: (r) => formatDate(r.expenseDate) },
    { key: 'amount', header: 'Amount', render: (r) => <strong>{formatCurrency(r.amount)}</strong> },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge value={r.status} /> },
    {
      key: 'actions',
      header: 'Actions',
      render: (r) => (
        <TableActions
          onView={() => setViewClaim(r)}
          viewTitle="View Claim"
          onDownload={() =>
            downloadRecordReport(
              `reimbursement-${r.receiptRef || r._id.slice(-6)}.txt`,
              `Reimbursement Claim — ${r.title}`,
              [
                ['Employee', employeeFullName(r.employeeId)],
                ['Title', r.title],
                ['Category', r.category],
                ['Expense Date', formatDate(r.expenseDate)],
                ['Amount', formatCurrency(r.amount)],
                ['Receipt Ref', r.receiptRef || '—'],
                ['Notes', r.notes || '—'],
                ['Status', r.status],
              ]
            )
          }
          downloadTitle="Download Claim"
          onEdit={can('reimbursements', 'update') && r.status === 'Pending' ? () => openEdit(r) : undefined}
          reserveEditSpace={can('reimbursements', 'update')}
          onDelete={canDelete ? () => handleDelete(r._id) : undefined}
          extra={
            canApprove && r.status === 'Pending' ? (
              <>
                <button type="button" className="btn btn-sm btn-success" onClick={() => handleStatus(r._id, 'Approved')}>
                  <Check size={13} /> Approve
                </button>
                <button type="button" className="btn btn-sm btn-danger" onClick={() => handleStatus(r._id, 'Rejected')}>
                  <X size={13} /> Reject
                </button>
              </>
            ) : canApprove && r.status === 'Approved' ? (
              <button type="button" className="btn btn-sm btn-primary" onClick={() => handleStatus(r._id, 'Reimbursed')}>
                Mark Paid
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
        title="Expense Reimbursements"
        subtitle="Verify employee travel, equipment, and allowance claims and track payout status."
        actions={
          canCreate && user?.role !== 'Super Admin' && (
            <button type="button" className="btn btn-primary" onClick={openCreate}>
              <Plus size={16} /> Submit Claim
            </button>
          )
        }
      />

      <AlertBanner
        error={feedback.error}
        success={feedback.success}
        onClear={() => setFeedback({ error: '', success: '' })}
      />

      <div className="stats-grid">
        <StatCard index={0} label="Total Claims" value={rows.length} hint="Expense submissions" icon={Wallet} tone="primary" />
        <StatCard index={1} label="Pending Amount" value={formatCurrency(pendingAmt)} hint="Awaiting approval" icon={Clock} tone="warning" />
        <StatCard index={2} label="Approved / Paid" value={formatCurrency(paidAmt)} hint="Cleared claims" icon={CheckCircle2} tone="success" />
      </div>

      <DataTable
        columns={columns}
        rows={filtered}
        loading={loading}
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search reimbursements..."
        toolbarExtra={
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
            <select className="form-control" value={catFilter} onChange={(e) => setCatFilter(e.target.value)}>
              <option value="">All Categories</option>
              {['Travel', 'Meals', 'Equipment', 'Medical', 'Internet', 'Other'].map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <div className="filter-pills">
              {['', 'Pending', 'Approved', 'Reimbursed', 'Rejected'].map((st) => (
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
          </div>
        }
      />

      <Modal
        open={Boolean(viewClaim)}
        onClose={() => setViewClaim(null)}
        title="Expense Claim Details"
        footer={
          <button type="button" className="btn btn-secondary" onClick={() => setViewClaim(null)}>
            Close
          </button>
        }
      >
        {viewClaim && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 'var(--fs-sm)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
              <strong>{viewClaim.title}</strong>
              <StatusBadge value={viewClaim.status} />
            </div>
            <div><strong>Employee:</strong> {employeeFullName(viewClaim.employeeId)} • <strong>Category:</strong> {viewClaim.category}</div>
            <div><strong>Amount:</strong> {formatCurrency(viewClaim.amount)} • <strong>Date:</strong> {formatDate(viewClaim.expenseDate)}</div>
            <div><strong>Receipt Ref:</strong> <code>{viewClaim.receiptRef || 'N/A'}</code></div>
            {viewClaim.notes && <div style={{ padding: 10, borderRadius: 8, background: 'var(--bg-subtle)' }}>{viewClaim.notes}</div>}
          </div>
        )}
      </Modal>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Expense Claim' : 'Submit Expense Reimbursement'}
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" form="reimb-form" className="btn btn-primary" disabled={saving}>
              <CreditCard size={15} /> {saving ? 'Saving...' : 'Submit Claim'}
            </button>
          </>
        }
      >
        <form id="reimb-form" onSubmit={handleSave} className="form-grid">
          {!selfScoped && (
            <SelectInput
              label="Employee"
              value={form.employeeId}
              onChange={(v) => setForm({ ...form, employeeId: v })}
              options={employees.map((e) => ({ value: e._id, label: `${e.firstName} ${e.lastName}` }))}
              required
            />
          )}
          <SelectInput
            label="Category"
            value={form.category}
            onChange={(v) => setForm({ ...form, category: v })}
            options={['Travel', 'Meals', 'Equipment', 'Medical', 'Internet', 'Other']}
          />
          <TextInput label="Expense Title" value={form.title} onChange={(v) => setForm({ ...form, title: v })} full required />
          <TextInput label="Amount (INR)" type="number" value={form.amount} onChange={(v) => setForm({ ...form, amount: v })} required />
          <TextInput label="Expense Date" type="date" value={form.expenseDate} onChange={(v) => setForm({ ...form, expenseDate: v })} />
          <TextInput label="Receipt Reference" value={form.receiptRef} onChange={(v) => setForm({ ...form, receiptRef: v })} placeholder="INV-2026-01" />
          <TextAreaInput label="Notes" value={form.notes} onChange={(v) => setForm({ ...form, notes: v })} rows={2} />
        </form>
      </Modal>
    </div>
  );
}
