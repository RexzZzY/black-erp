'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import '@/index.css'; // Utilizing our terminal CSS

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  
  const router = useRouter();
  const emailRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    emailRef.current?.focus();
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await signInWithEmailAndPassword(auth, email, password);
      router.push('/'); // Redirect to dashboard after successful login
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Failed to authenticate.');
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent, nextFieldId: string | null) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (nextFieldId) {
        document.getElementById(nextFieldId)?.focus();
      } else {
        handleLogin(e);
      }
    }
  };

  return (
    <div className="terminal-container" style={{ maxWidth: '400px', marginTop: '100px' }}>
      <div className="terminal-header">
        <h1>AUTH // LOGIN</h1>
      </div>
      
      {error && <div style={{ color: 'var(--error-color)', marginBottom: '15px', fontSize: '0.9rem' }}>ERR: {error}</div>}

      <form onSubmit={handleLogin}>
        <div className="input-group">
          <label htmlFor="email">Email</label>
          <input
            ref={emailRef}
            id="email"
            type="email"
            className="input-control"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            onKeyDown={(e) => handleKeyDown(e, 'password')}
            placeholder="agent@ceylonrasa.com"
            autoComplete="email"
            required
          />
        </div>

        <div className="input-group">
          <label htmlFor="password">Password</label>
          <input
            id="password"
            type="password"
            className="input-control"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onKeyDown={(e) => handleKeyDown(e, null)}
            placeholder="********"
            autoComplete="current-password"
            required
          />
        </div>

        <div style={{ marginTop: '25px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: '0.85rem', color: '#666' }}>
            No account? <a href="/signup" style={{ color: 'var(--accent-color)', textDecoration: 'none' }}>/signup</a>
          </span>
          <button 
            type="submit" 
            disabled={loading}
            style={{
              background: 'var(--focus-bg)',
              color: 'var(--accent-color)',
              border: '1px solid var(--accent-color)',
              padding: '8px 16px',
              fontFamily: 'monospace',
              cursor: loading ? 'wait' : 'pointer',
              textTransform: 'uppercase'
            }}
          >
            {loading ? 'Authenticating...' : 'Execute [Enter]'}
          </button>
        </div>
      </form>
    </div>
  );
}
