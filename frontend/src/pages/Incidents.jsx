import React, { useState, useEffect, useRef } from 'react';
import { Mic, Square, Loader2, Trash2, FileText, CheckCircle2, ExternalLink } from 'lucide-react';

const Incidents = () => {
  const [incidents, setIncidents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [statusText, setStatusText] = useState('HOLD TO RECORD');
  const [statusSub, setStatusSub] = useState('Voice dictate a new incident report');

  const mediaRecorder = useRef(null);
  const audioChunks = useRef([]);

  const fetchIncidents = async () => {
    try {
      const res = await fetch('http://127.0.0.1:8000/api/incidents/');
      if (res.ok) setIncidents(await res.json());
    } catch (_) { }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchIncidents(); }, []);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaRecorder.current = new MediaRecorder(stream);
      audioChunks.current = [];
      mediaRecorder.current.ondataavailable = e => { if (e.data.size > 0) audioChunks.current.push(e.data); };
      mediaRecorder.current.onstop = sendAudioData;
      mediaRecorder.current.start();
      setIsRecording(true);
      setStatusText('RECORDING');
      setStatusSub('Release to send to AI analysis');
    } catch {
      setStatusText('MIC ACCESS DENIED');
      setStatusSub('Allow microphone in browser settings');
    }
  };

  const stopRecording = () => {
    if (mediaRecorder.current && isRecording) {
      mediaRecorder.current.stop();
      mediaRecorder.current.stream.getTracks().forEach(t => t.stop());
      setIsRecording(false);
      setIsProcessing(true);
      setStatusText('ANALYSING');
      setStatusSub('Whisper transcription · LLaMA-3 extraction');
    }
  };

  const sendAudioData = async () => {
    const blob = new Blob(audioChunks.current, { type: 'audio/webm' });
    const form = new FormData();
    form.append('audio_file', blob, 'voice_report.webm');
    try {
      const res = await fetch('http://127.0.0.1:8000/api/incidents/voice-report', { method: 'POST', body: form });
      if (res.ok) {
        setStatusText('REPORT GENERATED');
        setStatusSub('PDF saved to generated_reports/');
        await fetchIncidents();
      } else {
        setStatusText('PROCESSING ERROR');
        setStatusSub('Check backend logs');
      }
    } catch {
      setStatusText('NETWORK ERROR');
      setStatusSub('Cannot reach backend');
    } finally {
      setIsProcessing(false);
      setTimeout(() => {
        setStatusText('HOLD TO RECORD');
        setStatusSub('Voice dictate a new incident report');
      }, 4000);
    }
  };

  const deleteIncident = async (e, id) => {
    e.stopPropagation();
    try {
      const res = await fetch(`http://127.0.0.1:8000/api/incidents/${id}`, { method: 'DELETE' });
      if (res.ok) setIncidents(i => i.filter(x => x.id !== id));
    } catch (_) { }
  };

  const openReport = (pdfPath) => {
    if (!pdfPath) return;
    const parts = pdfPath.split('generated_reports');
    if (parts.length > 1) window.open(`http://127.0.0.1:8000/reports${parts[1].replace(/\\/g, '/')}`, '_blank');
  };

  return (
    <div className="page-content animate-fade-in">

      <div className="section-heading" style={{ marginBottom: '1.5rem' }}>Incident Reports</div>

      {/* Voice recorder */}
      <div className="glass-panel" style={{ padding: '2.5rem', marginBottom: '2rem', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1.25rem' }}>
        <div style={{ position: 'relative' }}>
          {isRecording && <div className="rec-ring" />}
          <button
            className={`rec-btn ${isRecording ? 'recording' : 'idle'}`}
            onMouseDown={startRecording}
            onMouseUp={stopRecording}
            onMouseLeave={stopRecording}
            onTouchStart={startRecording}
            onTouchEnd={stopRecording}
            disabled={isProcessing}
            style={{ cursor: isProcessing ? 'not-allowed' : 'pointer', opacity: isProcessing ? 0.6 : 1 }}
          >
            {isProcessing
              ? <Loader2 size={36} className="animate-spin" />
              : isRecording
                ? <Square size={36} fill="currentColor" />
                : <Mic size={36} />
            }
          </button>
        </div>

        <div style={{ textAlign: 'center' }}>
          <div style={{
            fontFamily: 'var(--mono)', fontSize: '0.85rem',
            letterSpacing: '0.1em',
            color: isRecording ? 'var(--red)' : isProcessing ? 'var(--amber)' : 'var(--text)',
            marginBottom: '0.4rem'
          }}>
            {statusText}
          </div>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{statusSub}</div>
        </div>
      </div>

      {/* History */}
      <div className="section-heading">Incident History</div>

      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '3rem' }}>
          <Loader2 size={28} className="animate-spin" color="var(--text-muted)" />
        </div>
      ) : incidents.length === 0 ? (
        <div className="glass-panel empty-state">
          <CheckCircle2 size={36} color="var(--green)" />
          <h3>No Incidents on Record</h3>
          <p>Use voice recorder above to log the first incident.</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {incidents.map(inc => (
            <div
              key={inc.id}
              className="incident-row"
              onClick={() => openReport(inc.pdf_path)}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.875rem' }}>
                <FileText size={18} color="var(--text-dim)" />
                <div>
                  <div className="incident-title">{inc.title}</div>
                  <div className="incident-time">{new Date(inc.created_at).toLocaleString()}</div>
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                {inc.pdf_path && (
                  <ExternalLink size={14} color="var(--text-dim)" title="Open PDF" />
                )}
                <span className={`status-badge ${inc.status === 'open' ? 'offline' : 'online'}`}>
                  {inc.status}
                </span>
                <button
                  onClick={e => deleteIncident(e, inc.id)}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-dim)', padding: '4px' }}
                  onMouseEnter={e => e.currentTarget.style.color = 'var(--red)'}
                  onMouseLeave={e => e.currentTarget.style.color = 'var(--text-dim)'}
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Incidents;