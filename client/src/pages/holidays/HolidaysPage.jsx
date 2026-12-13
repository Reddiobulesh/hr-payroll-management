import { useEffect, useState } from 'react';
import { CalendarHeart, Plus, Sparkles, CalendarCheck2, MapPin } from 'lucide-react';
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
import { formatDate, formatDateInput } from '../../utils/formatters';
import { downloadRecordReport } from '../../utils/downloadRecord';
import { cleanPayload, extractErrorMessage } from '../../utils/payload';

const EMPTY_HOLIDAY = {
  name: '',
  date: formatDateInput(new Date()),
  type: 'National',
  location: 'All Locations',
  description: '',
  status: 'Active',
};

export default function HolidaysPage() {
  const { can } = useAuth();
  const { syncTick } = useRealtime();
  const canCreate = can('holidays', 'create');
  const canUpdate = can('holidays', 'update');
  const canDelete = can('holidays', 'delete');

  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [viewItem, setViewItem] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_HOLIDAY);
  const [feedback, setFeedback] = useState({ error: '', success: '' });
  const [saving, setSaving] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      setRows(await hrApi.holidays.list());
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [syncTick]);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_HOLIDAY);
    setModalOpen(true);
  };

  const openEdit = (row) => {
    setEditingId(row._id);
    setForm({
      ...EMPTY_HOLIDAY,
      ...row,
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
        await hrApi.holidays.update(editingId, payload);
        setFeedback({ error: '', success: 'Holiday updated.' });
      } else {
        await hrApi.holidays.create(payload);
        setFeedback({ error: '', success: 'Holiday added to calendar.' });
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
    if (!window.confirm('Delete this holiday from the calendar?')) return;
    try {
      await hrApi.holidays.remove(id);
      setFeedback({ error: '', success: 'Holiday deleted.' });
      loadData();
    } catch (err) {
      setFeedback({ error: extractErrorMessage(err), success: '' });
    }
  };

  const todayTime = new Date().setHours(0, 0, 0, 0);
  const nationalCount = rows.filter((r) => r.type === 'National').length;
  const upcomingCount = rows.filter((r) => new Date(r.date).getTime() >= todayTime && r.status === 'Active').length;
  const companyCount = rows.filter((r) => ['Company', 'Optional'].includes(r.type)).length;

  const filtered = rows.filter((r) => {
    const matchesSearch = `${r.name} ${r.type} ${r.location} ${r.description}`
      .toLowerCase()
      .includes(search.toLowerCase());
    const matchesType = !typeFilter || r.type === typeFilter;
    return matchesSearch && matchesType;
  });

  const downloadHoliday = (r) =>
    downloadRecordReport(
      `holiday-${formatDateInput(r.date)}-${r._id.slice(-5)}.txt`,
      `Holiday Schedule — ${r.name}`,
      [
        ['Holiday Name', r.name],
        ['Date', formatDate(r.date)],
        ['Type', r.type],
        ['Location', r.location || 'All Locations'],
        ['Status', r.status],
        ['Description', r.description || '—'],
      ]
    );

  const columns = [
    {
      key: 'name',
      header: 'Holiday Name',
      render: (r) => (
        <div>
          <div style={{ fontWeight: 700 }}>{r.name}</div>
          <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-muted)' }}>
            {r.description || 'Company observed holiday'}
          </div>
        </div>
      ),
    },
    { key: 'date', header: 'Date', render: (r) => <strong>{formatDate(r.date)}</strong> },
    {
      key: 'type',
      header: 'Category',
      render: (r) => (
        <span
          className={`badge ${
            r.type === 'National'
              ? 'badge-primary'
              : r.type === 'Company'
              ? 'badge-success'
              : r.type === 'Optional'
              ? 'badge-warning'
              : 'badge-info'
          }`}
        >
          {r.type}
        </span>
      ),
    },
    { key: 'location', header: 'Location' },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge value={r.status} /> },
    {
      key: 'actions',
      header: 'Actions',
      render: (r) => (
        <TableActions
          onView={() => setViewItem(r)}
          viewTitle="View Holiday"
          onDownload={() => downloadHoliday(r)}
          downloadTitle="Download Holiday"
          onEdit={canUpdate ? () => openEdit(r) : undefined}
          onDelete={canDelete ? () => handleDelete(r._id) : undefined}
        />
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Company Holiday Calendar"
        subtitle="Annual public holidays, national observances, company events, and optional days synced live across every calendar."
        actions={
          canCreate && (
            <button type="button" className="btn btn-primary" onClick={openCreate}>
              <Plus size={16} /> Add Holiday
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
          label="Total Holidays"
          value={rows.length}
          hint="Configured annual schedule"
          icon={CalendarHeart}
          tone="primary"
        />
        <StatCard
          index={1}
          label="National Holidays"
          value={nationalCount}
          hint="Mandatory public observances"
          icon={CalendarCheck2}
          tone="success"
        />
        <StatCard
          index={2}
          label="Upcoming Holidays"
          value={upcomingCount}
          hint="Remaining this calendar year"
          icon={Sparkles}
          tone="warning"
        />
        <StatCard
          index={3}
          label="Company & Optional"
          value={companyCount}
          hint="Floating / organizational days"
          icon={MapPin}
          tone="info"
        />
      </div>

      <AttendanceLeaveCalendar
        holidays={rows}
        title="Official Holiday Calendar View"
      />

      <DataTable
        columns={columns}
        rows={filtered}
        loading={loading}
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search holidays by name or location..."
        toolbarExtra={
          <div className="filter-pills">
            {['', 'National', 'Company', 'Regional', 'Optional'].map((t) => (
              <button
                key={t || 'all'}
                type="button"
                className={`pill-btn ${typeFilter === t ? 'active' : ''}`}
                onClick={() => setTypeFilter(t)}
              >
                {t || 'All Types'}
              </button>
            ))}
          </div>
        }
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Holiday' : 'Add Company / Public Holiday'}
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" form="holiday-form" className="btn btn-primary" disabled={saving}>
              <CalendarHeart size={15} /> {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Save Holiday'}
            </button>
          </>
        }
      >
        <form id="holiday-form" onSubmit={handleSave} className="form-grid">
          <TextInput label="Holiday Name" value={form.name} onChange={(v) => setForm({ ...form, name: v })} required />
          <TextInput label="Date" type="date" value={form.date} onChange={(v) => setForm({ ...form, date: v })} required />
          <SelectInput
            label="Type"
            value={form.type}
            onChange={(v) => setForm({ ...form, type: v })}
            options={['National', 'Company', 'Regional', 'Optional']}
          />
          <TextInput label="Applicable Location" value={form.location} onChange={(v) => setForm({ ...form, location: v })} />
          <SelectInput label="Status" value={form.status} onChange={(v) => setForm({ ...form, status: v })} options={['Active', 'Inactive']} />
          <TextAreaInput label="Description / Notes" value={form.description} onChange={(v) => setForm({ ...form, description: v })} />
        </form>
      </Modal>

      <RecordDetailModal
        open={Boolean(viewItem)}
        onClose={() => setViewItem(null)}
        title={viewItem ? `Holiday — ${viewItem.name}` : 'Holiday Details'}
        fields={
          viewItem
            ? [
                ['Holiday Name', viewItem.name],
                ['Date', formatDate(viewItem.date)],
                ['Type', viewItem.type],
                ['Location', viewItem.location || 'All Locations'],
                ['Status', viewItem.status],
                ['Description', viewItem.description || '—'],
              ]
            : []
        }
        onDownload={viewItem ? () => downloadHoliday(viewItem) : undefined}
      />
    </div>
  );
}
