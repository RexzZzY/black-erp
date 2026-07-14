'use client';

import React, { useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import Link from 'next/link';
import { ModeToggle } from '@/components/mode-toggle';
import { LayoutDashboard, FileText, Database, Users, LogOut, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';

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
      <div className="flex h-screen w-screen items-center justify-center bg-background text-foreground">
        <div className="flex flex-col items-center gap-2">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <span className="text-sm font-medium text-muted-foreground">Loading system modules...</span>
        </div>
      </div>
    );
  }

  const navItems = [
    { label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
    { label: 'Invoices', path: '/dashboard/invoices', icon: FileText },
    { label: 'Stock Tracker', path: '/dashboard/stock', icon: Database },
    { label: 'Dealers', path: '/dashboard/dealers', icon: Users },
  ];

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      {/* Sidebar navigation */}
      <aside className="w-64 border-r border-border bg-card flex flex-col justify-between p-6">
        <div>
          <div className="flex items-center justify-between mb-8">
            <span className="text-lg font-bold tracking-tight bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent">
              Ceylon Rasa ERP
            </span>
            <ModeToggle />
          </div>
          
          <nav className="flex flex-col gap-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.path || (item.path !== '/dashboard' && pathname.startsWith(item.path));
              return (
                <Link 
                  key={item.path} 
                  href={item.path}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors ${
                    isActive 
                      ? 'bg-primary text-primary-foreground' 
                      : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* User profile & logout */}
        <div className="border-t border-border pt-4 flex flex-col gap-3">
          <div className="px-3">
            <p className="text-xs text-muted-foreground font-semibold uppercase tracking-wider">Agent</p>
            <p className="text-sm font-medium text-foreground truncate mt-0.5" title={user.email || ''}>
              {user.email}
            </p>
          </div>
          <Button 
            variant="destructive"
            size="sm"
            onClick={logout}
            className="w-full flex items-center justify-center gap-2 cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
            Terminate Session
          </Button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 p-8 overflow-y-auto max-h-screen">
        <div className="max-w-6xl mx-auto">
          {children}
        </div>
      </main>
    </div>
  );
}
