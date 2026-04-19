import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

const STATUS_HEB = { pending: 'ממתין', confirmed: 'אושר', cancelled: 'בוטל' };

const WarehouseDashboard = () => {
  const { user } = useAuth();
  const [orders,  setOrders]  = useState([]);
  const [filter,  setFilter]  = useState('all');
  const [msg,     setMsg]     = useState({ type: '', text: '' });
  const [loading, setLoading] = useState(true);

  const fetchOrders = useCallback(async () => {
    try {
      const res = await api.get('/orders');
      setOrders(res.data.orders);
    } catch {
      setMsg({ type: 'error', text: 'שגיאה בטעינת הזמנות' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchOrders(); }, [fetchOrders]);

  const handleAction = async (orderId, action) => {
    setMsg({ type: '', text: '' });
    try {
      await api.put(`/orders/${orderId}/${action}`);
      const actionHeb = action === 'confirm' ? 'אושרה' : 'בוטלה';
      setMsg({ type: 'success', text: `✔ הזמנה #${orderId} ${actionHeb} בהצלחה` });
      fetchOrders();
    } catch (err) {
      setMsg({ type: 'error', text: err.response?.data?.message || 'פעולה נכשלה' });
    }
  };

  const filtered = filter === 'all' ? orders : orders.filter((o) => o.Status === filter);

  // counts are derived from the full orders array, not from `filtered`,
  // so the stats bar always shows system-wide totals regardless of the active filter.
  const counts = {
    all:       orders.length,
    pending:   orders.filter((o) => o.Status === 'pending').length,
    confirmed: orders.filter((o) => o.Status === 'confirmed').length,
    cancelled: orders.filter((o) => o.Status === 'cancelled').length,
  };

  if (loading) return <div className="loading">טוען...</div>;

  return (
    <div className="dashboard">
      <h1>לוח בקרה — מחסנאי</h1>
      <p className="subtitle">ברוך הבא, {user.username}</p>

      {msg.text && <div className={`alert alert-${msg.type}`}>{msg.text}</div>}

      {/* ── Stats bar ────────────────────────────────────── */}
      <div className="stats-row">
        <div className="stat-card">
          <div className="stat-number">{counts.all}</div>
          <div className="stat-label">סה"כ הזמנות</div>
        </div>
        <div className="stat-card stat-pending">
          <div className="stat-number">{counts.pending}</div>
          <div className="stat-label">ממתינות</div>
        </div>
        <div className="stat-card stat-confirmed">
          <div className="stat-number">{counts.confirmed}</div>
          <div className="stat-label">אושרו</div>
        </div>
        <div className="stat-card stat-cancelled">
          <div className="stat-number">{counts.cancelled}</div>
          <div className="stat-label">בוטלו</div>
        </div>
      </div>

      {/* ── Reservations table ──────────────────────────── */}
      <div className="section">
        <div className="section-header">
          <h2>רשימת הזמנות / הזמנות</h2>
          <div className="filter-group">
            <label>סנן:</label>
            <select value={filter} onChange={(e) => setFilter(e.target.value)}>
              <option value="all">הכל ({counts.all})</option>
              <option value="pending">ממתין ({counts.pending})</option>
              <option value="confirmed">אושר ({counts.confirmed})</option>
              <option value="cancelled">בוטל ({counts.cancelled})</option>
            </select>
          </div>
        </div>

        {filtered.length === 0 ? (
          <p className="empty-msg">אין הזמנות להצגה.</p>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>#</th>
                <th>לקוח</th>
                <th>תאריך</th>
                <th>סה"כ</th>
                <th>פריטים</th>
                <th>סטטוס</th>
                <th>הערות</th>
                <th>פעולות</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((o) => (
                <tr key={o.Id}>
                  <td>{o.Id}</td>
                  <td>{o.CustomerName}</td>
                  <td>{new Date(o.CreatedAt).toLocaleDateString('he-IL')}</td>
                  <td>₪{parseFloat(o.TotalAmount).toFixed(2)}</td>
                  <td>{o.ItemCount}</td>
                  <td>
                    <span className={`badge badge-${o.Status}`}>
                      {STATUS_HEB[o.Status] || o.Status}
                    </span>
                  </td>
                  <td>{o.Notes || '—'}</td>
                  <td>
                    {o.Status === 'pending' && (
                      <div className="action-btns">
                        <button
                          className="btn btn-success btn-sm"
                          onClick={() => handleAction(o.Id, 'confirm')}
                        >
                          אשר
                        </button>
                        <button
                          className="btn btn-danger btn-sm"
                          onClick={() => handleAction(o.Id, 'cancel')}
                        >
                          בטל
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

export default WarehouseDashboard;
