import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

export function TextInput({
  label,
  value,
  onChange,
  type = 'text',
  required = false,
  placeholder = '',
  full = false,
  disabled = false,
}) {
  const [showPassword, setShowPassword] = useState(false);
  const isPassword = type === 'password';
  const inputType = isPassword ? (showPassword ? 'text' : 'password') : type;

  return (
    <div className={`form-group ${full ? 'full' : ''}`}>
      <label className="form-label">
        {label} {required && <span style={{ color: 'var(--danger)' }}>*</span>}
      </label>
      <div style={isPassword ? { position: 'relative' } : undefined}>
        <input
          type={inputType}
          className="form-control"
          style={isPassword ? { width: '100%', paddingRight: 38 } : undefined}
          value={value ?? ''}
          onChange={(e) => onChange(type === 'number' ? Number(e.target.value) : e.target.value)}
          required={required}
          placeholder={placeholder}
          disabled={disabled}
        />
        {isPassword && (
          <button
            type="button"
            className="password-eye-btn"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            title={showPassword ? 'Hide password' : 'Show password'}
          >
            {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
          </button>
        )}
      </div>
    </div>
  );
}

export function SelectInput({ label, value, onChange, options, required = false, full = false, placeholder = 'Select...' }) {
  return (
    <div className={`form-group ${full ? 'full' : ''}`}>
      <label className="form-label">
        {label} {required && <span style={{ color: 'var(--danger)' }}>*</span>}
      </label>
      <select
        className="form-control"
        style={{ width: '100%' }}
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value)}
        required={required}
      >
        <option value="">{placeholder}</option>
        {options.map((opt) => {
          const val = typeof opt === 'string' ? opt : opt.value;
          const lbl = typeof opt === 'string' ? opt : opt.label;
          return (
            <option key={val} value={val}>
              {lbl}
            </option>
          );
        })}
      </select>
    </div>
  );
}

export function TextAreaInput({ label, value, onChange, rows = 3, placeholder = '', full = true }) {
  return (
    <div className={`form-group ${full ? 'full' : ''}`}>
      <label className="form-label">{label}</label>
      <textarea
        className="form-control"
        rows={rows}
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
      />
    </div>
  );
}
