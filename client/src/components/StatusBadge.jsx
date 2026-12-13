const STATUS_TONE = {
  Active: 'success',
  Paid: 'success',
  Approved: 'success',
  Present: 'success',
  Hired: 'success',
  Verified: 'success',
  Acknowledged: 'success',
  Reimbursed: 'success',
  Processed: 'info',
  'Work From Home': 'info',
  Offer: 'info',
  Submitted: 'info',
  Interview: 'primary',
  Screening: 'primary',
  Pending: 'warning',
  Probation: 'warning',
  Late: 'warning',
  'Half Day': 'warning',
  'On Leave': 'warning',
  Draft: 'neutral',
  Applied: 'neutral',
  Inactive: 'neutral',
  Cancelled: 'neutral',
  Rejected: 'danger',
  Absent: 'danger',
  Suspended: 'danger',
  Terminated: 'danger',
  Expired: 'danger',
};

export default function StatusBadge({ value }) {
  const tone = STATUS_TONE[value] || 'neutral';
  return <span className={`badge badge-${tone}`}>{value || '—'}</span>;
}
