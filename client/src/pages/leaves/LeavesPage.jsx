import { useEffect, useState } from 'react';
import { Plus, Check, X, CalendarOff, CalendarCheck2, Clock } from 'lucide-react';
import { hrApi } from '../../api/hrApi';
import { useAuth } from '../../context/AuthContext';
import { useRealtime } from '../../context/RealtimeContext';
import PageHeader from '../../components/PageHeader';
import AlertBanner from '../../components/AlertBanner';
import StatCard from '../../components/StatCard';
import DataTable from '../../components/DataTable';
import StatusBadge from '../../components/StatusBadge';
import Modal from '../../components/Modal';
import RecordDetailModal from '../../components/RecordDetailModal';
import AttendanceLeaveCalendar from '../../components/AttendanceLeaveCalendar';
import TableActions from '../../components/TableActions';
import { TextInput, SelectInput, TextAreaInput } from '../../components/FormFields';
import { formatDate, formatDateInput, employeeFullName } from '../../utils/formatters';
import { downloadRecordReport } from '../../utils/downloadRecord';
import { cleanPayload, extractErrorMessage } from '../../utils/payload';

const EMPTY_LEAVE = {
  employeeId: '',
  leaveType: 'Annual',
  startDate: formatDateInput(new Date()),
  endDate: formatDateInput(new Date()),
  days: 1,
  reason: '',
  status: 'Pending',
};

function computeLeaveDays(start, end) {
  if (!start || !end) return 1;
  const s = new Date(start);
  const e = new Date(end);
  const diff = Math.round((e - s) / (1000 * 60 * 60 * 24)) + 1;
  return diff > 0 ? diff : 1;
}

