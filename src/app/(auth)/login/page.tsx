'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { signInWithEmailAndPassword, signInWithPopup, GoogleAuthProvider } from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase';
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

  const handleGoogleSignIn = async () => {
    setError('');
    setLoading(true);

    try {
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);
      const user = result.user;

      // Check if user document exists in Firestore
      const userDocRef = doc(db, 'users', user.uid);
      const userDoc = await getDoc(userDocRef);

      if (!userDoc.exists()) {
        // Create user document with default role 'agent'
        await setDoc(userDocRef, {
          email: user.email,
          role: 'agent',
          created_at: new Date()
        });
      }

      router.push('/'); // Redirect to dashboard after successful login
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Failed to authenticate with Google.');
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

        <div style={{ marginTop: '20px', borderTop: '1px dashed var(--border-color)', paddingTop: '20px' }}>
          <button 
            type="button" 
            onClick={handleGoogleSignIn}
            disabled={loading}
            style={{
              width: '100%',
              background: 'transparent',
              color: 'var(--accent-color)',
              border: '1px solid var(--accent-color)',
              padding: '10px',
              fontFamily: 'monospace',
              cursor: loading ? 'wait' : 'pointer',
              textTransform: 'uppercase',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '10px'
            }}
          >
            <svg width="18" height="18" viewBox="0 0 18 18">
              <path fill="currentColor" d="M17.64 9.2c0-.63-.06-1.25-.16-1.84H9v3.47h4.84c-.21 1.12-.84 2.07-1.79 2.7v2.24h2.9c1.7-1.57 2.69-3.88 2.69-6.57z"/>
              <path fill="currentColor" d="M9 18c2.43 0 4.47-.8 5.96-2.23l-2.9-2.24c-.8.54-1.84.87-3.06.87-2.35 0-4.33-1.59-5.04-3.73H.95v2.3C2.43 15.89 5.5 18 9 18z"/>
              <path fill="currentColor" d="M3.96 10.67A5.4 5.4 0 0 1 3.6 9c0-.58.1-1.15.27-1.67V5.03H.95A8.99 8.99 0 0 0 0 9c0 1.48.36 2.9 1 4.17l2.96-2.5z"/>
              <path fill="currentColor" d="M9 3.6c1.32 0 2.5.45 3.44 1.35l2.58-2.58C13.46.8 11.43 0 9 0 5.5 0 2.43 2.1 1 5.03l2.96 2.3c.71-2.14 2.69-3.73 5.04-3.73z"/>
            </svg>
            Sign In with Google
          </button>
        </div>
      </form>
    </div>
  );
}
