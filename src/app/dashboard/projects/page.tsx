"use client";

import React, { useState } from "react";
import { useProject } from "@/context/ProjectContext";
import { useRouter } from "next/navigation";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
  CardFooter,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Loader2,
  Plus,
  ArrowRight,
  FolderKanban,
  AlertCircle,
} from "lucide-react";
import { seedDefaultSpiceCatalog } from "@/services/productService";

export default function ProjectsPage() {
  const { projects, activeProject, selectProject, createProject, loading } =
    useProject();
  const router = useRouter();

  // Modal / Form state
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [projectName, setProjectName] = useState("");
  const [seedDefaults, setSeedDefaults] = useState(true);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSelectProject = (proj: any) => {
    selectProject(proj);
    router.push("/dashboard");
  };

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!projectName.trim()) {
      setError("Project name is required.");
      return;
    }

    setSubmitting(true);
    try {
      // 1. Create project (which also auto-selects it)
      const newProjectId = await createProject(projectName.trim());

      // 2. Seed defaults if requested
      if (seedDefaults) {
        await seedDefaultSpiceCatalog(newProjectId);
      }

      setProjectName("");
      setShowCreateForm(false);

      // 3. Navigate to dashboard
      router.push("/dashboard");
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Failed to create project.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-background text-foreground">
        <div className="flex flex-col items-center gap-2">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <span className="text-sm text-muted-foreground">
            Loading workspaces...
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground py-16 px-4 sm:px-6 lg:px-8 flex flex-col justify-center max-w-4xl mx-auto space-y-8">
      {/* Header */}
      <div className="text-center space-y-3">
        <div className="inline-flex p-3 rounded-full bg-primary/10 text-primary mb-2">
          <FolderKanban className="h-8 w-8" />
        </div>
        <h1 className="text-4xl font-extrabold tracking-tight bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent">
          ERP Workplace Selector
        </h1>
        <p className="text-muted-foreground text-sm max-w-md mx-auto">
          Create or select an ERP tenant workspace to manage stock, invoices,
          and retail locations.
        </p>
      </div>

      {/* Main Grid */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Project List */}
        <Card className="border border-border shadow-sm flex flex-col justify-between">
          <CardHeader>
            <CardTitle className="text-lg">Active Workspaces</CardTitle>
            <CardDescription>
              Select an existing business instance
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 max-h-[300px] overflow-y-auto">
            {projects.length === 0 ? (
              <div className="text-sm text-muted-foreground italic text-center py-8">
                No active workspaces found. Create one to get started.
              </div>
            ) : (
              projects.map((proj) => {
                const isActive = activeProject?.id === proj.id;
                return (
                  <button
                    key={proj.id}
                    onClick={() => handleSelectProject(proj)}
                    className={`w-full text-left p-4 rounded-lg border transition-all flex items-center justify-between group cursor-pointer ${
                      isActive
                        ? "border-primary bg-primary/5 text-primary font-bold"
                        : "border-border hover:border-primary/50 hover:bg-muted/40"
                    }`}
                  >
                    <div>
                      <div className="font-semibold text-sm">{proj.name}</div>
                      <div className="text-[10px] text-muted-foreground font-mono mt-0.5">
                        ID: {proj.id?.slice(-8)} • By:{" "}
                        {proj.created_by.split("@")[0]}
                      </div>
                    </div>
                    <ArrowRight className="h-4 w-4 opacity-0 group-hover:opacity-100 transition-opacity text-primary" />
                  </button>
                );
              })
            )}
          </CardContent>
          <CardFooter className="border-t border-border pt-4 bg-muted/10">
            {activeProject && (
              <Button
                onClick={() => router.push("/dashboard")}
                className="w-full cursor-pointer"
                variant="outline"
              >
                Continue to Active ({activeProject.name})
              </Button>
            )}
          </CardFooter>
        </Card>

        {/* Create Workspace Form */}
        <Card className="border border-border shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg">Create Workspace</CardTitle>
            <CardDescription>
              Register a new store or business instance
            </CardDescription>
          </CardHeader>
          <form onSubmit={handleCreateProject}>
            <CardContent className="space-y-4">
              {error && (
                <div className="rounded-md bg-destructive/10 p-3 text-xs text-destructive font-medium flex items-start gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="proj_name">Store / Business Name</Label>
                <Input
                  id="proj_name"
                  type="text"
                  value={projectName}
                  onChange={(e) => setProjectName(e.target.value)}
                  placeholder="e.g. Ceylon Rasa ERP, Gourmet Spices"
                  required
                  autoComplete="off"
                />
              </div>

              <div className="flex items-center gap-3 pt-2">
                <input
                  id="seed_defaults"
                  type="checkbox"
                  checked={seedDefaults}
                  onChange={(e) => setSeedDefaults(e.target.checked)}
                  className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary cursor-pointer"
                />
                <Label
                  htmlFor="seed_defaults"
                  className="text-xs font-normal text-muted-foreground cursor-pointer select-none"
                >
                  Seed default Spice products & SKUs
                </Label>
              </div>
            </CardContent>
            <CardFooter className="border-t border-border pt-4 bg-muted/10">
              <Button
                type="submit"
                disabled={submitting}
                className="w-full cursor-pointer"
              >
                {submitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Initializing ERP...
                  </>
                ) : (
                  <>
                    <Plus className="mr-2 h-4 w-4" />
                    Launch Workspace
                  </>
                )}
              </Button>
            </CardFooter>
          </form>
        </Card>
      </div>
    </div>
  );
}
