'use client';

import React, { useEffect, useState } from 'react';
import { getDealers, createDealer, DealerData } from '@/services/dealerService';
import { useAuth } from '@/context/AuthContext';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Loader2, Plus, X, Search, Store } from 'lucide-react';

export default function DealersPage() {
  const { user } = useAuth();
  const [dealers, setDealers] = useState<DealerData[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  
  // Form state
  const [showForm, setShowForm] = useState(false);
  const [storeName, setStoreName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [contactNumber, setContactNumber] = useState('');
  const [address, setAddress] = useState('');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchDealersList = async () => {
    setLoading(true);
    try {
      const list = await getDealers();
      setDealers(list);
    } catch (err) {
      console.error('Error fetching dealers:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDealersList();
  }, []);

  const handleAddDealer = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setSubmitting(true);

    if (!storeName || !ownerName || !contactNumber || !address) {
      setFormError('All fields are required.');
      setSubmitting(false);
      return;
    }

    try {
      const agentName = user?.displayName || user?.email?.split('@')[0] || 'Unknown Agent';
      
      await createDealer({
        name: storeName.toUpperCase(),
        owner_name: ownerName,
        contact_number: contactNumber,
        address: address,
        assigned_agent_uid: user?.uid || '',
        assigned_agent_name: agentName
      });

      // Clear Form & Close
      setStoreName('');
      setOwnerName('');
      setContactNumber('');
      setAddress('');
      setShowForm(false);
      
      // Refresh list
      await fetchDealersList();
    } catch (err: any) {
      console.error(err);
      setFormError(err.message || 'Failed to save store record.');
    } finally {
      setSubmitting(false);
    }
  };

  const filteredDealers = dealers.filter(dealer => 
    dealer.name.toLowerCase().includes(search.toLowerCase()) ||
    dealer.owner_name.toLowerCase().includes(search.toLowerCase()) ||
    dealer.address.toLowerCase().includes(search.toLowerCase()) ||
    dealer.assigned_agent_name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-border pb-5">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Dealer Directory</h1>
          <p className="text-muted-foreground text-sm">Register and manage partner stores</p>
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
              Register Store
            </>
          )}
        </Button>
      </div>

      {/* Register Store Form Drawer */}
      {showForm && (
        <Card className="border border-primary/20 shadow-md bg-muted/10">
          <CardHeader>
            <CardTitle className="text-lg font-bold">Add New Dealer Store</CardTitle>
            <CardDescription>Enter the partner store and owner registration details</CardDescription>
          </CardHeader>
          <form onSubmit={handleAddDealer}>
            <CardContent className="space-y-4">
              {formError && (
                <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive font-medium">
                  ERR: {formError}
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="storeName">Store / Customer Name</Label>
                  <Input 
                    id="storeName"
                    type="text" 
                    value={storeName} 
                    onChange={(e) => setStoreName(e.target.value)} 
                    placeholder="e.g. NISRIN STORES"
                    className="bg-card"
                    autoComplete="off"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="ownerName">Owner Name</Label>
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
        <Search className="absolute left-3 top-3.5 h-4 w-4 text-muted-foreground" />
        <Input 
          type="text" 
          value={search} 
          onChange={(e) => setSearch(e.target.value)} 
          placeholder="Search by store name, owner, address or agent..." 
          className="pl-9"
        />
      </div>

      {/* Directory Table */}
      <Card className="border border-border shadow-sm">
        <CardHeader className="border-b border-border pb-4">
          <CardTitle className="text-sm font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
            <Store className="h-4 w-4" />
            Active Partner Registry
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <div className="flex h-32 items-center justify-center">
              <Loader2 className="h-6 w-6 animate-spin text-primary" />
              <span className="ml-2 text-sm text-muted-foreground">Scanning directory...</span>
            </div>
          ) : filteredDealers.length === 0 ? (
            <div className="text-sm text-muted-foreground italic p-6 text-center">
              No matching dealer records found.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Store Name</TableHead>
                    <TableHead>Owner</TableHead>
                    <TableHead>Contact</TableHead>
                    <TableHead>Address</TableHead>
                    <TableHead>Assigned Agent</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredDealers.map((dealer) => (
                    <TableRow key={dealer.id} className="hover:bg-muted/50 transition-colors">
                      <TableCell className="font-bold text-foreground">{dealer.name}</TableCell>
                      <TableCell className="font-medium">{dealer.owner_name}</TableCell>
                      <TableCell className="font-mono text-xs">{dealer.contact_number}</TableCell>
                      <TableCell className="text-muted-foreground">{dealer.address}</TableCell>
                      <TableCell className="text-amber-600 dark:text-amber-400 font-semibold">{dealer.assigned_agent_name}</TableCell>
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
