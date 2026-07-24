import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck, Lock, User, ArrowRight } from 'lucide-react';
import './Login.css';

const Login = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();

  const [errorMsg, setErrorMsg] = useState('');

  const handleLogin = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMsg('');
    
    try {
      const response = await fetch('http://127.0.0.1:8000/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        setErrorMsg(data.detail || 'Authentication failed');
        setIsLoading(false);
        return;
      }
      
      localStorage.setItem('defense_token', data.access_token);
      setIsLoading(false);
      navigate('/');
    } catch (err) {
      setErrorMsg('Network error. Unable to contact command center.');
      setIsLoading(false);
    }
  };

  return (
    <div className="login-container">
      {/* Background animated elements */}
      <div className="login-bg-shape shape-1"></div>
      <div className="login-bg-shape shape-2"></div>
      
      <div className="login-card">
        <div className="login-left">
          <div className="login-logo-box">
            <ShieldCheck size={36} />
          </div>
          <h1 className="login-title">AI Defense Network</h1>
          <p className="login-subtitle">
            Secure authentication required. Authorized personnel only. All access attempts are monitored and logged.
          </p>
        </div>
        
        <div className="login-right">
          <h2 className="login-form-title">Welcome Back</h2>
          <p className="login-form-subtitle">Enter your credentials to access the command center.</p>
          
          {errorMsg && (
            <div style={{ color: '#ef4444', marginBottom: '1.5rem', fontSize: '0.875rem', fontFamily: 'var(--mono)', borderLeft: '2px solid #ef4444', paddingLeft: '10px' }}>
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleLogin}>
            <div className="input-group">
              <input 
                type="text" 
                className="login-input" 
                placeholder="Operator ID"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
              />
              <User className="input-icon" size={18} />
            </div>
            
            <div className="input-group">
              <input 
                type="password" 
                className="login-input" 
                placeholder="Passcode"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <Lock className="input-icon" size={18} />
            </div>
            
            <button 
              type="submit" 
              className={`login-btn ${isLoading ? 'loading' : ''}`}
              disabled={isLoading}
            >
              {isLoading ? (
                <span className="loader"></span>
              ) : (
                <>
                  INITIALIZE UPLINK <ArrowRight size={18} />
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Login;
