import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const { connected } = useSocket();
  const navigate = useNavigate();

  const links = !user
    ? [['/login', 'Login'], ['/register', 'Register']]
    : user.role === 'student'
      ? [['/menu', 'Menu'], ['/orders', 'My Orders']]
      : [
          ['/staff/orders', 'Orders'],
          ['/staff/menu', 'Menu'],
          ['/staff/reports', 'Reports'],
          ...(user.role === 'admin' ? [['/admin/users', 'Users']] : []),
        ];

  return (
    <header className="nav">
      <div className="nav-inner">
        <NavLink to="/" className="brand">🍽️ CanteenQ</NavLink>
        <nav>
          {links.map(([to, label]) => (
            <NavLink key={to} to={to}>{label}</NavLink>
          ))}
        </nav>
        {user && (
          <div className="nav-user">
            <span className={`dot ${connected ? 'on' : ''}`} title={connected ? 'Live' : 'Offline'} />
            <span className="muted">{user.name} · <b>{user.role}</b></span>
            <button className="btn ghost sm" onClick={async () => { await logout(); navigate('/login'); }}>
              Logout
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
