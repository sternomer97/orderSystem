import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

const ROLE_LABEL = { customer: 'לקוח', warehouse_manager: 'מחסנאי' };

const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    try { await api.post('/auth/logout'); } catch (_) {}
    logout();
    navigate('/login');
  };

  return (
    <nav className="navbar">
      <div className="navbar-brand">
        <Link to="/">🖨 מערכת הזמנות דפוס</Link>
      </div>

      {!user && (
        <div className="navbar-menu">
          <Link to="/login">כניסה</Link>
          <Link to="/register">הרשמה</Link>
        </div>
      )}

      {user && (
        <div className="navbar-menu">
          <span className="navbar-user">
            {user.username} | {ROLE_LABEL[user.role] || user.role}
          </span>

          {user.role === 'customer' && (
            <Link to="/customer">הזמנות שלי</Link>
          )}

          {user.role === 'warehouse_manager' && (
            <>
              <Link to="/warehouse">רשימת הזמנות</Link>
              <Link to="/products/manage">ניהול פריטים</Link>
            </>
          )}

          <Link to="/logs">לוגים</Link>

          <button onClick={handleLogout} className="btn btn-logout">יציאה</button>
        </div>
      )}
    </nav>
  );
};

export default Navbar;
