import { useCallback, useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { api, rupees } from '../api';
import { useSocketEvent } from '../context/SocketContext';
import StatusBadge from '../components/StatusBadge';

const STEPS = ['placed', 'preparing', 'ready'];
const ACTIVE = ['placed', 'preparing', 'ready'];

function Stepper({ status }) {
  const idx = status === 'collected' ? 3 : STEPS.indexOf(status);
  return (
    <div className="stepper">
      {STEPS.map((s, i) => (
        <div key={s} className={`step ${i <= idx ? 'done' : ''} ${i === idx ? 'current' : ''}`}>
          <span className="circle">{i + 1}</span>
          {s}
        </div>
      ))}
    </div>
  );
}

export default function MyOrders() {
  const location = useLocation();
  const [orders, setOrders] = useState([]);
  const [toast, setToast] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(() => api('/orders/my').then((d) => setOrders(d.orders)).catch((e) => setError(e.message)), []);
  useEffect(() => { load(); }, [load]);

  // Live updates: replace the order in place
  const onUpdate = useCallback((order) => {
    setOrders((prev) => {
      const exists = prev.some((o) => o._id === order._id);
      return exists ? prev.map((o) => (o._id === order._id ? order : o)) : [order, ...prev];
    });
    if (order.status === 'ready') {
      setToast(`Token #${order.tokenNumber} is READY – please collect it!`);
      if (navigator.vibrate) navigator.vibrate(300);
    }
  }, []);
  useSocketEvent('order:updated', onUpdate);

  useEffect(() => {
    if (!toast) return undefined;
    const id = setTimeout(() => setToast(''), 6000);
    return () => clearTimeout(id);
  }, [toast]);

  const cancel = async (id) => {
    try {
      const { order } = await api(`/orders/${id}/cancel`, { method: 'PATCH' });
      onUpdate(order);
    } catch (err) {
      setError(err.message);
    }
  };

  const active = orders.filter((o) => ACTIVE.includes(o.status));
  const past = orders.filter((o) => !ACTIVE.includes(o.status));

  return (
    <div>
      {toast && <div className="toast">{toast}</div>}
      {error && <div className="alert">{error}</div>}
      <h2>Active orders</h2>
      {active.length === 0 && <p className="muted">No active orders. Head to the menu to order.</p>}
      <div className="grid">
        {active.map((o) => (
          <div key={o._id} className={`card token-card ${o.status} ${location.state?.newOrder === o._id ? 'new' : ''}`}>
            <div className="row between">
              <span className="muted small">Pick-up at <b>{o.pickupSlot}</b></span>
              <StatusBadge status={o.status} />
            </div>
            <div className="token">#{o.tokenNumber}</div>
            <Stepper status={o.status} />
            <ul className="lines small">
              {o.items.map((i) => <li key={i.menuItem}><span>{i.qty} × {i.name}</span><span>{rupees(i.qty * i.price)}</span></li>)}
            </ul>
            <div className="row between"><b>{rupees(o.total)}</b>
              {o.status === 'placed' && <button className="btn ghost sm" onClick={() => cancel(o._id)}>Cancel</button>}
            </div>
          </div>
        ))}
      </div>

      <h2>Order history</h2>
      {past.length === 0 ? <p className="muted">Nothing yet.</p> : (
        <table className="table">
          <thead><tr><th>Date</th><th>Token</th><th>Items</th><th>Slot</th><th>Total</th><th>Status</th></tr></thead>
          <tbody>
            {past.map((o) => (
              <tr key={o._id}>
                <td>{o.orderDate}</td>
                <td>#{o.tokenNumber}</td>
                <td>{o.items.map((i) => `${i.qty}× ${i.name}`).join(', ')}</td>
                <td>{o.pickupSlot}</td>
                <td>{rupees(o.total)}</td>
                <td><StatusBadge status={o.status} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
