import { useState, useRef, useEffect, useCallback } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import AuthPanel from '../components/AuthPanel';

const RESEND_COOLDOWN = 60; // seconds before resend is allowed again

const VerifyOtp = () => {
  const navigate  = useNavigate();
  const location  = useLocation();
  const { login } = useAuth();

  const email   = location.state?.email || '';
  const message = location.state?.message || '';

  // Redirect if landed here without email
  useEffect(() => {
    if (!email) navigate('/signup', { replace: true });
  }, [email, navigate]);

  const [digits, setDigits]       = useState(Array(6).fill(''));
  const [alert, setAlert]         = useState(message ? { type: 'success', message } : null);
  const [loading, setLoading]     = useState(false);
  const [resending, setResending] = useState(false);
  const [countdown, setCountdown] = useState(RESEND_COOLDOWN);
  const inputRefs = useRef([]);

  // Countdown timer
  useEffect(() => {
    if (countdown <= 0) return;
    const t = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [countdown]);

  const otp = digits.join('');

  const handleDigitChange = (index, value) => {
    // Allow only single digit
    const digit = value.replace(/\D/g, '').slice(-1);
    const next  = [...digits];
    next[index] = digit;
    setDigits(next);
    setAlert(null);

    // Auto-advance
    if (digit && index < 5) inputRefs.current[index + 1]?.focus();
  };

  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
    if (e.key === 'ArrowLeft' && index > 0) inputRefs.current[index - 1]?.focus();
    if (e.key === 'ArrowRight' && index < 5) inputRefs.current[index + 1]?.focus();
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (!pasted) return;
    const next = [...digits];
    pasted.split('').forEach((ch, i) => { next[i] = ch; });
    setDigits(next);
    inputRefs.current[Math.min(pasted.length, 5)]?.focus();
  };

  const handleVerify = useCallback(async (otpValue) => {
    if (otpValue.length !== 6) {
      setAlert({ type: 'error', message: 'Please enter all 6 digits.' });
      return;
    }
    setLoading(true);
    setAlert(null);
    try {
      const { data } = await api.post('/auth/verify-otp', { email, otp: otpValue });
      login(data.accessToken, data.user);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      const msg = err.response?.data?.message || 'Verification failed.';
      setAlert({ type: 'error', message: msg });
      // Clear digits on wrong OTP
      if (err.response?.status === 401) {
        setDigits(Array(6).fill(''));
        inputRefs.current[0]?.focus();
      }
    } finally {
      setLoading(false);
    }
  }, [email, login, navigate]);

  // Auto-submit when all 6 digits entered
  useEffect(() => {
    if (otp.length === 6 && !digits.includes('')) {
      handleVerify(otp);
    }
  }, [otp, digits, handleVerify]);

  const handleResend = async () => {
    setResending(true);
    setAlert(null);
    try {
      const { data } = await api.post('/auth/resend-otp', { email });
      setAlert({ type: 'success', message: data.message });
      setDigits(Array(6).fill(''));
      setCountdown(RESEND_COOLDOWN);
      inputRefs.current[0]?.focus();
    } catch (err) {
      setAlert({ type: 'error', message: err.response?.data?.message || 'Failed to resend.' });
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="auth-page">
      <AuthPanel />

      <div className="auth-form-area">
        <div className="auth-card">
          <div className="auth-card-header">
            <h1 className="auth-card-title">Check your inbox</h1>
            <p className="auth-card-subtitle">
              We sent a 6-digit code to <strong style={{ color: 'var(--text-1)' }}>{email}</strong>.
              Enter it below to verify your account.
            </p>
          </div>

          {alert && <div className={`alert alert-${alert.type}`}>{alert.message}</div>}

          {/* OTP digit inputs */}
          <div className="otp-inputs" onPaste={handlePaste}>
            {digits.map((d, i) => (
              <input
                key={i}
                ref={(el) => (inputRefs.current[i] = el)}
                className={`otp-digit${d ? ' filled' : ''}`}
                type="text"
                inputMode="numeric"
                maxLength={1}
                value={d}
                onChange={(e) => handleDigitChange(i, e.target.value)}
                onKeyDown={(e) => handleKeyDown(i, e)}
                autoFocus={i === 0}
              />
            ))}
          </div>

          <button
            className="btn-primary"
            onClick={() => handleVerify(otp)}
            disabled={loading || otp.length !== 6}
          >
            {loading && <span className="btn-spinner" />}
            {loading ? 'Verifying…' : 'Verify email'}
          </button>

          {/* Resend */}
          <div className="resend-row">
            Didn't receive it?{' '}
            {countdown > 0 ? (
              <span className="resend-btn" style={{ color: 'var(--text-3)', cursor: 'default' }}>
                Resend in <span className="countdown">{countdown}s</span>
              </span>
            ) : (
              <button className="resend-btn" onClick={handleResend} disabled={resending}>
                {resending ? 'Sending…' : 'Resend code'}
              </button>
            )}
          </div>

          <div className="auth-footer" style={{ marginTop: 32 }}>
            Wrong email?{' '}
            <Link className="auth-link" to="/signup">Go back</Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default VerifyOtp;
