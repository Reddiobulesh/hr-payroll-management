import { useEffect, useState } from 'react';
import { Plus, Users, Upload } from 'lucide-react';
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
import { formatCurrency, formatDate, formatDateInput, getInitials } from '../../utils/formatters';
import { downloadRecordReport } from '../../utils/downloadRecord';
import { cleanPayload, extractErrorMessage } from '../../utils/payload';

const EMPTY_EMP = {
  employeeCode: '',
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  departmentId: '',
  designationId: '',
  shiftId: '',
  salaryStructureId: '',
  ctc: 1200000,
  joinDate: formatDateInput(new Date()),
  employmentType: 'Full-Time',
  workLocation: 'Bengaluru HQ',
  bankName: 'HDFC Bank',
  bankAccountLast4: '1234',
  panNumber: '',
  avatarUrl: '',
  status: 'Active',
};

export default function EmployeesPage() {
  const { can, isSelfScoped } = useAuth();
  const { syncTick } = useRealtime();
  const canCreate = can('employees', 'create');
  const canUpdate = can('employees', 'update');
  const canDelete = can('employees', 'delete');
  const selfEditOnly = isSelfScoped('employees', 'update');

  const [rows, setRows] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [designations, setDesignations] = useState([]);
  const [shifts, setShifts] = useState([]);
  const [structures, setStructures] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [profileEmp, setProfileEmp] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_EMP);
  const [feedback, setFeedback] = useState({ error: '', success: '' });
  const [saving, setSaving] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [emps, depts, desigs, shfs, strs] = await Promise.all([
        hrApi.employees.list(),
        hrApi.departments.list().catch(() => []),
        hrApi.designations.list().catch(() => []),
        hrApi.shifts.list().catch(() => []),
        hrApi.salaryStructures.list().catch(() => []),
      ]);
      setRows(emps);
      setDepartments(depts);
      setDesignations(desigs);
      setShifts(shfs);
      setStructures(strs);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [syncTick]);

  const openCreate = () => {
    setEditingId(null);
    setForm({
      ...EMPTY_EMP,
      employeeCode: `EMP-${1001 + rows.length}`,
      departmentId: departments[0]?._id || '',
      designationId: designations[0]?._id || '',
      shiftId: shifts[0]?._id || '',
      salaryStructureId: structures[0]?._id || '',
    });
    setModalOpen(true);
  };

  const openEdit = (row) => {
    setEditingId(row._id);
    setForm({
      ...EMPTY_EMP,
      ...row,
      departmentId: row.departmentId?._id || row.departmentId || '',
      designationId: row.designationId?._id || row.designationId || '',
      shiftId: row.shiftId?._id || row.shiftId || '',
      salaryStructureId: row.salaryStructureId?._id || row.salaryStructureId || '',
      joinDate: formatDateInput(row.joinDate),
    });
    setModalOpen(true);
  };

  const handlePhotoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setForm((prev) => ({ ...prev, avatarUrl: reader.result }));
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFeedback({ error: '', success: '' });
    setSaving(true);
    try {
      const payload = selfEditOnly
        ? {
            phone: form.phone,
            workLocation: form.workLocation,
            bankName: form.bankName,
            bankAccountLast4: form.bankAccountLast4,
            avatarUrl: form.avatarUrl,
          }
        : cleanPayload(form);
      if (!payload.shiftId) delete payload.shiftId;
      if (!payload.salaryStructureId) delete payload.salaryStructureId;

      if (editingId) {
        await hrApi.employees.update(editingId, payload);
        setFeedback({ error: '', success: 'Employee profile updated.' });
      } else {
        await hrApi.employees.create(payload);
        setFeedback({ error: '', success: 'New employee created.' });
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
    if (!window.confirm('Delete this employee record?')) return;
    setFeedback({ error: '', success: '' });
    try {
      await hrApi.employees.remove(id);
      setFeedback({ error: '', success: 'Employee record deleted.' });
      loadData();
    } catch (err) {
      setFeedback({ error: extractErrorMessage(err), success: '' });
    }
  };

  const filtered = rows.filter((r) => {
    const q = search.toLowerCase();
    const matchesSearch =
      !q ||
      `${r.firstName} ${r.lastName}`.toLowerCase().includes(q) ||
      r.employeeCode?.toLowerCase().includes(q) ||
      r.email?.toLowerCase().includes(q);
    const matchesDept = !deptFilter || (r.departmentId?._id || r.departmentId) === deptFilter;
    return matchesSearch && matchesDept;
  });

  const columns = [
    {
      key: 'name',
      header: 'Employee',
      render: (r) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {r.avatarUrl ? (
            <img src={r.avatarUrl} alt={`${r.firstName} ${r.lastName}`} className="selfie-thumb" />
          ) : (
            <div
              style={{
                width: 36,
                height: 36,
                borderRadius: '50%',
                background: 'var(--primary-soft)',
                color: 'var(--primary)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 700,
                fontSize: 'var(--fs-xs)',
              }}
            >
              {getInitials(`${r.firstName} ${r.lastName}`)}
            </div>
          )}
          <div>
            <div style={{ fontWeight: 600 }}>
              {r.firstName} {r.lastName}
            </div>
            <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-muted)' }}>
              {r.employeeCode} • {r.email}
            </div>
          </div>
        </div>
      ),
    },
    {
      key: 'department',
      header: 'Department & Role',
      render: (r) => (
        <div>
          <div style={{ fontWeight: 600 }}>{r.designationId?.title || '—'}</div>
          <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-muted)' }}>{r.departmentId?.name || '—'}</div>
        </div>
      ),
    },
    {
      key: 'ctc',
      header: 'Annual CTC',
      render: (r) => <span style={{ fontWeight: 600 }}>{formatCurrency(r.ctc)}</span>,
    },
    {
      key: 'employmentType',
      header: 'Type / Location',
      render: (r) => (
        <div>
          <div>{r.employmentType}</div>
          <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-muted)' }}>{r.workLocation}</div>
        </div>
      ),
    },
    {
      key: 'joinDate',
      header: 'Joined',
      render: (r) => formatDate(r.joinDate),
    },
    {
      key: 'status',
      header: 'Status',
      render: (r) => <StatusBadge value={r.status} />,
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (r) => (
        <TableActions
          onView={() => setProfileEmp(r)}
          viewTitle="View Profile"
          onDownload={() =>
            downloadRecordReport(
              `employee-${r.employeeCode || r._id}.txt`,
              `Employee Profile — ${r.firstName} ${r.lastName}`,
              [
                ['Employee Code', r.employeeCode],
                ['Name', `${r.firstName} ${r.lastName}`],
                ['Email', r.email],
                ['Phone', r.phone],
                ['Department', r.departmentId?.name || '—'],
                ['Designation', r.designationId?.title || '—'],
                ['Shift', r.shiftId?.name || '—'],
                ['Annual CTC', formatCurrency(r.ctc)],
                ['Employment Type', r.employmentType],
                ['Work Location', r.workLocation],
                ['Join Date', formatDate(r.joinDate)],
                ['Bank', `${r.bankName || '—'} (****${r.bankAccountLast4 || '—'})`],
                ['PAN Number', r.panNumber || '—'],
                ['Status', r.status],
              ]
            )
          }
          downloadTitle="Download Profile"
          onEdit={canUpdate ? () => openEdit(r) : undefined}
          onDelete={canDelete ? () => handleDelete(r._id) : undefined}
        />
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Employee Profiles"
        subtitle={`Manage ${rows.length} employee profile(s), compensation bands, shifts, and department assignments.`}
        actions={
          canCreate && (
            <button type="button" className="btn btn-primary" onClick={openCreate}>
              <Plus size={16} /> Add Employee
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
        searchPlaceholder="Search by name, code, or email..."
        toolbarExtra={
          departments.length > 0 && (
            <select
              className="form-control"
              value={deptFilter}
              onChange={(e) => setDeptFilter(e.target.value)}
              style={{ minWidth: 0 }}
            >
              <option value="">All Departments</option>
              {departments.map((d) => (
                <option key={d._id} value={d._id}>
                  {d.name}
                </option>
              ))}
            </select>
          )
        }
      />

      {/* Employee Profile Detail Modal */}
      <Modal
        open={Boolean(profileEmp)}
        onClose={() => setProfileEmp(null)}
        title="Employee Profile"
        size="lg"
        footer={
          <button type="button" className="btn btn-secondary" onClick={() => setProfileEmp(null)}>
            Close
          </button>
        }
      >
        {profileEmp && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 16, padding: 16, borderRadius: 12, background: 'var(--bg-subtle)', border: '1px solid var(--border)', flexWrap: 'wrap' }}>
              {profileEmp.avatarUrl ? (
                <img src={profileEmp.avatarUrl} alt={profileEmp.firstName} style={{ width: 64, height: 64, borderRadius: '50%', objectFit: 'cover', border: '3px solid var(--primary)', flexShrink: 0 }} />
              ) : (
                <div className="brand-logo" style={{ width: 58, height: 58, borderRadius: '50%', fontSize: 20, flexShrink: 0 }}>
                  {getInitials(`${profileEmp.firstName} ${profileEmp.lastName}`)}
                </div>
              )}
              <div style={{ flex: '1 1 180px', minWidth: 0 }}>
                <div style={{ fontSize: 'var(--fs-lg)', fontWeight: 800 }}>
                  {profileEmp.firstName} {profileEmp.lastName}
                </div>
                <div style={{ fontSize: 'var(--fs-sm)', color: 'var(--text-secondary)' }}>
                  {profileEmp.designationId?.title || '—'} • {profileEmp.departmentId?.name || '—'}
                </div>
                <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-muted)', marginTop: 4 }}>
                  {profileEmp.employeeCode} • {profileEmp.email} • {profileEmp.phone || 'No phone'}
                </div>
              </div>
              <StatusBadge value={profileEmp.status} />
            </div>

            <div className="grid-2" style={{ marginBottom: 0 }}>
              <div className="card card-body">
                <h4 style={{ fontSize: 'var(--fs-sm)', marginBottom: 10 }}>Work & Shift Details</h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 7, fontSize: 'var(--fs-sm)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                    <span style={{ color: 'var(--text-muted)' }}>Employment Type</span>
                    <strong>{profileEmp.employmentType}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                    <span style={{ color: 'var(--text-muted)' }}>Work Location</span>
                    <strong>{profileEmp.workLocation}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                    <span style={{ color: 'var(--text-muted)' }}>Join Date</span>
                    <strong>{formatDate(profileEmp.joinDate)}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                    <span style={{ color: 'var(--text-muted)' }}>Assigned Shift</span>
                    <strong>
                      {profileEmp.shiftId?.name || 'General'} ({profileEmp.shiftId?.startTime || '09:00'} - {profileEmp.shiftId?.endTime || '18:00'})
                    </strong>
                  </div>
                </div>
              </div>

              <div className="card card-body">
                <h4 style={{ fontSize: 'var(--fs-sm)', marginBottom: 10 }}>Compensation & Banking</h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 7, fontSize: 'var(--fs-sm)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                    <span style={{ color: 'var(--text-muted)' }}>Annual CTC</span>
                    <strong style={{ color: 'var(--success)' }}>{formatCurrency(profileEmp.ctc)}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                    <span style={{ color: 'var(--text-muted)' }}>Est. Monthly Gross</span>
                    <strong>{formatCurrency(Math.round((profileEmp.ctc || 0) / 12))}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                    <span style={{ color: 'var(--text-muted)' }}>Salary Structure</span>
                    <strong>{profileEmp.salaryStructureId?.name || 'Standard'}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                    <span style={{ color: 'var(--text-muted)' }}>Bank Account</span>
                    <strong>{profileEmp.bankName} •••• {profileEmp.bankAccountLast4}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                    <span style={{ color: 'var(--text-muted)' }}>PAN</span>
                    <strong>{profileEmp.panNumber || '—'}</strong>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Add / Edit Employee Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Employee Profile' : 'Onboard New Employee'}
        size="lg"
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" form="employee-form" className="btn btn-primary" disabled={saving}>
              <Users size={15} /> {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Create Employee'}
            </button>
          </>
        }
      >
        <form id="employee-form" onSubmit={handleSave} className="form-grid">
          <TextInput label="Employee Code" value={form.employeeCode} onChange={(v) => setForm({ ...form, employeeCode: v })} required disabled={selfEditOnly || (!canCreate && !editingId)} />
          <SelectInput
            label="Employment Status"
            value={form.status}
            onChange={(v) => setForm({ ...form, status: v })}
            options={['Active', 'On Leave', 'Probation', 'Terminated']}
            required
          />
          <TextInput label="First Name" value={form.firstName} onChange={(v) => setForm({ ...form, firstName: v })} required disabled={selfEditOnly} />
          <TextInput label="Last Name" value={form.lastName} onChange={(v) => setForm({ ...form, lastName: v })} required disabled={selfEditOnly} />
          <TextInput label="Work Email" type="email" value={form.email} onChange={(v) => setForm({ ...form, email: v })} required disabled={selfEditOnly} />
          <TextInput label="Phone" value={form.phone} onChange={(v) => setForm({ ...form, phone: v })} />
          {!selfEditOnly && departments.length > 0 && (
            <SelectInput
              label="Department"
              value={form.departmentId}
              onChange={(v) => setForm({ ...form, departmentId: v })}
              options={departments.map((d) => ({ value: d._id, label: d.name }))}
            />
          )}
          {!selfEditOnly && designations.length > 0 && (
            <SelectInput
              label="Designation"
              value={form.designationId}
              onChange={(v) => setForm({ ...form, designationId: v })}
              options={designations.map((d) => ({ value: d._id, label: `${d.title}${d.departmentId?.name ? ` (${d.departmentId.name})` : ''}` }))}
            />
          )}
          {!selfEditOnly && shifts.length > 0 && (
            <SelectInput
              label="Shift"
              value={form.shiftId}
              onChange={(v) => setForm({ ...form, shiftId: v })}
              options={shifts.map((s) => ({ value: s._id, label: `${s.name} (${s.startTime}-${s.endTime})` }))}
            />
          )}
          {!selfEditOnly && structures.length > 0 && (
            <SelectInput
              label="Salary Structure"
              value={form.salaryStructureId}
              onChange={(v) => setForm({ ...form, salaryStructureId: v })}
              options={structures.map((s) => ({ value: s._id, label: s.name }))}
            />
          )}
          {!selfEditOnly && (
            <TextInput label="Annual CTC (INR)" type="number" value={form.ctc} onChange={(v) => setForm({ ...form, ctc: v })} required />
          )}
          {!selfEditOnly && (
            <TextInput label="Join Date" type="date" value={form.joinDate} onChange={(v) => setForm({ ...form, joinDate: v })} />
          )}
          {!selfEditOnly && (
            <SelectInput
              label="Employment Type"
              value={form.employmentType}
              onChange={(v) => setForm({ ...form, employmentType: v })}
              options={['Full-Time', 'Part-Time', 'Contract', 'Intern']}
            />
          )}
          <TextInput label="Work Location" value={form.workLocation} onChange={(v) => setForm({ ...form, workLocation: v })} />
          <TextInput label="Bank Name" value={form.bankName} onChange={(v) => setForm({ ...form, bankName: v })} />
          <TextInput label="Account Last 4 Digits" value={form.bankAccountLast4} onChange={(v) => setForm({ ...form, bankAccountLast4: v })} />
          <div className="form-group full">
            <label className="form-label">Employee Profile Photo</label>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              {form.avatarUrl && <img src={form.avatarUrl} alt="Avatar" className="selfie-thumb" />}
              <label className="btn btn-sm btn-secondary" style={{ cursor: 'pointer' }}>
                <Upload size={14} /> Upload Photo
                <input type="file" accept="image/*" hidden onChange={handlePhotoUpload} />
              </label>
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
}
