import { useMemo, useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function toDateKey(d) {
  const dt = new Date(d);
  if (Number.isNaN(dt.getTime())) return '';
  return dt.toISOString().split('T')[0];
}

export default function AttendanceLeaveCalendar({
  attendance = [],
  leaves = [],
  holidays = [],
  employees = [],
  selectedEmployeeId,
  onSelectEmployee,
  title = 'Work, Leave & Holiday Calendar',
}) {
  const [cursor, setCursor] = useState(() => new Date());
  const [selectedDay, setSelectedDay] = useState(null);

  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const monthLabel = cursor.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });

  const scopedAttendance = useMemo(() => {
    if (!selectedEmployeeId) return attendance;
    return attendance.filter((a) => String(a.employeeId?._id || a.employeeId) === String(selectedEmployeeId));
  }, [attendance, selectedEmployeeId]);

  const scopedLeaves = useMemo(() => {
    if (!selectedEmployeeId) return leaves;
    return leaves.filter((l) => String(l.employeeId?._id || l.employeeId) === String(selectedEmployeeId));
  }, [leaves, selectedEmployeeId]);

  // Build day -> status map:
  // 'holiday' (amber): Active company / public holidays
  // 'working' (blue): checkOut === '--'
  // 'worked' (green): Present / WFH / Late / Half Day with checkOut !== '--'
  // 'leave' (red): Leave (Approved/Pending) or Attendance status === 'Absent'
  const dayStatusMap = useMemo(() => {
    const map = {};

    // 1. Mark Holidays (Amber)
    for (const h of holidays) {
      if (h.status === 'Inactive') continue;
      const key = toDateKey(h.date);
      if (!key) continue;
      map[key] = {
        state: 'holiday',
        label: `${h.name} (${h.type} Holiday)`,
        detail: h.description || h.location || 'Observed Holiday',
        shortTag: h.name,
      };
    }

    // 2. Mark Leaves (Red)
    for (const lv of scopedLeaves) {
      if (lv.status === 'Rejected' || lv.status === 'Cancelled') continue;
      const start = new Date(lv.startDate);
      const end = new Date(lv.endDate);
      if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) continue;
      const iter = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), start.getUTCDate()));
      const endUtc = new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth(), end.getUTCDate()));
      while (iter <= endUtc) {
        const key = iter.toISOString().split('T')[0];
        map[key] = {
          state: 'leave',
          label: `${lv.leaveType} Leave (${lv.status})`,
          detail: lv.reason,
        };
        iter.setUTCDate(iter.getUTCDate() + 1);
      }
    }

    // 2. Overlay Attendance (Blue = Working, Green = Worked, Red = Absent)
    for (const att of scopedAttendance) {
      const key = toDateKey(att.date);
      if (!key) continue;
      if (att.status === 'Absent') {
        map[key] = {
          state: 'leave',
          label: 'Absent',
          detail: att.notes || 'Marked Absent',
        };
      } else if (att.checkOut === '--') {
        map[key] = {
          state: 'working',
          label: `Working (${att.isOnBreak ? 'On Break' : 'Active'})`,
          detail: `Checked in at ${att.checkIn} • ${att.status}`,
        };
      } else {
        map[key] = {
          state: 'worked',
          label: `Worked (${att.hoursWorked || 0}h)`,
          detail: `In: ${att.checkIn} • Out: ${att.checkOut} • Break: ${att.totalBreakMinutes || 0}m`,
        };
      }
    }

    return map;
  }, [scopedAttendance, scopedLeaves, holidays]);

  const firstDayOfMonth = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const cells = [];
  for (let i = 0; i < firstDayOfMonth; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) {
    const key = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    cells.push({ day: d, key, info: dayStatusMap[key] || null });
  }

  const palette = {
    worked: { bg: '#dcfce7', border: '#16a34a', text: '#166534', tag: 'Worked' },
    working: { bg: '#dbeafe', border: '#2563eb', text: '#1e40af', tag: 'Working' },
    leave: { bg: '#fee2e2', border: '#dc2626', text: '#991b1b', tag: 'Leave / Absent' },
    holiday: { bg: '#fef3c7', border: '#d97706', text: '#92400e', tag: 'Holiday' },
  };

  return (
    <div className="card card-interactive" style={{ marginBottom: 20 }}>
      <div className="card-header" style={{ flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <CalendarDays size={18} color="var(--primary)" />
          <div>
            <h3 className="card-title">{title}</h3>
            <p className="card-subtitle">
              Green = Worked &bull; Blue = Working Now &bull; Red = Leave / Absent &bull; Amber = Holiday
            </p>
          </div>
        </div>

        <div className="cal-controls">
          {employees.length > 0 && onSelectEmployee && (
            <select
              className="form-control"
              style={{ padding: '5px 10px', fontSize: 'var(--fs-xs)' }}
              value={selectedEmployeeId || ''}
              onChange={(e) => onSelectEmployee(e.target.value)}
            >
              <option value="">All Employees</option>
              {employees.map((e) => (
                <option key={e._id} value={e._id}>
                  {e.firstName} {e.lastName} ({e.employeeCode})
                </option>
              ))}
            </select>
          )}
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <button
              type="button"
              className="btn btn-sm btn-secondary"
              onClick={() => setCursor(new Date(year, month - 1, 1))}
            >
              <ChevronLeft size={14} />
            </button>
            <span className="cal-month-label">{monthLabel}</span>
            <button
              type="button"
              className="btn btn-sm btn-secondary"
              onClick={() => setCursor(new Date(year, month + 1, 1))}
            >
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
      </div>

      <div className="card-body">
        {/* Legend */}
        <div style={{ display: 'flex', gap: 14, marginBottom: 14, flexWrap: 'wrap', fontSize: 'var(--fs-xs)', fontWeight: 600 }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: '#166534' }}>
            <span style={{ width: 12, height: 12, borderRadius: 4, background: '#16a34a', display: 'inline-block' }} />
            Worked
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: '#1e40af' }}>
            <span style={{ width: 12, height: 12, borderRadius: 4, background: '#2563eb', display: 'inline-block' }} />
            Working (Active)
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: '#991b1b' }}>
            <span style={{ width: 12, height: 12, borderRadius: 4, background: '#dc2626', display: 'inline-block' }} />
            Leave / Absent
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: '#92400e' }}>
            <span style={{ width: 12, height: 12, borderRadius: 4, background: '#d97706', display: 'inline-block' }} />
            Holiday
          </span>
        </div>

        {/* 7-column Calendar Grid */}
        <div className="cal-grid">
          {WEEKDAYS.map((wd) => (
            <div key={wd} className="cal-weekday">
              {wd}
            </div>
          ))}

          {cells.map((cell, idx) => {
            if (!cell) return <div key={`empty-${idx}`} />;
            const st = cell.info ? palette[cell.info.state] : null;
            const isSelected = selectedDay?.key === cell.key;

            return (
              <button
                key={cell.key}
                type="button"
                className={`hover-block cal-cell ${isSelected ? 'selected' : ''}`}
                onClick={() => setSelectedDay(cell)}
                style={{
                  borderColor: isSelected ? 'var(--primary)' : st ? st.border : 'var(--border)',
                  background: st ? st.bg : 'var(--bg-subtle)',
                  color: st ? st.text : 'var(--text-primary)',
                }}
              >
                <span className="cal-day-num">{cell.day}</span>
                {cell.info && (
                  <span className="cal-cell-tag" title={cell.info.label || st.tag}>
                    {cell.info.shortTag || st.tag}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {selectedDay && (
          <div
            style={{
              marginTop: 14,
              padding: '10px 14px',
              borderRadius: 10,
              background: 'var(--bg-subtle)',
              border: '1px solid var(--border)',
              fontSize: 'var(--fs-sm)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 10,
            }}
          >
            <div>
              <strong>{selectedDay.key}:</strong>{' '}
              {selectedDay.info ? `${selectedDay.info.label} — ${selectedDay.info.detail}` : 'No attendance or leave logged'}
            </div>
            <button type="button" className="btn btn-sm btn-secondary" onClick={() => setSelectedDay(null)}>
              Clear
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
