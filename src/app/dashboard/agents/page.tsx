'use client';

import React, { useEffect, useState } from 'react';
import { getAgents, createAgent, AgentData } from '@/services/agentService';
import { useAuth } from '@/context/AuthContext';
import { useProject } from '@/context/ProjectContext';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Loader2, Plus, X, Search, UserCheck } from 'lucide-react';

export default function AgentsPage() {
  const { user } = useAuth();
  const { activeProject } = useProject();
  const [agents, setAgents] = useState<AgentData[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  
  // Form state
  const [showForm, setShowForm] = useState(false);
  const [agentName, setAgentName] = useState('');
  const [agentEmail, setAgentEmail] = useState('');
  const [contactNumber, setContactNumber] = useState('');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchAgentsList = async () => {
    if (!activeProject || !activeProject.id) return;
    setLoading(true);
    try {
      const list = await getAgents(activeProject.id);
      setAgents(list);
    } catch (err) {
      console.error('Error fetching agents:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAgentsList();
  }, [activeProject]);

  const handleAddAgent = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    
    if (!activeProject || !activeProject.id) {
      setFormError('No active workspace selected.');
      return;
    }

    setSubmitting(true);

    if (!agentName || !agentEmail || !contactNumber) {
      setFormError('All fields are required.');
      setSubmitting(false);
      return;
    }

    try {
      await createAgent({
        project_id: activeProject.id,
        name: agentName,
        email: agentEmail.toLowerCase(),
        contact_number: contactNumber
      });

      // Clear Form & Close
      setAgentName('');
      setAgentEmail('');
      setContactNumber('');
      setShowForm(false);
      
      // Refresh list
      await fetchAgentsList();
    } catch (err: any) {
      console.error(err);
      setFormError(err.message || 'Failed to save agent record.');
    } finally {
      setSubmitting(false);
    }
  };

  const filteredAgents = agents.filter(agent => 
    agent.name.toLowerCase().includes(search.toLowerCase()) ||
    agent.email.toLowerCase().includes(search.toLowerCase()) ||
    agent.contact_number.toLowerCase().includes(search.toLowerCase())
  );

  if (!activeProject) return null;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-border pb-5">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Stock & Sales Agents</h1>
          <p className="text-muted-foreground text-sm">Register and manage agents responsible for carrying inventory and earning commissions for {activeProject.name}</p>
        </div>
        <Button 
          onClick={() => setShowForm(!showForm)}
          variant={showForm ? 'secondary' : 'default'}
          className="cursor-pointer"
        >
          {showForm ? (
            <>
              <X className="mr-2 h-4 w-4" />
              Close Panel
            </>
          ) : (
            <>
              <Plus className="mr-2 h-4 w-4" />
              Register Agent
            </>
          )}
        </Button>
      </div>

      {/* Register Agent Form Drawer */}
      {showForm && (
        <Card className="border border-primary/20 shadow-md bg-muted/10">
          <CardHeader>
            <CardTitle className="text-lg font-bold">Add New Stock / Sales Agent</CardTitle>
            <CardDescription>Enter the agent details below. Registered agents will hold inventory and can be credited with commissions.</CardDescription>
          </CardHeader>
          <form onSubmit={handleAddAgent}>
            <CardContent className="space-y-4">
              {formError && (
                <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive font-medium">
                  ERR: {formError}
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-3">
                <div className="space-y-2">
                  <Label htmlFor="agentName">Agent Full Name</Label>
                  <Input 
                    id="agentName"
                    type="text" 
                    value={agentName} 
                    onChange={(e) => setAgentName(e.target.value)} 
                    placeholder="e.g. Amal Silva"
                    className="bg-card"
                    autoComplete="off"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="agentEmail">Agent Email Address</Label>
                  <Input 
                    id="agentEmail"
                    type="email" 
                    value={agentEmail} 
                    onChange={(e) => setAgentEmail(e.target.value)} 
                    placeholder="e.g. amal.silva@company.com"
                    className="bg-card"
                    autoComplete="off"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="contactNumber">Contact Number</Label>
                  <Input 
                    id="contactNumber"
                    type="text" 
                    value={contactNumber} 
                    onChange={(e) => setContactNumber(e.target.value)} 
                    placeholder="e.g. +94 77 111 2222"
                    className="bg-card"
                    autoComplete="off"
                    required
                  />
                </div>
              </div>
            </CardContent>
            
            <CardFooter className="flex justify-end border-t border-border pt-4 bg-muted/20">
              <Button type="submit" disabled={submitting} className="cursor-pointer">
                {submitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Committing...
                  </>
                ) : (
                  'Commit Record'
                )}
              </Button>
            </CardFooter>
          </form>
        </Card>
      )}

      {/* Filter / Search Bar */}
      <div className="relative">
        <Search className="absolute left-3 top-3.5 h-4 w-4 text-muted-foreground" />
        <Input 
          type="text" 
          value={search} 
          onChange={(e) => setSearch(e.target.value)} 
          placeholder="Search by agent name, email or contact..." 
          className="pl-9"
        />
      </div>

      {/* Directory Table */}
      <Card className="border border-border shadow-sm">
        <CardHeader className="border-b border-border pb-4">
          <CardTitle className="text-sm font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
            <UserCheck className="h-4 w-4" />
            Active Sales Agent Registry
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <div className="flex h-32 items-center justify-center">
              <Loader2 className="h-6 w-6 animate-spin text-primary" />
              <span className="ml-2 text-sm text-muted-foreground">Scanning registry...</span>
            </div>
          ) : filteredAgents.length === 0 ? (
            <div className="text-sm text-muted-foreground italic p-6 text-center">
              No matching agent records found.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Agent Name</TableHead>
                    <TableHead>Email Address</TableHead>
                    <TableHead>Contact Number</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredAgents.map((agent) => (
                    <TableRow key={agent.id} className="hover:bg-muted/50 transition-colors">
                      <TableCell className="font-bold text-foreground">{agent.name}</TableCell>
                      <TableCell className="font-medium">{agent.email}</TableCell>
                      <TableCell className="font-mono text-xs">{agent.contact_number}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
