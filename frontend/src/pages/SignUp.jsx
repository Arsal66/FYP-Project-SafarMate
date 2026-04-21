import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../services/api';
import AuthPanel from '../components/AuthPanel';
import { usePasswordStrength, getSegmentClass } from '../hooks/usePasswordStrength';

const SignUp = () => {
  const navigate = useNavigate();

  const [form, setForm]       = useState({ fullName: '', email: '', password: '' });
  const [errors, setErrors]   = useState({});
  const [alert, setAlert]     = useState(null);   // { type, message }
  const [loading, setLoading] = useState(false);
  const [showPw, setShowPw]   = useState(false);

  const strength = usePasswordStrength(form.password);

  const set = (field) => (e) => {
    setForm((p) => ({ ...p, [field]: e.target.value }));
    setErrors((p) => ({ ...p, [field]: '' }));
    setAlert(null);
  };

  const validate = () => {
    const e = {};
    if (!form.fullName.trim() || form.fullName.length < 2) e.fullName = 'Full name must be at least 2 characters.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email))  e.email    = 'Enter a valid email address.';
    if (strength.score < 3) e.password = 'Password is too weak. Use uppercase, numbers and symbols.';
    return e;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }

    setLoading(true);
    setAlert(null);
    try {
      const { data } = await api.post('/auth/register', form);
      // Navigate to OTP page, pass email via state
      navigate('/verify-otp', { state: { email: form.email, message: data.message } });
    } catch (err) {
      const msg = err.response?.data?.message || 'Registration failed. Please try again.';
      const fieldErrs = err.response?.data?.errors;
      if (fieldErrs?.length) {
        const fe = {};
        fieldErrs.forEach(({ field, message }) => { fe[field] = message; });
        setErrors(fe);
      } else {
        setAlert({ type: 'error', message: msg });
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <AuthPanel />

      <div className="auth-form-area">
        <div className="auth-card">
          <div className="auth-card-header">
            <h1 className="auth-card-title">Create your account</h1>
            <p className="auth-card-subtitle">Get started — it only takes a minute.</p>
          </div>

          {alert && <div className={`alert alert-${alert.type}`}>{alert.message}</div>}

          <form onSubmit={handleSubmit} noValidate>
            {/* Full Name */}
            <div className="form-group">
              <label className="form-label">Full name</label>
              <input
                className={`form-input${errors.fullName ? ' error' : ''}`}
                type="text"
                placeholder="Jane Doe"
                value={form.fullName}
                onChange={set('fullName')}
                autoComplete="name"
                autoFocus
              />
              {errors.fullName && <p className="field-error">{errors.fullName}</p>}
            </div>

            {/* Email */}
            <div className="form-group">
              <label className="form-label">Work email</label>
              <input
                className={`form-input${errors.email ? ' error' : ''}`}
                type="email"
                placeholder="jane@company.com"
                value={form.email}
                onChange={set('email')}
                autoComplete="email"
              />
              {errors.email && <p className="field-error">{errors.email}</p>}
            </div>

            {/* Password */}
            <div className="form-group">
              <label className="form-label">Password</label>
              <div className="input-wrap">
                <input
                  className={`form-input has-icon${errors.password ? ' error' : ''}`}
                  type={showPw ? 'text' : 'password'}
                  placeholder="Min. 8 characters"
                  value={form.password}
                  onChange={set('password')}
                  autoComplete="new-password"
                />
                <span className="form-input-icon" onClick={() => setShowPw((p) => !p)}>
                  {showPw ? '🙈' : '👁️'}
                </span>
              </div>

              {/* Strength bar */}
              {form.password && (
                <>
                  <div className="strength-bar-wrap">
                    {[0,1,2,3].map((i) => (
                      <div
                        key={i}
                        className={`strength-bar-seg ${getSegmentClass(i, strength.score)}`}
                      />
                    ))}
                  </div>
                  <p className="strength-label" style={{ color: strength.color }}>
                    {strength.label}
                  </p>
                </>
              )}
              {errors.password && <p className="field-error">{errors.password}</p>}
            </div>

            <button className="btn-primary" type="submit" disabled={loading} style={{ marginTop: 8 }}>
              {loading && <span className="btn-spinner" />}
              {loading ? 'Creating account…' : 'Create account'}
            </button>
          </form>

          <div className="auth-footer">
            Already have an account?{' '}
            <Link className="auth-link" to="/login">Sign in</Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SignUp;
