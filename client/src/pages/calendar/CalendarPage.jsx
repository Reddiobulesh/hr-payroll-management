import { useEffect, useState } from 'react';
import { CalendarDays, CheckCircle2, Clock, CalendarOff, RefreshCw } from 'lucide-react';
import { hrApi } from '../../api/hrApi';
import { useAuth } from '../../context/AuthContext';
import { useRealtime } from '../../context/RealtimeContext';
import PageHeader from '../../components/PageHeader';
import StatCard from '../../components/StatCard';
import AttendanceLeaveCalendar from '../../components/AttendanceLeaveCalendar';

export default function CalendarPage() {
  const { isSelfScoped, user } = useAuth();
  const { syncTick } = useRealtime();
  const selfScoped = isSelfScoped('attendance', 'read');

  const [attendance, setAttendance] = useState([]);
  const [leaves, setLeaves] = useState([]);
  const [holidays, setHolidays] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [selectedEmpId, setSelectedEmpId] = useState('');
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    setLoading(true);
    try {
      const [att, lv, hols, emps] = await Promise.all([
        hrApi.attendance.list(),
        hrApi.leaves.list(),
        hrApi.holidays.list().catch(() => []),
        selfScoped ? Promise.resolve([]) : hrApi.employees.list().catch(() => []),
      ]);
      setAttendance(att);
      setLeaves(lv);
      setHolidays(hols);
      setEmployees(emps);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [syncTick]);

  const workedCount = attendance.filter((a) => a.checkOut && a.checkOut !== '--' && a.status !== 'Absent').length;
  const workingCount = attendance.filter((a) => a.checkOut === '--').length;
  const leaveCount = leaves.filter((l) => l.status === 'Approved' || l.status === 'Pending').length;

  return (
    <div>
      <PageHeader
        title="Work & Leave Calendar"
        subtitle={
          selfScoped
            ? `Visual schedule for ${user?.name}: Green = Worked shifts, Blue = Active working shift, Red = Leave / Absent.`
            : 'Organization-wide live attendance & leave calendar across all employees.'
        }
        actions={
          <button type="button" className="btn btn-secondary" onClick={loadData}>
            <RefreshCw size={15} /> Refresh Calendar
          </button>
        }
      />

      <div className="stats-grid">
        <StatCard
          index={0}
          label="Completed Work Days"
          value={workedCount}
          hint="Shown in Green"
          icon={CheckCircle2}
          tone="success"
        />
        <StatCard
          index={1}
          label="Active Working Shifts"
          value={workingCount}
          hint="Shown in Blue"
          icon={Clock}
          tone="info"
        />
        <StatCard
          index={2}
          label="Leave / Absent Requests"
          value={leaveCount}
          hint="Shown in Red"
          icon={CalendarOff}
          tone="warning"
        />
        <StatCard
          index={3}
          label="Synced Feeds"
          value={attendance.length + leaves.length}
          hint="Live MongoDB records"
          icon={CalendarDays}
          tone="primary"
        />
      </div>

      {loading ? (
        <div className="card card-body">Loading live attendance & leave calendar...</div>
      ) : (
        <AttendanceLeaveCalendar
          attendance={attendance}
          leaves={leaves}
          holidays={holidays}
          employees={selfScoped ? [] : employees}
          selectedEmployeeId={selectedEmpId}
          onSelectEmployee={setSelectedEmpId}
          title="Attendance, Leave & Holiday Schedule"
        />
      )}
    </div>
  );
}
