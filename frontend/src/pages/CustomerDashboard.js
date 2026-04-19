import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

const STATUS_HEB = { pending: 'ממתין', confirmed: 'אושר', cancelled: 'בוטל' };

const CustomerDashboard = () => {
  const { user } = useAuth();
  const [products, setProducts] = useState([]);
  const [orders,   setOrders]   = useState([]);
  // cart is a plain object { productId: quantity } rather than an array so that
  // quantity updates are O(1) and there are no duplicate-product entries to guard against.
  const [cart, setCart] = useState({});
  const [notes,    setNotes]    = useState('');
  const [msg,      setMsg]      = useState({ type: '', text: '' });
  const [loading,  setLoading]  = useState(true);

  const fetchData = useCallback(async () => {
    try {
      const [pRes, oRes] = await Promise.all([
        api.get('/products'),
        api.get('/orders'),
      ]);
      setProducts(pRes.data.products);
      setOrders(oRes.data.orders);
    } catch {
      setMsg({ type: 'error', text: 'שגיאה בטעינת נתונים' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const updateCart = (productId, qty) => {
    setCart((prev) => {
      // Remove the key entirely when qty reaches 0 so the cart stays clean
      // and Object.keys(cart).length correctly reflects the number of selected products.
      if (qty <= 0) {
        const next = { ...prev };
        delete next[productId];
        return next;
      }
      return { ...prev, [productId]: qty };
    });
  };

  const cartTotal = Object.entries(cart).reduce((sum, [id, qty]) => {
    const p = products.find((x) => x.Id === parseInt(id));
    return sum + (p ? parseFloat(p.Price) * qty : 0);
  }, 0);

  const submitOrder = async (e) => {
    e.preventDefault();
    setMsg({ type: '', text: '' });

    const items = Object.entries(cart).map(([productId, quantity]) => ({
      productId: parseInt(productId),
      quantity,
    }));

    if (items.length === 0) {
      setMsg({ type: 'error', text: 'העגלה ריקה — בחר לפחות מוצר אחד' });
      return;
    }

    try {
      await api.post('/orders', { items, notes });
      setMsg({ type: 'success', text: '✔ הזמנה נשלחה בהצלחה! ממתין לאישור מחסנאי.' });
      setCart({});
      setNotes('');
      fetchData();
    } catch (err) {
      setMsg({ type: 'error', text: err.response?.data?.message || 'שגיאה בשליחת הזמנה' });
    }
  };

  if (loading) return <div className="loading">טוען...</div>;

  return (
    <div className="dashboard">
      <h1>שלום, {user.username}!</h1>

      {msg.text && <div className={`alert alert-${msg.type}`}>{msg.text}</div>}

      {/* ── Order form ─────────────────────────────────────── */}
      <div className="section">
        <h2>מסך הזמנה ללקוח</h2>

        <form onSubmit={submitOrder}>
          <div className="products-grid">
            {products.map((p) => (
              <div key={p.Id} className="product-card">
                <h3>{p.Name}</h3>
                {p.Description && <p className="product-desc">{p.Description}</p>}
                <p className="price">₪{parseFloat(p.Price).toFixed(2)}</p>
                <p className="stock">במלאי: {p.Stock}</p>
                <div className="qty-control">
                  <label>כמות:</label>
                  <input
                    type="number"
                    min={0}
                    max={p.Stock}
                    value={cart[p.Id] || 0}
                    onChange={(e) => updateCart(p.Id, parseInt(e.target.value) || 0)}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="form-group">
            <label>הערות (אופציונלי)</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
              maxLength={500}
              placeholder="הוסף הערות להזמנה..."
            />
          </div>

          <div className="cart-summary">
            <strong>סה"כ להזמנה: ₪{cartTotal.toFixed(2)}</strong>
            {Object.keys(cart).length > 0 && (
              <span> ({Object.values(cart).reduce((a, b) => a + b, 0)} פריטים)</span>
            )}
          </div>

          <button type="submit" className="btn btn-primary">שלח הזמנה</button>
        </form>
      </div>

      {/* ── Orders history ─────────────────────────────────── */}
      <div className="section">
        <h2>ההזמנות שלי</h2>
        {orders.length === 0 ? (
          <p className="empty-msg">אין הזמנות עדיין.</p>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>#</th>
                <th>תאריך</th>
                <th>סה"כ</th>
                <th>סטטוס</th>
                <th>הערות</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.Id}>
                  <td>{o.Id}</td>
                  <td>{new Date(o.CreatedAt).toLocaleDateString('he-IL')}</td>
                  <td>₪{parseFloat(o.TotalAmount).toFixed(2)}</td>
                  <td>
                    <span className={`badge badge-${o.Status}`}>
                      {STATUS_HEB[o.Status] || o.Status}
                    </span>
                  </td>
                  <td>{o.Notes || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

export default CustomerDashboard;
