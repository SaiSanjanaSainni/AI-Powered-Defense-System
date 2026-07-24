import React, { useState, useEffect } from 'react';
import { ShieldAlert, AlertTriangle } from 'lucide-react';

const StatCard = ({ label, value, color, icon: Icon, sub }) => (
  <div className={`stat-card ${color}`}>
    <div className="stat-label">{label}</div>
    <div className={`stat-value ${color}`}>{value}</div>
    <div className="stat-trend">{sub}</div>
  </div>
);



const Dashboard = () => {
  const [alerts, setAlerts] = useState([]);
  const [incidents, setIncidents] = useState([]);

  useEffect(() => {
    const load = async () => {
      try {
        const [ar, ir] = await Promise.all([
          fetch('http://127.0.0.1:8000/api/alerts/'),
          fetch('http://127.0.0.1:8000/api/incidents/'),
        ]);
        if (ar.ok) setAlerts(await ar.json());
        if (ir.ok) setIncidents(await ir.json());
      } catch (_) { }
    };
    load();
    const t = setInterval(load, 10000);
    return () => clearInterval(t);
  }, []);

  const critical = alerts.filter(a => a.severity === 'Critical').length;

  return (
    <div className="page-content animate-fade-in">

      <div className="stats-grid" style={{ marginBottom: '1.5rem' }}>
        <StatCard label="Active Threats" value={alerts.length} color="red" icon={ShieldAlert} sub={`${critical} critical`} />
        <StatCard label="Open Incidents" value={incidents.length} color="amber" icon={AlertTriangle} sub="pending review" />
      </div>

      <div className="content-grid">

        {/* Recent incidents */}
        <div>
          <div className="section-heading">Recent Incidents</div>
          {incidents.length === 0 ? (
            <div className="glass-panel empty-state">
              <ShieldAlert size={32} color="var(--text-dim)" />
              <h3>No Incidents Logged</h3>
              <p>All systems nominal.</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {incidents.slice(0, 6).map(inc => (
                <div key={inc.id} className="incident-row">
                  <div>
                    <div className="incident-title">{inc.title}</div>
                    <div className="incident-time">{new Date(inc.created_at).toLocaleString()}</div>
                  </div>
                  <span className={`status-badge ${inc.status === 'open' ? 'offline' : 'online'}`}>
                    {inc.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right Column content */}
        <div>
          {/* Recent alerts preview */}
          <div className="section-heading" style={{ marginTop: '1.5rem' }}>Latest Alerts</div>
          {alerts.length === 0 ? (
            <div className="glass-panel" style={{ padding: '1.25rem', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.8rem', fontFamily: 'var(--mono)' }}>
              NO ACTIVE THREATS
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {alerts.slice(0, 4).map(a => (
                <div key={a.id} className="glass-panel" style={{ padding: '0.75rem 1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ fontFamily: 'var(--mono)', fontSize: '0.775rem', color: 'var(--text)' }}>{a.type}</div>
                  <span className={`status-badge ${a.severity === 'Critical' ? 'offline' : 'warning'}`}>{a.severity}</span>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>
    </div>
  );
};

export default Dashboard;