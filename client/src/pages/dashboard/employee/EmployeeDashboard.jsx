import { Link } from 'react-router-dom';
import { Camera, ClipboardCheck } from 'lucide-react';
import PageHeader from '../../../components/PageHeader';
import SelfieCheckInWidget from '../../../components/SelfieCheckInWidget';
import AttendanceLeaveCalendar from '../../../components/AttendanceLeaveCalendar';
import EmployeeOverviewStats from './EmployeeOverviewStats';
import EmployeeProfileCard from './EmployeeProfileCard';
import EmployeeActivitySection from './EmployeeActivitySection';

export default function EmployeeDashboard({ user, data, onRefresh }) {
  const {
    myProfile,
    myPayslips = [],
    activeAttendance,
    kpis,
    announcements = [],
    workUpdates = [],
    calendarAttendance = [],
    calendarLeaves = [],
    calendarHolidays = [],
  } = data;

  const latestSlip = myPayslips[0] || null;

  return (
    <div>
      <PageHeader
        title={`Welcome back, ${user?.name}`}
        subtitle="Your self-service workspace: selfie check-in, live shift timer, payslips, leave & daily work updates."
        actions={
          <>
            <Link to="/attendance" className="btn btn-secondary">
              <Camera size={15} /> Attendance Logs
            </Link>
            <Link to="/work-updates" className="btn btn-primary">
              <ClipboardCheck size={15} /> Post Work Update
            </Link>
          </>
        }
      />

      <SelfieCheckInWidget activeAttendance={activeAttendance} user={user} onUpdated={onRefresh} />

      <EmployeeOverviewStats activeAttendance={activeAttendance} latestSlip={latestSlip} kpis={kpis} />

      <EmployeeProfileCard
        user={user}
        myProfile={myProfile}
        activeAttendance={activeAttendance}
        announcements={announcements}
      />

      <AttendanceLeaveCalendar
        attendance={calendarAttendance}
        leaves={calendarLeaves}
        holidays={calendarHolidays}
        title="My Work, Leave & Holiday Calendar"
      />

      <EmployeeActivitySection workUpdates={workUpdates} myPayslips={myPayslips} />
    </div>
  );
}
