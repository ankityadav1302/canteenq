import { useCallback, useEffect, useState } from 'react';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';

const ROLES = ['student', 'staff', 'admin'];

export default function AdminUsers() {
  const { user: me } = useAuth();
  const [users, setUsers] = useState([]);
  const [error, setError] = useState('');

  const load = useCallback(() => api('/users').then((d) => setUsers(d.users)).catch((e) => setError(e.message)), []);
  useEffect(() => { load(); }, [load]);

  const setRole = async (u, role) => {
    setError('');
    try {
      await api(`/users/${u._id}/role`, { method: 'PATCH', body: { role } });
      load();
    } catch (err) { setError(err.message); }
  };

  const remove = async (u) => {
    if (!window.confirm(`Delete ${u.name}?`)) return;
    try {
      await api(`/users/${u._id}`, { method: 'DELETE' });
      load();
    } catch (err) { setError(err.message); }
  };

  return (
    <div>
      <h2>Users</h2>
      <p className="muted small">New sign-ups are students. Promote someone to <b>staff</b> to let them manage orders and the menu.</p>
      {error && <div className="alert">{error}</div>}
      <table className="table">
        <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Joined</th><th /></tr></thead>
        <tbody>
          {users.map((u) => (
            <tr key={u._id}>
              <td>{u.name}</td>
              <td>{u.email}</td>
              <td>
                <select value={u.role} disabled={u._id === me._id} onChange={(e) => setRole(u, e.target.value)}>
                  {ROLES.map((r) => <option key={r}>{r}</option>)}
                </select>
              </td>
              <td>{new Date(u.createdAt).toLocaleDateString()}</td>
              <td>{u._id !== me._id && <button className="btn danger sm" onClick={() => remove(u)}>Delete</button>}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
