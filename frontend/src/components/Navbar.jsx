import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';

const pageNames = {
  '/': 'Overview',
  '/surveillance': 'Surveillance',
  '/alerts': 'Threat Alerts',
  '/incidents': 'Incidents',
  '/maps': 'Tactical Map',
};

const Navbar = () => {
  const location = useLocation();
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    const t = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  const page = pageNames[location.pathname] || 'DefenseNet';

  return (
    <header className="navbar">
      <div className="navbar-left">
        <span className="navbar-breadcrumb">
          DEFENSENET / <span>{page.toUpperCase()}</span>
        </span>
      </div>
      <div className="navbar-right">
        <div className="threat-level">
          <div className="threat-pip" />
          THREAT LEVEL: ELEVATED
        </div>
        <div className="clock">
          {time.toLocaleTimeString('en-GB', { hour12: false })} UTC
        </div>
      </div>
    </header>
  );
};

export default Navbar;