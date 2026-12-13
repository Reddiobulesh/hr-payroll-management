import { useEffect, useState } from 'react';
import { Plus, Layers, Calculator } from 'lucide-react';
import { hrApi } from '../../api/hrApi';
import { useAuth } from '../../context/AuthContext';
import { useRealtime } from '../../context/RealtimeContext';
import PageHeader from '../../components/PageHeader';
import AlertBanner from '../../components/AlertBanner';
import DataTable from '../../components/DataTable';
import StatusBadge from '../../components/StatusBadge';
import Modal from '../../components/Modal';
import RecordDetailModal from '../../components/RecordDetailModal';
import TableActions from '../../components/TableActions';
import { TextInput, SelectInput, TextAreaInput } from '../../components/FormFields';
import { formatCurrency } from '../../utils/formatters';
import { downloadRecordReport } from '../../utils/downloadRecord';
import { cleanPayload, extractErrorMessage } from '../../utils/payload';

const EMPTY_STRUCT = {
  name: '',
  code: '',
  basicPercent: 45,
  hraPercent: 20,
  conveyanceAllowance: 2000,
  medicalAllowance: 1500,
  specialAllowancePercent: 25,
  pfDeductionPercent: 12,
  professionalTax: 200,
  tdsPercent: 10,
  description: '',
  status: 'Active',
};

