import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Lock,
  Mail,
  Phone,
  Shield,
  User,
  KeyRound,
  UserPlus,
  LogIn,
  Eye,
  EyeOff,
  ArrowLeft,
} from 'lucide-react';
import { hrApi } from '../../api/hrApi';
import { useAuth } from '../../context/AuthContext';

const ROLE_PRESETS = [
  { role: 'Employee', email: 'kabir.menon@nexushr.io', desc: 'Self-service, Camera Check-In, Leaves & Work Updates' },
  { role: 'HR Admin', email: 'meera.nair@nexushr.io', desc: 'HR, Payroll, Recruitment & Approvals' },
  { role: 'Super Admin', email: 'aarav.sharma@nexushr.io', desc: 'Complete system & RBAC access' },
];

function PasswordInputWithEye({
  value,
  onChange,
  required = true,
  disabled = false,
  minLength,
  placeholder = '',
}) {
  const [visible, setVisible] = useState(false);

  return (
    <div style={{ position: 'relative' }}>
      <Lock
        size={15}
        style={{
          position: 'absolute',
          left: 11,
          top: '50%',
          transform: 'translateY(-50%)',
          color: 'var(--text-muted)',
        }}
      />
      <input
        type={visible ? 'text' : 'password'}
        className="form-control"
        style={{ width: '100%', paddingLeft: 34, paddingRight: 38 }}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required={required}
        disabled={disabled}
        minLength={minLength}
        placeholder={placeholder}
      />
      <button
        type="button"
        className="password-eye-btn"
        onClick={() => setVisible((prev) => !prev)}
        aria-label={visible ? 'Hide password' : 'Show password'}
        title={visible ? 'Hide password' : 'Show password'}
      >
        {visible ? <EyeOff size={15} /> : <Eye size={15} />}
      </button>
    </div>
  );
}

