import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const ProtectedRoute = ({ children, roles }) => {
  const { user, loading } = useAuth();

  // Block render until AuthContext finishes the session-restore attempt,
  // otherwise we briefly redirect to /login before the token is validated.
  if (loading) return <div className="loading">Loading...</div>;
  if (!user)   return <Navigate to="/login" replace />;

  // Authenticated but wrong role → send to their own dashboard, not to login,
  // so they aren't confused by seeing a login screen while already signed in.
  if (roles && !roles.includes(user.role)) {
    return <Navigate to={user.role === 'customer' ? '/customer' : '/warehouse'} replace />;
  }

  return children;
};

export default ProtectedRoute;
