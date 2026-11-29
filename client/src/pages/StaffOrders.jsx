import { useCallback, useEffect, useMemo, useState } from 'react';
import { api, rupees } from '../api';
import { useSocketEvent } from '../context/SocketContext';

const COLUMNS = [
  { status: 'placed', title: 'New', next: 'preparing', action: 'Start preparing' },
  { status: 'preparing', title: 'Preparing', next: 'ready', action: 'Mark ready' },
  { status: 'ready', title: 'Ready for pick-up', next: 'collected', action: 'Collected' },
];

export default function StaffOrders() {
  const [orders, setOrders] = useState([]);
  const [slotFilter, setSlotFilter] = useState('');
  const [error, setError] = useState('');
  const [flash, setFlash] = useState(null);

  const load = useCallback(() => api('/orders').then((d) => setOrders(d.orders)).catch((e) => setError(e.message)), []);
  useEffect(() => { load(); }, [load]);

  const upsert = useCallback((order) => {
    setOrders((prev) => {
      const exists = prev.some((o) => o._id === order._id);
      return exists ? prev.map((o) => (o._id === order._id ? order : o)) : [...prev, order];
    });
  }, []);

  const onNew = useCallback((order) => {
    upsert(order);
    setFlash(order._id);
    setTimeout(() => setFlash(null), 2500);
  }, [upsert]);

  useSocketEvent('order:new', onNew);
  useSocketEvent('order:updated', upsert);

  const move = async (order, status) => {
    setError('');
    try {
      const { order: updated } = await api(`/orders/${order._id}/status`, { method: 'PATCH', body: { status } });
      upsert(updated);
    } catch (err) {
      setError(err.message);
    }
  };

  // Unique twist: how many orders are due in each pick-up slot
  const perSlot = useMemo(() => {
    const map = {};
    orders.forEach((o) => {
      if (['placed', 'preparing', 'ready'].includes(o.status)) map[o.pickupSlot] = (map[o.pickupSlot] || 0) + 1;
    });
    return Object.entries(map).sort(([a], [b]) => a.localeCompare(b));
  }, [orders]);

  const visible = orders
    .filter((o) => !slotFilter || o.pickupSlot === slotFilter)
    .sort((a, b) => a.pickupSlot.localeCompare(b.pickupSlot) || a.tokenNumber - b.tokenNumber);

  const done = visible.filter((o) => o.status === 'collected' || o.status === 'cancelled');

  return (
    <div>
      <div className="row between">
        <h2>Today's orders</h2>
        <button className="btn ghost sm" onClick={load}>Refresh</button>
      </div>
      {error && <div className="alert">{error}</div>}

      <div className="card">
        <h4 className="m0">Orders due per pick-up slot</h4>
        <div className="chips">
          <button className={`chip ${!slotFilter ? 'active' : ''}`} onClick={() => setSlotFilter('')}>All slots</button>
          {perSlot.length === 0 && <span className="muted small">No pending orders.</span>}
          {perSlot.map(([slot, n]) => (
            <button key={slot} className={`chip ${slotFilter === slot ? 'active' : ''}`} onClick={() => setSlotFilter(slot)}>
              {slot} <b className="count">{n}</b>
            </button>
          ))}
        </div>
      </div>

      <div className="board">
        {COLUMNS.map((col) => {
          const list = visible.filter((o) => o.status === col.status);
          return (
            <section key={col.status} className={`column c-${col.status}`}>
              <h3>{col.title} <span className="muted">({list.length})</span></h3>
              {list.map((o) => (
                <div key={o._id} className={`card order ${flash === o._id ? 'flash' : ''}`}>
                  <div className="row between">
                    <span className="token sm">#{o.tokenNumber}</span>
                    <span className="tag">⏰ {o.pickupSlot}</span>
                  </div>
                  <div className="muted small">{o.user?.name}</div>
                  <ul className="lines small">
                    {o.items.map((i) => <li key={i.menuItem}><span>{i.qty} × {i.name}</span></li>)}
                  </ul>
                  {o.note && <div className="note small">📝 {o.note}</div>}
                  <div className="row between">
                    <b>{rupees(o.total)}</b>
                    <div className="row gap">
                      {o.status === 'placed' && (
                        <button className="btn ghost sm" onClick={() => move(o, 'cancelled')}>Reject</button>
                      )}
                      <button className="btn sm" onClick={() => move(o, col.next)}>{col.action}</button>
                    </div>
                  </div>
                </div>
              ))}
            </section>
          );
        })}
      </div>

      {done.length > 0 && (
        <details className="card">
          <summary>Completed / cancelled ({done.length})</summary>
          <table className="table">
            <thead><tr><th>Token</th><th>Student</th><th>Slot</th><th>Total</th><th>Status</th></tr></thead>
            <tbody>
              {done.map((o) => (
                <tr key={o._id}><td>#{o.tokenNumber}</td><td>{o.user?.name}</td><td>{o.pickupSlot}</td><td>{rupees(o.total)}</td><td>{o.status}</td></tr>
              ))}
            </tbody>
          </table>
        </details>
      )}
    </div>
  );
}
