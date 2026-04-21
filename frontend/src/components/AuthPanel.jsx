const features = [
  { icon: '🔐', title: 'Secure by default',  desc: 'bcrypt hashing, JWT tokens, HttpOnly cookies.' },
  { icon: '📧', title: 'Email OTP',           desc: 'Verified accounts only. No unverified access.' },
  { icon: '⚡', title: 'Instant access',      desc: 'Activate and sign in with a single flow.' },
];

const AuthPanel = () => (
  <aside className="auth-panel">
    <div className="panel-orb panel-orb-1" />
    <div className="panel-orb panel-orb-2" />
    <div className="panel-orb panel-orb-3" />

    <div className="panel-content">
      <div className="panel-logo">Work<span>space</span></div>
      <p className="panel-tagline">
        Your team's hub for collaboration, built with security at every layer.
      </p>

      <div className="panel-features">
        {features.map((f) => (
          <div className="panel-feature" key={f.title}>
            <div className="feature-icon">{f.icon}</div>
            <div>
              <div className="feature-title">{f.title}</div>
              <div className="feature-desc">{f.desc}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  </aside>
);

export default AuthPanel;