export default function SalaryStructuresPage() {
  const { can } = useAuth();
  const { syncTick } = useRealtime();
  const canCreate = can('salaryStructures', 'create');
  const canUpdate = can('salaryStructures', 'update');
  const canDelete = can('salaryStructures', 'delete');

  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [viewItem, setViewItem] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_STRUCT);
  const [feedback, setFeedback] = useState({ error: '', success: '' });
  const [saving, setSaving] = useState(false);

  // Live Salary Calculation Simulator
  const [simCtc, setSimCtc] = useState(1200000);
  const [simStructId, setSimStructId] = useState('');
  const [simOvertime, setSimOvertime] = useState(0);
  const [simUnpaidDays, setSimUnpaidDays] = useState(0);

  const loadData = async () => {
    setLoading(true);
    try {
      const list = await hrApi.salaryStructures.list();
      setRows(list);
      if (list.length && !simStructId) setSimStructId(list[0]._id);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [syncTick]);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_STRUCT);
    setModalOpen(true);
  };

  const openEdit = (row) => {
    setEditingId(row._id);
    setForm({ ...EMPTY_STRUCT, ...row });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFeedback({ error: '', success: '' });
    setSaving(true);
    try {
      const payload = cleanPayload(form);
      if (editingId) {
        await hrApi.salaryStructures.update(editingId, payload);
        setFeedback({ error: '', success: 'Salary structure updated.' });
      } else {
        await hrApi.salaryStructures.create(payload);
        setFeedback({ error: '', success: 'Salary structure created.' });
      }
      setModalOpen(false);
      loadData();
    } catch (err) {
      setFeedback({ error: extractErrorMessage(err), success: '' });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this salary structure?')) return;
    try {
      await hrApi.salaryStructures.remove(id);
      setFeedback({ error: '', success: 'Salary structure deleted.' });
      loadData();
    } catch (err) {
      setFeedback({ error: extractErrorMessage(err), success: '' });
    }
  };

  const selectedStruct = rows.find((r) => r._id === simStructId) || rows[0] || EMPTY_STRUCT;
  const baseMonthly = Math.round((Number(simCtc) || 0) / 12);
  const simBasic = Math.round((baseMonthly * (selectedStruct.basicPercent || 45)) / 100);
  const simHra = Math.round((baseMonthly * (selectedStruct.hraPercent || 20)) / 100);
  const simConv = Number(selectedStruct.conveyanceAllowance || 0);
  const simMed = Number(selectedStruct.medicalAllowance || 0);
  const simSpecial = Math.max(0, baseMonthly - simBasic - simHra - simConv - simMed);
  const simOtPay = Math.round(Number(simOvertime || 0) * (baseMonthly / 160) * 1.5);
  const simGross = baseMonthly + simOtPay;
  const simPf = Math.round((simBasic * (selectedStruct.pfDeductionPercent || 12)) / 100);
  const simTds = Math.round((simGross * (selectedStruct.tdsPercent || 10)) / 100);
  const simLeaveDed = Math.round(Number(simUnpaidDays || 0) * (baseMonthly / 30));
  const simPt = Number(selectedStruct.professionalTax || 200);
  const simNet = Math.max(0, simGross - simPf - simTds - simLeaveDed - simPt);

  const filtered = rows.filter((r) => `${r.name} ${r.code}`.toLowerCase().includes(search.toLowerCase()));

  const columns = [
    {
      key: 'name',
      header: 'Structure Name',
      render: (r) => (
        <div>
          <div style={{ fontWeight: 700 }}>{r.name}</div>
          <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-muted)' }}>{r.description || '—'}</div>
        </div>
      ),
    },
    { key: 'code', header: 'Code', render: (r) => <span className="badge badge-primary">{r.code}</span> },
    { key: 'earnings', header: 'Earnings Split', render: (r) => `Basic ${r.basicPercent}% • HRA ${r.hraPercent}%` },
    { key: 'allowances', header: 'Fixed Allowances', render: (r) => `${formatCurrency(r.conveyanceAllowance + r.medicalAllowance)}/mo` },
    { key: 'deductions', header: 'Statutory Deductions', render: (r) => `PF ${r.pfDeductionPercent}% • TDS ${r.tdsPercent}% • PT ${formatCurrency(r.professionalTax)}` },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge value={r.status} /> },
    {
      key: 'actions',
      header: 'Actions',
      render: (r) => (
        <TableActions
          onView={() => setViewItem(r)}
          viewTitle="View Structure"
          onDownload={() =>
            downloadRecordReport(
              `salary-structure-${r.code || r._id}.txt`,
              `Salary Structure — ${r.name}`,
              [
                ['Template Name', r.name],
                ['Code', r.code],
                ['Basic (%)', `${r.basicPercent}%`],
                ['HRA (%)', `${r.hraPercent}%`],
                ['Special Allowance (%)', `${r.specialAllowancePercent}%`],
                ['Conveyance Allowance', `${formatCurrency(r.conveyanceAllowance)}/mo`],
                ['Medical Allowance', `${formatCurrency(r.medicalAllowance)}/mo`],
                ['PF Deduction (%)', `${r.pfDeductionPercent}%`],
                ['TDS (%)', `${r.tdsPercent}%`],
                ['Professional Tax', `${formatCurrency(r.professionalTax)}/mo`],
                ['Status', r.status],
                ['Description', r.description || '—'],
              ]
            )
          }
          downloadTitle="Download Structure"
          onEdit={canUpdate ? () => openEdit(r) : undefined}
          onDelete={canDelete ? () => handleDelete(r._id) : undefined}
        />
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Salary Structures & Calculator"
        subtitle="Configure compensation templates and simulate monthly net take-home salary with overtime & leave adjustments."
        actions={
          canCreate && (
            <button type="button" className="btn btn-primary" onClick={openCreate}>
              <Plus size={16} /> New Structure
            </button>
          )
        }
      />

      <AlertBanner
        error={feedback.error}
        success={feedback.success}
        onClear={() => setFeedback({ error: '', success: '' })}
      />

      {/* Interactive Salary Calculator */}
      <div className="card" style={{ marginBottom: 20 }}>
        <div className="card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Calculator size={18} color="var(--primary)" />
            <div>
              <h3 className="card-title">Live Salary Calculation Engine</h3>
              <p className="card-subtitle">Preview exact monthly earnings, EPF, TDS, overtime pay & unpaid leave deductions</p>
            </div>
          </div>
          <span className="badge badge-success" style={{ fontSize: 'var(--fs-sm)' }}>
            Net Pay: {formatCurrency(simNet)}/mo
          </span>
        </div>
        <div className="card-body">
          <div className="form-grid" style={{ marginBottom: 16 }}>
            <SelectInput
              label="Salary Structure Template"
              value={simStructId}
              onChange={setSimStructId}
              options={rows.map((r) => ({ value: r._id, label: `${r.name} (${r.code})` }))}
            />
            <TextInput label="Annual CTC (INR)" type="number" value={simCtc} onChange={setSimCtc} />
            <TextInput label="Overtime Hours (1.5x)" type="number" value={simOvertime} onChange={setSimOvertime} />
            <TextInput label="Unpaid Leave Days" type="number" value={simUnpaidDays} onChange={setSimUnpaidDays} />
          </div>

          <div className="grid-2" style={{ marginBottom: 0 }}>
            <div style={{ padding: 14, borderRadius: 10, background: 'var(--bg-subtle)', border: '1px solid var(--border)', fontSize: 'var(--fs-sm)' }}>
              <div style={{ fontWeight: 700, color: 'var(--success)', marginBottom: 8 }}>Monthly Earnings</div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}><span>Basic ({selectedStruct.basicPercent}%)</span><strong>{formatCurrency(simBasic)}</strong></div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}><span>HRA ({selectedStruct.hraPercent}%)</span><strong>{formatCurrency(simHra)}</strong></div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}><span>Conveyance + Medical</span><strong>{formatCurrency(simConv + simMed)}</strong></div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}><span>Special Allowance</span><strong>{formatCurrency(simSpecial)}</strong></div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}><span>Overtime Pay</span><strong>{formatCurrency(simOtPay)}</strong></div>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid var(--border)', paddingTop: 6, marginTop: 6 }}>
                <strong>Monthly Gross</strong><strong>{formatCurrency(simGross)}</strong>
              </div>
            </div>

            <div style={{ padding: 14, borderRadius: 10, background: 'var(--bg-subtle)', border: '1px solid var(--border)', fontSize: 'var(--fs-sm)' }}>
              <div style={{ fontWeight: 700, color: 'var(--danger)', marginBottom: 8 }}>Monthly Deductions</div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}><span>EPF ({selectedStruct.pfDeductionPercent}% of Basic)</span><strong>{formatCurrency(simPf)}</strong></div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}><span>Income Tax TDS ({selectedStruct.tdsPercent}%)</span><strong>{formatCurrency(simTds)}</strong></div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}><span>Unpaid Leave Deduction</span><strong>{formatCurrency(simLeaveDed)}</strong></div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}><span>Professional Tax</span><strong>{formatCurrency(simPt)}</strong></div>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid var(--border)', paddingTop: 6, marginTop: 6 }}>
                <strong>Net Take-Home Salary</strong><strong style={{ color: 'var(--success)' }}>{formatCurrency(simNet)}</strong>
              </div>
            </div>
          </div>
        </div>
      </div>

      <DataTable columns={columns} rows={filtered} loading={loading} searchValue={search} onSearchChange={setSearch} searchPlaceholder="Search structures..." />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Salary Structure' : 'Create Salary Structure'}
        size="lg"
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" form="struct-form" className="btn btn-primary" disabled={saving}>
              <Layers size={15} /> {saving ? 'Saving...' : 'Save Template'}
            </button>
          </>
        }
      >
        <form id="struct-form" onSubmit={handleSave} className="form-grid">
          <TextInput label="Template Name" value={form.name} onChange={(v) => setForm({ ...form, name: v })} required />
          <TextInput label="Code" value={form.code} onChange={(v) => setForm({ ...form, code: v })} required />
          <TextInput label="Basic (%)" type="number" value={form.basicPercent} onChange={(v) => setForm({ ...form, basicPercent: v })} />
          <TextInput label="HRA (%)" type="number" value={form.hraPercent} onChange={(v) => setForm({ ...form, hraPercent: v })} />
          <TextInput label="Special Allowance (%)" type="number" value={form.specialAllowancePercent} onChange={(v) => setForm({ ...form, specialAllowancePercent: v })} />
          <TextInput label="Conveyance (INR/mo)" type="number" value={form.conveyanceAllowance} onChange={(v) => setForm({ ...form, conveyanceAllowance: v })} />
          <TextInput label="Medical (INR/mo)" type="number" value={form.medicalAllowance} onChange={(v) => setForm({ ...form, medicalAllowance: v })} />
          <TextInput label="PF Deduction (%)" type="number" value={form.pfDeductionPercent} onChange={(v) => setForm({ ...form, pfDeductionPercent: v })} />
          <TextInput label="TDS (%)" type="number" value={form.tdsPercent} onChange={(v) => setForm({ ...form, tdsPercent: v })} />
          <TextInput label="Professional Tax (INR/mo)" type="number" value={form.professionalTax} onChange={(v) => setForm({ ...form, professionalTax: v })} />
          <SelectInput label="Status" value={form.status} onChange={(v) => setForm({ ...form, status: v })} options={['Active', 'Inactive']} />
          <TextAreaInput label="Description" value={form.description} onChange={(v) => setForm({ ...form, description: v })} />
        </form>
      </Modal>

      <RecordDetailModal
        open={Boolean(viewItem)}
        onClose={() => setViewItem(null)}
        title={viewItem ? `Salary Structure — ${viewItem.name}` : 'Structure Details'}
        fields={
          viewItem
            ? [
                ['Template Name', viewItem.name],
                ['Code', viewItem.code],
                ['Basic (%)', `${viewItem.basicPercent}%`],
                ['HRA (%)', `${viewItem.hraPercent}%`],
                ['Special Allowance (%)', `${viewItem.specialAllowancePercent}%`],
                ['Conveyance Allowance', `${formatCurrency(viewItem.conveyanceAllowance)}/mo`],
                ['Medical Allowance', `${formatCurrency(viewItem.medicalAllowance)}/mo`],
                ['PF Deduction (%)', `${viewItem.pfDeductionPercent}%`],
                ['TDS (%)', `${viewItem.tdsPercent}%`],
                ['Professional Tax', `${formatCurrency(viewItem.professionalTax)}/mo`],
                ['Status', viewItem.status],
                ['Description', viewItem.description || '—'],
              ]
            : []
        }
        onDownload={
          viewItem
            ? () =>
                downloadRecordReport(
                  `salary-structure-${viewItem.code || viewItem._id}.txt`,
                  `Salary Structure — ${viewItem.name}`,
                  [
                    ['Template Name', viewItem.name],
                    ['Code', viewItem.code],
                    ['Basic (%)', `${viewItem.basicPercent}%`],
                    ['HRA (%)', `${viewItem.hraPercent}%`],
                    ['Special Allowance (%)', `${viewItem.specialAllowancePercent}%`],
                    ['Conveyance Allowance', `${formatCurrency(viewItem.conveyanceAllowance)}/mo`],
                    ['Medical Allowance', `${formatCurrency(viewItem.medicalAllowance)}/mo`],
                    ['PF Deduction (%)', `${viewItem.pfDeductionPercent}%`],
                    ['TDS (%)', `${viewItem.tdsPercent}%`],
                    ['Professional Tax', `${formatCurrency(viewItem.professionalTax)}/mo`],
                    ['Status', viewItem.status],
                    ['Description', viewItem.description || '—'],
                  ]
                )
            : undefined
        }
      />
    </div>
  );
}
