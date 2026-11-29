import { Navigate, Route, Routes } from 'react-router-dom';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import { useAuth } from './context/AuthContext';
import Login from './pages/Login';
import Register from './pages/Register';
import Menu from './pages/Menu';
import MyOrders from './pages/MyOrders';
import StaffOrders from './pages/StaffOrders';
import StaffMenu from './pages/StaffMenu';
import Reports from './pages/Reports';
import AdminUsers from './pages/AdminUsers';

function Home() {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={user.role === 'student' ? '/menu' : '/staff/orders'} replace />;
}

export default function App() {
  const { ready } = useAuth();
  if (!ready) return <div className="center muted">Loading…</div>;

  return (
    <>
      <Navbar />
      <main className="container">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          <Route element={<ProtectedRoute roles={['student']} />}>
            <Route path="/menu" element={<Menu />} />
            <Route path="/orders" element={<MyOrders />} />
          </Route>

          <Route element={<ProtectedRoute roles={['staff', 'admin']} />}>
            <Route path="/staff/orders" element={<StaffOrders />} />
            <Route path="/staff/menu" element={<StaffMenu />} />
            <Route path="/staff/reports" element={<Reports />} />
          </Route>

          <Route element={<ProtectedRoute roles={['admin']} />}>
            <Route path="/admin/users" element={<AdminUsers />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </>
  );
}
