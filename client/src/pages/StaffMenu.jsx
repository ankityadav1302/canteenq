import { useCallback, useEffect, useState } from 'react';
import { api, rupees } from '../api';

const EMPTY = { name: '', description: '', price: '', category: 'Snacks', isAvailable: true };

export default function StaffMenu() {
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(() => api('/menu?all=true').then((d) => {
    setItems(d.items);
    setCategories(d.categories);
  }).catch((e) => setError(e.message)), []);
  useEffect(() => { load(); }, [load]);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    const body = { ...form, price: Number(form.price) };
    try {
      if (editing) await api(`/menu/${editing}`, { method: 'PUT', body });
      else await api('/menu', { method: 'POST', body });
      setForm(EMPTY);
      setEditing(null);
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const edit = (i) => {
    setEditing(i._id);
    setForm({ name: i.name, description: i.description, price: i.price, category: i.category, isAvailable: i.isAvailable });
  };

  const toggle = async (i) => {
    try {
      await api(`/menu/${i._id}`, { method: 'PUT', body: { isAvailable: !i.isAvailable } });
      load();
    } catch (err) { setError(err.message); }
  };

  const remove = async (i) => {
    if (!window.confirm(`Delete "${i.name}"?`)) return;
    try {
      await api(`/menu/${i._id}`, { method: 'DELETE' });
      load();
    } catch (err) { setError(err.message); }
  };

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  return (
    <div className="menu-layout">
      <section>
        <h2>Menu items</h2>
        {error && <div className="alert">{error}</div>}
        <table className="table">
          <thead><tr><th>Name</th><th>Category</th><th>Price</th><th>Available</th><th /></tr></thead>
          <tbody>
            {items.map((i) => (
              <tr key={i._id} className={i.isAvailable ? '' : 'dim'}>
                <td><b>{i.name}</b><div className="muted small">{i.description}</div></td>
                <td>{i.category}</td>
                <td>{rupees(i.price)}</td>
                <td>
                  <label className="switch">
                    <input type="checkbox" checked={i.isAvailable} onChange={() => toggle(i)} />
                    <span>{i.isAvailable ? 'Yes' : 'No'}</span>
                  </label>
                </td>
                <td className="row gap">
                  <button className="btn ghost sm" onClick={() => edit(i)}>Edit</button>
                  <button className="btn danger sm" onClick={() => remove(i)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <form className="card cart" onSubmit={submit}>
        <h3>{editing ? 'Edit item' : 'Add item'}</h3>
        <label>Name<input required value={form.name} onChange={set('name')} /></label>
        <label>Description<input value={form.description} onChange={set('description')} /></label>
        <label>Price (₹)<input type="number" min="0" step="1" required value={form.price} onChange={set('price')} /></label>
        <label>Category
          <select value={form.category} onChange={set('category')}>
            {categories.map((c) => <option key={c}>{c}</option>)}
          </select>
        </label>
        <label className="row gap"><input type="checkbox" checked={form.isAvailable} onChange={set('isAvailable')} /> Available</label>
        <button className="btn block">{editing ? 'Save changes' : 'Add to menu'}</button>
        {editing && <button type="button" className="btn ghost block" onClick={() => { setEditing(null); setForm(EMPTY); }}>Cancel</button>}
      </form>
    </div>
  );
}
