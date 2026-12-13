import { Search } from 'lucide-react';

export default function DataTable({
  columns,
  rows,
  loading = false,
  searchValue = '',
  onSearchChange,
  searchPlaceholder = 'Search records...',
  toolbarExtra,
  emptyMessage = 'No records found.',
}) {
  return (
    <div className="card">
      {(onSearchChange || toolbarExtra) && (
        <div className="toolbar">
          {onSearchChange ? (
            <div className="search-box">
              <Search size={15} />
              <input
                type="text"
                className="search-input"
                placeholder={searchPlaceholder}
                value={searchValue}
                onChange={(e) => onSearchChange(e.target.value)}
              />
            </div>
          ) : (
            <div />
          )}
          {toolbarExtra && <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>{toolbarExtra}</div>}
        </div>
      )}

      {loading ? (
        <div className="empty-state">Loading records from MongoDB...</div>
      ) : rows.length === 0 ? (
        <div className="empty-state">{emptyMessage}</div>
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                {columns.map((col) => (
                  <th key={col.key} style={col.thStyle}>
                    {col.header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, idx) => (
                <tr key={row._id || idx}>
                  {columns.map((col) => (
                    <td key={col.key} style={col.tdStyle}>
                      {col.render ? col.render(row) : row[col.key] ?? '—'}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
