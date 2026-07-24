import React, { useState, useEffect } from 'react';
import { ShieldAlert, Clock, Trash2, CheckCircle2, Loader2 } from 'lucide-react';

const Alerts = () => {
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchAlerts = async () => {
    try {
      const res = await fetch('http://127.0.0.1:8000/api/alerts/');
      if (res.ok) setAlerts(await res.json());
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAlerts();
    const t = setInterval(fetchAlerts, 5000);
    return () => clearInterval(t);
  }, []);

  const deleteAlert = async (id) => {
    try {
      const res = await fetch(`http://127.0.0.1:8000/api/alerts/${id}`, { method: 'DELETE' });
      if (res.ok) setAlerts(a => a.filter(x => x.id !== id));
    } catch (err) { console.error(err); }
  };

  const getImageUrl = (path) => {
    if (!path) return null;
    const parts = path.split('uploads');
    if (parts.length > 1) return `http://127.0.0.1:8000/uploads${parts[1].replace(/\\/g, '/')}`;
    return null;
  };

  const critical = alerts.filter(a => a.severity === 'Critical').length;

  return (
    <div className="page-content animate-fade-in">

      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <div className="section-heading" style={{ marginBottom: 0 }}>
          Threat Alerts
        </div>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          {alerts.length > 0 && (
            <>
              <span className="status-badge offline">{critical} Critical</span>
              <span className="status-badge warning">{alerts.length - critical} High</span>
            </>
          )}
        </div>
      </div>

      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '4rem', color: 'var(--text-muted)' }}>
          <Loader2 size={28} className="animate-spin" />
        </div>
      ) : alerts.length === 0 ? (
        <div className="glass-panel empty-state">
          <CheckCircle2 size={40} color="var(--green)" />
          <h3>No Active Threats</h3>
          <p>Perimeter is secure. YOLO-World detection running.</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1rem' }}>
          {alerts.map(alert => {
            const imgUrl = getImageUrl(alert.image_path);
            const isCrit = alert.severity === 'Critical';
            return (
              <div key={alert.id} className="alert-card">
                {imgUrl && (
                  <div className="alert-card-img">
                    <img
                      src={imgUrl}
                      alt={alert.description}
                      onError={e => { e.target.closest('.alert-card-img').style.display = 'none'; }}
                    />
                  </div>
                )}
                <div className="alert-card-body">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <span className="alert-type">{alert.type}</span>
                    <button
                      onClick={() => deleteAlert(alert.id)}
                      style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-dim)', padding: '2px' }}
                      onMouseEnter={e => e.currentTarget.style.color = 'var(--red)'}
                      onMouseLeave={e => e.currentTarget.style.color = 'var(--text-dim)'}
                      title="Dismiss alert"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>

                  <span className={`status-badge ${isCrit ? 'offline' : 'warning'}`} style={{ alignSelf: 'flex-start' }}>
                    {alert.severity}
                  </span>

                  <p className="alert-desc">{alert.description}</p>

                  <div className="alert-meta">
                    <Clock size={12} />
                    {new Date(alert.timestamp).toLocaleString()}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default Alerts;