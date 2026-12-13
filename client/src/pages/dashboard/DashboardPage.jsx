import { useEffect, useState } from 'react';
import { hrApi } from '../../api/hrApi';
import { useAuth } from '../../context/AuthContext';
import { useRealtime } from '../../context/RealtimeContext';
import PageHeader from '../../components/PageHeader';
import SuperAdminDashboard from './super-admin/SuperAdminDashboard';
import HrAdminDashboard from './hr-admin/HrAdminDashboard';
import EmployeeDashboard from './employee/EmployeeDashboard';

export default function DashboardPage() {
  const { can, user } = useAuth();
  const { syncTick } = useRealtime();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadDashboard = async () => {
    try {
      const res = await hrApi.getDashboard();
      setData(res);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, [syncTick, user?.role]);

  const handleQuickLeave = async (id, status) => {
    if (status === 'Approved') await hrApi.approveLeave(id);
    else await hrApi.rejectLeave(id);
    loadDashboard();
  };

  const handleQuickReimbursement = async (id) => {
    await hrApi.approveReimbursement(id);
    loadDashboard();
  };

  if (loading || !data) {
    return (
      <div>
        <PageHeader title="Workspace Dashboard" subtitle="Loading live data from hr_payroll_db..." />
        <div className="card card-body">Connecting to real-time HR &amp; Payroll services...</div>
      </div>
    );
  }

  if (data.role === 'Employee') {
    return <EmployeeDashboard user={user} data={data} onRefresh={loadDashboard} />;
  }

  if (data.role === 'HR Admin') {
    return (
      <HrAdminDashboard
        user={user}
        can={can}
        data={data}
        onRefresh={loadDashboard}
        onQuickLeave={handleQuickLeave}
        onQuickReimbursement={handleQuickReimbursement}
      />
    );
  }

  return (
    <SuperAdminDashboard
      can={can}
      data={data}
      onQuickLeave={handleQuickLeave}
      onQuickReimbursement={handleQuickReimbursement}
    />
  );
}
