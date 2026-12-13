import { useEffect, useState } from 'react';
import { Plus, Clock, LogIn, LogOut, Camera, Upload, Users, CheckCircle2, Laptop } from 'lucide-react';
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
import { TextInput, SelectInput } from '../../components/FormFields';
import { formatDate, formatDateInput, employeeFullName } from '../../utils/formatters';
import { downloadRecordReport } from '../../utils/downloadRecord';
import { cleanPayload, extractErrorMessage } from '../../utils/payload';

const EMPTY_ATT = {
  employeeId: '',
  date: formatDateInput(new Date()),
  checkIn: '09:00',
  checkOut: '18:00',
  hoursWorked: 9,
  overtimeHours: 0,
  selfieUrl: '',
  status: 'Present',
  notes: '',
};

export default function AttendancePage() {
  const { can, isSelfScoped, user } = useAuth();
  const { syncTick } = useRealtime();
  const canCreate = can('attendance', 'create');
  const canUpdate = can('attendance', 'update');
  const canDelete = can('attendance', 'delete');
  const selfScoped = isSelfScoped('attendance', 'create');

  const [rows, setRows] = useState([]);
  const [leaves, setLeaves] = useState([]);
  const [holidays, setHolidays] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [calEmpId, setCalEmpId] = useState('');
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [previewSelfie, setPreviewSelfie] = useState(null);
  const [viewItem, setViewItem] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_ATT);
  const [feedback, setFeedback] = useState({ error: '', success: '' });
  const [saving, setSaving] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [att, lv, hols, emps] = await Promise.all([
        hrApi.attendance.list(),
        hrApi.leaves.list().catch(() => []),
        hrApi.holidays.list().catch(() => []),
        can('employees', 'read') ? hrApi.employees.list().catch(() => []) : Promise.resolve([]),
      ]);
      setRows(att);
      setLeaves(lv);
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
    const defaultEmp = selfScoped ? user?.employeeId?._id || user?.employeeId || '' : employees[0]?._id || '';
    setForm({ ...EMPTY_ATT, employeeId: defaultEmp, selfieUrl: user?.lastLoginSelfie || '' });
    setModalOpen(true);
  };

  const openEdit = (row) => {
    setEditingId(row._id);
    setForm({
      ...EMPTY_ATT,
      ...row,
      employeeId: row.employeeId?._id || row.employeeId || '',
      date: formatDateInput(row.date),
    });
    setModalOpen(true);
  };

  const handleSelfieUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setForm((prev) => ({ ...prev, selfieUrl: reader.result }));
    };
    reader.readAsDataURL(file);
  };

  const handleClockIn = async () => {
    setFeedback({ error: '', success: '' });
    try {
      await hrApi.clockIn({ selfieUrl: user?.lastLoginSelfie || '' });
      setFeedback({ error: '', success: 'Checked in for today.' });
      loadData();
    } catch (err) {
      setFeedback({ error: extractErrorMessage(err), success: '' });
    }
  };

  const handleClockOut = async () => {
    setFeedback({ error: '', success: '' });
    try {
      await hrApi.clockOut({});
      setFeedback({ error: '', success: 'Checked out for today.' });
      loadData();
    } catch (err) {
      setFeedback({ error: extractErrorMessage(err), success: '' });
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFeedback({ error: '', success: '' });
    setSaving(true);
    try {
      const payload = cleanPayload(form);
      if (editingId) {
        await hrApi.attendance.update(editingId, payload);
        setFeedback({ error: '', success: 'Attendance updated.' });
      } else {
        await hrApi.attendance.create(payload);
        setFeedback({ error: '', success: 'Attendance logged.' });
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
    if (!window.confirm('Delete this attendance entry?')) return;
    try {
      await hrApi.attendance.remove(id);
      setFeedback({ error: '', success: 'Attendance deleted.' });
      loadData();
    } catch (err) {
      setFeedback({ error: extractErrorMessage(err), success: '' });
    }
  };

  const presentCount = rows.filter((r) => r.status === 'Present').length;
  const wfhCount = rows.filter((r) => r.status === 'Work From Home').length;
  const totalHours = rows.reduce((s, r) => s + Number(r.hoursWorked || 0), 0).toFixed(1);
  const totalOt = rows.reduce((s, r) => s + Number(r.overtimeHours || 0), 0).toFixed(1);

  const filtered = rows.filter((r) => {
    const matchesSearch = employeeFullName(r.employeeId).toLowerCase().includes(search.toLowerCase());
    const matchesStatus = !statusFilter || r.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const columns = [
    {
      key: 'selfie',
      header: 'Selfie',
      render: (r) =>
        r.selfieUrl ? (
          <img
            src={r.selfieUrl}
            alt={employeeFullName(r.employeeId)}
            className="selfie-thumb"
            style={{ cursor: 'pointer' }}
            onClick={() => setPreviewSelfie(r)}
            title="Click to inspect login selfie"
          />
        ) : (
          <div
            style={{
              width: 36,
              height: 36,
              borderRadius: '50%',
              background: '#f1f5f9',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--text-muted)',
            }}
          >
            <Camera size={15} />
          </div>
        ),
    },
    {
      key: 'employee',
      header: 'Employee',
      render: (r) => (
        <div>
          <div style={{ fontWeight: 600 }}>{employeeFullName(r.employeeId)}</div>
          <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-muted)' }}>
            {r.employeeId?.employeeCode || ''}
          </div>
        </div>
      ),
    },
    { key: 'date', header: 'Date', render: (r) => formatDate(r.date) },
    { key: 'checkIn', header: 'Check In' },
    {
      key: 'break',
      header: 'Break',
      render: (r) =>
        r.isOnBreak ? (
          <span className="badge badge-warning">On Break ({r.totalBreakMinutes || 0}m)</span>
        ) : (
          `${r.totalBreakMinutes || 0}m`
        ),
    },
    { key: 'checkOut', header: 'Check Out' },
    {
      key: 'hours',
      header: 'Hours / OT',
      render: (r) => `${r.hoursWorked}h${r.overtimeHours > 0 ? ` (+${r.overtimeHours}h OT)` : ''}`,
    },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge value={r.status} /> },
    { key: 'notes', header: 'Notes' },
    ...(user?.role !== 'Employee'
      ? [
          {
            key: 'actions',
            header: 'Actions',
            render: (r) => (
              <TableActions
                onView={() => setViewItem(r)}
                viewTitle="View Attendance"
                onDownload={() =>
                  downloadRecordReport(
                    `attendance-${formatDateInput(r.date)}-${r._id.slice(-5)}.txt`,
                    `Attendance Log — ${employeeFullName(r.employeeId)}`,
                    [
                      ['Employee', employeeFullName(r.employeeId)],
                      ['Date', formatDate(r.date)],
                      ['Check In', r.checkIn || '—'],
                      ['Check Out', r.checkOut || '—'],
                      ['Break Time', `${r.totalBreakMinutes || 0} mins${r.isOnBreak ? ' (Currently On Break)' : ''}`],
                      ['Hours Worked', `${r.hoursWorked || 0}h`],
                      ['Overtime Hours', `${r.overtimeHours || 0}h`],
                      ['Status', r.status],
                      ['Notes', r.notes || '—'],
                    ]
                  )
                }
                downloadTitle="Download Attendance"
                onEdit={canUpdate ? () => openEdit(r) : undefined}
                onDelete={canDelete ? () => handleDelete(r._id) : undefined}
              />
            ),
          },
        ]
      : []),
  ];

  return (
    <div>
      <PageHeader
        title="Attendance Tracking & Login Selfies"
        subtitle="Real-time check-ins with login selfie verification, shift hours, and overtime calculation."
        actions={
          canCreate && user?.role === 'HR Admin' ? (
            <>
              <button type="button" className="btn btn-secondary" onClick={handleClockIn}>
                <LogIn size={15} /> Clock In
              </button>
              <button type="button" className="btn btn-secondary" onClick={handleClockOut}>
                <LogOut size={15} /> Clock Out
              </button>
              <button type="button" className="btn btn-primary" onClick={openCreate}>
                <Plus size={16} /> Log Attendance
              </button>
            </>
          ) : null
        }
      />

      <AlertBanner
        error={feedback.error}
        success={feedback.success}
        onClear={() => setFeedback({ error: '', success: '' })}
      />

      <div className="stats-grid">
        <StatCard index={0} label="Attendance Records" value={rows.length} hint="Tracked sessions" icon={Users} tone="primary" />
        <StatCard index={1} label="On-Site Present" value={presentCount} hint="Verified check-ins" icon={CheckCircle2} tone="success" />
        <StatCard index={2} label="Work From Home" value={wfhCount} hint="Remote shifts" icon={Laptop} tone="info" />
        <StatCard index={3} label="Logged Hours / OT" value={`${totalHours}h`} hint={`+${totalOt}h overtime included in payroll`} icon={Clock} tone="warning" />
      </div>

      <div style={{ marginBottom: 18 }}>
        <AttendanceLeaveCalendar
          attendance={rows}
          leaves={leaves}
          holidays={holidays}
          employees={selfScoped ? [] : employees}
          selectedEmployeeId={calEmpId}
          onSelectEmployee={setCalEmpId}
          title="Attendance, Leave & Holiday Calendar"
        />
      </div>

      <DataTable
        columns={columns}
        rows={filtered}
        loading={loading}
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search employee..."
        toolbarExtra={
          <select
            className="form-control"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">All Statuses</option>
            {['Present', 'Work From Home', 'Late', 'Half Day', 'Absent'].map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        }
      />

      <Modal
        open={Boolean(previewSelfie)}
        onClose={() => setPreviewSelfie(null)}
        title="Attendance Selfie Verification"
        footer={
          <button type="button" className="btn btn-secondary" onClick={() => setPreviewSelfie(null)}>
            Close
          </button>
        }
      >
        {previewSelfie && (
          <div style={{ textAlign: 'center' }}>
            <img
              src={previewSelfie.selfieUrl}
              alt={employeeFullName(previewSelfie.employeeId)}
              style={{ width: 220, height: 220, borderRadius: 16, objectFit: 'cover', border: '3px solid var(--primary)' }}
            />
            <div style={{ fontWeight: 700, fontSize: 'var(--fs-md)', marginTop: 12 }}>
              {employeeFullName(previewSelfie.employeeId)}
            </div>
            <div style={{ fontSize: 'var(--fs-sm)', color: 'var(--text-muted)', marginTop: 4 }}>
              {formatDate(previewSelfie.date)} • Check In: {previewSelfie.checkIn} • {previewSelfie.notes}
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Update Attendance' : 'Log Attendance with Selfie'}
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" form="att-form" className="btn btn-primary" disabled={saving}>
              <Clock size={15} /> {saving ? 'Saving...' : 'Save Record'}
            </button>
          </>
        }
      >
        <form id="att-form" onSubmit={handleSave} className="form-grid">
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
          <TextInput label="Check In" value={form.checkIn} onChange={(v) => setForm({ ...form, checkIn: v })} placeholder="09:00" />
          <TextInput label="Check Out" value={form.checkOut} onChange={(v) => setForm({ ...form, checkOut: v })} placeholder="18:00" />
          <TextInput label="Hours Worked" type="number" value={form.hoursWorked} onChange={(v) => setForm({ ...form, hoursWorked: v })} />
          <TextInput label="Overtime Hours" type="number" value={form.overtimeHours} onChange={(v) => setForm({ ...form, overtimeHours: v })} />
          <SelectInput
            label="Status"
            value={form.status}
            onChange={(v) => setForm({ ...form, status: v })}
            options={['Present', 'Work From Home', 'Late', 'Half Day', 'Absent']}
          />
          <TextInput label="Notes" value={form.notes} onChange={(v) => setForm({ ...form, notes: v })} />
          <div className="form-group full">
            <label className="form-label">Verification Selfie</label>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              {form.selfieUrl && <img src={form.selfieUrl} alt="Selfie" className="selfie-thumb" />}
              <label className="btn btn-sm btn-secondary" style={{ cursor: 'pointer' }}>
                <Upload size={14} /> Upload Selfie Photo
                <input type="file" accept="image/*" hidden onChange={handleSelfieUpload} />
              </label>
            </div>
          </div>
        </form>
      </Modal>

      <RecordDetailModal
        open={Boolean(viewItem)}
        onClose={() => setViewItem(null)}
        title={viewItem ? `Attendance — ${employeeFullName(viewItem.employeeId)}` : 'Attendance Details'}
        fields={
          viewItem
            ? [
                ['Employee', employeeFullName(viewItem.employeeId)],
                ['Date', formatDate(viewItem.date)],
                ['Check In', viewItem.checkIn || '—'],
                ['Check Out', viewItem.checkOut || '—'],
                ['Break Time', `${viewItem.totalBreakMinutes || 0} mins${viewItem.isOnBreak ? ' (Currently On Break)' : ''}`],
                ['Hours Worked', `${viewItem.hoursWorked || 0}h`],
                ['Overtime Hours', `${viewItem.overtimeHours || 0}h`],
                ['Status', viewItem.status],
                ['Notes', viewItem.notes || '—'],
              ]
            : []
        }
        onDownload={
          viewItem
            ? () =>
                downloadRecordReport(
                  `attendance-${formatDateInput(viewItem.date)}-${viewItem._id.slice(-5)}.txt`,
                  `Attendance Log — ${employeeFullName(viewItem.employeeId)}`,
                  [
                    ['Employee', employeeFullName(viewItem.employeeId)],
                    ['Date', formatDate(viewItem.date)],
                    ['Check In', viewItem.checkIn || '—'],
                    ['Check Out', viewItem.checkOut || '—'],
                    ['Break Time', `${viewItem.totalBreakMinutes || 0} mins`],
                    ['Hours Worked', `${viewItem.hoursWorked || 0}h`],
                    ['Overtime Hours', `${viewItem.overtimeHours || 0}h`],
                    ['Status', viewItem.status],
                    ['Notes', viewItem.notes || '—'],
                  ]
                )
            : undefined
        }
        extraContent={
          viewItem?.selfieUrl ? (
            <div style={{ marginTop: 14, textAlign: 'center' }}>
              <img
                src={viewItem.selfieUrl}
                alt="Check-in selfie"
                style={{ width: 150, height: 150, objectFit: 'cover', borderRadius: 12, border: '2px solid var(--primary)' }}
              />
            </div>
          ) : null
        }
      />
    </div>
  );
}