export default function LoginPage() {
  const { login, sendOtp, verifyOtp } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState('login'); // 'login' | 'register' | 'forgot'
  const [selectedRole, setSelectedRole] = useState(
    () => localStorage.getItem('nexushr_remember_role') || 'Employee'
  );

  // Login fields
  const [email, setEmail] = useState(
    () => localStorage.getItem('nexushr_remember_email') || 'kabir.menon@nexushr.io'
  );
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(
    () => localStorage.getItem('nexushr_remember_me') === '1'
  );

  // Registration + OTP fields
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [otpMessage, setOtpMessage] = useState('');
  const [previewOtp, setPreviewOtp] = useState('');

  // Forgot Password + Reset OTP fields
  const [resetEmail, setResetEmail] = useState('');
  const [resetOtpSent, setResetOtpSent] = useState(false);
  const [resetOtp, setResetOtp] = useState('');
  const [resetPassword, setResetPassword] = useState('');
  const [resetConfirm, setResetConfirm] = useState('');
  const [resetMessage, setResetMessage] = useState('');
  const [resetPreviewOtp, setResetPreviewOtp] = useState('');

  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSelectRole = (roleName) => {
    setSelectedRole(roleName);
    setError('');
    setSuccessMsg('');
    if (mode === 'login') {
      const preset = ROLE_PRESETS.find((p) => p.role === roleName);
      if (preset) setEmail(preset.email);
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    setLoading(true);
    try {
      await login(email, password, '', false, selectedRole, rememberMe);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to sign in. Check credentials and role.');
    } finally {
      setLoading(false);
    }
  };

  const handleSendOtp = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    setOtpMessage('');
    setLoading(true);
    try {
      const res = await sendOtp({
        name: regName,
        email: regEmail,
        phone: regPhone,
        password: regPassword,
        role: selectedRole,
      });
      setOtpSent(true);
      setOtpMessage(res.message);
      setPreviewOtp(res.previewOtp || '');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to send OTP.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await verifyOtp({
        email: regEmail,
        otpCode,
      });
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid OTP. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleSendResetOtp = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    setResetMessage('');
    setLoading(true);
    try {
      const res = await hrApi.forgotPassword({ email: resetEmail });
      setResetOtpSent(true);
      setResetMessage(res.message);
      setResetPreviewOtp(res.previewOtp || '');
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to send password reset OTP.');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setError('');
    if (resetPassword !== resetConfirm) {
      setError('New password and confirm password do not match.');
      return;
    }
    setLoading(true);
    try {
      const res = await hrApi.resetPassword({
        email: resetEmail,
        otpCode: resetOtp,
        newPassword: resetPassword,
      });
      setEmail(resetEmail);
      setPassword('');
      setMode('login');
      setResetOtpSent(false);
      setResetOtp('');
      setResetPassword('');
      setResetConfirm('');
      setResetPreviewOtp('');
      setSuccessMsg(res.message || 'Password reset successful. Sign in with your new password.');
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to reset password.');
    } finally {
      setLoading(false);
    }
  };

  const openForgotMode = () => {
    setMode('forgot');
    setResetEmail(email);
    setResetOtpSent(false);
    setResetOtp('');
    setResetPassword('');
    setResetConfirm('');
    setResetMessage('');
    setResetPreviewOtp('');
    setError('');
    setSuccessMsg('');
  };

  return (
    <div className="auth-shell">
      <video
        className="auth-bg-video"
        src="/login-bg.mp4"
        poster="/login-bg-poster.jpg"
        autoPlay
        loop
        muted
        playsInline
        preload="auto"
        aria-hidden="true"
      />
      <div className="auth-bg-overlay" aria-hidden="true" />
      <motion.div
        className="card auth-card"
        initial={{ opacity: 0, y: 18, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.28 }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            marginBottom: 18,
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <img
              src="/hrm-logo.png"
              alt="HRM Logo"
              style={{ height: 50, width: 'auto', objectFit: 'contain', borderRadius: 10 }}
            />
            <div>
              <h1 style={{ fontSize: 21, fontWeight: 800 }}>HRM Portal</h1>
              <p style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-muted)' }}>
                Role-Based Sign In, OTP Registration &amp; Recovery
              </p>
            </div>
          </div>

          <div className="filter-pills">
            <button
              type="button"
              className={`pill-btn ${mode === 'login' ? 'active' : ''}`}
              onClick={() => {
                setMode('login');
                setError('');
              }}
            >
              <LogIn size={13} style={{ verticalAlign: 'middle', marginRight: 4 }} />
              Sign In
            </button>
            <button
              type="button"
              className={`pill-btn ${mode === 'register' ? 'active' : ''}`}
              onClick={() => {
                setMode('register');
                setError('');
                setSuccessMsg('');
              }}
            >
              <UserPlus size={13} style={{ verticalAlign: 'middle', marginRight: 4 }} />
              Register (OTP)
            </button>
          </div>
        </div>

        {/* Role Selector (for Sign In & Register) */}
        {mode !== 'forgot' && (
          <div style={{ marginBottom: 16 }}>
            <div className="form-label" style={{ marginBottom: 7 }}>
              Select Portal Role
            </div>
            <div className="role-selector-grid">
              {ROLE_PRESETS.map((r) => {
                const active = selectedRole === r.role;
                return (
                  <button
                    key={r.role}
                    type="button"
                    className="hover-block"
                    onClick={() => handleSelectRole(r.role)}
                    style={{
                      padding: '10px 8px',
                      borderRadius: 10,
                      border: active ? '2px solid var(--primary)' : '1px solid var(--border-strong)',
                      background: active ? 'var(--primary-soft)' : 'var(--bg-surface)',
                      color: active ? 'var(--primary)' : 'var(--text-primary)',
                      fontWeight: 700,
                      fontSize: 'var(--fs-xs)',
                      cursor: 'pointer',
                      textAlign: 'center',
                    }}
                  >
                    <Shield size={14} style={{ display: 'block', margin: '0 auto 4px' }} />
                    {r.role}
                  </button>
                );
              })}
            </div>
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
              border: '1px solid #fecaca',
            }}
          >
            {error}
          </div>
        )}

        {successMsg && (
          <div
            style={{
              background: 'var(--success-soft)',
              color: 'var(--success)',
              padding: '10px 12px',
              borderRadius: 8,
              fontSize: 'var(--fs-sm)',
              marginBottom: 14,
              border: '1px solid #a7f3d0',
            }}
          >
            {successMsg}
          </div>
        )}

        {mode === 'login' && (
          <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: 13 }}>
            <div className="form-group">
              <label className="form-label">Work Email</label>
              <div style={{ position: 'relative' }}>
                <Mail
                  size={15}
                  style={{
                    position: 'absolute',
                    left: 11,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    color: 'var(--text-muted)',
                  }}
                />
                <input
                  type="email"
                  className="form-control"
                  style={{ width: '100%', paddingLeft: 34 }}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <label className="form-label">Password</label>
                <button type="button" className="forgot-link-btn" onClick={openForgotMode}>
                  Forgot password?
                </button>
              </div>
              <PasswordInputWithEye value={password} onChange={setPassword} placeholder="Enter your password" />
            </div>

            <div className="remember-row">
              <label className="remember-check">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                />
                <span>Remember me</span>
              </label>
              <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                {rememberMe ? 'Stays signed in' : 'Session only'}
              </span>
            </div>



            <button type="submit" className="btn btn-primary" disabled={loading} style={{ marginTop: 4 }}>
              {loading ? 'Signing in...' : `Sign In as ${selectedRole}`}
            </button>
          </form>
        )}

        {mode === 'forgot' && (
          <form
            onSubmit={resetOtpSent ? handleResetPassword : handleSendResetOtp}
            style={{ display: 'flex', flexDirection: 'column', gap: 13 }}
          >
            <div
              style={{
                padding: '10px 12px',
                borderRadius: 10,
                background: 'var(--bg-subtle)',
                border: '1px solid var(--border)',
                fontSize: 'var(--fs-xs)',
                color: 'var(--text-secondary)',
              }}
            >
              <strong>Reset Password via Email OTP:</strong> Enter your registered email to receive a 6-digit verification code.
            </div>

            <div className="form-group">
              <label className="form-label">Registered Email Address *</label>
              <div style={{ position: 'relative' }}>
                <Mail
                  size={15}
                  style={{
                    position: 'absolute',
                    left: 11,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    color: 'var(--text-muted)',
                  }}
                />
                <input
                  type="email"
                  className="form-control"
                  style={{ width: '100%', paddingLeft: 34 }}
                  value={resetEmail}
                  onChange={(e) => setResetEmail(e.target.value)}
                  disabled={resetOtpSent}
                  required
                  placeholder="name@company.com"
                />
              </div>
            </div>

            {resetOtpSent && (
              <>
                <div
                  style={{
                    padding: 12,
                    borderRadius: 10,
                    background: 'var(--primary-soft)',
                    border: '1px solid #c7d2fe',
                  }}
                >
                  <div style={{ fontSize: 'var(--fs-xs)', fontWeight: 700, color: 'var(--primary)' }}>
                    {resetMessage}
                  </div>
                  {resetPreviewOtp && (
                    <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-secondary)', marginTop: 6 }}>
                      Local Mail Preview OTP: <code>{resetPreviewOtp}</code>
                    </div>
                  )}
                </div>

                <div className="form-group">
                  <label className="form-label">6-Digit Reset OTP *</label>
                  <div style={{ position: 'relative' }}>
                    <KeyRound
                      size={15}
                      style={{
                        position: 'absolute',
                        left: 11,
                        top: '50%',
                        transform: 'translateY(-50%)',
                        color: 'var(--text-muted)',
                      }}
                    />
                    <input
                      type="text"
                      className="form-control"
                      style={{ width: '100%', paddingLeft: 34, letterSpacing: 4, fontWeight: 700 }}
                      value={resetOtp}
                      onChange={(e) => setResetOtp(e.target.value)}
                      required
                      maxLength={6}
                      placeholder="123456"
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">New Password *</label>
                  <PasswordInputWithEye
                    value={resetPassword}
                    onChange={setResetPassword}
                    minLength={6}
                    placeholder="Minimum 6 characters"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Confirm New Password *</label>
                  <PasswordInputWithEye
                    value={resetConfirm}
                    onChange={setResetConfirm}
                    minLength={6}
                    placeholder="Re-enter new password"
                  />
                </div>
              </>
            )}

            <div style={{ display: 'flex', gap: 10, marginTop: 4, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  if (resetOtpSent) {
                    setResetOtpSent(false);
                    setResetOtp('');
                    setResetPreviewOtp('');
                    setError('');
                  } else {
                    setMode('login');
                    setError('');
                  }
                }}
              >
                <ArrowLeft size={14} /> {resetOtpSent ? 'Change Email' : 'Back to Sign In'}
              </button>
              <button type="submit" className="btn btn-primary" style={{ flex: 1 }} disabled={loading}>
                {loading
                  ? 'Processing...'
                  : resetOtpSent
                    ? 'Verify OTP & Reset Password'
                    : 'Send Reset OTP'}
              </button>
            </div>
          </form>
        )}

        {mode === 'register' && (
          <form onSubmit={otpSent ? handleVerifyOtp : handleSendOtp} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="form-grid">
              <div className="form-group">
                <label className="form-label">Full Name *</label>
                <div style={{ position: 'relative' }}>
                  <User
                    size={15}
                    style={{
                      position: 'absolute',
                      left: 11,
                      top: '50%',
                      transform: 'translateY(-50%)',
                      color: 'var(--text-muted)',
                    }}
                  />
                  <input
                    type="text"
                    className="form-control"
                    style={{ width: '100%', paddingLeft: 34 }}
                    value={regName}
                    onChange={(e) => setRegName(e.target.value)}
                    disabled={otpSent}
                    required
                    placeholder="Priya Sharma"
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Phone Number *</label>
                <div style={{ position: 'relative' }}>
                  <Phone
                    size={15}
                    style={{
                      position: 'absolute',
                      left: 11,
                      top: '50%',
                      transform: 'translateY(-50%)',
                      color: 'var(--text-muted)',
                    }}
                  />
                  <input
                    type="tel"
                    className="form-control"
                    style={{ width: '100%', paddingLeft: 34 }}
                    value={regPhone}
                    onChange={(e) => setRegPhone(e.target.value)}
                    disabled={otpSent}
                    required
                    placeholder="+91 98450 00000"
                  />
                </div>
              </div>

              <div className="form-group full">
                <label className="form-label">Email Address (receives OTP, leave &amp; salary mails) *</label>
                <div style={{ position: 'relative' }}>
                  <Mail
                    size={15}
                    style={{
                      position: 'absolute',
                      left: 11,
                      top: '50%',
                      transform: 'translateY(-50%)',
                      color: 'var(--text-muted)',
                    }}
                  />
                  <input
                    type="email"
                    className="form-control"
                    style={{ width: '100%', paddingLeft: 34 }}
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    disabled={otpSent}
                    required
                    placeholder="name@company.com"
                  />
                </div>
              </div>

              <div className="form-group full">
                <label className="form-label">Create Password *</label>
                <PasswordInputWithEye
                  value={regPassword}
                  onChange={setRegPassword}
                  disabled={otpSent}
                  minLength={6}
                  placeholder="Minimum 6 characters"
                />
              </div>
            </div>

            {otpSent && (
              <div style={{ padding: 14, borderRadius: 12, background: 'var(--primary-soft)', border: '1px solid #c7d2fe' }}>
                <div style={{ fontSize: 'var(--fs-xs)', fontWeight: 700, color: 'var(--primary)', marginBottom: 6 }}>
                  {otpMessage}
                </div>
                {previewOtp && (
                  <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-secondary)', marginBottom: 8 }}>
                    Local Mail Preview OTP: <code>{previewOtp}</code>
                  </div>
                )}
                <div className="form-group">
                  <label className="form-label">Enter 6-Digit Email OTP *</label>
                  <div style={{ position: 'relative' }}>
                    <KeyRound
                      size={15}
                      style={{
                        position: 'absolute',
                        left: 11,
                        top: '50%',
                        transform: 'translateY(-50%)',
                        color: 'var(--text-muted)',
                      }}
                    />
                    <input
                      type="text"
                      className="form-control"
                      style={{ width: '100%', paddingLeft: 34, letterSpacing: 4, fontWeight: 700 }}
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value)}
                      required
                      maxLength={6}
                      placeholder="123456"
                    />
                  </div>
                </div>
              </div>
            )}

            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              {otpSent && (
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => {
                    setOtpSent(false);
                    setOtpCode('');
                    setPreviewOtp('');
                  }}
                >
                  Change Email
                </button>
              )}
              <button type="submit" className="btn btn-primary" style={{ flex: 1 }} disabled={loading}>
                {loading
                  ? 'Processing...'
                  : otpSent
                    ? `Verify OTP & Register as ${selectedRole}`
                    : `Send OTP to Email (${selectedRole})`}
              </button>
            </div>
          </form>
        )}
      </motion.div>
    </div>
  );
}
