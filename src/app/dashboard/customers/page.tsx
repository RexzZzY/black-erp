'use client';

import React, { useEffect, useState } from 'react';
import { getCustomers, createCustomer, CustomerData } from '@/services/customerService';
import { useAuth } from '@/context/AuthContext';
import { useProject } from '@/context/ProjectContext';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Loader2, Plus, X, Search, Users } from 'lucide-react';

export default function CustomersPage() {
  const { user } = useAuth();
  const { activeProject } = useProject();
  const [customers, setCustomers] = useState<CustomerData[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  
  // Form state
  const [showForm, setShowForm] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [contactNumber, setContactNumber] = useState('');
  const [address, setAddress] = useState('');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchCustomersList = async () => {
    if (!activeProject || !activeProject.id) return;
    setLoading(true);
    try {
      const list = await getCustomers(activeProject.id);
      setCustomers(list);
    } catch (err) {
      console.error('Error fetching customers:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomersList();
  }, [activeProject]);

  const handleAddCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    
    if (!activeProject || !activeProject.id) {
      setFormError('No active workspace selected.');
      return;
    }

    setSubmitting(true);

    if (!customerName || !ownerName || !contactNumber || !address) {
      setFormError('All fields are required.');
      setSubmitting(false);
      return;
    }

    try {
      await createCustomer({
        project_id: activeProject.id,
        name: customerName.toUpperCase(),
        owner_name: ownerName,
        contact_number: contactNumber,
        address: address
      });

      // Clear Form & Close
      setCustomerName('');
      setOwnerName('');
      setContactNumber('');
      setAddress('');
      setShowForm(false);
      
      // Refresh list
      await fetchCustomersList();
    } catch (err: any) {
      console.error(err);
      setFormError(err.message || 'Failed to save customer record.');
    } finally {
      setSubmitting(false);
    }
  };

  const filteredCustomers = customers.filter(cust => 
    cust.name.toLowerCase().includes(search.toLowerCase()) ||
    cust.owner_name.toLowerCase().includes(search.toLowerCase()) ||
    cust.address.toLowerCase().includes(search.toLowerCase()) ||
    cust.contact_number.toLowerCase().includes(search.toLowerCase())
  );

  if (!activeProject) return null;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-border pb-5">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Customer Directory</h1>
          <p className="text-muted-foreground text-sm">Register and manage client stores and buyers for {activeProject.name}</p>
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
              Register Customer
            </>
          )}
        </Button>
      </div>

      {/* Register Customer Form Drawer */}
      {showForm && (
        <Card className="border border-primary/20 shadow-md bg-muted/10">
          <CardHeader>
            <CardTitle className="text-lg font-bold">Add New Customer</CardTitle>
            <CardDescription>Enter the customer store or buyer registration details</CardDescription>
          </CardHeader>
          <form onSubmit={handleAddCustomer}>
            <CardContent className="space-y-4">
              {formError && (
                <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive font-medium">
                  ERR: {formError}
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="customerName">Customer / Store Name</Label>
                  <Input 
                    id="customerName"
                    type="text" 
                    value={customerName} 
                    onChange={(e) => setCustomerName(e.target.value)} 
                    placeholder="e.g. NISRIN STORES"
                    className="bg-card"
                    autoComplete="off"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="ownerName">Owner / Contact Person</Label>
                  <Input 
                    id="ownerName"
                    type="text" 
                    value={ownerName} 
                    onChange={(e) => setOwnerName(e.target.value)} 
                    placeholder="e.g. M. Nisrin"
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
                    placeholder="e.g. +94 77 123 4567"
                    className="bg-card"
                    autoComplete="off"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="address">Full Address</Label>
                  <Input 
                    id="address"
                    type="text" 
                    value={address} 
                    onChange={(e) => setAddress(e.target.value)} 
                    placeholder="e.g. No. 45, Galle Road, Colombo 03"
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
          placeholder="Search by customer name, owner, address or contact..." 
          className="pl-9"
        />
      </div>

      {/* Directory Table */}
      <Card className="border border-border shadow-sm">
        <CardHeader className="border-b border-border pb-4">
          <CardTitle className="text-sm font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
            <Users className="h-4 w-4" />
            Active Customer Registry
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <div className="flex h-32 items-center justify-center">
              <Loader2 className="h-6 w-6 animate-spin text-primary" />
              <span className="ml-2 text-sm text-muted-foreground">Scanning registry...</span>
            </div>
          ) : filteredCustomers.length === 0 ? (
            <div className="text-sm text-muted-foreground italic p-6 text-center">
              No matching customer records found.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table className="min-w-[700px]">
                <TableHeader>
                  <TableRow>
                    <TableHead>Customer / Store Name</TableHead>
                    <TableHead>Owner / Contact</TableHead>
                    <TableHead>Contact Number</TableHead>
                    <TableHead>Address</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredCustomers.map((cust) => (
                    <TableRow key={cust.id} className="hover:bg-muted/50 transition-colors">
                      <TableCell className="font-bold text-foreground">{cust.name}</TableCell>
                      <TableCell className="font-medium">{cust.owner_name}</TableCell>
                      <TableCell className="font-mono text-xs">{cust.contact_number}</TableCell>
                      <TableCell className="text-muted-foreground">{cust.address}</TableCell>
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
