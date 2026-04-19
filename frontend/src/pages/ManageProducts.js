import { useState, useEffect, useCallback } from 'react';
import api from '../services/api';

const EMPTY_FORM = { name: '', description: '', stock: '', price: '' };

const ManageProducts = () => {
  const [products, setProducts] = useState([]);
  const [form,     setForm]     = useState(EMPTY_FORM);
  // editId drives the create/edit toggle: null = create mode, non-null = edit mode.
  // A single form and a single submit handler serve both cases.
  const [editId, setEditId] = useState(null);
  const [msg,      setMsg]      = useState({ type: '', text: '' });
  const [loading,  setLoading]  = useState(true);

  const fetchProducts = useCallback(async () => {
    try {
      const res = await api.get('/products');
      setProducts(res.data.products);
    } catch {
      setMsg({ type: 'error', text: 'שגיאה בטעינת מוצרים' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchProducts(); }, [fetchProducts]);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const resetForm = () => { setForm(EMPTY_FORM); setEditId(null); };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMsg({ type: '', text: '' });
    const payload = {
      ...form,
      stock: parseInt(form.stock),
      price: parseFloat(form.price),
    };
    try {
      if (editId) {
        await api.put(`/products/${editId}`, payload);
        setMsg({ type: 'success', text: '✔ מוצר עודכן בהצלחה' });
      } else {
        await api.post('/products', payload);
        setMsg({ type: 'success', text: '✔ מוצר נוסף בהצלחה' });
      }
      resetForm();
      fetchProducts();
    } catch (err) {
      setMsg({ type: 'error', text: err.response?.data?.message || 'פעולה נכשלה' });
    }
  };

  const handleEdit = (p) => {
    setEditId(p.Id);
    setForm({
      name:        p.Name,
      description: p.Description || '',
      stock:       p.Stock,
      price:       p.Price,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (id, name) => {
    if (!window.confirm(`למחוק את המוצר "${name}"?`)) return;
    try {
      await api.delete(`/products/${id}`);
      setMsg({ type: 'success', text: '✔ מוצר נמחק' });
      fetchProducts();
    } catch {
      setMsg({ type: 'error', text: 'מחיקה נכשלה' });
    }
  };

  if (loading) return <div className="loading">טוען...</div>;

  return (
    <div className="dashboard">
      <h1>מסך עדכון פריטים חדשים — מחסנאי</h1>

      {msg.text && <div className={`alert alert-${msg.type}`}>{msg.text}</div>}

      {/* ── Add / Edit form ────────────────────────────── */}
      <div className="section">
        <h2>{editId ? `עריכת מוצר #${editId}` : 'הוספת מוצר חדש'}</h2>
        <form onSubmit={handleSubmit}>
          <div className="form-row">
            <div className="form-group">
              <label>שם מוצר *</label>
              <input
                type="text"
                name="name"
                value={form.name}
                onChange={handleChange}
                required
                maxLength={100}
                placeholder="שם המוצר"
              />
            </div>
            <div className="form-group">
              <label>מלאי *</label>
              <input
                type="number"
                name="stock"
                value={form.stock}
                onChange={handleChange}
                required
                min={0}
                placeholder="0"
              />
            </div>
            <div className="form-group">
              <label>מחיר (₪) *</label>
              <input
                type="number"
                name="price"
                value={form.price}
                onChange={handleChange}
                required
                min={0}
                step="0.01"
                placeholder="0.00"
              />
            </div>
          </div>

          <div className="form-group">
            <label>תיאור</label>
            <textarea
              name="description"
              value={form.description}
              onChange={handleChange}
              rows={2}
              maxLength={500}
              placeholder="תיאור קצר של המוצר (אופציונלי)"
            />
          </div>

          <div className="form-actions">
            <button type="submit" className="btn btn-primary">
              {editId ? 'עדכן מוצר' : 'הוסף מוצר'}
            </button>
            {editId && (
              <button type="button" className="btn btn-secondary" onClick={resetForm}>
                ביטול
              </button>
            )}
          </div>
        </form>
      </div>

      {/* ── Products list ──────────────────────────────── */}
      <div className="section">
        <h2>רשימת מוצרים פעילים ({products.length})</h2>
        {products.length === 0 ? (
          <p className="empty-msg">אין מוצרים עדיין.</p>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>#</th>
                <th>שם</th>
                <th>תיאור</th>
                <th>מלאי</th>
                <th>מחיר</th>
                <th>פעולות</th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => (
                <tr key={p.Id}>
                  <td>{p.Id}</td>
                  <td>{p.Name}</td>
                  <td>{p.Description || '—'}</td>
                  <td>
                    <span className={p.Stock < 10 ? 'low-stock' : ''}>
                      {p.Stock}
                    </span>
                  </td>
                  <td>₪{parseFloat(p.Price).toFixed(2)}</td>
                  <td>
                    <div className="action-btns">
                      <button className="btn btn-secondary btn-sm" onClick={() => handleEdit(p)}>
                        ערוך
                      </button>
                      <button
                        className="btn btn-danger btn-sm"
                        onClick={() => handleDelete(p.Id, p.Name)}
                      >
                        מחק
                      </button>
                    </div>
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

export default ManageProducts;
