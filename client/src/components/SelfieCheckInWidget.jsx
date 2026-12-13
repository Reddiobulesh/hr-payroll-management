import { useEffect, useRef, useState } from 'react';
import {
  Camera,
  LogIn,
  LogOut,
  Upload,
  CheckCircle2,
  Clock,
  Coffee,
  RotateCcw,
  Lock,
  Play,
} from 'lucide-react';
import { hrApi } from '../api/hrApi';
import Modal from './Modal';
import StatusBadge from './StatusBadge';

function LiveShiftTimer({ loginTime, paused = false }) {
  const [elapsed, setElapsed] = useState('00:00:00');

  useEffect(() => {
    if (!loginTime) return;
    const start = new Date(loginTime).getTime();
    const tick = () => {
      const diff = Math.max(0, Math.floor((Date.now() - start) / 1000));
      const h = String(Math.floor(diff / 3600)).padStart(2, '0');
      const m = String(Math.floor((diff % 3600) / 60)).padStart(2, '0');
      const s = String(diff % 60).padStart(2, '0');
      setElapsed(`${h}:${m}:${s}`);
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [loginTime]);

  return (
    <span style={{ fontVariantNumeric: 'tabular-nums', fontWeight: 800, opacity: paused ? 0.7 : 1 }}>
      {elapsed}
    </span>
  );
}

export default function SelfieCheckInWidget({ activeAttendance, user, onUpdated }) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  const [cameraModalOpen, setCameraModalOpen] = useState(false);
  const [capturedPhoto, setCapturedPhoto] = useState('');
  const [cameraError, setCameraError] = useState('');
  const [cameraReady, setCameraReady] = useState(false);
  const [workFromHome, setWorkFromHome] = useState(false);
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const isCheckedIn = Boolean(activeAttendance && activeAttendance.checkOut === '--');
  const isCompletedToday = Boolean(activeAttendance && activeAttendance.checkOut && activeAttendance.checkOut !== '--');
  const isOnBreak = Boolean(isCheckedIn && activeAttendance?.isOnBreak);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraReady(false);
  };

  useEffect(() => {
    return () => stopCamera();
  }, []);

  const startCameraStream = async () => {
    setCameraError('');
    setCapturedPhoto('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 360, height: 270 } });
      streamRef.current = stream;
      setCameraReady(true);
      setTimeout(() => {
        if (videoRef.current) videoRef.current.srcObject = stream;
      }, 60);
    } catch {
      setCameraReady(false);
      setCameraError('Camera access unavailable or blocked. Please upload a selfie photo below to continue.');
    }
  };

  // Automatically open camera when user clicks "Check In"
  const handleOpenCheckInCamera = () => {
    setError('');
    setCameraModalOpen(true);
    startCameraStream();
  };

  const handleCloseCameraModal = () => {
    stopCamera();
    setCapturedPhoto('');
    setCameraError('');
    setCameraModalOpen(false);
  };

  const handleCapturePhoto = () => {
    const video = videoRef.current;
    if (!video) return;
    const canvas = document.createElement('canvas');
    canvas.width = 280;
    canvas.height = 280;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0, 280, 280);
    setCapturedPhoto(canvas.toDataURL('image/jpeg', 0.82));
    stopCamera();
  };

  const handleRetake = () => {
    setCapturedPhoto('');
    startCameraStream();
  };

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    stopCamera();
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setCapturedPhoto(reader.result);
    };
    reader.readAsDataURL(file);
  };

  // Confirm "OK" -> store photo & start Check-In
  const handleConfirmCheckIn = async () => {
    if (!capturedPhoto) {
      setCameraError('Please capture or upload a selfie photo first.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await hrApi.clockIn({
        selfieUrl: capturedPhoto,
        workFromHome,
        notes: notes || 'Camera selfie verified at check-in',
      });
      handleCloseCameraModal();
      setNotes('');
      onUpdated?.();
    } catch (err) {
      setCameraError(err.response?.data?.message || 'Unable to check in.');
    } finally {
      setBusy(false);
    }
  };

  const handleToggleBreak = async () => {
    setBusy(true);
    setError('');
    try {
      if (isOnBreak) await hrApi.endBreak({});
      else await hrApi.startBreak({});
      onUpdated?.();
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to update break status.');
    } finally {
      setBusy(false);
    }
  };

  const handleCheckOut = async () => {
    if (!window.confirm('Check out for today? You will not be able to re-check in again today.')) return;
    setBusy(true);
    setError('');
    try {
      await hrApi.clockOut({});
      onUpdated?.();
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to check out.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className="card card-interactive" style={{ marginBottom: 20 }}>
        <div className="card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Camera size={18} color="var(--primary)" />
            <div>
              <h3 className="card-title">Daily Attendance — Check-In, Break & Check-Out</h3>
              <p className="card-subtitle">
                Camera verification required at check-in • Track breaks • Single shift per day
              </p>
            </div>
          </div>
          {isOnBreak ? (
            <span className="badge badge-warning">
              <Coffee size={12} /> On Break
            </span>
          ) : isCheckedIn ? (
            <StatusBadge value="Present" />
          ) : isCompletedToday ? (
            <span className="badge badge-success">
              <CheckCircle2 size={12} /> Shift Completed Today
            </span>
          ) : (
            <StatusBadge value="Pending" />
          )}
        </div>

        <div className="card-body">
          {error && (
            <div
              style={{
                background: 'var(--danger-soft)',
                color: 'var(--danger)',
                padding: '8px 12px',
                borderRadius: 8,
                fontSize: 'var(--fs-xs)',
                marginBottom: 12,
              }}
            >
              {error}
            </div>
          )}

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 20, flexWrap: 'wrap' }}>
            {/* Left: Selfie avatar & status summary */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap', minWidth: 0, flex: '1 1 240px' }}>
              {activeAttendance?.selfieUrl || user?.lastLoginSelfie ? (
                <img
                  src={activeAttendance?.selfieUrl || user?.lastLoginSelfie}
                  alt={user?.name}
                  style={{ width: 66, height: 66, borderRadius: '50%', objectFit: 'cover', border: '3px solid var(--primary)' }}
                />
              ) : (
                <div
                  style={{
                    width: 66,
                    height: 66,
                    borderRadius: '50%',
                    background: 'var(--primary-soft)',
                    color: 'var(--primary)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Camera size={24} />
                </div>
              )}

              <div>
                <div style={{ fontSize: 'var(--fs-md)', fontWeight: 700 }}>{user?.name}</div>
                {isCheckedIn ? (
                  <div style={{ fontSize: 'var(--fs-sm)', color: 'var(--text-secondary)', marginTop: 2 }}>
                    Checked in at <strong>{activeAttendance.checkIn}</strong> • Break used:{' '}
                    <strong>{activeAttendance.totalBreakMinutes || 0} mins</strong>
                  </div>
                ) : isCompletedToday ? (
                  <div style={{ fontSize: 'var(--fs-sm)', color: 'var(--success)', marginTop: 2, fontWeight: 600 }}>
                    In: {activeAttendance.checkIn} • Break: {activeAttendance.totalBreakMinutes || 0}m • Out: {activeAttendance.checkOut} • Worked: {activeAttendance.hoursWorked}h
                  </div>
                ) : (
                  <div style={{ fontSize: 'var(--fs-sm)', color: 'var(--text-muted)', marginTop: 2 }}>
                    Click <strong>Check In</strong> to open your camera and verify your attendance photo.
                  </div>
                )}
              </div>
            </div>

            {/* Right: Live Timer + Check-In / Break / Check-Out Buttons */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
              <div className="selfie-shift-meta">
                <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-muted)', fontWeight: 600 }}>
                  {isOnBreak ? 'ON BREAK' : isCheckedIn ? 'ACTIVE SHIFT' : isCompletedToday ? 'SHIFT LOCKED' : 'NOT STARTED'}
                </div>
                <div className="selfie-shift-timer" style={{ fontSize: 20, color: isCheckedIn ? 'var(--success)' : 'var(--text-primary)' }}>
                  <Clock size={16} />
                  {isCheckedIn && activeAttendance?.loginTime ? (
                    <LiveShiftTimer loginTime={activeAttendance.loginTime} paused={isOnBreak} />
                  ) : isCompletedToday ? (
                    <strong>{activeAttendance.hoursWorked} hrs</strong>
                  ) : (
                    <strong>00:00:00</strong>
                  )}
                </div>
              </div>

              {isCompletedToday ? (
                <button type="button" className="btn btn-secondary" disabled title="Already checked out today">
                  <Lock size={15} /> Checked Out Today
                </button>
              ) : isCheckedIn ? (
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className={`btn ${isOnBreak ? 'btn-success' : 'btn-secondary'}`}
                    disabled={busy}
                    onClick={handleToggleBreak}
                  >
                    {isOnBreak ? <Play size={15} /> : <Coffee size={15} />}
                    {isOnBreak ? 'Resume Work' : 'Take Break'}
                  </button>
                  <button type="button" className="btn btn-danger" disabled={busy} onClick={handleCheckOut}>
                    <LogOut size={15} /> Check Out
                  </button>
                </div>
              ) : (
                <button type="button" className="btn btn-primary" disabled={busy} onClick={handleOpenCheckInCamera}>
                  <Camera size={16} /> Check In (Camera)
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Mandatory Camera Photo Modal with OK / Retake */}
      <Modal
        open={cameraModalOpen}
        onClose={handleCloseCameraModal}
        title={capturedPhoto ? 'Confirm Check-In Photo' : 'Camera Selfie Check-In'}
        footer={
          capturedPhoto ? (
            <>
              <button type="button" className="btn btn-secondary" onClick={handleRetake} disabled={busy}>
                <RotateCcw size={15} /> Retake
              </button>
              <button type="button" className="btn btn-primary" onClick={handleConfirmCheckIn} disabled={busy}>
                <LogIn size={15} /> {busy ? 'Checking In...' : 'OK, Start Check-In'}
              </button>
            </>
          ) : (
            <>
              <button type="button" className="btn btn-secondary" onClick={handleCloseCameraModal}>
                Cancel
              </button>
              {cameraReady && (
                <button type="button" className="btn btn-primary" onClick={handleCapturePhoto}>
                  <Camera size={15} /> Capture Photo
                </button>
              )}
            </>
          )
        }
      >
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14 }}>
          {cameraError && (
            <div style={{ width: '100%', padding: '10px 12px', borderRadius: 8, background: 'var(--warning-soft)', color: 'var(--warning)', fontSize: 'var(--fs-xs)' }}>
              {cameraError}
            </div>
          )}

          {capturedPhoto ? (
            <div style={{ textAlign: 'center' }}>
              <img
                src={capturedPhoto}
                alt="Captured check-in selfie"
                style={{ width: '100%', maxWidth: 240, aspectRatio: '1 / 1', borderRadius: 16, objectFit: 'cover', border: '3px solid var(--success)' }}
              />
              <p style={{ fontSize: 'var(--fs-sm)', color: 'var(--text-secondary)', marginTop: 10 }}>
                Happy with this photo? Click <strong>OK, Start Check-In</strong> to save and begin your shift, or <strong>Retake</strong>.
              </p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                style={{
                  width: '100%',
                  maxWidth: 300,
                  aspectRatio: '4 / 3',
                  borderRadius: 14,
                  background: '#0f172a',
                  objectFit: 'cover',
                  border: '2px solid var(--primary)',
                }}
              />
              <label className="btn btn-sm btn-secondary" style={{ cursor: 'pointer' }}>
                <Upload size={14} /> Or Upload Photo File
                <input type="file" accept="image/*" hidden onChange={handleFileUpload} />
              </label>
            </div>
          )}

          <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 8, paddingTop: 8, borderTop: '1px solid var(--border)' }}>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 'var(--fs-xs)', color: 'var(--text-secondary)', cursor: 'pointer' }}>
              <input type="checkbox" checked={workFromHome} onChange={(e) => setWorkFromHome(e.target.checked)} />
              Mark today&apos;s shift as Work From Home
            </label>
            <input
              type="text"
              className="form-control"
              placeholder="Optional check-in note..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>
        </div>
      </Modal>
    </>
  );
}
