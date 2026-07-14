'use client';

import React, { useEffect, useState } from 'react';
import { getInvoices, InvoiceData } from '@/services/invoiceService';
import { getStockLevels, StockLevel } from '@/services/stockService';
import { getAgents, AgentData } from '@/services/agentService';
import { useProject } from '@/context/ProjectContext';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { buttonVariants } from '@/components/ui/button';
import { Loader2, Plus, ArrowUpRight, TrendingUp, AlertCircle, Award, Package, UserCheck } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function DashboardPage() {
  const { activeProject } = useProject();
  const [invoices, setInvoices] = useState<InvoiceData[]>([]);
  const [stockLevels, setStockLevels] = useState<StockLevel[]>([]);
  const [agents, setAgents] = useState<AgentData[]>([]);
  const [selectedAgentId, setSelectedAgentId] = useState('ALL');
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    if (!activeProject || !activeProject.id) return;
    setLoading(true);
    try {
      const [invoiceList, stockList, agentList] = await Promise.all([
        getInvoices(activeProject.id),
        getStockLevels(activeProject.id),
        getAgents(activeProject.id)
      ]);
      setInvoices(invoiceList);
      setStockLevels(stockList);
      setAgents(agentList);
    } catch (err) {
      console.error('Error fetching dashboard statistics:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [activeProject]);

  if (!activeProject) return null;

  if (loading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <div className="flex flex-col items-center gap-2">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <span className="text-sm text-muted-foreground">Fetching system data...</span>
        </div>
      </div>
    );
  }

  // Filter invoices & stock based on agent selection
  const filteredInvoices = selectedAgentId === 'ALL' 
    ? invoices 
    : invoices.filter(inv => inv.agent_id === selectedAgentId);

  const filteredStock = selectedAgentId === 'ALL'
    ? stockLevels
    : stockLevels.filter(lvl => lvl.agent_id === selectedAgentId);

  // Aggregate stats
  const totalSales = filteredInvoices.reduce((acc, inv) => acc + inv.total_amount, 0);
  const unpaidSales = filteredInvoices.filter(inv => inv.paid_status === 'UNPAID')
                                      .reduce((acc, inv) => acc + inv.total_amount, 0);
  const totalCommissions = filteredInvoices.reduce((acc, inv) => acc + inv.commission_total, 0);
  
  // Calculate stock holding valuation
  const totalStockValuation = filteredStock.reduce((acc, item) => {
    const unitPrice = item.average_selling_price || 500;
    return acc + (item.current_stock * unitPrice);
  }, 0);

  const stats = [
    { 
      label: 'Total Sales', 
      value: `Rs. ${totalSales.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, 
      icon: TrendingUp,
      className: 'text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-950 bg-emerald-50/50 dark:bg-emerald-950/20'
    },
    { 
      label: 'Unpaid Invoices', 
      value: `Rs. ${unpaidSales.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, 
      icon: AlertCircle,
      className: 'text-destructive border-destructive/20 bg-destructive/5'
    },
    { 
      label: 'Agent Commissions', 
      value: `Rs. ${totalCommissions.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, 
      icon: Award,
      className: 'text-amber-600 dark:text-amber-400 border-amber-200 dark:border-amber-950 bg-amber-50/50 dark:bg-amber-950/20'
    },
    { 
      label: 'Stock Holding Value', 
      value: `Rs. ${totalStockValuation.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, 
      icon: Package,
      className: 'text-blue-600 dark:text-blue-400 border-blue-200 dark:border-blue-950 bg-blue-50/50 dark:bg-blue-950/20'
    }
  ];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-border pb-5">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Control Center</h1>
          <p className="text-muted-foreground text-sm">ERP Overview & Diagnostics for {activeProject.name}</p>
        </div>
        
        {/* Agent Selector Filter */}
        <div className="flex items-center gap-2 bg-card border border-border p-1.5 rounded-lg w-full sm:w-[260px]">
          <UserCheck className="h-4 w-4 text-muted-foreground ml-2 shrink-0" />
          <Select value={selectedAgentId} onValueChange={(val) => val && setSelectedAgentId(val)}>
            <SelectTrigger className="border-0 focus:ring-0 focus:ring-offset-0 h-8 bg-transparent w-full">
              <SelectValue placeholder="All Sales Agents">
                {selectedAgentId === 'ALL'
                  ? 'All Sales Agents'
                  : agents.find(a => a.id === selectedAgentId)?.name}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Sales Agents</SelectItem>
              {agents.map(agent => (
                <SelectItem key={agent.id} value={agent.id!}>{agent.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Grid Stats */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat, idx) => {
          const Icon = stat.icon;
          return (
            <Card key={idx} className={`shadow-sm border ${stat.className}`}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  {stat.label}
                </CardTitle>
                <Icon className="h-4 w-4 opacity-75" />
              </CardHeader>
              <CardContent>
                <div className="text-lg font-bold tracking-tight font-mono">{stat.value}</div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Quick Action Commands */}
      <Card className="border border-border shadow-sm">
        <CardHeader>
          <CardTitle className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
            Quick Actions
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-4">
          <Link 
            href="/dashboard/invoices/new" 
            className={cn(buttonVariants({ variant: "default" }), "cursor-pointer")}
          >
            <Plus className="mr-2 h-4 w-4" />
            Create New Invoice
          </Link>
          <Link 
            href="/dashboard/stock" 
            className={cn(buttonVariants({ variant: "outline" }), "cursor-pointer")}
          >
            Adjust/Replenish Stock
          </Link>
          <Link 
            href="/dashboard/customers" 
            className={cn(buttonVariants({ variant: "secondary" }), "cursor-pointer")}
          >
            Register Customer
          </Link>
          <Link 
            href="/dashboard/agents" 
            className={cn(buttonVariants({ variant: "outline" }), "cursor-pointer border-dashed border-primary/45")}
          >
            Register Sales Agent
          </Link>
        </CardContent>
      </Card>

      {/* Recent Invoices Log */}
      <Card className="border border-border shadow-sm">
        <CardHeader className="flex flex-row items-center justify-between border-b border-border pb-4">
          <CardTitle className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
            Recent Transaction Ledger
          </CardTitle>
          <Link 
            href="/dashboard/invoices" 
            className={cn(buttonVariants({ variant: "link", size: "sm" }), "cursor-pointer flex items-center gap-1")}
          >
            View All Invoices
            <ArrowUpRight className="h-3 w-3" />
          </Link>
        </CardHeader>
        <CardContent className="pt-6">
          {filteredInvoices.length === 0 ? (
            <div className="text-sm text-muted-foreground italic py-4">
              No sales logged for the selected agent. Initiate a transaction above.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Inv No</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead>Sales Agent</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead className="text-right">Total Bill</TableHead>
                    <TableHead className="text-center">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredInvoices.slice(0, 5).map((inv, idx) => (
                    <TableRow key={idx}>
                      <TableCell className="font-mono font-semibold text-primary">{inv.invoice_no}</TableCell>
                      <TableCell>{inv.customer_name || 'N/A'}</TableCell>
                      <TableCell className="text-muted-foreground">{inv.agent_name || 'N/A'}</TableCell>
                      <TableCell>
                        {inv.timestamp?.seconds 
                          ? new Date(inv.timestamp.seconds * 1000).toLocaleDateString()
                          : new Date().toLocaleDateString()}
                      </TableCell>
                      <TableCell className="text-right font-mono">
                        Rs. {inv.total_amount.toFixed(2)}
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge 
                          variant={inv.paid_status === 'PAID' ? 'default' : 'destructive'}
                          className="font-semibold uppercase text-[10px] tracking-wider"
                        >
                          {inv.paid_status}
                        </Badge>
                      </TableCell>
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
