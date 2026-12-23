import { Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom';
import { ShieldCheck, Map, Bell, MapPin, Activity, Users, LogOut, Zap } from 'lucide-react';
import { useState, useEffect } from 'react';
import axios from 'axios';
import { clearAuth, getUser, saveAuth, getToken, authHeader } from '../auth';

const API = import.meta.env.VITE_API_URL;

export default function Layout() {
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser] = useState(getUser());
  const isAdmin = user?.role === 'ADMIN';

  useEffect(() => {
    fetch(`${API}/api/users/me`, { headers: authHeader() })
      .then(r => r.ok ? r.json() : null)
      .then(fresh => {
        if (fresh) {
          saveAuth(getToken(), fresh);
          setUser(fresh);
        }
      })
      .catch(() => {});
  }, []);

  const navItems = [
    { name: 'Dashboard Real-Time', path: '/dashboard', icon: Map },
    { name: 'Histórico Alertas', path: '/alerts', icon: Bell },
    { name: 'Zonas Restringidas', path: '/zones', icon: MapPin },
    { name: 'Salud del Sistema', path: '/system', icon: Activity },
    ...(isAdmin ? [{ name: 'Usuarios y Control', path: '/users', icon: Users }] : []),
  ];

  // Los planes son de los operadores: a los administradores no se les aplican
  const isPro = user?.subscriptionStatus === 'PRO';
  const planLabel = isAdmin ? 'ADMIN' : isPro ? 'PRO' : 'FREE';
  const highlighted = isAdmin || isPro;

  const handleLogout = () => {
    clearAuth();
    navigate('/login');
  };

  const handleUpgrade = async () => {
    try {
      const res = await axios.post(`${API}/api/checkout`, {}, { headers: authHeader() });
      window.location.href = res.data.url;
    } catch {
      alert('No se pudo iniciar el proceso de pago. Inténtalo de nuevo.');
    }
  };

  return (
    <div style={{ display: 'flex', height: '100vh', overflow: 'hidden', background: '#f5f7fa', fontFamily: 'system-ui, -apple-system, sans-serif' }}>
      {/* Sidebar Oscuro y Premium */}
      <aside style={{ width: '280px', flexShrink: 0, background: '#111827', color: 'white', display: 'flex', flexDirection: 'column', boxShadow: '4px 0 10px rgba(0,0,0,0.1)', zIndex: 10, overflowY: 'auto' }}>
        
        {/* Logo/Header */}
        <div style={{ padding: '24px', display: 'flex', alignItems: 'center', gap: '12px', borderBottom: '1px solid #1f2937' }}>
          <ShieldCheck size={32} color="#3b82f6" />
          <div>
            <h1 style={{ margin: 0, fontSize: '20px', fontWeight: 'bold', letterSpacing: '0.5px' }}>SkyFence</h1>
            <span style={{ fontSize: '12px', color: '#9ca3af' }}>Intrusion Detection System</span>
          </div>
        </div>

        {/* Navigation */}
        <nav style={{ padding: '24px 16px', flex: 1, display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              style={({ isActive }) => ({
                display: 'flex', alignItems: 'center', gap: '12px', padding: '12px 16px', borderRadius: '8px',
                textDecoration: 'none', fontSize: '14px', fontWeight: '500', transition: 'all 0.2s',
                background: isActive ? '#1f2937' : 'transparent',
                color: isActive ? '#3b82f6' : '#9ca3af',
                borderLeft: isActive ? '4px solid #3b82f6' : '4px solid transparent'
              })}
            >
              <item.icon size={20} />
              {item.name}
            </NavLink>
          ))}
        </nav>

        {/* Footer/Logout */}
        <div style={{ padding: '16px', borderTop: '1px solid #1f2937' }}>
          {/* Plan badge */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                        padding: '10px 12px', marginBottom: '8px', borderRadius: '8px',
                        background: highlighted ? 'rgba(59,130,246,0.12)' : 'rgba(107,114,128,0.12)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ fontSize: '11px', fontWeight: 700, letterSpacing: '0.05em',
                             padding: '2px 8px', borderRadius: 9999,
                             background: highlighted ? '#3b82f6' : '#4b5563',
                             color: 'white' }}>
                {planLabel}
              </span>
              <span style={{ fontSize: '12px', color: '#9ca3af' }}>
                {user?.username}
              </span>
            </div>
          </div>

          {!isAdmin && !isPro && (
            <button onClick={handleUpgrade}
              style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center',
                       gap: '8px', padding: '10px 16px', marginBottom: '8px', borderRadius: '8px',
                       background: 'linear-gradient(135deg, #f59e0b, #ef4444)', color: 'white',
                       border: 'none', cursor: 'pointer', fontSize: '13px', fontWeight: 600 }}>
              <Zap size={15} /> Actualizar a Pro
            </button>
          )}

          <button
            onClick={handleLogout}
            style={{ width: '100%', display: 'flex', alignItems: 'center', gap: '12px', padding: '12px 16px', background: 'transparent', border: 'none', color: '#ef4444', fontSize: '14px', fontWeight: '500', cursor: 'pointer', borderRadius: '8px', transition: 'background 0.2s' }}
            onMouseOver={e => e.currentTarget.style.background = 'rgba(239, 68, 68, 0.1)'}
            onMouseOut={e => e.currentTarget.style.background = 'transparent'}
          >
            <LogOut size={20} />
            Cerrar Sesión
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main style={{ flex: 1, overflowY: 'auto', overflowX: 'hidden' }}>
        <style>{`@keyframes fadeIn { from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:translateY(0)} }`}</style>
        <div key={location.pathname} style={{ animation: 'fadeIn 0.18s ease-out' }}>
          <Outlet />
        </div>
      </main>
    </div>
  );
}
