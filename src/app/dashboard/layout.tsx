'use client';

import React, { useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import Link from 'next/link';
import '@/index.css';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, loading, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!loading && !user) {
      router.push('/login');
    }
  }, [user, loading, router]);

  if (loading || !user) {
    return (
      <div style={{
        display: 'flex',
        height: '100vh',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#0d0d0d',
        color: '#00ffcc',
        fontFamily: 'monospace',
        fontSize: '1.2rem'
      }}>
        [LOADING_SYSTEM_MODULES...]
      </div>
    );
  }

  const navItems = [
    { label: '/dashboard', path: '/dashboard' },
    { label: '/invoices', path: '/dashboard/invoices' },
    { label: '/stock_tracker', path: '/dashboard/stock' },
    { label: '/dealers', path: '/dashboard/dealers' },
  ];

  return (
    <div style={{
      display: 'flex',
      minHeight: '100vh',
      backgroundColor: '#0d0d0d',
      color: '#f2f2f2',
      fontFamily: 'JetBrains Mono, Fira Code, monospace'
    }}>
      {/* Sidebar navigation */}
      <aside style={{
        width: '260px',
        borderRight: '1px solid #333',
        backgroundColor: '#000',
        padding: '20px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between'
      }}>
        <div>
          <div style={{
            fontSize: '1.1rem',
            fontWeight: 'bold',
            color: '#00ffcc',
            marginBottom: '40px',
            textTransform: 'uppercase',
            letterSpacing: '1px'
          }}>
            Ceylon Rasa ERP
          </div>
          
          <nav style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
            {navItems.map((item) => {
              const isActive = pathname === item.path || (item.path !== '/dashboard' && pathname.startsWith(item.path));
              return (
                <Link 
                  key={item.path} 
                  href={item.path}
                  style={{
                    color: isActive ? '#00ffcc' : '#aaa',
                    textDecoration: 'none',
                    padding: '8px 12px',
                    borderRadius: '2px',
                    background: isActive ? '#1a1a1a' : 'transparent',
                    borderLeft: isActive ? '3px solid #00ffcc' : '3px solid transparent',
                    display: 'block',
                    transition: 'all 0.2s'
                  }}
                  onMouseEnter={(e) => {
                    if (!isActive) e.currentTarget.style.color = '#00ffcc';
                  }}
                  onMouseLeave={(e) => {
                    if (!isActive) e.currentTarget.style.color = '#aaa';
                  }}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* User profile & logout */}
        <div style={{
          borderTop: '1px dashed #333',
          paddingTop: '20px',
          fontSize: '0.85rem'
        }}>
          <div style={{ color: '#888', marginBottom: '10px' }}>
            AGENT: <span style={{ color: '#fff' }}>{user.email}</span>
          </div>
          <button 
            onClick={logout}
            style={{
              background: 'transparent',
              border: '1px solid #ff3333',
              color: '#ff3333',
              padding: '6px 12px',
              fontFamily: 'monospace',
              fontSize: '0.8rem',
              cursor: 'pointer',
              width: '100%',
              textTransform: 'uppercase',
              borderRadius: '2px'
            }}
          >
            [Terminate Session]
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main style={{
        flex: 1,
        padding: '40px',
        overflowY: 'auto'
      }}>
        {children}
      </main>
    </div>
  );
}