export default function LeavesPage() {
  const { can, isSelfScoped, user } = useAuth();
  const { syncTick } = useRealtime();
  const canCreate = can('leaves', 'create');
  const canApprove = can('leaves', 'approve');
  const canDelete = can('leaves', 'delete');
  const selfScoped = isSelfScoped('leaves', 'create');

  const [rows, setRows] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [holidays, setHolidays] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [calEmpId, setCalEmpId] = useState('');
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [viewItem, setViewItem] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_LEAVE);
  const [feedback, setFeedback] = useState({ error: '', success: '' });
  const [saving, setSaving] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [leaves, att, hols, emps] = await Promise.all([
        hrApi.leaves.list(),
        hrApi.attendance.list().catch(() => []),
        hrApi.holidays.list().catch(() => []),
        can('employees', 'read') ? hrApi.employees.list().catch(() => []) : Promise.resolve([]),
      ]);
      setRows(leaves);
      setAttendance(att);
      setHolidays(hols);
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
    setForm({ ...EMPTY_LEAVE, employeeId: defaultEmp });
    setModalOpen(true);
  };

  const openEdit = (row) => {
    setEditingId(row._id);
    setForm({
      ...EMPTY_LEAVE,
      ...row,
      employeeId: row.employeeId?._id || row.employeeId || '',
      startDate: formatDateInput(row.startDate),
      endDate: formatDateInput(row.endDate),
    });
    setModalOpen(true);
  };

  const handleDateChange = (field, value) => {
    setForm((prev) => {
      const next = { ...prev, [field]: value };
      next.days = computeLeaveDays(next.startDate, next.endDate);
      return next;
    });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFeedback({ error: '', success: '' });
    setSaving(true);
    try {
      const payload = cleanPayload(form);
      if (editingId) {
        await hrApi.leaves.update(editingId, payload);
        setFeedback({ error: '', success: 'Leave request updated.' });
      } else {
        await hrApi.leaves.create(payload);
        setFeedback({ error: '', success: 'Leave request submitted & emailed to HR/Admin.' });
      }
      setModalOpen(false);
      loadData();
    } catch (err) {
      setFeedback({ error: extractErrorMessage(err), success: '' });
    } finally {
      setSaving(false);
    }
  };

  const handleDecision = async (id, status) => {
    setFeedback({ error: '', success: '' });
    try {
      if (status === 'Approved') await hrApi.approveLeave(id);
      else await hrApi.rejectLeave(id);
      setFeedback({ error: '', success: `Leave marked ${status} & employee notified via email.` });
      loadData();
    } catch (err) {
      setFeedback({ error: extractErrorMessage(err), success: '' });
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this leave record?')) return;
    try {
      await hrApi.leaves.remove(id);
      setFeedback({ error: '', success: 'Leave record deleted.' });
      loadData();
    } catch (err) {
      setFeedback({ error: extractErrorMessage(err), success: '' });
    }
  };

  const approvedAnnual = rows.filter((r) => r.status === 'Approved' && r.leaveType === 'Annual').reduce((s, r) => s + (r.days || 0), 0);
  const approvedSick = rows.filter((r) => r.status === 'Approved' && r.leaveType === 'Sick').reduce((s, r) => s + (r.days || 0), 0);
  const pendingCount = rows.filter((r) => r.status === 'Pending').length;

  const filtered = rows.filter((r) => {
    const matchesSearch = `${employeeFullName(r.employeeId)} ${r.leaveType} ${r.reason}`
      .toLowerCase()
      .includes(search.toLowerCase());
    const matchesStatus = !statusFilter || r.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const columns = [
    {
      key: 'employee',
      header: 'Employee',
      render: (r) => <strong>{employeeFullName(r.employeeId)}</strong>,
    },
    { key: 'leaveType', header: 'Leave Type', render: (r) => <span className="badge badge-info">{r.leaveType}</span> },
    {
      key: 'dates',
      header: 'Duration',
      render: (r) => `${formatDate(r.startDate)} → ${formatDate(r.endDate)} (${r.days}d)`,
    },
    { key: 'reason', header: 'Reason' },
    { key: 'approvedBy', header: 'Reviewed By', render: (r) => r.approvedBy || '—' },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge value={r.status} /> },
    {
      key: 'actions',
      header: 'Actions',
      render: (r) => (
        <TableActions
          onView={() => setViewItem(r)}
          viewTitle="View Leave Request"
          onDownload={() =>
            downloadRecordReport(
              `leave-${formatDateInput(r.startDate)}-${r._id.slice(-5)}.txt`,
              `Leave Request — ${employeeFullName(r.employeeId)}`,
              [
                ['Employee', employeeFullName(r.employeeId)],
                ['Leave Type', r.leaveType],
                ['Start Date', formatDate(r.startDate)],
                ['End Date', formatDate(r.endDate)],
                ['Days', `${r.days} day(s)`],
                ['Reason', r.reason || '—'],
                ['Reviewed By', r.approvedBy || '—'],
                ['Status', r.status],
              ]
            )
          }
          downloadTitle="Download Leave Request"
          onEdit={can('leaves', 'update') && r.status === 'Pending' ? () => openEdit(r) : undefined}
          reserveEditSpace={can('leaves', 'update')}
          onDelete={canDelete ? () => handleDelete(r._id) : undefined}
          extra={
            canApprove && r.status === 'Pending' ? (
              <>
                <button type="button" className="btn btn-sm btn-success" onClick={() => handleDecision(r._id, 'Approved')}>
                  <Check size={13} /> Approve
                </button>
                <button type="button" className="btn btn-sm btn-danger" onClick={() => handleDecision(r._id, 'Rejected')}>
                  <X size={13} /> Reject
                </button>
              </>
            ) : null
          }
        />
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Leave Applications"
        subtitle="Submit leave requests (auto-emailed to HR & Admin) and approve or reject with instant employee email alerts."
        actions={
          canCreate && user?.role !== 'Super Admin' && (
            <button type="button" className="btn btn-primary" onClick={openCreate}>
              <Plus size={16} /> Apply Leave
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
        <StatCard
          index={0}
          label="Annual Leave Balance"
          value={`${Math.max(0, 18 - approvedAnnual)} / 18d`}
          hint={`${approvedAnnual} days used`}
          icon={CalendarCheck2}
          tone="success"
        />
        <StatCard
          index={1}
          label="Sick Leave Balance"
          value={`${Math.max(0, 10 - approvedSick)} / 10d`}
          hint={`${approvedSick} days used`}
          icon={CalendarOff}
          tone="info"
        />
        <StatCard
          index={2}
          label="Pending Approvals"
          value={pendingCount}
          hint="Real-time email notifications active"
          icon={Clock}
          tone="warning"
        />
      </div>

      <div style={{ marginBottom: 18 }}>
        <AttendanceLeaveCalendar
          attendance={attendance}
          leaves={rows}
          holidays={holidays}
          employees={selfScoped ? [] : employees}
          selectedEmployeeId={calEmpId}
          onSelectEmployee={setCalEmpId}
          title="Leave, Work & Holiday Calendar"
        />
      </div>

      <DataTable
        columns={columns}
        rows={filtered}
        loading={loading}
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search employee or reason..."
        toolbarExtra={
          <div className="filter-pills">
            {['', 'Pending', 'Approved', 'Rejected'].map((st) => (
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
        title={editingId ? 'Edit Leave Application' : 'Submit Leave Application'}
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" form="leave-form" className="btn btn-primary" disabled={saving}>
              <CalendarOff size={15} /> {saving ? 'Submitting...' : editingId ? 'Save Changes' : 'Submit & Email HR'}
            </button>
          </>
        }
      >
        <form id="leave-form" onSubmit={handleSave} className="form-grid">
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
            label="Leave Type"
            value={form.leaveType}
            onChange={(v) => setForm({ ...form, leaveType: v })}
            options={['Annual', 'Sick', 'Casual', 'Maternity', 'Paternity', 'Unpaid']}
          />
          <TextInput label="Start Date" type="date" value={form.startDate} onChange={(v) => handleDateChange('startDate', v)} required />
          <TextInput label="End Date" type="date" value={form.endDate} onChange={(v) => handleDateChange('endDate', v)} required />
          <TextInput label="Total Days (Auto-calculated)" type="number" value={form.days} onChange={(v) => setForm({ ...form, days: v })} required />
          <TextAreaInput label="Reason" value={form.reason} onChange={(v) => setForm({ ...form, reason: v })} />
        </form>
      </Modal>

      <RecordDetailModal
        open={Boolean(viewItem)}
        onClose={() => setViewItem(null)}
        title={viewItem ? `Leave Request — ${employeeFullName(viewItem.employeeId)}` : 'Leave Details'}
        fields={
          viewItem
            ? [
                ['Employee', employeeFullName(viewItem.employeeId)],
                ['Leave Type', viewItem.leaveType],
                ['Start Date', formatDate(viewItem.startDate)],
                ['End Date', formatDate(viewItem.endDate)],
                ['Total Days', `${viewItem.days} day(s)`],
                ['Reason', viewItem.reason || '—'],
                ['Reviewed By', viewItem.approvedBy || '—'],
                ['Status', viewItem.status],
              ]
            : []
        }
        onDownload={
          viewItem
            ? () =>
                downloadRecordReport(
                  `leave-${formatDateInput(viewItem.startDate)}-${viewItem._id.slice(-5)}.txt`,
                  `Leave Request — ${employeeFullName(viewItem.employeeId)}`,
                  [
                    ['Employee', employeeFullName(viewItem.employeeId)],
                    ['Leave Type', viewItem.leaveType],
                    ['Start Date', formatDate(viewItem.startDate)],
                    ['End Date', formatDate(viewItem.endDate)],
                    ['Days', `${viewItem.days} day(s)`],
                    ['Reason', viewItem.reason || '—'],
                    ['Reviewed By', viewItem.approvedBy || '—'],
                    ['Status', viewItem.status],
                  ]
                )
            : undefined
        }
      />
    </div>
  );
}
