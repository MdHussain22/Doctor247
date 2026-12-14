import { Routes, Route, NavLink, Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from './auth.jsx';
import { useEffect, useState } from 'react';
import { Guard, toast } from './ui.jsx';
import Home from './pages/Home.jsx';
import DoctorProfile from './pages/DoctorProfile.jsx';
import MyAppointments from './pages/MyAppointments.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import DoctorPortal from './pages/DoctorPortal.jsx';
import Admin from './pages/Admin.jsx';
import AccountSettings from './pages/AccountSettings.jsx';

function Header() {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const [dark, setDark] = useState(() => { try { return localStorage.getItem('doctor247-theme') === 'dark'; } catch { return false; } });
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    try { localStorage.setItem('doctor247-theme', dark ? 'dark' : 'light'); } catch {}
  }, [dark]);
  const theme = () => setDark(v => !v);
  return (
    <header className="top">
      <NavLink to="/" className="lg brand"><span className="brand-mark" aria-hidden="true">+</span><span>Doctor<span className="brand-number">247</span><small>Care, wherever you are.</small></span></NavLink>
      <nav>
        <NavLink to="/" end>Find doctors</NavLink>
        {user?.role === 'PATIENT' && <NavLink to="/appointments">My appointments</NavLink>}
        {user?.role === 'DOCTOR' && <NavLink to="/doctor">Doctor portal</NavLink>}
        {user?.role === 'ADMIN' && <NavLink to="/admin">Admin</NavLink>}
        {['PATIENT', 'DOCTOR'].includes(user?.role) && <NavLink to="/account">My account</NavLink>}
        {user ? (
          <button onClick={async () => { try { await logout(); nav('/'); } catch (e) { toast(e.message); } }}>Log out ({user.name.split(' ')[0]})</button>
        ) : (
          <>
            <NavLink to="/login">Log in</NavLink>
            <NavLink to="/register" className="p">Sign up</NavLink>
          </>
        )}
        <button onClick={theme} aria-label={dark ? "Use light theme" : "Use dark theme"}>{dark ? "☀" : "☾"}</button>
      </nav>
    </header>
  );
}

export default function App() {
  const location = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [location.pathname]);
  return (
    <>
      <Header />
      <main className={location.pathname === '/doctor' || location.pathname === '/admin' ? 'workspace-main' : 'patient-main'}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/doctors/:id" element={<DoctorProfile />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/appointments" element={<Guard roles={['PATIENT']}><MyAppointments /></Guard>} />
          <Route path="/doctor" element={<Guard roles={['DOCTOR']}><DoctorPortal /></Guard>} />
          <Route path="/account" element={<Guard roles={['PATIENT', 'DOCTOR']}><AccountSettings /></Guard>} />
          <Route path="/admin" element={<Guard roles={['ADMIN']}><Admin /></Guard>} />
          <Route path="*" element={<p className="m">Page not found.</p>} />
        </Routes>
      </main>
      <footer className="site-footer"><div className="footer-inner"><div><Link to="/" className="footer-brand">✚ Doctor247</Link><p>Find a doctor. Choose a time. Connect online.</p></div><div><strong>Explore</strong><Link to="/">Find doctors</Link><Link to="/appointments">My appointments</Link></div><div><strong>Get started</strong><Link to="/login">Log in</Link><Link to="/register">Create an account</Link></div><div><strong>Emergency care</strong><p>Not an emergency service. In India, call <a href="tel:112">112</a> for urgent help.</p></div></div><div className="footer-bottom">© {new Date().getFullYear()} Doctor247 · Online consultations with registered doctors</div></footer>
    </>
  );
}
