import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

const Register = () => {
  const [form, setForm] = useState({
    username: '',
    email: '',
    password: '',
    role: 'customer',
  });
  const [error,   setError]   = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate  = useNavigate();

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.post('/auth/register', form);
      login(res.data.user, res.data.token);
      navigate(res.data.user.role === 'customer' ? '/customer' : '/warehouse');
    } catch (err) {
      const msg = err.response?.data?.errors?.[0]?.msg || err.response?.data?.message || 'הרשמה נכשלה';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <h2>הרשמה למערכת</h2>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>שם משתמש</label>
            <input
              type="text"
              name="username"
              value={form.username}
              onChange={handleChange}
              placeholder="לפחות 3 תווים"
              required
              minLength={3}
              maxLength={50}
              autoFocus
            />
          </div>

          <div className="form-group">
            <label>אימייל</label>
            <input
              type="email"
              name="email"
              value={form.email}
              onChange={handleChange}
              placeholder="your@email.com"
              required
            />
          </div>

          <div className="form-group">
            <label>סיסמה</label>
            <input
              type="password"
              name="password"
              value={form.password}
              onChange={handleChange}
              placeholder="לפחות 6 תווים"
              required
              minLength={6}
            />
          </div>

          <div className="form-group">
            <label>תפקיד</label>
            <select name="role" value={form.role} onChange={handleChange}>
              <option value="customer">לקוח</option>
              <option value="warehouse_manager">מחסנאי</option>
            </select>
          </div>

          <button type="submit" className="btn btn-primary btn-full" disabled={loading}>
            {loading ? 'נרשם...' : 'הרשמה'}
          </button>
        </form>

        <p className="auth-link">
          יש לך חשבון? <Link to="/login">כניסה</Link>
        </p>
      </div>
    </div>
  );
};

export default Register;
