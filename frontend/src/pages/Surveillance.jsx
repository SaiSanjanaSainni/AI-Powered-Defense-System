import React, { useState } from 'react';
import { Video, Wifi, WifiOff } from 'lucide-react';

const Surveillance = () => {
  const [feedOk, setFeedOk] = useState(true);

  return (
    <div className="page-content animate-fade-in" style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>

      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
        <div>
          <div className="section-heading" style={{ marginBottom: '0.25rem' }}>Surveillance Center</div>
          <div style={{ fontFamily: 'var(--mono)', fontSize: '0.7rem', color: 'var(--text-muted)' }}>
            CAM-01 // SECTOR 1 MAIN // YOLO-WORLD ACTIVE
          </div>
        </div>
        <span className={`status-badge ${feedOk ? 'online' : 'offline'}`}>
          {feedOk ? <Wifi size={12} /> : <WifiOff size={12} />}
          {feedOk ? 'FEED LIVE' : 'FEED OFFLINE'}
        </span>
      </div>

      {/* Camera frame */}
      <div className="glass-panel" style={{ flex: 1, padding: '1rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <div className="cam-frame" style={{ flex: 1, minHeight: '500px' }}>
          {/* Corner brackets are CSS ::before/::after */}
          <div className="cam-live-badge">
            <div style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--red)', animation: 'blink 1.4s infinite' }} />
            REC
          </div>

          {feedOk ? (
            <img
              src="http://127.0.0.1:8000/surveillance/video_feed"
              alt="Live feed"
              style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }}
              onError={() => setFeedOk(false)}
            />
          ) : (
            <div style={{
              height: '100%', minHeight: '500px',
              display: 'flex', flexDirection: 'column',
              alignItems: 'center', justifyContent: 'center',
              gap: '1rem', color: 'var(--text-muted)'
            }}>
              <WifiOff size={48} color="var(--text-dim)" />
              <div style={{ fontFamily: 'var(--mono)', fontSize: '0.8rem', letterSpacing: '0.1em' }}>
                NO SIGNAL — ENSURE BACKEND IS RUNNING
              </div>
              <button
                className="btn btn-ghost"
                onClick={() => setFeedOk(true)}
              >
                Retry Connection
              </button>
            </div>
          )}
        </div>

        {/* Camera info bar */}
        <div style={{
          display: 'flex', gap: '2rem',
          fontFamily: 'var(--mono)', fontSize: '0.7rem', color: 'var(--text-muted)',
          padding: '0.75rem 0', borderTop: '1px solid var(--border)'
        }}>
          <span>CAM-01</span>
          <span>SECTOR 1 · MAIN ENTRANCE</span>
          <span>YOLO-WORLD v8s · CLASSES: knife, gun</span>
          <span>CONFIDENCE THR: 0.30</span>
          <span style={{ marginLeft: 'auto', color: 'var(--green)' }}>AI DETECTION ACTIVE</span>
        </div>
      </div>

    </div>
  );
};

export default Surveillance;