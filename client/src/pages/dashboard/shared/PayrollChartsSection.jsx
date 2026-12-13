import { Link } from 'react-router-dom';
import { ArrowRight, Building2 } from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  BarChart,
  Bar,
} from 'recharts';
import { formatCurrency } from '../../../utils/formatters';

export default function PayrollChartsSection({ payrollTrend = [], departmentBreakdown = [] }) {
  return (
    <div className="grid-2">
      <div className="card card-interactive">
        <div className="card-header">
          <div>
            <h3 className="card-title">Monthly Payroll Trend</h3>
            <p className="card-subtitle">Gross vs Net disbursement (INR)</p>
          </div>
          <Link to="/payrolls" className="btn btn-sm btn-secondary">
            View Runs <ArrowRight size={13} />
          </Link>
        </div>
        <div className="card-body" style={{ height: 260 }}>
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={payrollTrend}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="period" fontSize={12} />
              <YAxis fontSize={12} tickFormatter={(v) => `₹${Math.round(v / 100000)}L`} />
              <Tooltip formatter={(val) => formatCurrency(val)} />
              <Area type="monotone" dataKey="gross" name="Gross Pay" stroke="#4f46e5" fill="#e0e7ff" strokeWidth={2} />
              <Area type="monotone" dataKey="netPay" name="Net Pay" stroke="#059669" fill="#d1fae5" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="card card-interactive">
        <div className="card-header">
          <div>
            <h3 className="card-title">Headcount by Department</h3>
            <p className="card-subtitle">Active distribution across units</p>
          </div>
          <Link to="/departments" className="btn btn-sm btn-secondary">
            <Building2 size={13} /> Departments
          </Link>
        </div>
        <div className="card-body" style={{ height: 260 }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={departmentBreakdown}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="code" fontSize={12} />
              <YAxis allowDecimals={false} fontSize={12} />
              <Tooltip />
              <Bar dataKey="employees" name="Employees" fill="#4f46e5" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
