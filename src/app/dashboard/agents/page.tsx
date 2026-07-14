'use client';

import React, { useEffect, useState } from 'react';
import { getAgents, createAgent, AgentData } from '@/services/agentService';
import { getCommissions, payCommission, payAllPendingCommissionsForAgent, CommissionData } from '@/services/commissionService';
import { useAuth } from '@/context/AuthContext';
import { useProject } from '@/context/ProjectContext';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Loader2, Plus, X, Search, UserCheck } from 'lucide-react';

export default function AgentsPage() {
  const { user } = useAuth();
  const { activeProject } = useProject();
  const [agents, setAgents] = useState<AgentData[]>([]);
  const [commissions, setCommissions] = useState<CommissionData[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  
  // Form state
  const [showForm, setShowForm] = useState(false);
  const [agentName, setAgentName] = useState('');
  const [agentEmail, setAgentEmail] = useState('');
  const [contactNumber, setContactNumber] = useState('');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Dialog State
  const [selectedAgent, setSelectedAgent] = useState<AgentData | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [payoutSubmitting, setPayoutSubmitting] = useState(false);

  const fetchAgentsList = async () => {
    if (!activeProject || !activeProject.id) return;
    setLoading(true);
    try {
      const [list, commList] = await Promise.all([
        getAgents(activeProject.id),
        getCommissions(activeProject.id)
      ]);
      setAgents(list);
      setCommissions(commList);
    } catch (err) {
      console.error('Error fetching agents:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAgentsList();
  }, [activeProject]);

  const handleOpenAgentDetails = (agent: AgentData) => {
    setSelectedAgent(agent);
    setIsModalOpen(true);
  };

  const handlePaySingle = async (commId: string) => {
    setPayoutSubmitting(true);
    try {
      await payCommission(commId);
      // Refresh list
      await fetchAgentsList();
    } catch (err) {
      console.error('Error paying commission:', err);
      alert('Failed to pay commission.');
    } finally {
      setPayoutSubmitting(false);
    }
  };

  const handlePayAllPending = async () => {
    if (!selectedAgent || !selectedAgent.id || !activeProject || !activeProject.id) return;
    if (!confirm(`Are you sure you want to mark all pending commissions for ${selectedAgent.name} as Paid?`)) return;
    setPayoutSubmitting(true);
    try {
      await payAllPendingCommissionsForAgent(activeProject.id, selectedAgent.id);
      // Refresh list
      await fetchAgentsList();
    } catch (err) {
      console.error('Error paying all commissions:', err);
      alert('Failed to pay all commissions.');
    } finally {
      setPayoutSubmitting(false);
    }
  };

  const getAgentUnpaidCommission = (agentId: string) => {
    return commissions
      .filter(c => c.agent_id === agentId && c.status === 'PAYABLE')
      .reduce((acc, c) => acc + c.amount, 0);
  };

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
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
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
              <Table className="min-w-[700px]">
                <TableHeader>
                  <TableRow>
                    <TableHead>Agent Name</TableHead>
                    <TableHead>Email Address</TableHead>
                    <TableHead>Contact Number</TableHead>
                    <TableHead className="text-right">Unpaid Commission</TableHead>
                    <TableHead className="w-[120px] text-center">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredAgents.map((agent) => (
                    <TableRow 
                      key={agent.id} 
                      className="hover:bg-muted/50 transition-colors cursor-pointer"
                      onClick={() => handleOpenAgentDetails(agent)}
                    >
                      <TableCell className="font-bold text-foreground">{agent.name}</TableCell>
                      <TableCell className="font-medium">{agent.email}</TableCell>
                      <TableCell className="font-mono text-xs">{agent.contact_number}</TableCell>
                      <TableCell className="text-right font-mono font-bold text-amber-600 dark:text-amber-400">
                        Rs. {getAgentUnpaidCommission(agent.id!).toFixed(2)}
                      </TableCell>
                      <TableCell className="text-center" onClick={(e) => e.stopPropagation()}>
                        <Button 
                          variant="outline" 
                          size="sm" 
                          onClick={() => handleOpenAgentDetails(agent)}
                          className="h-8 cursor-pointer"
                        >
                          Details
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Agent Details & Commission Manager Dialog */}
      {selectedAgent && (
        <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
          <DialogContent className="sm:max-w-lg">
            <DialogHeader>
              <DialogTitle className="text-lg font-bold">{selectedAgent.name}</DialogTitle>
              <DialogDescription>
                Track and payout commissions earned by this sales agent.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 my-3">
              {/* Agent contact info summary */}
              <div className="grid grid-cols-2 gap-2 text-xs border border-border p-3 rounded-md bg-muted/30">
                <div>
                  <span className="text-muted-foreground block">Email Address:</span>
                  <span className="font-medium">{selectedAgent.email}</span>
                </div>
                <div>
                  <span className="text-muted-foreground block">Contact Number:</span>
                  <span className="font-medium">{selectedAgent.contact_number}</span>
                </div>
              </div>

              {/* Commission Stats */}
              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="border border-border rounded-lg p-2.5 bg-muted/10">
                  <span className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground block">Total Earned</span>
                  <span className="text-sm font-bold font-mono">
                    Rs. {commissions
                      .filter(c => c.agent_id === selectedAgent.id)
                      .reduce((acc, c) => acc + c.amount, 0)
                      .toFixed(2)}
                  </span>
                </div>
                <div className="border border-amber-500/20 rounded-lg p-2.5 bg-amber-500/5">
                  <span className="text-[10px] uppercase font-bold tracking-wider text-amber-600 dark:text-amber-400 block">Total Unpaid</span>
                  <span className="text-sm font-bold font-mono text-amber-600 dark:text-amber-400">
                    Rs. {commissions
                      .filter(c => c.agent_id === selectedAgent.id && c.status === 'PAYABLE')
                      .reduce((acc, c) => acc + c.amount, 0)
                      .toFixed(2)}
                  </span>
                </div>
                <div className="border border-emerald-500/20 rounded-lg p-2.5 bg-emerald-500/5">
                  <span className="text-[10px] uppercase font-bold tracking-wider text-emerald-600 dark:text-emerald-400 block">Total Paid</span>
                  <span className="text-sm font-bold font-mono text-emerald-600 dark:text-emerald-400">
                    Rs. {commissions
                      .filter(c => c.agent_id === selectedAgent.id && c.status === 'PAID')
                      .reduce((acc, c) => acc + c.amount, 0)
                      .toFixed(2)}
                  </span>
                </div>
              </div>

              {/* Payout Button */}
              {commissions.filter(c => c.agent_id === selectedAgent.id && c.status === 'PAYABLE').length > 0 && (
                <div className="flex justify-end">
                  <Button 
                    onClick={handlePayAllPending} 
                    disabled={payoutSubmitting}
                    className="bg-amber-600 hover:bg-amber-700 text-white cursor-pointer w-full"
                  >
                    {payoutSubmitting ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Processing Payout...
                      </>
                    ) : (
                      'Mark All Pending as Paid'
                    )}
                  </Button>
                </div>
              )}

              {/* Commission Logs */}
              <div className="border border-border rounded-md overflow-hidden bg-card">
                <div className="max-h-[220px] overflow-auto">
                  <Table className="min-w-[400px]">
                    <TableHeader className="bg-muted/50 sticky top-0 z-10">
                      <TableRow>
                        <TableHead>Invoice</TableHead>
                        <TableHead className="text-right">Amount</TableHead>
                        <TableHead className="text-center">Status</TableHead>
                        <TableHead className="w-[70px]"></TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {commissions.filter(c => c.agent_id === selectedAgent.id).length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={4} className="text-center text-xs text-muted-foreground italic py-6">
                            No commissions recorded for this agent.
                          </TableCell>
                        </TableRow>
                      ) : (
                        commissions
                          .filter(c => c.agent_id === selectedAgent.id)
                          .map((comm) => (
                            <TableRow key={comm.id} className="hover:bg-muted/30">
                              <TableCell className="py-2 text-xs">
                                <span className="font-semibold block text-primary">{comm.invoice_no}</span>
                                <span className="text-[10px] text-muted-foreground">
                                  {comm.created_at?.seconds 
                                    ? new Date(comm.created_at.seconds * 1000).toLocaleDateString()
                                    : 'Recent'}
                                </span>
                              </TableCell>
                              <TableCell className="text-right font-mono font-semibold py-2 text-xs">
                                Rs. {comm.amount.toFixed(2)}
                              </TableCell>
                              <TableCell className="text-center py-2">
                                <span className={`inline-flex items-center rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${
                                  comm.status === 'PAID'
                                    ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                                    : 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                                }`}>
                                  {comm.status}
                                </span>
                              </TableCell>
                              <TableCell className="text-center py-2">
                                {comm.status === 'PAYABLE' && (
                                  <Button 
                                    variant="outline" 
                                    onClick={() => handlePaySingle(comm.id!)}
                                    disabled={payoutSubmitting}
                                    className="h-6 text-[10px] px-2 cursor-pointer hover:bg-emerald-50 hover:text-emerald-600 hover:border-emerald-200"
                                  >
                                    Pay
                                  </Button>
                                )}
                              </TableCell>
                            </TableRow>
                          ))
                      )}
                    </TableBody>
                  </Table>
                </div>
              </div>
            </div>

            <DialogFooter showCloseButton />
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
