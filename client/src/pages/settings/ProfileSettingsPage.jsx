import { useEffect, useRef, useState } from 'react';
import { Camera, CheckCircle2, Save, Upload, User } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import PageHeader from '../../components/PageHeader';
import { TextInput, TextAreaInput } from '../../components/FormFields';
import { getInitials } from '../../utils/formatters';

export default function ProfileSettingsPage() {
  const { user, updateProfile } = useAuth();
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || user?.employeeId?.phone || '');
  const [bio, setBio] = useState(user?.bio || user?.employeeId?.bio || '');
  const [workLocation, setWorkLocation] = useState(user?.employeeId?.workLocation || 'Bengaluru HQ');
  const [avatarUrl, setAvatarUrl] = useState(user?.lastLoginSelfie || user?.employeeId?.avatarUrl || '');
  const [cameraOpen, setCameraOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    setName(user?.name || '');
    setPhone(user?.phone || user?.employeeId?.phone || '');
    setBio(user?.bio || user?.employeeId?.bio || '');
    setWorkLocation(user?.employeeId?.workLocation || 'Bengaluru HQ');
    setAvatarUrl(user?.lastLoginSelfie || user?.employeeId?.avatarUrl || '');
  }, [user]);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraOpen(false);
  };

  useEffect(() => {
    return () => stopCamera();
  }, []);

  const startCamera = async () => {
    setError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 320, height: 240 } });
      streamRef.current = stream;
      setCameraOpen(true);
      setTimeout(() => {
        if (videoRef.current) videoRef.current.srcObject = stream;
      }, 60);
    } catch {
      setError('Camera unavailable. You can upload a photo file instead.');
    }
  };

  const capturePhoto = () => {
    const video = videoRef.current;
    if (!video) return;
    const canvas = document.createElement('canvas');
    canvas.width = 240;
    canvas.height = 240;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0, 240, 240);
    setAvatarUrl(canvas.toDataURL('image/jpeg', 0.82));
    stopCamera();
  };

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setAvatarUrl(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg('');
    setError('');
    try {
      await updateProfile({ name, phone, bio, avatarUrl, workLocation });
      setSavedMsg('Profile settings saved and synced across the portal.');
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to save profile settings.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Profile & Account Settings"
        subtitle={`Update your display name, profile photo, contact details, and personal bio (${user?.role}).`}
      />

      <div className="grid-2">
        {/* Left: Avatar & Bio Card */}
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Profile Photo & Identity</h3>
              <p className="card-subtitle">Visible across your dashboard, directory, and attendance</p>
            </div>
            <span className="badge badge-primary">{user?.role}</span>
          </div>
          <div className="card-body" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16 }}>
            {cameraOpen ? (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  style={{ width: '100%', maxWidth: 240, aspectRatio: '4 / 3', borderRadius: 12, background: '#0f172a', objectFit: 'cover' }}
                />
                <div style={{ display: 'flex', gap: 8 }}>
                  <button type="button" className="btn btn-sm btn-primary" onClick={capturePhoto}>
                    <Camera size={13} /> Capture Photo
                  </button>
                  <button type="button" className="btn btn-sm btn-secondary" onClick={stopCamera}>
                    Cancel
                  </button>
                </div>
              </div>
            ) : avatarUrl ? (
              <img
                src={avatarUrl}
                alt={name}
                style={{ width: 120, height: 120, borderRadius: '50%', objectFit: 'cover', border: '4px solid var(--primary)' }}
              />
            ) : (
              <div className="brand-logo" style={{ width: 110, height: 110, borderRadius: '50%', fontSize: 34 }}>
                {getInitials(name)}
              </div>
            )}

            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 'var(--fs-lg)', fontWeight: 800 }}>{name || user?.name}</div>
              <div style={{ fontSize: 'var(--fs-sm)', color: 'var(--text-muted)' }}>
                {user?.email} {user?.employeeId?.employeeCode ? `• ${user.employeeId.employeeCode}` : ''}
              </div>
              {bio && (
                <p style={{ fontSize: 'var(--fs-sm)', color: 'var(--text-secondary)', marginTop: 10, maxWidth: 380 }}>
                  {bio}
                </p>
              )}
            </div>

            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
              <button type="button" className="btn btn-sm btn-secondary" onClick={startCamera}>
                <Camera size={14} /> Take Photo
              </button>
              <label className="btn btn-sm btn-secondary" style={{ cursor: 'pointer' }}>
                <Upload size={14} /> Upload Photo
                <input type="file" accept="image/*" hidden onChange={handleFileUpload} />
              </label>
            </div>
          </div>
        </div>

        {/* Right: Settings Form */}
        <div className="card">
          <div className="card-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <User size={18} color="var(--primary)" />
              <h3 className="card-title">Edit Profile Details</h3>
            </div>
          </div>
          <div className="card-body">
            {savedMsg && (
              <div
                style={{
                  background: 'var(--success-soft)',
                  color: 'var(--success)',
                  padding: '10px 12px',
                  borderRadius: 8,
                  fontSize: 'var(--fs-sm)',
                  marginBottom: 14,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                }}
              >
                <CheckCircle2 size={15} /> {savedMsg}
              </div>
            )}
            {error && (
              <div
                style={{
                  background: 'var(--danger-soft)',
                  color: 'var(--danger)',
                  padding: '10px 12px',
                  borderRadius: 8,
                  fontSize: 'var(--fs-sm)',
                  marginBottom: 14,
                }}
              >
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="form-grid">
              <TextInput label="Full Name" value={name} onChange={setName} full required />
              <TextInput label="Work Email (Read-only)" value={user?.email || ''} onChange={() => {}} disabled />
              <TextInput label="Phone Number" value={phone} onChange={setPhone} placeholder="+91 98450 00000" />
              <TextInput label="Work Location" value={workLocation} onChange={setWorkLocation} full />
              <TextAreaInput
                label="Bio / About Me"
                value={bio}
                onChange={setBio}
                rows={4}
                placeholder="Write a short bio about your role, skills, or team focus..."
              />
              <div className="form-group full" style={{ alignItems: 'flex-end' }}>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  <Save size={15} /> {saving ? 'Saving Changes...' : 'Save Profile Settings'}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
