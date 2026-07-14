'use client';

import React, { useEffect, useState } from 'react';
import { 
  getStockMatrix, 
  recordInventoryTransaction, 
  transferStock,
  StockLevel,
  MovementType
} from '@/services/stockService';
import { getProducts, getSkus, ProductData, SkuData } from '@/services/productService';
import { getAgents, AgentData } from '@/services/agentService';
import { useAuth } from '@/context/AuthContext';
import { useProject } from '@/context/ProjectContext';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Loader2, Plus, X, Package, DollarSign, Database, History, UserCheck, ArrowRightLeft } from 'lucide-react';
import Link from 'next/link';

interface FlatTransaction {
  id: string;
  project_id: string;
  agent_id: string;
  agent_name: string;
  timestamp: any;
  sku_id: string;
  product_name: string;
  weight_category: string;
  movement_type: string;
  quantity: number;
  reference_id?: string;
  notes?: string;
  recorded_by: string;
}

export default function StockPage() {
  const { user } = useAuth();
  const { activeProject } = useProject();
  
  const [agents, setAgents] = useState<AgentData[]>([]);
  const [selectedAgentId, setSelectedAgentId] = useState('');
  
  const [products, setProducts] = useState<ProductData[]>([]);
  const [skus, setSkus] = useState<SkuData[]>([]);
  
  const [matrix, setMatrix] = useState<Record<string, Record<string, StockLevel>>>({});
  const [weightCategories, setWeightCategories] = useState<string[]>([]);
  const [recentTransactions, setRecentTransactions] = useState<FlatTransaction[]>([]);
  const [loading, setLoading] = useState(true);

  // Form states - Stock Movement
  const [showLogForm, setShowLogForm] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState('');
  const [selectedWeight, setSelectedWeight] = useState('');
  const [movementType, setMovementType] = useState<Exclude<MovementType, 'Outbound' | 'Transfer'>>('Inbound');
  const [quantity, setQuantity] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  // Form states - Stock Transfer
  const [showTransferForm, setShowTransferForm] = useState(false);
  const [transferDestAgentId, setTransferDestAgentId] = useState('');
  const [transferProduct, setTransferProduct] = useState('');
  const [transferWeight, setTransferWeight] = useState('');
  const [transferQty, setTransferQty] = useState('');
  const [transferNotes, setTransferNotes] = useState('');
  const [transferSubmitting, setTransferSubmitting] = useState(false);
  const [transferError, setTransferError] = useState('');

  // Fetch initial project data (agents, products, SKUs)
  useEffect(() => {
    const initPage = async () => {
      if (!activeProject || !activeProject.id) return;
      setLoading(true);
      try {
        const [agentList, prodList, skuList] = await Promise.all([
          getAgents(activeProject.id),
          getProducts(activeProject.id),
          getSkus(activeProject.id)
        ]);
        
        setAgents(agentList);
        setProducts(prodList);
        setSkus(skuList);
        
        if (agentList.length > 0) {
          setSelectedAgentId(agentList[0].id!);
        } else {
          setSelectedAgentId('');
        }
        
        if (prodList.length > 0) {
          setSelectedProduct(prodList[0].name);
          setTransferProduct(prodList[0].name);
        }
      } catch (err) {
        console.error('Error loading initial stock configurations:', err);
      } finally {
        setLoading(false);
      }
    };
    
    initPage();
  }, [activeProject]);

  // Load stock matrix & transactions when selected agent changes
  const fetchStockData = async () => {
    if (!activeProject || !activeProject.id || !selectedAgentId) return;
    setLoading(true);
    try {
      const res = await getStockMatrix(activeProject.id, selectedAgentId);
      setMatrix(res.matrix);
      setWeightCategories(res.weightCategories);

      // Fetch recent transactions for this agent and project
      const txRef = collection(db, 'inventory_transactions');
      const q = query(
        txRef, 
        where('project_id', '==', activeProject.id),
        where('agent_id', '==', selectedAgentId)
      );
      const txSnap = await getDocs(q);
      const list: FlatTransaction[] = [];
      txSnap.forEach(doc => {
        list.push({ id: doc.id, ...doc.data() } as FlatTransaction);
      });
      
      // Sort in memory by timestamp descending
      const sortedList = list.sort((a, b) => {
        const timeA = a.timestamp?.seconds || 0;
        const timeB = b.timestamp?.seconds || 0;
        return timeB - timeA;
      });
      
      setRecentTransactions(sortedList.slice(0, 15));
    } catch (err) {
      console.error('Error fetching stock matrix & transactions:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStockData();
  }, [selectedAgentId]);

  // Filter weights when product changes in the movement form
  const availableWeights = skus
    .filter(s => s.product_name === selectedProduct)
    .map(s => s.weight_category);
    
  useEffect(() => {
    if (availableWeights.length > 0) {
      setSelectedWeight(availableWeights[0]);
    } else {
      setSelectedWeight('');
    }
  }, [selectedProduct, skus]);

  // Filter weights when product changes in the transfer form
  const transferAvailableWeights = skus
    .filter(s => s.product_name === transferProduct)
    .map(s => s.weight_category);

  useEffect(() => {
    if (transferAvailableWeights.length > 0) {
      setTransferWeight(transferAvailableWeights[0]);
    } else {
      setTransferWeight('');
    }
  }, [transferProduct, skus]);

  const handleLogTransaction = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    
    if (!activeProject || !activeProject.id || !selectedAgentId) {
      setFormError('Workspace and Sales Agent selection are required.');
      return;
    }

    const qtyNum = parseInt(quantity);
    if (!quantity || isNaN(qtyNum) || qtyNum <= 0) {
      setFormError('Quantity must be a positive integer.');
      return;
    }

    const activeAgent = agents.find(a => a.id === selectedAgentId);
    if (!activeAgent) {
      setFormError('Active agent not found.');
      return;
    }

    // Find the SKU ID
    const skuInfo = skus.find(s => s.product_name === selectedProduct && s.weight_category === selectedWeight);
    if (!skuInfo) {
      setFormError('SKU ID could not be found for the selected combination.');
      return;
    }

    setSubmitting(true);
    try {
      let finalQuantity = qtyNum;
      if (movementType === 'Damage') {
        finalQuantity = -Math.abs(qtyNum);
      }

      await recordInventoryTransaction({
        project_id: activeProject.id,
        agent_id: selectedAgentId,
        agent_name: activeAgent.name,
        sku_id: skuInfo.sku_id,
        product_name: selectedProduct,
        weight_category: selectedWeight,
        movement_type: movementType,
        quantity: finalQuantity,
        notes: notes || `${movementType} entry for ${skuInfo.sku_id}`,
        recorded_by: user?.email || 'System'
      });

      setQuantity('');
      setNotes('');
      setShowLogForm(false);
      await fetchStockData();
    } catch (err: any) {
      console.error(err);
      setFormError(err.message || 'Failed to submit transaction.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleTransferStock = async (e: React.FormEvent) => {
    e.preventDefault();
    setTransferError('');

    if (!activeProject || !activeProject.id || !selectedAgentId || !transferDestAgentId) {
      setTransferError('Source agent, destination agent, and product selection are required.');
      return;
    }

    if (selectedAgentId === transferDestAgentId) {
      setTransferError('Source and Destination agents must be different.');
      return;
    }

    const qtyNum = parseInt(transferQty);
    if (!transferQty || isNaN(qtyNum) || qtyNum <= 0) {
      setTransferError('Quantity must be a positive integer.');
      return;
    }

    // Verify source agent has enough stock
    const currentSrcStock = matrix[transferProduct]?.[transferWeight]?.current_stock || 0;
    if (qtyNum > currentSrcStock) {
      setTransferError(`Insufficient stock. Source agent only has ${currentSrcStock} units available.`);
      return;
    }

    const srcAgent = agents.find(a => a.id === selectedAgentId);
    const destAgent = agents.find(a => a.id === transferDestAgentId);
    
    if (!srcAgent || !destAgent) {
      setTransferError('Agent records could not be resolved.');
      return;
    }

    const skuInfo = skus.find(s => s.product_name === transferProduct && s.weight_category === transferWeight);
    if (!skuInfo) {
      setTransferError('SKU ID could not be found for this combination.');
      return;
    }

    setTransferSubmitting(true);
    try {
      await transferStock(
        activeProject.id,
        selectedAgentId,
        srcAgent.name,
        transferDestAgentId,
        destAgent.name,
        skuInfo.sku_id,
        transferProduct,
        transferWeight,
        qtyNum,
        transferNotes || `Stock Transfer from ${srcAgent.name} to ${destAgent.name}`,
        user?.email || 'System'
      );

      setTransferQty('');
      setTransferNotes('');
      setShowTransferForm(false);
      await fetchStockData();
    } catch (err: any) {
      console.error(err);
      setTransferError(err.message || 'Stock transfer failed.');
    } finally {
      setTransferSubmitting(false);
    }
  };

  if (!activeProject) return null;

  // Calculate totals
  let totalStockValuation = 0;
  let totalUnitsStock = 0;

  if (matrix) {
    Object.keys(matrix).forEach(prod => {
      Object.keys(matrix[prod]).forEach(w => {
        const item = matrix[prod][w];
        const price = item.average_selling_price || 500;
        totalStockValuation += item.current_stock * price;
        totalUnitsStock += item.current_stock;
      });
    });
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-border pb-5">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Stock Tracker</h1>
          <p className="text-muted-foreground text-sm">Track agent inventory levels, stock transfers, and supply logs for {activeProject.name}</p>
        </div>
        
        <div className="flex flex-wrap items-center gap-3">
          {/* Agent Selector dropdown */}
          {agents.length > 0 && (
            <div className="flex items-center gap-2 bg-card border border-border p-1.5 rounded-lg w-full sm:w-[220px]">
              <UserCheck className="h-4 w-4 text-muted-foreground ml-2 shrink-0" />
              <Select value={selectedAgentId} onValueChange={(val) => val && setSelectedAgentId(val)}>
                <SelectTrigger className="border-0 focus:ring-0 focus:ring-offset-0 h-8 bg-transparent w-full">
                  <SelectValue placeholder="Select Agent">
                    {selectedAgentId
                      ? agents.find((a) => a.id === selectedAgentId)?.name
                      : undefined}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {agents.map(agent => (
                    <SelectItem key={agent.id} value={agent.id!}>{agent.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
          
          {agents.length > 0 && (
            <div className="flex gap-2">
              <Button 
                onClick={() => {
                  setShowLogForm(!showLogForm);
                  setShowTransferForm(false);
                }}
                variant={showLogForm ? 'secondary' : 'default'}
                className="cursor-pointer"
              >
                {showLogForm ? (
                  <>
                    <X className="mr-2 h-4 w-4" />
                    Close
                  </>
                ) : (
                  <>
                    <Plus className="mr-2 h-4 w-4" />
                    Adjust Stock
                  </>
                )}
              </Button>

              <Button 
                onClick={() => {
                  setShowTransferForm(!showTransferForm);
                  setShowLogForm(false);
                }}
                variant={showTransferForm ? 'secondary' : 'outline'}
                className="cursor-pointer flex items-center gap-2 border-primary/30 hover:bg-primary/5"
              >
                {showTransferForm ? (
                  <>
                    <X className="h-4 w-4" />
                    Cancel Transfer
                  </>
                ) : (
                  <>
                    <ArrowRightLeft className="h-4 w-4" />
                    Transfer Stock
                  </>
                )}
              </Button>
            </div>
          )}
        </div>
      </div>

      {agents.length === 0 ? (
        <Card className="border border-border p-8 text-center space-y-4">
          <div className="mx-auto w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center text-primary">
            <UserCheck className="h-6 w-6" />
          </div>
          <div className="space-y-1">
            <CardTitle className="text-lg">No Sales Agents Registered</CardTitle>
            <CardDescription className="text-sm max-w-md mx-auto">
              You must register at least one Stock/Sales Agent in the directory before you can track inventory levels or log movements.
            </CardDescription>
          </div>
          <Link href="/dashboard/agents" className="inline-block">
            <Button className="cursor-pointer">
              Go to Sales Agent Directory
            </Button>
          </Link>
        </Card>
      ) : (
        <>
          {/* Widgets */}
          <div className="grid gap-4 md:grid-cols-2">
            <Card className="shadow-sm border border-border">
              <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
                <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Current Agent Stock
                </CardTitle>
                <Package className="h-4 w-4 text-primary animate-pulse" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold font-mono text-primary">{totalUnitsStock} Units</div>
              </CardContent>
            </Card>

            <Card className="shadow-sm border border-border">
              <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
                <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Estimated Stock Valuation
                </CardTitle>
                <DollarSign className="h-4 w-4 text-blue-600 dark:text-blue-400" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold font-mono text-blue-600 dark:text-blue-400">
                  Rs. {totalStockValuation.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Log Stock Movement Form Panel */}
          {showLogForm && (
            <Card className="border border-primary/20 shadow-md bg-muted/10">
              <CardHeader>
                <CardTitle className="text-lg font-bold">Log Stock Transaction (Adjust / Restock)</CardTitle>
                <CardDescription>Adjust, restock, or write off damaged items for the selected agent</CardDescription>
              </CardHeader>
              <form onSubmit={handleLogTransaction}>
                <CardContent className="space-y-4">
                  {formError && (
                    <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive font-medium">
                      ERR: {formError}
                    </div>
                  )}

                  <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-4">
                    <div className="space-y-2">
                      <Label>Product Name</Label>
                      {products.length === 0 ? (
                        <div className="text-xs text-muted-foreground italic py-2">No products found</div>
                      ) : (
                        <Select value={selectedProduct} onValueChange={(val) => val && setSelectedProduct(val)}>
                          <SelectTrigger className="bg-card">
                            <SelectValue placeholder="Select Product" />
                          </SelectTrigger>
                          <SelectContent>
                            {products.map(p => (
                              <SelectItem key={p.id} value={p.name}>{p.name}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label>Weight Category</Label>
                      {availableWeights.length === 0 ? (
                        <div className="text-xs text-muted-foreground italic py-2">No SKUs defined</div>
                      ) : (
                        <Select value={selectedWeight} onValueChange={(val) => val && setSelectedWeight(val)}>
                          <SelectTrigger className="bg-card">
                            <SelectValue placeholder="Select Weight" />
                          </SelectTrigger>
                          <SelectContent>
                            {availableWeights.map(w => (
                              <SelectItem key={w} value={w}>{w}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label>Transaction Type</Label>
                      <Select value={movementType} onValueChange={(val) => val && setMovementType(val as any)}>
                        <SelectTrigger className="bg-card">
                          <SelectValue placeholder="Select Type" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Inbound">Inbound (Restock)</SelectItem>
                          <SelectItem value="Damage">Damage (Write-off)</SelectItem>
                          <SelectItem value="Adjustment">Adjustment (Audit)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="quantity">Quantity</Label>
                      <Input
                        id="quantity"
                        type="number"
                        value={quantity}
                        onChange={(e) => setQuantity(e.target.value)}
                        placeholder="e.g. 50"
                        min="1"
                        className="bg-card"
                        required
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="notes">Reference Notes / Reason</Label>
                    <Input
                      id="notes"
                      type="text"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="e.g. Inbound supply batch #5, Transit damage check"
                      className="bg-card"
                      autoComplete="off"
                    />
                  </div>
                </CardContent>
                
                <CardFooter className="flex justify-end border-t border-border pt-4 bg-muted/20">
                  <Button type="submit" disabled={submitting || products.length === 0 || availableWeights.length === 0} className="cursor-pointer">
                    {submitting ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Recording...
                      </>
                    ) : (
                      'Log Entry'
                    )}
                  </Button>
                </CardFooter>
              </form>
            </Card>
          )}

          {/* Stock Transfer Form Panel */}
          {showTransferForm && (
            <Card className="border border-primary/25 shadow-md bg-muted/10">
              <CardHeader className="bg-primary/5 pb-4">
                <CardTitle className="text-lg font-bold flex items-center gap-2 text-primary">
                  <ArrowRightLeft className="h-5 w-5" />
                  Inter-Agent Stock Transfer
                </CardTitle>
                <CardDescription>Atomically move inventory from the currently selected agent to another sales agent</CardDescription>
              </CardHeader>
              <form onSubmit={handleTransferStock}>
                <CardContent className="space-y-4 pt-4">
                  {transferError && (
                    <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive font-medium">
                      ERR: {transferError}
                    </div>
                  )}

                  <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-5">
                    {/* Source Agent (ReadOnly Display) */}
                    <div className="space-y-2">
                      <Label>Source Agent (From)</Label>
                      <Input
                        type="text"
                        value={agents.find(a => a.id === selectedAgentId)?.name || ''}
                        className="bg-muted cursor-not-allowed font-medium"
                        disabled
                      />
                    </div>

                    {/* Destination Agent Selection */}
                    <div className="space-y-2">
                      <Label>Destination Agent (To)</Label>
                      <Select value={transferDestAgentId} onValueChange={(val) => val && setTransferDestAgentId(val)}>
                        <SelectTrigger className="bg-card">
                          <SelectValue placeholder="Select Destination">
                            {transferDestAgentId
                              ? agents.find((a) => a.id === transferDestAgentId)?.name
                              : undefined}
                          </SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          {agents
                            .filter(a => a.id !== selectedAgentId)
                            .map(a => (
                              <SelectItem key={a.id} value={a.id!}>{a.name}</SelectItem>
                            ))
                          }
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Product Selection */}
                    <div className="space-y-2">
                      <Label>Product</Label>
                      <Select value={transferProduct} onValueChange={(val) => val && setTransferProduct(val)}>
                        <SelectTrigger className="bg-card">
                          <SelectValue placeholder="Select Product" />
                        </SelectTrigger>
                        <SelectContent>
                          {products.map(p => (
                            <SelectItem key={p.id} value={p.name}>{p.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Weight Category */}
                    <div className="space-y-2">
                      <Label>Weight</Label>
                      <Select value={transferWeight} onValueChange={(val) => val && setTransferWeight(val)}>
                        <SelectTrigger className="bg-card">
                          <SelectValue placeholder="Select Weight" />
                        </SelectTrigger>
                        <SelectContent>
                          {transferAvailableWeights.map(w => (
                            <SelectItem key={w} value={w}>{w}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Transfer Qty */}
                    <div className="space-y-2">
                      <Label htmlFor="transferQty">Transfer Qty</Label>
                      <div className="relative">
                        <Input
                          id="transferQty"
                          type="number"
                          value={transferQty}
                          onChange={(e) => setTransferQty(e.target.value)}
                          placeholder="0"
                          min="1"
                          className="bg-card pr-14"
                          required
                        />
                        <span className="absolute right-2.5 top-2 text-xs text-muted-foreground font-mono bg-muted px-1.5 py-0.5 rounded border border-border">
                          Max {matrix[transferProduct]?.[transferWeight]?.current_stock || 0}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="transferNotes">Transfer Remarks / Notes</Label>
                    <Input
                      id="transferNotes"
                      type="text"
                      value={transferNotes}
                      onChange={(e) => setTransferNotes(e.target.value)}
                      placeholder="e.g. Allocation re-balancing, Re-routing stock for localized demand"
                      className="bg-card"
                      autoComplete="off"
                    />
                  </div>
                </CardContent>
                
                <CardFooter className="flex justify-end border-t border-border pt-4 bg-muted/20">
                  <Button 
                    type="submit" 
                    disabled={transferSubmitting || !transferDestAgentId || transferAvailableWeights.length === 0} 
                    className="cursor-pointer bg-primary text-primary-foreground hover:bg-primary/95 flex items-center gap-2"
                  >
                    {transferSubmitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Transferring...
                      </>
                    ) : (
                      <>
                        <ArrowRightLeft className="h-4 w-4" />
                        Execute Transfer
                      </>
                    )}
                  </Button>
                </CardFooter>
              </form>
            </Card>
          )}

          {/* Stock Matrix Display Grid */}
          <Card className="border border-border shadow-sm">
            <CardHeader className="border-b border-border pb-4">
              <CardTitle className="text-sm font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                <Database className="h-4 w-4" />
                Realtime Stock Level Matrix
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {loading ? (
                <div className="flex h-32 items-center justify-center">
                  <Loader2 className="h-6 w-6 animate-spin text-primary" />
                  <span className="ml-2 text-sm text-muted-foreground">Compiling matrix...</span>
                </div>
              ) : products.length === 0 ? (
                <div className="text-sm text-muted-foreground italic p-6 text-center">
                  No products registered in this workspace yet. Manage them under the "Products & SKUs" tab.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="font-semibold">Product</TableHead>
                        {weightCategories.map(w => (
                          <TableHead key={w} className="text-center font-semibold uppercase">{w}</TableHead>
                        ))}
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {products.map((prod) => (
                        <TableRow key={prod.id} className="hover:bg-muted/50 transition-colors">
                          <TableCell className="font-bold text-foreground">{prod.name}</TableCell>
                          {weightCategories.map((w) => {
                            const cell = matrix[prod.name]?.[w];
                            if (!cell) {
                              // SKU does not exist for this combination
                              return (
                                <TableCell key={w} className="text-center py-4 text-muted-foreground font-mono text-xs">
                                  -
                                </TableCell>
                              );
                            }
                            
                            const displayPrice = cell.average_selling_price || 0;
                            const hasStock = cell.current_stock > 0;
                            return (
                              <TableCell key={w} className="text-center py-4">
                                <div className={`text-base font-bold font-mono ${hasStock ? 'text-primary' : 'text-muted-foreground'}`}>
                                  {cell.current_stock}
                                </div>
                                <div className="text-[10px] text-muted-foreground mt-0.5 font-mono">
                                  Avg: Rs.{displayPrice.toFixed(0)}
                                </div>
                                <div className="text-[10px] text-blue-600 dark:text-blue-400 font-mono mt-0.5">
                                  Val: Rs.{(cell.current_stock * displayPrice).toFixed(0)}
                                </div>
                              </TableCell>
                            );
                          })}
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Transaction Ledger Log */}
          <Card className="border border-border shadow-sm">
            <CardHeader className="border-b border-border pb-4">
              <CardTitle className="text-sm font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                <History className="h-4 w-4" />
                Inventory Transactions Ledger
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {loading ? (
                <div className="flex h-32 items-center justify-center">
                  <Loader2 className="h-6 w-6 animate-spin text-primary" />
                  <span className="ml-2 text-sm text-muted-foreground">Loading transaction history...</span>
                </div>
              ) : recentTransactions.length === 0 ? (
                <div className="text-sm text-muted-foreground italic p-6 text-center">
                  No stock movements registered for this agent.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Timestamp</TableHead>
                        <TableHead>SKU ID</TableHead>
                        <TableHead>Product</TableHead>
                        <TableHead className="text-center">Weight</TableHead>
                        <TableHead className="text-center">Type</TableHead>
                        <TableHead className="text-right">Quantity</TableHead>
                        <TableHead className="pl-6">Reference / Notes</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {recentTransactions.map((tx) => {
                        const isInbound = tx.movement_type === 'Inbound';
                        const isDamage = tx.movement_type === 'Damage';
                        const isTransfer = tx.movement_type === 'Transfer';
                        let badgeVariant: 'default' | 'secondary' | 'destructive' | 'outline' = 'secondary';
                        if (isInbound) badgeVariant = 'default';
                        if (isDamage) badgeVariant = 'destructive';
                        if (isTransfer) badgeVariant = 'outline';

                        return (
                          <TableRow key={tx.id} className="hover:bg-muted/50 transition-colors">
                            <TableCell className="text-muted-foreground text-xs">
                              {tx.timestamp?.seconds 
                                ? new Date(tx.timestamp.seconds * 1000).toLocaleString()
                                : new Date().toLocaleString()}
                            </TableCell>
                            <TableCell className="font-mono font-semibold text-primary">{tx.sku_id}</TableCell>
                            <TableCell className="font-medium">{tx.product_name}</TableCell>
                            <TableCell className="text-center">{tx.weight_category}</TableCell>
                            <TableCell className="text-center">
                              <Badge variant={badgeVariant} className={`font-semibold text-[10px] tracking-wider uppercase ${isTransfer ? 'border-primary/40 text-primary bg-primary/5' : ''}`}>
                                {tx.movement_type}
                              </Badge>
                            </TableCell>
                            <TableCell className={`text-right font-mono font-bold ${tx.quantity > 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-destructive'}`}>
                              {tx.quantity > 0 ? `+${tx.quantity}` : tx.quantity}
                            </TableCell>
                            <TableCell className="pl-6 text-muted-foreground text-xs">{tx.notes || tx.reference_id || '-'}</TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
