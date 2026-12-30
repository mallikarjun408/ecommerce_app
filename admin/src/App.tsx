import { NavLink, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { signOut } from './api';
import { Icon } from './components/ui';
import { routes } from './routes';

export function App() {
  const location = useLocation();
  const current = routes.find(route => route.path === location.pathname);
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <NavLink to="/products" className="brand" aria-label="Commerce admin home"><span className="brand-mark"><Icon name="products" size={21} /></span><span>Commerce<span className="brand-accent">.</span><small>ADMIN WORKSPACE</small></span></NavLink>
        <div className="sidebar-label">WORKSPACE</div>
        <nav className="navigation" aria-label="Main navigation">
          {routes.map(item => <NavLink key={item.path} to={item.path} aria-label={item.label} title={item.label} className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}><Icon name={item.icon} size={19} /><span>{item.label}</span><Icon name="arrow" size={15} /></NavLink>)}
        </nav>
        <div className="sidebar-bottom"><div className="workspace-icon">C</div><div><strong>Store workspace</strong><small>Admin panel</small></div><span className="workspace-dot" /></div>
      </aside>
      <div className="main-layout">
        <header className="topbar"><div className="breadcrumb"><span>Workspace</span><span>/</span><strong>{current?.label || 'Dashboard'}</strong></div><div className="topbar-right"><span className="workspace-badge"><span /> STORE WORKSPACE</span><button type="button" className="button button-secondary" onClick={signOut}>Sign out</button><span className="avatar" aria-label="Admin workspace">A</span></div></header>
        <main className="main-content"><Routes><Route path="/" element={<Navigate to="/dashboard" replace />} />{routes.map(route => <Route key={route.path} path={route.path} element={route.element} />)}</Routes><footer className="app-footer"><span>Commerce admin</span><span>Made for your everyday work <Icon name="check" size={14} /></span></footer></main>
      </div>
    </div>
  );
}
