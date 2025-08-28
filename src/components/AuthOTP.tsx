import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';

export default function AuthOTP() {
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [phase, setPhase] = useState<'idle'|'sending'|'sent'|'verifying'|'verified'|'error'>('idle');
  const [msg, setMsg] = useState('');
  const [cooldown, setCooldown] = useState(0); // seconds

  useEffect(() => {
    if (!cooldown) return;
    const timer = setInterval(() => {
      setCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  const sendCode = async () => {
    if (!email.trim()) return;
    
    setPhase('sending');
    setMsg('');
    
    try {
      const { error } = await supabase.auth.signInWithOtp({
        email: email.trim(),
      });
      
      if (error) {
        setPhase('error');
        setMsg(error.message);
        return;
      }
      
      setPhase('sent');
      setMsg('Code sent. Check your email.');
      setCooldown(45); // 45s lockout window
    } catch (err) {
      setPhase('error');
      setMsg('Failed to send code. Please try again.');
    }
  };

  const verifyCode = async () => {
    if (!email.trim() || !code.trim()) return;
    
    setPhase('verifying');
    setMsg('');
    
    try {
      const { data, error } = await supabase.auth.verifyOtp({
        email: email.trim(),
        token: code.trim(),
        type: 'email'
      });
      
      if (error) {
        setPhase('error');
        setMsg(error.message);
        return;
      }
      
      if (!data.session) {
        setPhase('error');
        setMsg('Verification failed. No session created.');
        return;
      }
      
      setPhase('verified');
      setMsg('Signed in!');
      // Session now active; app gate will render main UI
    } catch (err) {
      setPhase('error');
      setMsg('Failed to verify code. Please try again.');
    }
  };

  return (
    <div style={{ maxWidth: '400px', margin: '50px auto', padding: '20px' }}>
      <h2>Sign in with code</h2>
      
      <div style={{ marginBottom: '15px' }}>
        <label htmlFor="email">Email:</label>
        <input
          id="email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          disabled={phase === 'sending' || phase === 'verifying'}
          style={{ 
            width: '100%', 
            padding: '8px', 
            marginTop: '5px',
            border: '1px solid #ccc',
            borderRadius: '4px'
          }}
        />
      </div>
      
      <button 
        onClick={sendCode}
        disabled={!email.trim() || phase === 'sending' || cooldown > 0}
        style={{
          width: '100%',
          padding: '10px 20px',
          backgroundColor: (!email.trim() || phase === 'sending' || cooldown > 0) ? '#ccc' : '#007bff',
          color: 'white',
          border: 'none',
          borderRadius: '4px',
          cursor: (!email.trim() || phase === 'sending' || cooldown > 0) ? 'not-allowed' : 'pointer',
          marginBottom: '20px'
        }}
      >
        {phase === 'sending' ? 'Sending...' : cooldown > 0 ? `Resend in ${cooldown}s` : 'Send code'}
      </button>

      <div style={{ marginBottom: '15px' }}>
        <label htmlFor="code">Code:</label>
        <input
          id="code"
          inputMode="numeric"
          placeholder="6-digit code"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          disabled={phase === 'verifying'}
          style={{ 
            width: '100%', 
            padding: '8px', 
            marginTop: '5px',
            border: '1px solid #ccc',
            borderRadius: '4px'
          }}
        />
      </div>
      
      <button 
        onClick={verifyCode}
        disabled={!email.trim() || !code.trim() || phase === 'verifying'}
        style={{
          width: '100%',
          padding: '10px 20px',
          backgroundColor: (!email.trim() || !code.trim() || phase === 'verifying') ? '#ccc' : '#28a745',
          color: 'white',
          border: 'none',
          borderRadius: '4px',
          cursor: (!email.trim() || !code.trim() || phase === 'verifying') ? 'not-allowed' : 'pointer'
        }}
      >
        {phase === 'verifying' ? 'Verifying...' : 'Verify & sign in'}
      </button>
      
      {msg && (
        <p style={{ 
          marginTop: '15px', 
          color: phase === 'error' ? 'red' : phase === 'verified' ? 'green' : '#666'
        }}>
          {msg}
        </p>
      )}
    </div>
  );
}