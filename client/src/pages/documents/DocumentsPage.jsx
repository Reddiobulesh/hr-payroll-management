import { useEffect, useState } from 'react';
import { Plus, CheckCircle, FileText, Download, Upload } from 'lucide-react';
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
import { formatDate, employeeFullName } from '../../utils/formatters';
import { cleanPayload, extractErrorMessage } from '../../utils/payload';

const EMPTY_DOC = {
  employeeId: '',
  title: '',
  category: 'Contract',
  fileName: '',
  fileSize: '32 KB',
  mimeType: 'text/plain',
  fileContent: '',
  dataUrl: '',
  uploadedBy: 'Meera Nair',
  status: 'Verified',
};

export default function DocumentsPage() {
  const { can } = useAuth();
  const { syncTick } = useRealtime();
  const canCreate = can('documents', 'create');
  const canUpdate = can('documents', 'update');
  const canDelete = can('documents', 'delete');

  const [rows, setRows] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [viewDoc, setViewDoc] = useState(null);
  const [form, setForm] = useState(EMPTY_DOC);
  const [feedback, setFeedback] = useState({ error: '', success: '' });
  const [saving, setSaving] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [docs, emps] = await Promise.all([
        hrApi.documents.list(),
        can('employees', 'read') ? hrApi.employees.list().catch(() => []) : Promise.resolve([]),
      ]);
      setRows(docs);
      setEmployees(emps);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [syncTick]);

  const handleFilePick = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const sizeKb = `${Math.max(1, Math.round(file.size / 1024))} KB`;
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      setForm((prev) => ({
        ...prev,
        fileName: file.name,
        fileSize: sizeKb,
        mimeType: file.type || 'application/octet-stream',
        dataUrl: result,
        title: prev.title || file.name.replace(/\.[^.]+$/, ''),
      }));
    };
    reader.readAsDataURL(file);
  };

  const handleDownload = (doc) => {
    const a = document.createElement('a');
    if (doc.dataUrl) {
      a.href = doc.dataUrl;
    } else {
      const blob = new Blob([doc.fileContent || `${doc.title}\nFile: ${doc.fileName}`], { type: 'text/plain' });
      a.href = URL.createObjectURL(blob);
    }
    a.download = doc.fileName || `${doc.title}.txt`;
    a.click();
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFeedback({ error: '', success: '' });
    setSaving(true);
    try {
      const payload = cleanPayload(form);
      if (!payload.employeeId) delete payload.employeeId;
      await hrApi.documents.create(payload);
      setModalOpen(false);
      setForm(EMPTY_DOC);
      setFeedback({ error: '', success: 'Document saved to vault.' });
      loadData();
    } catch (err) {
      setFeedback({ error: extractErrorMessage(err), success: '' });
    } finally {
      setSaving(false);
    }
  };

  const handleVerify = async (id) => {
    try {
      await hrApi.documents.update(id, { status: 'Verified' });
      setFeedback({ error: '', success: 'Document marked Verified.' });
      loadData();
    } catch (err) {
      setFeedback({ error: extractErrorMessage(err), success: '' });
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this document record?')) return;
    try {
      await hrApi.documents.remove(id);
      setFeedback({ error: '', success: 'Document deleted.' });
      loadData();
    } catch (err) {
      setFeedback({ error: extractErrorMessage(err), success: '' });
    }
  };

  const filtered = rows.filter((r) => {
    const matchesSearch = `${r.title} ${r.fileName} ${r.category} ${employeeFullName(r.employeeId)}`
      .toLowerCase()
      .includes(search.toLowerCase());
    const matchesCat = !catFilter || r.category === catFilter;
    return matchesSearch && matchesCat;
  });

  const columns = [
    {
      key: 'title',
      header: 'Document Title',
      render: (r) => (
        <div>
          <div style={{ fontWeight: 600 }}>{r.title}</div>
          <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-muted)' }}>
            {r.fileName} ({r.fileSize})
          </div>
        </div>
      ),
    },
    { key: 'category', header: 'Category', render: (r) => <span className="badge badge-primary">{r.category}</span> },
    {
      key: 'employee',
      header: 'Owner',
      render: (r) => (r.employeeId ? employeeFullName(r.employeeId) : 'Company-Wide Policy'),
    },
    { key: 'uploadedBy', header: 'Uploaded By' },
    { key: 'createdAt', header: 'Added On', render: (r) => formatDate(r.createdAt) },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge value={r.status} /> },
    {
      key: 'actions',
      header: 'Actions',
      render: (r) => (
        <TableActions
          onView={() => setViewDoc(r)}
          viewTitle="Preview Document"
          onDownload={() => handleDownload(r)}
          downloadTitle="Download"
          onDelete={canDelete ? () => handleDelete(r._id) : undefined}
          extra={
            canUpdate && r.status !== 'Verified' ? (
              <button type="button" className="btn btn-sm btn-success" onClick={() => handleVerify(r._id)}>
                <CheckCircle size={13} /> Verify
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
        title="Documents Vault"
        subtitle="Upload, preview, verify, and download contracts, KYC proofs, tax forms, and HR policies."
        actions={
          canCreate && (
            <button type="button" className="btn btn-primary" onClick={() => setModalOpen(true)}>
              <Plus size={16} /> Upload / Register Document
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
        searchPlaceholder="Search documents..."
        toolbarExtra={
          <div className="filter-pills">
            {['', 'Contract', 'ID Proof', 'Tax Form', 'Offer Letter', 'Policy', 'Payslip Archive'].map((c) => (
              <button
                key={c || 'all'}
                type="button"
                className={`pill-btn ${catFilter === c ? 'active' : ''}`}
                onClick={() => setCatFilter(c)}
              >
                {c || 'All'}
              </button>
            ))}
          </div>
        }
      />

      {/* Preview Document Modal */}
      <Modal
        open={Boolean(viewDoc)}
        onClose={() => setViewDoc(null)}
        title={viewDoc?.title || 'Document Preview'}
        size="lg"
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setViewDoc(null)}>
              Close
            </button>
            {viewDoc && (
              <button type="button" className="btn btn-primary" onClick={() => handleDownload(viewDoc)}>
                <Download size={15} /> Download File
              </button>
            )}
          </>
        }
      >
        {viewDoc && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 'var(--fs-xs)', color: 'var(--text-muted)' }}>
              <span>File: <strong>{viewDoc.fileName}</strong> ({viewDoc.fileSize}) • Uploaded by {viewDoc.uploadedBy}</span>
              <StatusBadge value={viewDoc.status} />
            </div>
            {viewDoc.dataUrl && viewDoc.mimeType?.startsWith('image/') ? (
              <img src={viewDoc.dataUrl} alt={viewDoc.title} style={{ maxWidth: '100%', borderRadius: 10, border: '1px solid var(--border)' }} />
            ) : (
              <pre
                style={{
                  whiteSpace: 'pre-wrap',
                  fontFamily: 'inherit',
                  fontSize: 'var(--fs-sm)',
                  padding: 16,
                  borderRadius: 10,
                  background: 'var(--bg-subtle)',
                  border: '1px solid var(--border)',
                  margin: 0,
                }}
              >
                {viewDoc.fileContent || 'Binary file attached. Click "Download File" to open locally.'}
              </pre>
            )}
          </div>
        )}
      </Modal>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Upload / Register HR Document"
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" form="doc-form" className="btn btn-primary" disabled={saving}>
              <FileText size={15} /> {saving ? 'Saving...' : 'Save Document'}
            </button>
          </>
        }
      >
        <form id="doc-form" onSubmit={handleSave} className="form-grid">
          <div className="form-group full">
            <label className="form-label">Attach File (Optional — Image / PDF / TXT)</label>
            <label className="btn btn-sm btn-secondary" style={{ cursor: 'pointer', width: 'fit-content' }}>
              <Upload size={14} /> Choose File from Device
              <input type="file" hidden onChange={handleFilePick} />
            </label>
          </div>
          <TextInput label="Document Title" value={form.title} onChange={(v) => setForm({ ...form, title: v })} full required />
          <SelectInput
            label="Category"
            value={form.category}
            onChange={(v) => setForm({ ...form, category: v })}
            options={['Contract', 'ID Proof', 'Tax Form', 'Offer Letter', 'Policy', 'Payslip Archive']}
          />
          <SelectInput
            label="Employee (blank for company policy)"
            value={form.employeeId}
            onChange={(v) => setForm({ ...form, employeeId: v })}
            options={employees.map((e) => ({ value: e._id, label: `${e.firstName} ${e.lastName}` }))}
          />
          <TextInput label="File Name" value={form.fileName} onChange={(v) => setForm({ ...form, fileName: v })} placeholder="document.txt" required />
          <SelectInput label="Status" value={form.status} onChange={(v) => setForm({ ...form, status: v })} options={['Verified', 'Pending', 'Expired']} />
          <TextAreaInput label="Document Text / Notes" value={form.fileContent} onChange={(v) => setForm({ ...form, fileContent: v })} rows={3} />
        </form>
      </Modal>
    </div>
  );
}
