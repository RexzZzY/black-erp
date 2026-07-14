'use client';

import React, { useEffect, useState } from 'react';
import { getInvoices, updateInvoicePaidStatus, InvoiceData } from '@/services/invoiceService';
import { useProject } from '@/context/ProjectContext';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Loader2, Plus, Search, ChevronDown, ChevronUp } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function InvoicesPage() {
  const { activeProject } = useProject();
  const [invoices, setInvoices] = useState<InvoiceData[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'PAID' | 'UNPAID'>('ALL');
  const [loading, setLoading] = useState(true);
  const [expandedInvoiceId, setExpandedInvoiceId] = useState<string | null>(null);

  const fetchInvoicesList = async () => {
    if (!activeProject || !activeProject.id) return;
    setLoading(true);
    try {
      const list = await getInvoices(activeProject.id);
      setInvoices(list);
    } catch (err) {
      console.error('Error fetching invoices:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInvoicesList();
  }, [activeProject]);

  const handleTogglePaidStatus = async (id: string, currentStatus: 'PAID' | 'UNPAID') => {
    const nextStatus = currentStatus === 'PAID' ? 'UNPAID' : 'PAID';
    try {
      await updateInvoicePaidStatus(id, nextStatus === 'PAID');
      setInvoices(prev => prev.map(inv => inv.id === id ? { ...inv, paid_status: nextStatus } : inv));
    } catch (err) {
      console.error('Error updating paid status:', err);
    }
  };

  const filteredInvoices = invoices.filter(inv => {
    const customerNameSafe = inv.customer_name || '';
    const agentNameSafe = inv.agent_name || '';
    const matchesSearch = inv.invoice_no.toLowerCase().includes(search.toLowerCase()) ||
                          customerNameSafe.toLowerCase().includes(search.toLowerCase()) ||
                          agentNameSafe.toLowerCase().includes(search.toLowerCase());
    
    const matchesStatus = statusFilter === 'ALL' || inv.paid_status === statusFilter;
    
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-border pb-5">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Sales Ledger</h1>
          <p className="text-muted-foreground text-sm">Manage and track customer invoices, sales agents, and commissions</p>
        </div>
        <Link 
          href="/dashboard/invoices/new" 
          className={cn(buttonVariants({ variant: "default" }), "cursor-pointer")}
        >
          <Plus className="mr-2 h-4 w-4" />
          New Invoice
        </Link>
      </div>

      {/* Filter and Search controls */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input 
            type="text" 
            value={search} 
            onChange={(e) => setSearch(e.target.value)} 
            placeholder="Search by invoice no, customer or agent..." 
            className="pl-9"
          />
        </div>

        <Select
          value={statusFilter}
          onValueChange={(val) => setStatusFilter(val as any)}
        >
          <SelectTrigger className="w-full sm:w-[180px]">
            <SelectValue placeholder="Status: All" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">Status: All</SelectItem>
            <SelectItem value="PAID">Status: Paid</SelectItem>
            <SelectItem value="UNPAID">Status: Unpaid</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Invoices List Table */}
      <Card className="border border-border shadow-sm">
        <CardContent className="p-0">
          {loading ? (
            <div className="flex h-32 items-center justify-center">
              <Loader2 className="h-6 w-6 animate-spin text-primary" />
              <span className="ml-2 text-sm text-muted-foreground">Loading sales logs...</span>
            </div>
          ) : filteredInvoices.length === 0 ? (
            <div className="text-sm text-muted-foreground italic p-6 text-center">
              No invoice records found.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table className="min-w-[800px]">
                <TableHeader>
                  <TableRow>
                    <TableHead>Inv No</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead>Sales Agent</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead className="text-right">Commission (5%)</TableHead>
                    <TableHead className="text-right">Total Bill</TableHead>
                    <TableHead className="text-center">Status</TableHead>
                    <TableHead className="w-[100px]"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredInvoices.map((inv) => {
                    const isExpanded = expandedInvoiceId === inv.id;
                    return (
                      <React.Fragment key={inv.id}>
                        <TableRow className="hover:bg-muted/50 transition-colors">
                          <TableCell className="font-mono font-semibold text-primary">{inv.invoice_no}</TableCell>
                          <TableCell className="font-medium">{inv.customer_name || 'N/A'}</TableCell>
                          <TableCell className="text-muted-foreground">{inv.agent_name || 'N/A'}</TableCell>
                          <TableCell>
                            {inv.timestamp?.seconds 
                              ? new Date(inv.timestamp.seconds * 1000).toLocaleDateString()
                              : new Date().toLocaleDateString()}
                          </TableCell>
                          <TableCell className="text-right font-mono text-amber-600 dark:text-amber-400">
                            Rs. {inv.commission_total.toFixed(2)}
                          </TableCell>
                          <TableCell className="text-right font-mono font-semibold">
                            Rs. {inv.total_amount.toFixed(2)}
                          </TableCell>
                          <TableCell className="text-center">
                            <Badge 
                              variant={inv.paid_status === 'PAID' ? 'default' : 'destructive'}
                              onClick={() => handleTogglePaidStatus(inv.id!, inv.paid_status)}
                              className="font-semibold uppercase text-[10px] tracking-wider cursor-pointer hover:opacity-80 transition-opacity"
                              title="Click to toggle status"
                            >
                              {inv.paid_status}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setExpandedInvoiceId(isExpanded ? null : inv.id!)}
                              className="cursor-pointer"
                            >
                              {isExpanded ? (
                                <ChevronUp className="h-4 w-4" />
                              ) : (
                                <ChevronDown className="h-4 w-4" />
                              )}
                            </Button>
                          </TableCell>
                        </TableRow>
                        
                        {/* Expanded details row */}
                        {isExpanded && (
                          <TableRow className="bg-muted/20">
                            <TableCell colSpan={8} className="p-6">
                              <div className="space-y-4">
                                <h4 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                                  Line Items Breakdown
                                </h4>
                                <div className="border border-border rounded-md bg-card overflow-x-auto">
                                  <Table className="min-w-[600px]">
                                    <TableHeader className="bg-muted/50">
                                      <TableRow>
                                        <TableHead className="font-mono text-xs">SKU ID</TableHead>
                                        <TableHead className="text-xs">Product</TableHead>
                                        <TableHead className="text-center text-xs">Weight</TableHead>
                                        <TableHead className="text-center text-xs">Qty</TableHead>
                                        <TableHead className="text-right text-xs">Unit Price</TableHead>
                                        <TableHead className="text-right text-xs">Line Total</TableHead>
                                      </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                      {inv.line_items.map((item, idx) => (
                                        <TableRow key={idx} className="hover:bg-transparent">
                                          <TableCell className="font-mono text-xs text-muted-foreground">{item.sku_id}</TableCell>
                                          <TableCell className="text-xs font-medium">{item.product_name}</TableCell>
                                          <TableCell className="text-center text-xs">{item.weight_category}</TableCell>
                                          <TableCell className="text-center font-mono text-xs">{item.qty}</TableCell>
                                          <TableCell className="text-right font-mono text-xs">Rs. {item.unit_price.toFixed(2)}</TableCell>
                                          <TableCell className="text-right font-mono text-xs font-semibold">Rs. {(item.qty * item.unit_price).toFixed(2)}</TableCell>
                                        </TableRow>
                                      ))}
                                    </TableBody>
                                  </Table>
                                </div>
                              </div>
                            </TableCell>
                          </TableRow>
                        )}
                      </React.Fragment>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
