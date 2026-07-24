import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { Shield, LayoutDashboard, Video, ShieldAlert, FileText, Map, LogOut } from 'lucide-react';

const navItems = [
  { to: '/', icon: LayoutDashboard, label: 'Overview' },
  { to: '/surveillance', icon: Video, label: 'Surveillance' },
  { to: '/alerts', icon: ShieldAlert, label: 'Threat Alerts' },
  { to: '/incidents', icon: FileText, label: 'Incidents' },
  { to: '/maps', icon: Map, label: 'Tactical Map' },
];

const Sidebar = () => {
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem('defense_token');
    navigate('/login');
  };

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <div className="sidebar-logo-wrap">
          <Shield size={18} color="#ff2b2b" />
        </div>
        <div>
          <div className="sidebar-title">DEFENSENET</div>
          <div className="sidebar-sub">AI Threat System</div>
        </div>
      </div>

      <div className="sidebar-section-label">Navigation</div>

      <nav className="sidebar-nav">
        {navItems.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}
          >
            <Icon size={16} />
            {label}
          </NavLink>
        ))}
        <div style={{ padding: '1rem' }} />
        <div className="sidebar-section-label" style={{ paddingTop: 0 }}>System</div>
        <div className="nav-item" onClick={handleLogout} style={{ cursor: 'pointer' }}>
          <LogOut size={16} />
          Log Out
        </div>
      </nav>

    </aside>
  );
};

export default Sidebar;