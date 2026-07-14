"use client";

import React, { useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useProject } from "@/context/ProjectContext";
import Link from "next/link";
import { ModeToggle } from "@/components/mode-toggle";
import {
  LayoutDashboard,
  FileText,
  Database,
  Store,
  Tag,
  LogOut,
  Loader2,
  RefreshCw,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, loading, logout } = useAuth();
  const { activeProject, loading: projectLoading } = useProject();
  const router = useRouter();
  const pathname = usePathname();

  const isProjectSelectionPage = pathname === "/dashboard/projects";

  useEffect(() => {
    if (!loading && !user) {
      router.push("/login");
    }
  }, [user, loading, router]);

  useEffect(() => {
    if (
      !loading &&
      user &&
      !projectLoading &&
      !activeProject &&
      !isProjectSelectionPage
    ) {
      router.push("/dashboard/projects");
    }
  }, [
    user,
    loading,
    activeProject,
    projectLoading,
    isProjectSelectionPage,
    router,
  ]);

  if (loading || !user || (projectLoading && !isProjectSelectionPage)) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-background text-foreground">
        <div className="flex flex-col items-center gap-2">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <span className="text-sm font-medium text-muted-foreground">
            Loading system modules...
          </span>
        </div>
      </div>
    );
  }

  // If not on selection page and project is not selected yet, show spinner (while redirect triggers)
  if (!activeProject && !isProjectSelectionPage) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-background text-foreground">
        <div className="flex flex-col items-center gap-2">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <span className="text-sm font-medium text-muted-foreground">
            Verifying workspace...
          </span>
        </div>
      </div>
    );
  }

  // If no active workspace is selected, show a premium full-width view with a top bar
  if (!activeProject) {
    return (
      <div className="flex min-h-screen flex-col bg-background text-foreground">
        {/* Top-bar for global actions when no workspace is active */}
        <header className="flex h-16 items-center justify-between border-b border-border bg-card px-8 shrink-0">
          <div className="flex items-center gap-2">
            <span className="text-lg font-bold tracking-tight bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent">
              Black ERPP
            </span>
          </div>
          <div className="flex items-center gap-4">
            <ModeToggle />
            <div className="hidden text-sm text-muted-foreground md:block">
              {user.email}
            </div>
            <Button
              variant="destructive"
              size="sm"
              onClick={logout}
              className="flex items-center gap-2 cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
              Terminate Session
            </Button>
          </div>
        </header>

        {/* Main Content Area */}
        <main className="flex-1 overflow-y-auto">{children}</main>
      </div>
    );
  }

  const navItems = [
    { label: "Dashboard", path: "/dashboard", icon: LayoutDashboard },
    { label: "Invoices", path: "/dashboard/invoices", icon: FileText },
    { label: "Stock Tracker", path: "/dashboard/stock", icon: Database },
    { label: "Customers", path: "/dashboard/customers", icon: Users },
    { label: "Sales Agents", path: "/dashboard/agents", icon: Store },
    { label: "Products & SKUs", path: "/dashboard/products", icon: Tag },
  ];

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      {/* Sidebar navigation */}
      <aside className="w-64 border-r border-border bg-card flex flex-col justify-between p-6 shrink-0">
        <div>
          <div className="flex flex-col gap-2 mb-8">
            <div className="flex items-center justify-between">
              <span
                className="text-lg font-bold tracking-tight bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent truncate max-w-[140px]"
                title={activeProject?.name || "Black ERPP"}
              >
                {activeProject?.name || "Black ERPP"}
              </span>
              <ModeToggle />
            </div>
            {activeProject && (
              <Link
                href="/dashboard/projects"
                className="text-[11px] text-primary hover:underline flex items-center gap-1 font-semibold cursor-pointer"
              >
                <RefreshCw className="h-3 w-3" />
                Switch Workspace
              </Link>
            )}
          </div>

          <nav className="flex flex-col gap-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive =
                pathname === item.path ||
                (item.path !== "/dashboard" && pathname.startsWith(item.path));
              return (
                <Link
                  key={item.path}
                  href={item.path}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors ${
                    isActive
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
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
            <p className="text-xs text-muted-foreground font-semibold uppercase tracking-wider">
              Agent
            </p>
            <p
              className="text-sm font-medium text-foreground truncate mt-0.5"
              title={user.email || ""}
            >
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
        <div className="max-w-6xl mx-auto">{children}</div>
      </main>
    </div>
  );
}
