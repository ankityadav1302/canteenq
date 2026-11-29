import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, rupees } from '../api';
import { useSocketEvent } from '../context/SocketContext';

export default function Menu() {
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [slots, setSlots] = useState([]);
  const [cart, setCart] = useState({}); // id -> qty
  const [slot, setSlot] = useState('');
  const [note, setNote] = useState('');
  const [filter, setFilter] = useState('All');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const loadMenu = useCallback(() => api('/menu').then((d) => setItems(d.items)).catch((e) => setError(e.message)), []);
  const loadSlots = useCallback(() => api('/orders/slots').then((d) => setSlots(d.slots)).catch(() => {}), []);

  useEffect(() => { loadMenu(); loadSlots(); }, [loadMenu, loadSlots]);
  useSocketEvent('menu:updated', loadMenu);

  // drop cart lines whose item went unavailable
  useEffect(() => {
    setCart((c) => Object.fromEntries(Object.entries(c).filter(([id]) => items.some((i) => i._id === id))));
  }, [items]);

  const categories = useMemo(() => ['All', ...new Set(items.map((i) => i.category))], [items]);
  const shown = filter === 'All' ? items : items.filter((i) => i.category === filter);

  const lines = items.filter((i) => cart[i._id]).map((i) => ({ ...i, qty: cart[i._id] }));
  const total = lines.reduce((s, l) => s + l.price * l.qty, 0); // display only – server recalculates

  const change = (id, d) =>
    setCart((c) => {
      const qty = Math.min(Math.max((c[id] || 0) + d, 0), 20);
      const next = { ...c };
      if (qty) next[id] = qty; else delete next[id];
      return next;
    });

  const placeOrder = async () => {
    setError('');
    setBusy(true);
    try {
      const { order } = await api('/orders', {
        method: 'POST',
        body: { items: lines.map((l) => ({ menuItem: l._id, qty: l.qty })), pickupSlot: slot, note },
      });
      setCart({});
      navigate('/orders', { state: { newOrder: order._id } });
    } catch (err) {
      setError(err.message);
      loadSlots();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="menu-layout">
      <section>
        <div className="row between">
          <h2>Today's Menu</h2>
          <div className="chips">
            {categories.map((c) => (
              <button key={c} className={`chip ${filter === c ? 'active' : ''}`} onClick={() => setFilter(c)}>{c}</button>
            ))}
          </div>
        </div>
        {items.length === 0 && <p className="muted">No items available right now.</p>}
        <div className="grid">
          {shown.map((i) => (
            <div key={i._id} className="card item">
              <div>
                <span className="tag">{i.category}</span>
                <h3>{i.name}</h3>
                {i.description && <p className="muted small">{i.description}</p>}
              </div>
              <div className="row between">
                <b>{rupees(i.price)}</b>
                {cart[i._id] ? (
                  <div className="qty">
                    <button onClick={() => change(i._id, -1)}>−</button>
                    <span>{cart[i._id]}</span>
                    <button onClick={() => change(i._id, 1)}>+</button>
                  </div>
                ) : (
                  <button className="btn sm" onClick={() => change(i._id, 1)}>Add</button>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      <aside className="card cart">
        <h3>Your order</h3>
        {lines.length === 0 ? (
          <p className="muted small">Add items from the menu.</p>
        ) : (
          <ul className="lines">
            {lines.map((l) => (
              <li key={l._id}>
                <span>{l.qty} × {l.name}</span>
                <span>{rupees(l.qty * l.price)}</span>
              </li>
            ))}
          </ul>
        )}
        <div className="row between total"><span>Total</span><b>{rupees(total)}</b></div>

        <h4>Pick-up time</h4>
        <div className="slots">
          {slots.map((s) => (
            <button
              key={s.time}
              disabled={!s.open}
              className={`slot ${slot === s.time ? 'active' : ''}`}
              onClick={() => setSlot(s.time)}
              title={`${s.count}/${s.capacity} orders`}
            >
              {s.time}
              <small>{s.count}/{s.capacity}</small>
            </button>
          ))}
        </div>
        {slots.length > 0 && slots.every((s) => !s.open) && <p className="muted small">No more slots today.</p>}

        <label className="small">Note (optional)
          <input maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. less spicy" />
        </label>
        {error && <div className="alert">{error}</div>}
        <button className="btn block" disabled={!lines.length || !slot || busy} onClick={placeOrder}>
          {busy ? 'Placing…' : 'Place order & get token'}
        </button>
      </aside>
    </div>
  );
}
