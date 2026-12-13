import { Eye, Download, Pencil, Trash2 } from 'lucide-react';

/**
 * Standardized table action bar that keeps View, Download, Edit, and Delete
 * vertically aligned across rows, with workflow pills cleanly grouped after a divider.
 */
export default function TableActions({
  onView,
  viewTitle = 'View Details',
  onDownload,
  downloadTitle = 'Download Record',
  onEdit,
  editTitle = 'Edit',
  reserveEditSpace = false,
  onDelete,
  deleteTitle = 'Delete',
  extra = null,
}) {
  return (
    <div className="table-actions">
      <div className="action-crud-group">
        {onView && (
          <button type="button" className="action-tile view" onClick={onView} title={viewTitle}>
            <Eye size={14} />
          </button>
        )}
        {onDownload && (
          <button type="button" className="action-tile download" onClick={onDownload} title={downloadTitle}>
            <Download size={14} />
          </button>
        )}
        {onEdit ? (
          <button type="button" className="action-tile edit" onClick={onEdit} title={editTitle}>
            <Pencil size={14} />
          </button>
        ) : reserveEditSpace ? (
          <span className="action-tile-spacer" aria-hidden="true" />
        ) : null}
        {onDelete && (
          <button type="button" className="action-tile delete" onClick={onDelete} title={deleteTitle}>
            <Trash2 size={14} />
          </button>
        )}
      </div>
      {extra && <div className="action-workflow-group">{extra}</div>}
    </div>
  );
}
