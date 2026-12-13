export function downloadTextFile(filename, content) {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function downloadRecordReport(filename, title, fields) {
  const lines = [
    '====================================================',
    `HRM — ${title}`,
    `Generated: ${new Date().toLocaleString('en-IN')}`,
    '====================================================',
    '',
    ...fields.map(([label, value]) => `${label}: ${value ?? '—'}`),
    '',
  ];
  downloadTextFile(filename, lines.join('\n'));
}
