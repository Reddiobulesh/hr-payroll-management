import { useEffect, useState } from 'react';
import { Play, CheckCircle2, Wallet, Users, CalendarCheck2 } from 'lucide-react';
import { hrApi } from '../../api/hrApi';
import { useAuth } from '../../context/AuthContext';
import { useRealtime } from '../../context/RealtimeContext';
import PageHeader from '../../components/PageHeader';
import AlertBanner from '../../components/AlertBanner';
import StatCard from '../../components/StatCard';
import DataTable from '../../components/DataTable';
import StatusBadge from '../../components/StatusBadge';
import Modal from '../../components/Modal';
import TableActions from '../../components/TableActions';
import { TextInput, SelectInput } from '../../components/FormFields';
import { formatCurrency, formatDate, employeeFullName } from '../../utils/formatters';
import { downloadRecordReport } from '../../utils/downloadRecord';
import { extractErrorMessage } from '../../utils/payload';

export default function PayrollsPage() {
  const { can } = useAuth();
  const { syncTick } = useRealtime();
  const canGenerate = can('payrolls', 'generate');
  const canMarkPaid = can('payrolls', 'markPaid');
  const canDelete = can('payrolls', 'delete');

  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [viewRun, setViewRun] = useState(null);
  const [runSlips, setRunSlips] = useState([]);
  const [month, setMonth] = useState('12');
  const [year, setYear] = useState(2026);
  const [processedBy, setProcessedBy] = useState('Rohan Kulkarni');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState({ error: '', success: '' });

  const loadData = async () => {
    setLoading(true);
    try {
      setRows(await hrApi.payrolls.list());
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [syncTick]);

  const handleGenerate = async (e) => {
    e.preventDefault();
    setFeedback({ error: '', success: '' });
    setSubmitting(true);
    try {
      const created = await hrApi.generatePayroll({ month: Number(month), year: Number(year), processedBy });
      setModalOpen(false);
      setFeedback({ error: '', success: `${created.periodLabel} payroll generated & payslip emails sent.` });
      loadData();
    } catch (err) {
      setFeedback({ error: extractErrorMessage(err), success: '' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleMarkPaid = async (id) => {
    setFeedback({ error: '', success: '' });
    try {
      const updated = await hrApi.markPayrollPaid(id, { processedBy });
      setFeedback({ error: '', success: `${updated.periodLabel} marked Paid & salary confirmation emails sent.` });
      loadData();
    } catch (err) {
      setFeedback({ error: extractErrorMessage(err), success: '' });
    }
  };

  const handleViewRun = async (run) => {
    setViewRun(run);
    try {
      const all = await hrApi.payslips.list();
      setRunSlips(all.filter((s) => (s.payrollId?._id || s.payrollId) === run._id));
    } catch (err) {
      setFeedback({ error: extractErrorMessage(err), success: '' });
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this payroll run?')) return;
    try {
      await hrApi.payrolls.remove(id);
      setFeedback({ error: '', success: 'Payroll run deleted.' });
      loadData();
    } catch (err) {
      setFeedback({ error: extractErrorMessage(err), success: '' });
    }
  };

  const columns = [
    { key: 'periodLabel', header: 'Payroll Period', render: (r) => <strong>{r.periodLabel}</strong> },
    { key: 'runDate', header: 'Run Date', render: (r) => formatDate(r.runDate) },
    { key: 'totalEmployees', header: 'Headcount', render: (r) => `${r.totalEmployees} employees` },
    { key: 'totalGross', header: 'Gross Pay', render: (r) => formatCurrency(r.totalGross) },
    { key: 'totalDeductions', header: 'Deductions', render: (r) => formatCurrency(r.totalDeductions) },
    { key: 'totalNetPay', header: 'Net Disbursement', render: (r) => <strong style={{ color: 'var(--success)' }}>{formatCurrency(r.totalNetPay)}</strong> },
    { key: 'processedBy', header: 'Processed By' },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge value={r.status} /> },
    {
      key: 'actions',
      header: 'Actions',
      render: (r) => (
        <TableActions
          onView={() => handleViewRun(r)}
          viewTitle="View Payslips in Run"
          onDownload={() =>
            downloadRecordReport(
              `payroll-run-${r.year}-${String(r.month).padStart(2, '0')}.txt`,
              `Payroll Run Summary — ${r.periodLabel}`,
              [
                ['Payroll Period', r.periodLabel],
                ['Run Date', formatDate(r.runDate)],
                ['Headcount', `${r.totalEmployees} employees`],
                ['Gross Pay', formatCurrency(r.totalGross)],
                ['Deductions', formatCurrency(r.totalDeductions)],
                ['Net Disbursement', formatCurrency(r.totalNetPay)],
                ['Processed By', r.processedBy],
                ['Status', r.status],
              ]
            )
          }
          downloadTitle="Download Payroll Summary"
          onDelete={canDelete ? () => handleDelete(r._id) : undefined}
          extra={
            canMarkPaid && r.status !== 'Paid' ? (
              <button type="button" className="btn btn-sm btn-success" onClick={() => handleMarkPaid(r._id)}>
                <CheckCircle2 size={13} /> Mark Paid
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
        title="Payroll Runs"
        subtitle="Execute monthly payroll calculations, inspect generated payslips, and disburse salaries via email."
        actions={
          canGenerate && (
            <button type="button" className="btn btn-primary" onClick={() => setModalOpen(true)}>
              <Play size={15} /> Run Monthly Payroll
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
        <StatCard index={0} label="Payroll Runs" value={rows.length} hint="Monthly cycles logged" icon={CalendarCheck2} tone="primary" />
        <StatCard index={1} label="Latest Gross" value={rows[0] ? formatCurrency(rows[0].totalGross) : '—'} hint={rows[0]?.periodLabel || 'No runs yet'} icon={Wallet} tone="info" />
        <StatCard index={2} label="Latest Net Pay" value={rows[0] ? formatCurrency(rows[0].totalNetPay) : '—'} hint={`${rows[0]?.totalEmployees || 0} employees`} icon={Users} tone="success" />
        <StatCard index={3} label="Paid Cycles" value={rows.filter((r) => r.status === 'Paid').length} hint="Disbursed & emailed" icon={CheckCircle2} tone="warning" />
      </div>

      <DataTable columns={columns} rows={rows} loading={loading} emptyMessage="No payroll runs found." />

      <Modal
        open={Boolean(viewRun)}
        onClose={() => setViewRun(null)}
        title={`Payslips for ${viewRun?.periodLabel || ''}`}
        size="lg"
        footer={
          <button type="button" className="btn btn-secondary" onClick={() => setViewRun(null)}>
            Close
          </button>
        }
      >
        {runSlips.length === 0 ? (
          <div className="empty-state">No payslips linked to this payroll run.</div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Payslip #</th>
                  <th>Employee</th>
                  <th>Gross</th>
                  <th>Net Pay</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {runSlips.map((s) => (
                  <tr key={s._id}>
                    <td><code>{s.payslipNumber || 'PS'}</code></td>
                    <td style={{ fontWeight: 600 }}>{employeeFullName(s.employeeId)}</td>
                    <td>{formatCurrency(s.grossSalary)}</td>
                    <td style={{ fontWeight: 700, color: 'var(--success)' }}>{formatCurrency(s.netSalary)}</td>
                    <td><StatusBadge value={s.paymentStatus} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Modal>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Run Monthly Payroll"
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" form="payroll-gen-form" className="btn btn-primary" disabled={submitting}>
              <Wallet size={15} /> {submitting ? 'Generating...' : 'Generate Payroll & Payslips'}
            </button>
          </>
        }
      >
        <form id="payroll-gen-form" onSubmit={handleGenerate} className="form-grid">
          <SelectInput
            label="Month"
            value={month}
            onChange={setMonth}
            options={[
              { value: '1', label: 'January' }, { value: '2', label: 'February' },
              { value: '3', label: 'March' }, { value: '4', label: 'April' },
              { value: '5', label: 'May' }, { value: '6', label: 'June' },
              { value: '7', label: 'July' }, { value: '8', label: 'August' },
              { value: '9', label: 'September' }, { value: '10', label: 'October' },
              { value: '11', label: 'November' }, { value: '12', label: 'December' },
            ]}
            required
          />
          <TextInput label="Year" type="number" value={year} onChange={setYear} required />
          <TextInput label="Processed By" value={processedBy} onChange={setProcessedBy} full required />
        </form>
      </Modal>
    </div>
  );
}
