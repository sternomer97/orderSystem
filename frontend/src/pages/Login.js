import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

const DEMO_ACCOUNTS = [
  { label: 'לקוח',         role: 'customer',          email: 'customer@demo.com', password: 'customer123' },
  { label: 'מנהל מחסן',   role: 'warehouse_manager', email: 'manager@demo.com',  password: 'manager123'  },
];

const Login = () => {
  const [form,    setForm]    = useState({ email: '', password: '' });
  const [error,   setError]   = useState('');
  const [loading, setLoading] = useState(false);
  const { user, login } = useAuth();
  const navigate = useNavigate();

  if (user) {
    navigate(user.role === 'customer' ? '/customer' : '/warehouse', { replace: true });
    return null;
  }

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.post('/auth/login', form);
      login(res.data.user, res.data.token);
      navigate(res.data.user.role === 'customer' ? '/customer' : '/warehouse');
    } catch (err) {
      setError(err.response?.data?.message || 'התחברות נכשלה');
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = (account) => {
    setForm({ email: account.email, password: account.password });
    setError('');
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <h2>כניסה למערכת</h2>

        {/* ── Demo accounts panel ────────────────────────────────────────── */}
        <div style={styles.demoBox}>
          <p style={styles.demoTitle}>חשבונות לדוגמה (לחץ למילוי אוטומטי)</p>
          <div style={styles.demoRow}>
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.role}
                type="button"
                onClick={() => fillDemo(acc)}
                style={styles.demoBtn}
              >
                <span style={styles.demoBtnTitle}>{acc.label}</span>
                <span style={styles.demoBtnDetail}>{acc.email}</span>
                <span style={styles.demoBtnDetail}>סיסמה: {acc.password}</span>
              </button>
            ))}
          </div>
        </div>
        {/* ──────────────────────────────────────────────────────────────── */}

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>אימייל</label>
            <input
              type="email"
              name="email"
              value={form.email}
              onChange={handleChange}
              placeholder="your@email.com"
              required
              autoFocus
            />
          </div>

          <div className="form-group">
            <label>סיסמה</label>
            <input
              type="password"
              name="password"
              value={form.password}
              onChange={handleChange}
              placeholder="••••••"
              required
            />
          </div>

          <button type="submit" className="btn btn-primary btn-full" disabled={loading}>
            {loading ? 'מתחבר...' : 'כניסה'}
          </button>
        </form>

        <p className="auth-link">
          אין לך חשבון? <Link to="/register">הרשמה</Link>
        </p>
      </div>
    </div>
  );
};

const styles = {
  demoBox: {
    background: '#f0f4ff',
    border: '1px solid #c7d4f7',
    borderRadius: 8,
    padding: '12px 14px',
    marginBottom: 18,
    textAlign: 'right',
  },
  demoTitle: {
    margin: '0 0 10px',
    fontSize: 13,
    color: '#4a5568',
    fontWeight: 600,
  },
  demoRow: {
    display: 'flex',
    gap: 10,
    flexDirection: 'row-reverse',
  },
  demoBtn: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'flex-end',
    gap: 3,
    padding: '10px 12px',
    background: '#fff',
    border: '1px solid #b6c6f5',
    borderRadius: 6,
    cursor: 'pointer',
    textAlign: 'right',
    transition: 'background 0.15s',
  },
  demoBtnTitle: {
    fontWeight: 700,
    fontSize: 14,
    color: '#2d3a8c',
  },
  demoBtnDetail: {
    fontSize: 12,
    color: '#718096',
    direction: 'ltr',
  },
};

export default Login;
