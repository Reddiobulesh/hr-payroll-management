import { useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { hrApi } from '../../api/hrApi';
import { useAuth } from '../../context/AuthContext';
import { useRealtime } from '../../context/RealtimeContext';
import PageHeader from '../../components/PageHeader';
import AlertBanner from '../../components/AlertBanner';
import DataTable from '../../components/DataTable';
import StatusBadge from '../../components/StatusBadge';
import RecordDetailModal from '../../components/RecordDetailModal';
import TableActions from '../../components/TableActions';
import { formatDateTime } from '../../utils/formatters';
import { downloadRecordReport } from '../../utils/downloadRecord';
import { extractErrorMessage } from '../../utils/payload';

export default function AuditLogsPage() {
  const { can } = useAuth();
  const { syncTick } = useRealtime();
  const canDelete = can('auditLogs', 'delete');
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [actionFilter, setActionFilter] = useState('');
  const [colFilter, setColFilter] = useState('');
  const [viewItem, setViewItem] = useState(null);
  const [feedback, setFeedback] = useState({ error: '', success: '' });

  const loadData = async () => {
    setLoading(true);
    try {
      setRows(await hrApi.auditLogs.list());
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [syncTick]);

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this audit log record?')) return;
    try {
      await hrApi.auditLogs.remove(id);
      setFeedback({ error: '', success: 'Audit log deleted.' });
      loadData();
    } catch (err) {
      setFeedback({ error: extractErrorMessage(err), success: '' });
    }
  };

  const downloadAudit = (r) =>
    downloadRecordReport(
      `audit-${r.collectionName}-${r._id.slice(-6)}.txt`,
      `Compliance Audit Event — ${r.action}`,
      [
        ['Timestamp', formatDateTime(r.createdAt)],
        ['Actor', `${r.actorName} (${r.actorRole})`],
        ['Action', r.action],
        ['Collection', r.collectionName],
        ['Document ID', r.documentId || '—'],
        ['Event Summary', r.summary],
        ['IP Address', r.ipAddress || '—'],
      ]
    );

  const collections = Array.from(new Set(rows.map((r) => r.collectionName))).sort();

  const filtered = rows.filter((r) => {
    const matchesSearch = `${r.actorName} ${r.collectionName} ${r.summary} ${r.action}`
      .toLowerCase()
      .includes(search.toLowerCase());
    const matchesAction = !actionFilter || r.action === actionFilter;
    const matchesCol = !colFilter || r.collectionName === colFilter;
    return matchesSearch && matchesAction && matchesCol;
  });

  const columns = [
    { key: 'createdAt', header: 'Timestamp', render: (r) => formatDateTime(r.createdAt) },
    {
      key: 'actor',
      header: 'Actor',
      render: (r) => (
        <div>
          <div style={{ fontWeight: 600 }}>{r.actorName}</div>
          <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{r.actorRole}</div>
        </div>
      ),
    },
    { key: 'action', header: 'Action', render: (r) => <StatusBadge value={r.action} /> },
    { key: 'collectionName', header: 'Collection', render: (r) => <code>{r.collectionName}</code> },
    { key: 'summary', header: 'Event Summary' },
    { key: 'ipAddress', header: 'IP Address', render: (r) => <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{r.ipAddress}</span> },
    {
      key: 'actions',
      header: 'Actions',
      render: (r) => (
        <TableActions
          onView={() => setViewItem(r)}
          viewTitle="View Event"
          onDownload={() => downloadAudit(r)}
          downloadTitle="Download Event"
          onDelete={canDelete ? () => handleDelete(r._id) : undefined}
        />
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Compliance Audit Logs"
        subtitle="Immutable chronological trail of database mutations, payroll runs, approvals, and logins."
        actions={
          <button type="button" className="btn btn-secondary" onClick={loadData}>
            <RefreshCw size={15} /> Refresh Trail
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
        searchPlaceholder="Search by actor, collection, or summary..."
        toolbarExtra={
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', width: '100%' }}>
            <select
              className="form-control"
              value={colFilter}
              onChange={(e) => setColFilter(e.target.value)}
            >
              <option value="">All Collections</option>
              {collections.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <select
              className="form-control"
              value={actionFilter}
              onChange={(e) => setActionFilter(e.target.value)}
            >
              <option value="">All Actions</option>
              {['CREATE', 'UPDATE', 'DELETE', 'APPROVE', 'REJECT', 'RUN_PAYROLL', 'LOGIN'].map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </div>
        }
      />

      <RecordDetailModal
        open={Boolean(viewItem)}
        onClose={() => setViewItem(null)}
        title={viewItem ? `Audit Event — ${viewItem.action}` : 'Audit Log Details'}
        fields={
          viewItem
            ? [
                ['Timestamp', formatDateTime(viewItem.createdAt)],
                ['Actor', `${viewItem.actorName} (${viewItem.actorRole})`],
                ['Action', viewItem.action],
                ['Collection', viewItem.collectionName],
                ['Document ID', viewItem.documentId || '—'],
                ['Event Summary', viewItem.summary],
                ['IP Address', viewItem.ipAddress || '—'],
              ]
            : []
        }
        onDownload={viewItem ? () => downloadAudit(viewItem) : undefined}
      />
    </div>
  );
}
