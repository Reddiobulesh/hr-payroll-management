import { useEffect, useState } from 'react';
import { Plus, Check, Bell } from 'lucide-react';
import { hrApi } from '../../api/hrApi';
import { useAuth } from '../../context/AuthContext';
import { useRealtime } from '../../context/RealtimeContext';
import PageHeader from '../../components/PageHeader';
import AlertBanner from '../../components/AlertBanner';
import Modal from '../../components/Modal';
import RecordDetailModal from '../../components/RecordDetailModal';
import TableActions from '../../components/TableActions';
import { TextInput, SelectInput, TextAreaInput } from '../../components/FormFields';
import { formatDateTime } from '../../utils/formatters';
import { downloadRecordReport } from '../../utils/downloadRecord';
import { extractErrorMessage } from '../../utils/payload';

const EMPTY_NOTIF = {
  title: '',
  message: '',
  type: 'Announcement',
  recipientRole: 'All',
  isRead: false,
};

export default function NotificationsPage() {
  const { can } = useAuth();
  const { syncTick } = useRealtime();
  const canCreate = can('notifications', 'create');
  const canUpdate = can('notifications', 'update');
  const canDelete = can('notifications', 'delete');

  const [rows, setRows] = useState([]);
  const [typeFilter, setTypeFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [viewItem, setViewItem] = useState(null);
  const [form, setForm] = useState(EMPTY_NOTIF);
  const [feedback, setFeedback] = useState({ error: '', success: '' });
  const [saving, setSaving] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      setRows(await hrApi.notifications.list());
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [syncTick]);

  const handleSave = async (e) => {
    e.preventDefault();
    setFeedback({ error: '', success: '' });
    setSaving(true);
    try {
      await hrApi.notifications.create(form);
      setModalOpen(false);
      setForm(EMPTY_NOTIF);
      setFeedback({ error: '', success: 'Broadcast sent & emailed to recipients.' });
      loadData();
    } catch (err) {
      setFeedback({ error: extractErrorMessage(err), success: '' });
    } finally {
      setSaving(false);
    }
  };

  const handleMarkRead = async (id, isRead) => {
    try {
      await hrApi.notifications.update(id, { isRead });
      loadData();
    } catch (err) {
      setFeedback({ error: extractErrorMessage(err), success: '' });
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await hrApi.markAllNotificationsRead();
      setFeedback({ error: '', success: 'All notifications marked read.' });
      loadData();
    } catch (err) {
      setFeedback({ error: extractErrorMessage(err), success: '' });
    }
  };

  const handleDelete = async (id) => {
    try {
      await hrApi.notifications.remove(id);
      loadData();
    } catch (err) {
      setFeedback({ error: extractErrorMessage(err), success: '' });
    }
  };

  const filtered = rows.filter((r) => !typeFilter || r.type === typeFilter);

  return (
    <div>
      <PageHeader
        title="Announcements & Notifications"
        subtitle="Company-wide HR announcements, payroll readiness updates, and live alerts."
        actions={
          <>
            {canUpdate && (
              <button type="button" className="btn btn-secondary" onClick={handleMarkAllRead}>
                <Check size={15} /> Mark All Read
              </button>
            )}
            {canCreate && (
              <button type="button" className="btn btn-primary" onClick={() => setModalOpen(true)}>
                <Plus size={16} /> Post Announcement
              </button>
            )}
          </>
        }
      />

      <AlertBanner
        error={feedback.error}
        success={feedback.success}
        onClear={() => setFeedback({ error: '', success: '' })}
      />

      <div className="filter-pills" style={{ marginBottom: 16 }}>
        {['', 'Announcement', 'Payroll', 'Leave', 'Action Required', 'Info'].map((t) => (
          <button
            key={t || 'all'}
            type="button"
            className={`pill-btn ${typeFilter === t ? 'active' : ''}`}
            onClick={() => setTypeFilter(t)}
          >
            {t || 'All Updates'}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="card card-body">Loading announcements & notifications...</div>
      ) : filtered.length === 0 ? (
        <div className="card card-body empty-state">No announcements or alerts in this category.</div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {filtered.map((n) => (
            <div
              key={n._id}
              className="card card-interactive card-body"
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: 16,
                borderLeft:
                  n.type === 'Announcement'
                    ? '4px solid var(--success)'
                    : n.isRead
                    ? '4px solid var(--border-strong)'
                    : '4px solid var(--primary)',
                opacity: n.isRead ? 0.85 : 1,
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <span className={`badge ${n.type === 'Announcement' ? 'badge-success' : 'badge-primary'}`}>
                    {n.type}
                  </span>
                  <span className="badge badge-neutral">Audience: {n.recipientRole}</span>
                  {!n.isRead && <span className="badge badge-warning">Unread</span>}
                </div>
                <h3 style={{ fontSize: 'var(--fs-md)', marginTop: 8 }}>{n.title}</h3>
                <p style={{ fontSize: 'var(--fs-sm)', color: 'var(--text-secondary)', marginTop: 4 }}>{n.message}</p>
                <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-muted)', marginTop: 8 }}>
                  {formatDateTime(n.createdAt)}
                </div>
              </div>
              <div style={{ flexShrink: 0 }}>
                <TableActions
                  onView={() => setViewItem(n)}
                  viewTitle="View Notice"
                  onDownload={() =>
                    downloadRecordReport(
                      `notification-${n._id.slice(-6)}.txt`,
                      `Notification — ${n.title}`,
                      [
                        ['Title', n.title],
                        ['Type', n.type],
                        ['Audience', n.recipientRole],
                        ['Status', n.isRead ? 'Read' : 'Unread'],
                        ['Timestamp', formatDateTime(n.createdAt)],
                        ['Message', n.message],
                      ]
                    )
                  }
                  downloadTitle="Download Notice"
                  onDelete={canDelete ? () => handleDelete(n._id) : undefined}
                  extra={
                    canUpdate ? (
                      <button
                        type="button"
                        className="btn btn-sm btn-secondary"
                        onClick={() => handleMarkRead(n._id, !n.isRead)}
                      >
                        <Check size={14} /> {n.isRead ? 'Mark Unread' : 'Mark Read'}
                      </button>
                    ) : null
                  }
                />
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Broadcast Announcement / Alert"
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" form="notif-form" className="btn btn-primary" disabled={saving}>
              <Bell size={15} /> {saving ? 'Sending...' : 'Broadcast Live'}
            </button>
          </>
        }
      >
        <form id="notif-form" onSubmit={handleSave} className="form-grid">
          <TextInput label="Title" value={form.title} onChange={(v) => setForm({ ...form, title: v })} full required />
          <SelectInput
            label="Type"
            value={form.type}
            onChange={(v) => setForm({ ...form, type: v })}
            options={['Announcement', 'Info', 'Action Required', 'Payroll', 'Leave', 'System']}
          />
          <SelectInput
            label="Recipient Role"
            value={form.recipientRole}
            onChange={(v) => setForm({ ...form, recipientRole: v })}
            options={['All', 'Super Admin', 'HR Admin', 'Employee']}
          />
          <TextAreaInput label="Message" value={form.message} onChange={(v) => setForm({ ...form, message: v })} />
        </form>
      </Modal>

      <RecordDetailModal
        open={Boolean(viewItem)}
        onClose={() => setViewItem(null)}
        title={viewItem ? viewItem.title : 'Notification Details'}
        fields={
          viewItem
            ? [
                ['Title', viewItem.title],
                ['Type', viewItem.type],
                ['Audience', viewItem.recipientRole],
                ['Status', viewItem.isRead ? 'Read' : 'Unread'],
                ['Timestamp', formatDateTime(viewItem.createdAt)],
                ['Message', viewItem.message],
              ]
            : []
        }
        onDownload={
          viewItem
            ? () =>
                downloadRecordReport(
                  `notification-${viewItem._id.slice(-6)}.txt`,
                  `Notification — ${viewItem.title}`,
                  [
                    ['Title', viewItem.title],
                    ['Type', viewItem.type],
                    ['Audience', viewItem.recipientRole],
                    ['Status', viewItem.isRead ? 'Read' : 'Unread'],
                    ['Timestamp', formatDateTime(viewItem.createdAt)],
                    ['Message', viewItem.message],
                  ]
                )
            : undefined
        }
      />
    </div>
  );
}
