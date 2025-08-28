import React, { useState } from 'react';
import { supabase } from '../lib/supabase';

export default function AuthMagicLink() {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;

    setStatus('sending');
    setErrorMessage('');

    try {
      const { error } = await supabase.auth.signInWithOtp({
        email: email.trim(),
        options: {
          emailRedirectTo: window.location.origin
        }
      });

      if (error) {
        setStatus('error');
        setErrorMessage(error.message);
      } else {
        setStatus('sent');
      }
    } catch (err) {
      setStatus('error');
      setErrorMessage('An unexpected error occurred');
    }
  };

  return (
    <div style={{ maxWidth: '400px', margin: '50px auto', padding: '20px' }}>
      <h2>Sign In</h2>
      <form onSubmit={handleSubmit}>
        <div style={{ marginBottom: '15px' }}>
          <label htmlFor="email">Email:</label>
          <input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            disabled={status === 'sending'}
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
          type="submit" 
          disabled={status === 'sending' || !email.trim()}
          style={{
            padding: '10px 20px',
            backgroundColor: status === 'sending' ? '#ccc' : '#007bff',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            cursor: status === 'sending' ? 'not-allowed' : 'pointer'
          }}
        >
          {status === 'sending' ? 'Sending...' : 'Send magic link'}
        </button>
      </form>
      
      {status === 'sent' && (
        <p style={{ color: 'green', marginTop: '15px' }}>
          Check your email! Click the link to sign in.
        </p>
      )}
      
      {status === 'error' && (
        <p style={{ color: 'red', marginTop: '15px' }}>
          Error: {errorMessage}
        </p>
      )}
    </div>
  );
}