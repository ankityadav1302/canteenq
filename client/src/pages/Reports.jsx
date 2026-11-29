import { useCallback, useEffect, useState } from 'react';
import { api, rupees } from '../api';
import { useSocketEvent } from '../context/SocketContext';

function Bar({ value, max, label }) {
  const pct = max ? Math.round((value / max) * 100) : 0;
  return (
    <div className="bar-row">
      <span className="bar-label">{label}</span>
      <div className="bar"><div style={{ width: `${pct}%` }} /></div>
      <span className="bar-value">{value}</span>
    </div>
  );
}

export default function Reports() {
  const [days, setDays] = useState(7);
  const [summary, setSummary] = useState(null);
  const [sales, setSales] = useState([]);
  const [top, setTop] = useState([]);
  const [slots, setSlots] = useState([]);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const [s, d, t, sl] = await Promise.all([
        api('/reports/summary'),
        api(`/reports/daily-sales?days=${days}`),
        api(`/reports/top-items?days=${days}&limit=8`),
        api('/reports/slots'),
      ]);
      setSummary(s.summary);
      setSales(d.rows);
      setTop(t.rows);
      setSlots(sl.slots);
    } catch (err) {
      setError(err.message);
    }
  }, [days]);

  useEffect(() => { load(); }, [load]);
  useSocketEvent('order:new', load);
  useSocketEvent('order:updated', load);

  const maxRevenue = Math.max(0, ...sales.map((r) => r.revenue));
  const maxQty = Math.max(0, ...top.map((r) => r.quantity));
  const maxSlot = Math.max(0, ...slots.map((r) => r.total));

  return (
    <div>
      <div className="row between">
        <h2>Reports</h2>
        <select value={days} onChange={(e) => setDays(Number(e.target.value))}>
          <option value={1}>Today</option>
          <option value={7}>Last 7 days</option>
          <option value={30}>Last 30 days</option>
        </select>
      </div>
      {error && <div className="alert">{error}</div>}

      {summary && (
        <div className="stats">
          <div className="card stat"><span>Orders today</span><b>{summary.totalOrders}</b></div>
          <div className="card stat"><span>Revenue today</span><b>{rupees(summary.revenue)}</b></div>
          <div className="card stat"><span>In kitchen</span><b>{summary.pending}</b></div>
          <div className="card stat"><span>Ready to collect</span><b>{summary.ready}</b></div>
        </div>
      )}

      <div className="two-col">
        <div className="card">
          <h3>Daily sales</h3>
          {sales.length === 0 ? <p className="muted">No sales in this period.</p> : (
            <table className="table">
              <thead><tr><th>Date</th><th>Orders</th><th>Items</th><th>Revenue</th><th /></tr></thead>
              <tbody>
                {sales.map((r) => (
                  <tr key={r.date}>
                    <td>{r.date}</td><td>{r.orders}</td><td>{r.itemsSold}</td><td>{rupees(r.revenue)}</td>
                    <td className="w40"><div className="bar"><div style={{ width: `${maxRevenue ? (r.revenue / maxRevenue) * 100 : 0}%` }} /></div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="card">
          <h3>Most ordered items</h3>
          {top.length === 0 ? <p className="muted">No data yet.</p> : top.map((r) => (
            <Bar key={r.menuItem} label={r.name} value={r.quantity} max={maxQty} />
          ))}
        </div>
      </div>

      <div className="card">
        <h3>Today's load per pick-up slot</h3>
        {slots.map((s) => (
          <Bar key={s.slot} label={s.slot} value={s.total} max={maxSlot} />
        ))}
      </div>
    </div>
  );
}
