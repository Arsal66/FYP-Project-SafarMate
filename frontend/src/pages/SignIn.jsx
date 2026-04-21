import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import AuthPanel from '../components/AuthPanel';

const SignIn = () => {
  const navigate  = useNavigate();
  const location  = useLocation();
  const { login } = useAuth();

  const from = location.state?.from?.pathname || '/dashboard';

  const [form, setForm]       = useState({ email: '', password: '' });
  const [errors, setErrors]   = useState({});
  const [alert, setAlert]     = useState(null);
  const [loading, setLoading] = useState(false);
  const [showPw, setShowPw]   = useState(false);

  const set = (field) => (e) => {
    setForm((p) => ({ ...p, [field]: e.target.value }));
    setErrors((p) => ({ ...p, [field]: '' }));
    setAlert(null);
  };

  const validate = () => {
    const e = {};
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email    = 'Enter a valid email.';
    if (!form.password)                                   e.password = 'Password is required.';
    return e;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }

    setLoading(true);
    setAlert(null);
    try {
      const { data } = await api.post('/auth/login', form);
      login(data.accessToken, data.user);
      navigate(from, { replace: true });
    } catch (err) {
      const msg    = err.response?.data?.message || 'Login failed. Please try again.';
      const status = err.response?.status;

      // If unverified account — send to OTP page
      if (status === 403 && msg.toLowerCase().includes('verified')) {
        navigate('/verify-otp', { state: { email: form.email, message: msg } });
        return;
      }
      setAlert({ type: 'error', message: msg });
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
            <h1 className="auth-card-title">Welcome back</h1>
            <p className="auth-card-subtitle">Sign in to access your workspace.</p>
          </div>

          {alert && <div className={`alert alert-${alert.type}`}>{alert.message}</div>}

          <form onSubmit={handleSubmit} noValidate>
            <div className="form-group">
              <label className="form-label">Email</label>
              <input
                className={`form-input${errors.email ? ' error' : ''}`}
                type="email"
                placeholder="jane@company.com"
                value={form.email}
                onChange={set('email')}
                autoComplete="email"
                autoFocus
              />
              {errors.email && <p className="field-error">{errors.email}</p>}
            </div>

            <div className="form-group">
              <label className="form-label">Password</label>
              <div className="input-wrap">
                <input
                  className={`form-input has-icon${errors.password ? ' error' : ''}`}
                  type={showPw ? 'text' : 'password'}
                  placeholder="Your password"
                  value={form.password}
                  onChange={set('password')}
                  autoComplete="current-password"
                />
                <span className="form-input-icon" onClick={() => setShowPw((p) => !p)}>
                  {showPw ? '🙈' : '👁️'}
                </span>
              </div>
              {errors.password && <p className="field-error">{errors.password}</p>}
            </div>

            <button className="btn-primary" type="submit" disabled={loading} style={{ marginTop: 8 }}>
              {loading && <span className="btn-spinner" />}
              {loading ? 'Signing in…' : 'Sign in'}
            </button>
          </form>

          <div className="auth-footer">
            Don't have an account?{' '}
            <Link className="auth-link" to="/signup">Create one</Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SignIn;
