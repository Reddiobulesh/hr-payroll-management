import { useEffect, useState } from 'react';
import { Mail, RefreshCw, Download } from 'lucide-react';
import { hrApi } from '../../api/hrApi';
import { useAuth } from '../../context/AuthContext';
import { useRealtime } from '../../context/RealtimeContext';
import PageHeader from '../../components/PageHeader';
import AlertBanner from '../../components/AlertBanner';
import DataTable from '../../components/DataTable';
import StatusBadge from '../../components/StatusBadge';
import Modal from '../../components/Modal';
import TableActions from '../../components/TableActions';
import { formatDateTime } from '../../utils/formatters';
import { downloadRecordReport } from '../../utils/downloadRecord';
import { extractErrorMessage } from '../../utils/payload';

export default function MailLogsPage() {
  const { can } = useAuth();
  const { syncTick } = useRealtime();
  const canDelete = can('emailLogs', 'delete');
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [selectedMail, setSelectedMail] = useState(null);
  const [feedback, setFeedback] = useState({ error: '', success: '' });

  const loadData = async () => {
    setLoading(true);
    try {
      setRows(await hrApi.emailLogs.list());
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [syncTick]);

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this email log entry?')) return;
    try {
      await hrApi.emailLogs.remove(id);
      setFeedback({ error: '', success: 'Email log deleted.' });
      loadData();
    } catch (err) {
      setFeedback({ error: extractErrorMessage(err), success: '' });
    }
  };

  const downloadMail = (r) =>
    downloadRecordReport(
      `email-${r._id.slice(-6)}.txt`,
      `Email Log — ${r.subject}`,
      [
        ['Category', r.category],
        ['To', (r.to || []).join(', ')],
        ['Subject', r.subject],
        ['Transport', r.deliveryMode],
        ['Status', r.status],
        ['Sent At', formatDateTime(r.createdAt)],
        ['Message Body', r.text || '—'],
      ]
    );

  const filtered = rows.filter((r) => {
    const matchesSearch = `${(r.to || []).join(', ')} ${r.subject} ${r.category}`
      .toLowerCase()
      .includes(search.toLowerCase());
    const matchesCat = !categoryFilter || r.category === categoryFilter;
    return matchesSearch && matchesCat;
  });

  const columns = [
    { key: 'createdAt', header: 'Sent At', render: (r) => formatDateTime(r.createdAt) },
    {
      key: 'category',
      header: 'Category',
      render: (r) => <span className="badge badge-primary">{r.category}</span>,
    },
    {
      key: 'to',
      header: 'Recipient(s)',
      render: (r) => <span style={{ fontWeight: 600 }}>{(r.to || []).join(', ')}</span>,
    },
    { key: 'subject', header: 'Subject' },
    {
      key: 'deliveryMode',
      header: 'Transport',
      render: (r) => <span className="badge badge-info">{r.deliveryMode}</span>,
    },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge value={r.status} /> },
    {
      key: 'actions',
      header: 'Actions',
      render: (r) => (
        <TableActions
          onView={() => setSelectedMail(r)}
          viewTitle="View Email"
          onDownload={() => downloadMail(r)}
          downloadTitle="Download Email"
          onDelete={canDelete ? () => handleDelete(r._id) : undefined}
        />
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Real-Time Mail Center"
        subtitle="Live stream of OTP, leave requests, leave approvals, salary slips, and announcement emails."
        actions={
          <button type="button" className="btn btn-secondary" onClick={loadData}>
            <RefreshCw size={15} /> Refresh Inbox
          </button>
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
        searchPlaceholder="Search by recipient email or subject..."
        toolbarExtra={
          <div className="filter-pills">
            {['', 'OTP', 'Leave Request', 'Leave Decision', 'Salary Credited', 'Announcement', 'Work Update'].map((c) => (
              <button
                key={c || 'all'}
                type="button"
                className={`pill-btn ${categoryFilter === c ? 'active' : ''}`}
                onClick={() => setCategoryFilter(c)}
              >
                {c || 'All Mails'}
              </button>
            ))}
          </div>
        }
      />

      <Modal
        open={Boolean(selectedMail)}
        onClose={() => setSelectedMail(null)}
        title="Email Message Details"
        size="lg"
        footer={
          <>
            {selectedMail && (
              <button type="button" className="btn btn-primary" onClick={() => downloadMail(selectedMail)}>
                <Download size={15} /> Download
              </button>
            )}
            <button type="button" className="btn btn-secondary" onClick={() => setSelectedMail(null)}>
              Close
            </button>
          </>
        }
      >
        {selectedMail && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ padding: 14, borderRadius: 10, background: 'var(--bg-subtle)', border: '1px solid var(--border)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, fontSize: 'var(--fs-md)' }}>
                <Mail size={17} color="var(--primary)" /> {selectedMail.subject}
              </div>
              <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-muted)', marginTop: 6 }}>
                <strong>To:</strong> {(selectedMail.to || []).join(', ')} • <strong>Transport:</strong> {selectedMail.deliveryMode} •{' '}
                <strong>Time:</strong> {formatDateTime(selectedMail.createdAt)}
              </div>
            </div>
            <pre
              style={{
                whiteSpace: 'pre-wrap',
                fontFamily: 'inherit',
                fontSize: 'var(--fs-sm)',
                color: 'var(--text-primary)',
                padding: 16,
                borderRadius: 10,
                background: '#ffffff',
                border: '1px solid var(--border)',
                margin: 0,
              }}
            >
              {selectedMail.text}
            </pre>
          </div>
        )}
      </Modal>
    </div>
  );
}
