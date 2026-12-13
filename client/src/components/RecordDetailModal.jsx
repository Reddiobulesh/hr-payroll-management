import { Download } from 'lucide-react';
import Modal from './Modal';

export default function RecordDetailModal({ open, onClose, title, fields = [], onDownload, extraContent }) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      size="lg"
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Close
          </button>
          {onDownload && (
            <button type="button" className="btn btn-primary" onClick={onDownload}>
              <Download size={15} /> Download Record
            </button>
          )}
        </>
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {extraContent}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: 12,
          }}
        >
          {fields.map(([label, value]) => (
            <div
              key={label}
              style={{
                padding: '10px 12px',
                borderRadius: 10,
                background: 'var(--bg-subtle)',
                border: '1px solid var(--border)',
              }}
            >
              <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-muted)', fontWeight: 600 }}>
                {label}
              </div>
              <div style={{ fontSize: 'var(--fs-sm)', color: 'var(--text-primary)', fontWeight: 600, marginTop: 3, wordBreak: 'break-word' }}>
                {value ?? '—'}
              </div>
            </div>
          ))}
        </div>
      </div>
    </Modal>
  );
}
