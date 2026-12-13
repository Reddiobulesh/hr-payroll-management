import { useEffect, useState } from 'react';
import { Printer, ReceiptText, Plus, Mail } from 'lucide-react';
import { hrApi } from '../../api/hrApi';
import { useAuth } from '../../context/AuthContext';
import { useRealtime } from '../../context/RealtimeContext';
import PageHeader from '../../components/PageHeader';
import AlertBanner from '../../components/AlertBanner';
import DataTable from '../../components/DataTable';
import StatusBadge from '../../components/StatusBadge';
import Modal from '../../components/Modal';
import TableActions from '../../components/TableActions';
import { TextInput, SelectInput } from '../../components/FormFields';
import { formatCurrency, formatDate, employeeFullName } from '../../utils/formatters';
import { downloadRecordReport } from '../../utils/downloadRecord';
import { extractErrorMessage } from '../../utils/payload';

export default function PayslipsPage() {
  const { can } = useAuth();
  const { syncTick } = useRealtime();
  const canCreate = can('payslips', 'create');
  const canUpdate = can('payslips', 'update');
  const canDelete = can('payslips', 'delete');

  const [rows, setRows] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [selectedSlip, setSelectedSlip] = useState(null);
  const [genOpen, setGenOpen] = useState(false);
  const [genForm, setGenForm] = useState({ employeeId: '', month: '12', year: 2026 });
  const [sendingId, setSendingId] = useState('');
  const [feedback, setFeedback] = useState({ error: '', success: '' });
  const [generating, setGenerating] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [slips, emps] = await Promise.all([
        hrApi.payslips.list(),
        canCreate ? hrApi.employees.list().catch(() => []) : Promise.resolve([]),
      ]);
      setRows(slips);
      setEmployees(emps);
      if (emps.length && !genForm.employeeId) {
        setGenForm((p) => ({ ...p, employeeId: emps[0]._id }));
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [syncTick]);

  const handleGenerateSingle = async (e) => {
    e.preventDefault();
    setFeedback({ error: '', success: '' });
    setGenerating(true);
    try {
      const slip = await hrApi.generateSinglePayslip({
        employeeId: genForm.employeeId,
        month: Number(genForm.month),
        year: Number(genForm.year),
        sendEmail: true,
      });
      setGenOpen(false);
      setFeedback({ error: '', success: `Payslip ${slip.payslipNumber} generated & emailed.` });
      loadData();
    } catch (err) {
      setFeedback({ error: extractErrorMessage(err), success: '' });
    } finally {
      setGenerating(false);
    }
  };

  const handleSendMail = async (slipId) => {
    setSendingId(slipId);
    setFeedback({ error: '', success: '' });
    try {
      const res = await hrApi.sendPayslipMail(slipId);
      setFeedback({ error: '', success: `Payslip emailed to ${res.to}.` });
    } catch (err) {
      setFeedback({ error: extractErrorMessage(err), success: '' });
    } finally {
      setSendingId('');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this payslip?')) return;
    try {
      await hrApi.payslips.remove(id);
      setFeedback({ error: '', success: 'Payslip deleted.' });
      loadData();
    } catch (err) {
      setFeedback({ error: extractErrorMessage(err), success: '' });
    }
  };

  const downloadSlip = (r) => {
    const totalDed =
      (r.pfDeduction || 0) + (r.taxDeduction || 0) + (r.leaveDeduction || 0) + (r.otherDeductions || 0);
    downloadRecordReport(
      `payslip-${r.payslipNumber || r._id}.txt`,
      `Payslip — ${employeeFullName(r.employeeId)} (${r.payrollId?.periodLabel || `${r.month}/${r.year}`})`,
      [
        ['Payslip #', r.payslipNumber || `${r.month}/${r.year}`],
        ['Employee', employeeFullName(r.employeeId)],
        ['Employee Code', r.employeeId?.employeeCode || '—'],
        ['Pay Period', r.payrollId?.periodLabel || `${r.month}/${r.year}`],
        ['Basic Pay', formatCurrency(r.basicPay)],
        ['HRA', formatCurrency(r.hra)],
        ['Allowances', formatCurrency(r.allowances)],
        ['Overtime Pay', formatCurrency(r.overtimePay || 0)],
        ['Gross Salary', formatCurrency(r.grossSalary)],
        ['PF Deduction', formatCurrency(r.pfDeduction)],
        ['Income Tax (TDS)', formatCurrency(r.taxDeduction)],
        ['Unpaid Leave Deduction', formatCurrency(r.leaveDeduction || 0)],
        ['Other Deductions', formatCurrency(r.otherDeductions)],
        ['Total Deductions', formatCurrency(totalDed)],
        ['Net Take-Home Salary', formatCurrency(r.netSalary)],
        ['Payment Status', r.paymentStatus],
      ]
    );
  };

  const filtered = rows.filter((r) => {
    const matchesSearch = `${employeeFullName(r.employeeId)} ${r.payslipNumber || ''} ${r.payrollId?.periodLabel || ''} ${r.paymentStatus}`
      .toLowerCase()
      .includes(search.toLowerCase());
    const matchesStatus = !statusFilter || r.paymentStatus === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const columns = [
    {
      key: 'payslipNumber',
      header: 'Payslip #',
      render: (r) => (
        <code>{r.payslipNumber || `PS-${r.year}${String(r.month).padStart(2, '0')}-${r.employeeId?.employeeCode || 'EMP'}`}</code>
      ),
    },
    {
      key: 'employee',
      header: 'Employee',
      render: (r) => (
        <div>
          <div style={{ fontWeight: 600 }}>{employeeFullName(r.employeeId)}</div>
          <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-muted)' }}>{r.employeeId?.employeeCode || ''}</div>
        </div>
      ),
    },
    { key: 'period', header: 'Pay Period', render: (r) => r.payrollId?.periodLabel || `${r.month}/${r.year}` },
    { key: 'grossSalary', header: 'Gross Salary', render: (r) => formatCurrency(r.grossSalary) },
    {
      key: 'deductions',
      header: 'Deductions',
      render: (r) => formatCurrency((r.pfDeduction || 0) + (r.taxDeduction || 0) + (r.leaveDeduction || 0) + (r.otherDeductions || 0)),
    },
    { key: 'netSalary', header: 'Net Pay', render: (r) => <strong style={{ color: 'var(--success)' }}>{formatCurrency(r.netSalary)}</strong> },
    { key: 'paymentStatus', header: 'Payment', render: (r) => <StatusBadge value={r.paymentStatus} /> },
    {
      key: 'actions',
      header: 'Actions',
      render: (r) => (
        <TableActions
          onView={() => setSelectedSlip(r)}
          viewTitle="View Payslip"
          onDownload={() => downloadSlip(r)}
          downloadTitle="Download Payslip"
          onDelete={canDelete ? () => handleDelete(r._id) : undefined}
          extra={
            canUpdate ? (
              <button
                type="button"
                className="btn btn-sm btn-primary"
                disabled={sendingId === r._id}
                onClick={() => handleSendMail(r._id)}
                title="Email Payslip to Employee"
              >
                <Mail size={13} /> {sendingId === r._id ? 'Sending...' : 'Email'}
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
        title="Payslip Generation & Archive"
        subtitle="Generate itemized payslips with attendance overtime & leave adjustments, print PDFs, or email directly to employees."
        actions={
          canCreate && (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                setGenForm((p) => ({ ...p, employeeId: p.employeeId || employees[0]?._id || '' }));
                setGenOpen(true);
              }}
            >
              <Plus size={16} /> Generate Single Payslip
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
        searchPlaceholder="Search by employee, payslip #, or period..."
        toolbarExtra={
          <div className="filter-pills">
            {['', 'Paid', 'Pending'].map((st) => (
              <button
                key={st || 'all'}
                type="button"
                className={`pill-btn ${statusFilter === st ? 'active' : ''}`}
                onClick={() => setStatusFilter(st)}
              >
                {st || 'All Slips'}
              </button>
            ))}
          </div>
        }
      />

      {/* Generate Single Payslip Modal */}
      <Modal
        open={genOpen}
        onClose={() => setGenOpen(false)}
        title="Generate & Email Single Payslip"
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setGenOpen(false)}>
              Cancel
            </button>
            <button type="submit" form="gen-slip-form" className="btn btn-primary" disabled={generating}>
              <ReceiptText size={15} /> {generating ? 'Generating...' : 'Generate & Email Payslip'}
            </button>
          </>
        }
      >
        <form id="gen-slip-form" onSubmit={handleGenerateSingle} className="form-grid">
          <SelectInput
            label="Employee"
            value={genForm.employeeId}
            onChange={(v) => setGenForm({ ...genForm, employeeId: v })}
            options={employees.map((e) => ({ value: e._id, label: `${e.firstName} ${e.lastName} (${e.employeeCode})` }))}
            full
            required
          />
          <SelectInput
            label="Month"
            value={genForm.month}
            onChange={(v) => setGenForm({ ...genForm, month: v })}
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
          <TextInput label="Year" type="number" value={genForm.year} onChange={(v) => setGenForm({ ...genForm, year: v })} required />
        </form>
      </Modal>

      {/* Itemized Printable Payslip Modal */}
      <Modal
        open={Boolean(selectedSlip)}
        onClose={() => setSelectedSlip(null)}
        title="Itemized Salary Payslip"
        size="lg"
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setSelectedSlip(null)}>
              Close
            </button>
            <button type="button" className="btn btn-primary" onClick={() => window.print()}>
              <Printer size={15} /> Print / Save PDF
            </button>
          </>
        }
      >
        {selectedSlip && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: 12,
                padding: 16,
                borderRadius: 12,
                background: 'var(--bg-subtle)',
                border: '1px solid var(--border)',
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontWeight: 800, fontSize: 'var(--fs-md)' }}>
                  <img src="/hrm-logo.png" alt="HRM Logo" style={{ height: 32, width: 'auto', objectFit: 'contain' }} />
                  <span>HRM Technologies Pvt. Ltd.</span>
                </div>
                <div style={{ fontSize: 'var(--fs-sm)', color: 'var(--text-muted)', marginTop: 4 }}>
                  Employee: <strong>{employeeFullName(selectedSlip.employeeId)}</strong> ({selectedSlip.employeeId?.employeeCode})
                </div>
                <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-muted)' }}>
                  Payslip #: <strong>{selectedSlip.payslipNumber || `PS-${selectedSlip.year}${String(selectedSlip.month).padStart(2, '0')}`}</strong> • Bank: {selectedSlip.employeeId?.bankName || 'HDFC Bank'} •••• {selectedSlip.employeeId?.bankAccountLast4 || '0000'}
                </div>
              </div>
              <div className="slip-period-meta">
                <div style={{ fontWeight: 700, fontSize: 'var(--fs-base)' }}>
                  {selectedSlip.payrollId?.periodLabel || `${selectedSlip.month}/${selectedSlip.year}`}
                </div>
                <div style={{ marginTop: 6 }}>
                  <StatusBadge value={selectedSlip.paymentStatus} />
                </div>
                {selectedSlip.paidDate && (
                  <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-muted)', marginTop: 4 }}>
                    Paid on {formatDate(selectedSlip.paidDate)}
                  </div>
                )}
              </div>
            </div>

            <div className="grid-2" style={{ marginBottom: 0 }}>
              <div className="card card-body">
                <h4 style={{ fontSize: 'var(--fs-sm)', marginBottom: 12, color: 'var(--success)' }}>Earnings</h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 'var(--fs-sm)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>Basic Pay</span><strong>{formatCurrency(selectedSlip.basicPay)}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>House Rent Allowance (HRA)</span><strong>{formatCurrency(selectedSlip.hra)}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>Conveyance & Medical</span><strong>{formatCurrency((selectedSlip.conveyanceAllowance || 0) + (selectedSlip.medicalAllowance || 0))}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>Special & Other Allowances</span><strong>{formatCurrency(selectedSlip.specialAllowance || selectedSlip.allowances)}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>Overtime Pay ({selectedSlip.overtimeHours || 0}h)</span><strong>{formatCurrency(selectedSlip.overtimePay)}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid var(--border)', paddingTop: 8 }}>
                    <strong>Gross Earnings</strong><strong>{formatCurrency(selectedSlip.grossSalary)}</strong>
                  </div>
                </div>
              </div>

              <div className="card card-body">
                <h4 style={{ fontSize: 'var(--fs-sm)', marginBottom: 12, color: 'var(--danger)' }}>Deductions</h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 'var(--fs-sm)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>Provident Fund (EPF)</span><strong>{formatCurrency(selectedSlip.pfDeduction)}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>Income Tax (TDS)</span><strong>{formatCurrency(selectedSlip.taxDeduction)}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>Unpaid Leave ({selectedSlip.unpaidLeaveDays || 0}d)</span><strong>{formatCurrency(selectedSlip.leaveDeduction || 0)}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>Professional Tax / Other</span><strong>{formatCurrency(selectedSlip.otherDeductions)}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid var(--border)', paddingTop: 8 }}>
                    <strong>Total Deductions</strong>
                    <strong>
                      {formatCurrency(
                        (selectedSlip.pfDeduction || 0) +
                          (selectedSlip.taxDeduction || 0) +
                          (selectedSlip.leaveDeduction || 0) +
                          (selectedSlip.otherDeductions || 0)
                      )}
                    </strong>
                  </div>
                </div>
              </div>
            </div>

            <div
              style={{
                padding: 16,
                borderRadius: 12,
                background: 'var(--success-soft)',
                border: '1px solid #a7f3d0',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <span style={{ fontWeight: 700, fontSize: 'var(--fs-base)', color: 'var(--success)' }}>Net Take-Home Salary</span>
              <span style={{ fontWeight: 800, fontSize: 22, color: 'var(--success)' }}>
                {formatCurrency(selectedSlip.netSalary)}
              </span>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
