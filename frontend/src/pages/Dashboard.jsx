import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';

const Dashboard = () => {
  const { user, logout } = useAuth();
  const navigate         = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const initials = user?.fullName
    ?.split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase() || '?';

  const joined = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })
    : '—';

  return (
    <div className="dashboard-page">
      {/* Nav */}
      <nav className="dashboard-nav">
        <div className="nav-logo">Work<span>space</span></div>
        <div className="nav-actions">
          <div className="avatar">{initials}</div>
          <button className="btn-outline" onClick={handleLogout}>Sign out</button>
        </div>
      </nav>

      {/* Body */}
      <main className="dashboard-body">
        <h1 className="dashboard-greeting">
          Hello, {user?.fullName?.split(' ')[0]} 👋
        </h1>
        <p className="dashboard-sub">
          You're securely signed in to your workspace.
        </p>

        {/* Stat cards */}
        <div className="dashboard-cards">
          <div className="dash-card">
            <div className="dash-card-icon">🔐</div>
            <div className="dash-card-label">Account status</div>
            <div className="dash-card-value">
              <span className="badge badge-active">Active</span>
            </div>
          </div>
          <div className="dash-card">
            <div className="dash-card-icon">🛡️</div>
            <div className="dash-card-label">Role</div>
            <div className="dash-card-value">
              <span className="badge badge-member">{user?.role || 'member'}</span>
            </div>
          </div>
          <div className="dash-card">
            <div className="dash-card-icon">📅</div>
            <div className="dash-card-label">Member since</div>
            <div className="dash-card-value" style={{ fontSize: 15 }}>{joined}</div>
          </div>
        </div>

        {/* Profile section */}
        <div className="profile-section">
          <div className="profile-section-title">Your profile</div>

          {[
            { key: 'Full name',  val: user?.fullName },
            { key: 'Email',      val: user?.email },
            { key: 'Account ID', val: user?.id },
            { key: 'Status',     val: <span className="badge badge-active">{user?.status}</span> },
            { key: 'Role',       val: <span className="badge badge-member">{user?.role}</span> },
            { key: 'Joined',     val: joined },
          ].map(({ key, val }) => (
            <div className="profile-row" key={key}>
              <span className="profile-key">{key}</span>
              <span className="profile-val">{val}</span>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
};

export default Dashboard;
