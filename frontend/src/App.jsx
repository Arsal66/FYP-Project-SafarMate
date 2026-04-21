import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import SignUp      from './pages/SignUp';
import SignIn      from './pages/SignIn';
import VerifyOtp   from './pages/VerifyOtp';
import Dashboard   from './pages/Dashboard';

const App = () => (
  <AuthProvider>
    <Routes>
      <Route path="/"          element={<Navigate to="/login" replace />} />
      <Route path="/signup"    element={<SignUp />} />
      <Route path="/login"     element={<SignIn />} />
      <Route path="/verify-otp" element={<VerifyOtp />} />
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <Dashboard />
          </ProtectedRoute>
        }
      />
      {/* Catch-all */}
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  </AuthProvider>
);

export default App;
