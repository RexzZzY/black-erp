'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase';
import '@/index.css';

export default function SignupPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [role, setRole] = useState<'agent' | 'admin'>('agent');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  
  const router = useRouter();
  const emailRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    emailRef.current?.focus();
  }, []);

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);

    try {
      // 1. Create the user in Firebase Auth
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;

      // 2. Create the user document in Firestore to fulfill security rules
      await setDoc(doc(db, 'users', user.uid), {
        email: user.email,
        role: role,
        created_at: new Date()
      });

      router.push('/'); // Redirect to dashboard
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Failed to create account.');
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent, nextFieldId: string | null) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (nextFieldId) {
        document.getElementById(nextFieldId)?.focus();
      } else {
        handleSignup(e);
      }
    }
  };

  return (
    <div className="terminal-container" style={{ maxWidth: '450px', marginTop: '100px' }}>
      <div className="terminal-header">
        <h1>AUTH // SIGN_UP</h1>
      </div>
      
      {error && <div style={{ color: 'var(--error-color)', marginBottom: '15px', fontSize: '0.9rem' }}>ERR: {error}</div>}

      <form onSubmit={handleSignup}>
        <div className="input-group">
          <label htmlFor="email">Email</label>
          <input
            ref={emailRef}
            id="email"
            type="email"
            className="input-control"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            onKeyDown={(e) => handleKeyDown(e, 'role')}
            placeholder="new_agent@ceylonrasa.com"
            autoComplete="email"
            required
          />
        </div>

        <div className="input-group">
          <label htmlFor="role">Role</label>
          <select
            id="role"
            className="input-control"
            value={role}
            onChange={(e) => setRole(e.target.value as 'agent' | 'admin')}
            onKeyDown={(e) => handleKeyDown(e, 'password')}
            style={{ appearance: 'none' }}
          >
            <option value="agent">AGENT (Field Sales)</option>
            <option value="admin">ADMIN (Operations)</option>
          </select>
        </div>

        <div className="input-group">
          <label htmlFor="password">Password</label>
          <input
            id="password"
            type="password"
            className="input-control"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onKeyDown={(e) => handleKeyDown(e, 'confirmPassword')}
            placeholder="********"
            autoComplete="new-password"
            required
          />
        </div>

        <div className="input-group">
          <label htmlFor="confirmPassword">Confirm Password</label>
          <input
            id="confirmPassword"
            type="password"
            className="input-control"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            onKeyDown={(e) => handleKeyDown(e, null)}
            placeholder="********"
            autoComplete="new-password"
            required
          />
        </div>

        <div style={{ marginTop: '25px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: '0.85rem', color: '#666' }}>
            Have an account? <a href="/login" style={{ color: 'var(--accent-color)', textDecoration: 'none' }}>/login</a>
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
            {loading ? 'Processing...' : 'Register [Enter]'}
          </button>
        </div>
      </form>
    </div>
  );
}
