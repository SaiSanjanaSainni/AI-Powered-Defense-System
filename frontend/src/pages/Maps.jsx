import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Circle } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { Map as MapIcon, AlertTriangle, FileText, Loader2, Trash2 } from 'lucide-react';

const alertIcon = new L.divIcon({
  className: '',
  html: `<div style="background:#ff2b2b;width:14px;height:14px;border-radius:50%;box-shadow:0 0 12px #ff2b2b;border:2px solid #fff;"></div>`,
  iconSize: [18, 18], iconAnchor: [9, 9],
});

const incidentIcon = new L.divIcon({
  className: '',
  html: `<div style="background:#38bdf8;width:14px;height:14px;border-radius:50%;box-shadow:0 0 12px #38bdf8;border:2px solid #fff;"></div>`,
  iconSize: [18, 18], iconAnchor: [9, 9],
});

const Maps = () => {
  const [hqLocation, setHqLocation] = useState([28.6139, 77.2090]); // Default to Delhi if location not granted
  const [alerts, setAlerts] = useState([]);
  const [incidents, setIncidents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Get user's actual location
    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setHqLocation([position.coords.latitude, position.coords.longitude]);
        },
        (error) => {
          console.warn("Geolocation error:", error);
        }
      );
    }
  }, []);

  const getCoordinates = (id, isAlert) => {
    const h1 = Math.sin(id * 1.234) * 10000; const r1 = h1 - Math.floor(h1);
    const h2 = Math.cos(id * 5.678) * 10000; const r2 = h2 - Math.floor(h2);
    const rad = isAlert ? 0.08 : 0.04;
    return [hqLocation[0] + (r1 - 0.5) * rad, hqLocation[1] + (r2 - 0.5) * rad];
  };

  useEffect(() => {
    const load = async () => {
      try {
        const [ar, ir] = await Promise.all([
          fetch('http://127.0.0.1:8000/api/alerts/'),
          fetch('http://127.0.0.1:8000/api/incidents/'),
        ]);
        if (ar.ok) {
          const d = await ar.json();
          setAlerts(d.map(a => ({ ...a, position: (a.latitude != null) ? [a.latitude, a.longitude] : getCoordinates(a.id, true) })));
        }
        if (ir.ok) {
          const d = await ir.json();
          setIncidents(d.map(i => ({ ...i, position: (i.latitude != null) ? [i.latitude, i.longitude] : getCoordinates(i.id, false) })));
        }
      } catch (_) { }
      finally { setLoading(false); }
    };
    load();
  }, []);

  const deleteAlert = async (id) => { await fetch(`http://127.0.0.1:8000/api/alerts/${id}`, { method: 'DELETE' }); setAlerts(a => a.filter(x => x.id !== id)); };
  const deleteIncident = async (id) => { await fetch(`http://127.0.0.1:8000/api/incidents/${id}`, { method: 'DELETE' }); setIncidents(i => i.filter(x => x.id !== id)); };

  const getImageUrl = (path) => {
    if (!path) return null;
    const p = path.split('uploads');
    return p.length > 1 ? `http://127.0.0.1:8000/uploads${p[1].replace(/\\/g, '/')}` : null;
  };

  return (
    <div className="page-content animate-fade-in" style={{ height: 'calc(100vh - 4rem)', display: 'flex', flexDirection: 'column' }}>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
        <div className="section-heading" style={{ marginBottom: 0 }}>Tactical Map</div>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <span className="status-badge offline"><AlertTriangle size={12} />{alerts.length} Alerts</span>
          <span className="status-badge info"><FileText size={12} />{incidents.length} Incidents</span>
        </div>
      </div>

      <div className="glass-panel" style={{ flex: 1, padding: '0.5rem', overflow: 'hidden' }}>
        {loading ? (
          <div style={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '1rem', color: 'var(--text-muted)' }}>
            <Loader2 size={40} className="animate-spin" color="var(--red)" />
            <div style={{ fontFamily: 'var(--mono)', fontSize: '0.75rem', letterSpacing: '0.1em' }}>LOADING SATELLITE DATA...</div>
          </div>
        ) : (
          <MapContainer center={hqLocation} zoom={12} style={{ height: '100%', width: '100%', borderRadius: '6px' }} zoomControl={false}>
            <TileLayer
              url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
              attribution='&copy; OpenStreetMap &copy; CARTO'
            />
            <Circle center={hqLocation} pathOptions={{ fillColor: '#38bdf8', color: '#38bdf8', fillOpacity: 0.08 }} radius={3000} />
            <Marker position={hqLocation} icon={new L.divIcon({ className: '', html: `<div style="background:#38bdf8;width:16px;height:16px;border-radius:3px;border:2px solid white;"></div>`, iconSize: [20, 20], iconAnchor: [10, 10] })}>
              <Popup><strong>Defense HQ</strong></Popup>
            </Marker>

            {alerts.map(a => (
              <Marker key={`a-${a.id}`} position={a.position} icon={alertIcon}>
                <Popup>
                  <div style={{ color: '#111', minWidth: 200 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                      <strong style={{ color: '#dc2626' }}>⚠ YOLO Alert</strong>
                      <button onClick={() => deleteAlert(a.id)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#999' }}><Trash2 size={14} /></button>
                    </div>
                    {a.image_path && <img src={getImageUrl(a.image_path)} alt="" style={{ width: '100%', height: 120, objectFit: 'cover', borderRadius: 4, marginBottom: 6 }} onError={e => e.target.style.display = 'none'} />}
                    <div><b>Type:</b> {a.type}</div>
                    <div><b>Severity:</b> {a.severity}</div>
                    <div style={{ fontSize: 12, marginTop: 4 }}>{a.description}</div>
                  </div>
                </Popup>
              </Marker>
            ))}

            {incidents.map(i => (
              <Marker key={`i-${i.id}`} position={i.position} icon={incidentIcon}>
                <Popup>
                  <div style={{ color: '#111', minWidth: 180 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                      <strong style={{ color: '#2563eb' }}>📄 Incident</strong>
                      <button onClick={() => deleteIncident(i.id)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#999' }}><Trash2 size={14} /></button>
                    </div>
                    <div><b>{i.title}</b></div>
                    <div>Status: {i.status}</div>
                    {i.pdf_path && (
                      <a href={`http://127.0.0.1:8000/reports${i.pdf_path.split('generated_reports')[1]?.replace(/\\/g, '/')}`} target="_blank" rel="noreferrer" style={{ color: '#2563eb', fontSize: 12, display: 'block', marginTop: 6 }}>
                        View PDF Report →
                      </a>
                    )}
                  </div>
                </Popup>
              </Marker>
            ))}
          </MapContainer>
        )}
      </div>
    </div>
  );
};

export default Maps;