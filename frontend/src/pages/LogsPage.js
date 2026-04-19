import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

const LogsPage = () => {
  const { user } = useAuth();
  const [logs,    setLogs]    = useState([]);
  const [search,  setSearch]  = useState('');
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState('');

  useEffect(() => {
    api.get('/logs')
      .then((res) => setLogs(res.data.logs))
      .catch(() => setError('שגיאה בטעינת לוגים'))
      .finally(() => setLoading(false));
  }, []);

  // Search is done client-side because the server already scopes the dataset
  // to the current user's role (customer sees only own logs), so the result
  // set is small enough that a round-trip per keystroke would add no value.
  const filtered = search
    ? logs.filter(
        (l) =>
          l.Action?.toLowerCase().includes(search.toLowerCase()) ||
          l.Username?.toLowerCase().includes(search.toLowerCase()) ||
          l.Role?.toLowerCase().includes(search.toLowerCase()) ||
          l.Details?.toLowerCase().includes(search.toLowerCase())
      )
    : logs;

  const title =
    user.role === 'warehouse_manager'
      ? 'מסך לוג — כל המשתמשים במערכת'
      : 'לוג הפעולות שלי';

  if (loading) return <div className="loading">טוען לוגים...</div>;

  return (
    <div className="dashboard">
      <h1>{title}</h1>
      <p className="subtitle">
        {user.role === 'warehouse_manager'
          ? 'מציג את כל פעולות המשתמשים (לפי תפקיד)'
          : 'מציג את הפעולות שלי בלבד'}
      </p>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="section">
        <div className="section-header">
          <h2>רשומות ביקורת ({filtered.length})</h2>
          <input
            type="text"
            className="filter-input"
            placeholder="חיפוש לפי פעולה / משתמש / תפקיד..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {filtered.length === 0 ? (
          <p className="empty-msg">אין רשומות לוג.</p>
        ) : (
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>תאריך ושעה</th>
                  <th>משתמש</th>
                  <th>תפקיד</th>
                  <th>פעולה</th>
                  <th>פרטים</th>
                  <th>IP</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((log) => (
                  <tr key={log.Id}>
                    <td>{log.Id}</td>
                    <td>{new Date(log.CreatedAt).toLocaleString('he-IL')}</td>
                    <td>{log.Username}</td>
                    <td>
                      <span className={`role-badge role-${log.Role}`}>
                        {log.Role === 'customer' ? 'לקוח' : 'מחסנאי'}
                      </span>
                    </td>
                    <td><code>{log.Action}</code></td>
                    <td>{log.Details || '—'}</td>
                    <td>{log.IpAddress || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default LogsPage;
