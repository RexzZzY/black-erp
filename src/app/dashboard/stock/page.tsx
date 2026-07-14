'use client';

import React, { useEffect, useState } from 'react';
import { 
  getStockMatrix, 
  recordInventoryTransaction, 
  SPICE_PRODUCTS, 
  WEIGHT_CATEGORIES, 
  getSkuId,
  StockLevel,
  MovementType
} from '@/services/stockService';
import { useAuth } from '@/context/AuthContext';
import { collection, getDocs, query, orderBy, limit } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Loader2, Plus, X, Package, DollarSign, Database, History } from 'lucide-react';

interface FlatTransaction {
  id: string;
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
  const [matrix, setMatrix] = useState<Record<string, Record<string, StockLevel>>>({});
  const [recentTransactions, setRecentTransactions] = useState<FlatTransaction[]>([]);
  const [loading, setLoading] = useState(true);

  // Form states
  const [showLogForm, setShowLogForm] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(SPICE_PRODUCTS[0]);
  const [selectedWeight, setSelectedWeight] = useState(WEIGHT_CATEGORIES[0]);
  const [movementType, setMovementType] = useState<Exclude<MovementType, 'Outbound'>>('Inbound');
  const [quantity, setQuantity] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const fetchStockData = async () => {
    setLoading(true);
    try {
      const matrixData = await getStockMatrix();
      setMatrix(matrixData);

      const txRef = collection(db, 'inventory_transactions');
      const q = query(txRef, orderBy('timestamp', 'desc'), limit(10));
      const txSnap = await getDocs(q);
      const list: FlatTransaction[] = [];
      txSnap.forEach(doc => {
        list.push({ id: doc.id, ...doc.data() } as FlatTransaction);
      });
      setRecentTransactions(list);
    } catch (err) {
      console.error('Error fetching stock data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStockData();
  }, []);

  const handleLogTransaction = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setSubmitting(true);

    const qtyNum = parseInt(quantity);
    if (!quantity || isNaN(qtyNum) || qtyNum <= 0) {
      setFormError('Quantity must be a positive integer.');
      setSubmitting(false);
      return;
    }

    try {
      const skuId = getSkuId(selectedProduct, selectedWeight);
      let finalQuantity = qtyNum;
      if (movementType === 'Damage') {
        finalQuantity = -Math.abs(qtyNum);
      }

      await recordInventoryTransaction({
        sku_id: skuId,
        product_name: selectedProduct,
        weight_category: selectedWeight,
        movement_type: movementType,
        quantity: finalQuantity,
        notes: notes || `${movementType} entry for ${skuId}`,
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
          <h1 className="text-3xl font-bold tracking-tight">Stock Registry</h1>
          <p className="text-muted-foreground text-sm">Warehouse inventory levels and stock movements</p>
        </div>
        <Button 
          onClick={() => setShowLogForm(!showLogForm)}
          variant={showLogForm ? 'secondary' : 'default'}
          className="cursor-pointer"
        >
          {showLogForm ? (
            <>
              <X className="mr-2 h-4 w-4" />
              Close Panel
            </>
          ) : (
            <>
              <Plus className="mr-2 h-4 w-4" />
              Log Stock Movement
            </>
          )}
        </Button>
      </div>

      {/* Widgets */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card className="shadow-sm border border-border">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Total Warehouse Units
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
            <CardTitle className="text-lg font-bold">Log Stock Transaction</CardTitle>
            <CardDescription>Adjust, restock, or write off damaged items</CardDescription>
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
                  <Label>Product / Spice</Label>
                  <Select value={selectedProduct} onValueChange={(val) => val && setSelectedProduct(val)}>
                    <SelectTrigger className="bg-card">
                      <SelectValue placeholder="Select Spice" />
                    </SelectTrigger>
                    <SelectContent>
                      {SPICE_PRODUCTS.map(p => (
                        <SelectItem key={p} value={p}>{p}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Weight Category</Label>
                  <Select value={selectedWeight} onValueChange={(val) => val && setSelectedWeight(val)}>
                    <SelectTrigger className="bg-card">
                      <SelectValue placeholder="Select Weight" />
                    </SelectTrigger>
                    <SelectContent>
                      {WEIGHT_CATEGORIES.map(w => (
                        <SelectItem key={w} value={w}>{w}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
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
                  placeholder="e.g. Inbound batch #42, Damaged during transit"
                  className="bg-card"
                  autoComplete="off"
                />
              </div>
            </CardContent>
            
            <CardFooter className="flex justify-end border-t border-border pt-4 bg-muted/20">
              <Button type="submit" disabled={submitting} className="cursor-pointer">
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
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="font-semibold">Spice / Product</TableHead>
                    {WEIGHT_CATEGORIES.map(w => (
                      <TableHead key={w} className="text-center font-semibold uppercase">{w}</TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {SPICE_PRODUCTS.map((prod) => (
                    <TableRow key={prod} className="hover:bg-muted/50 transition-colors">
                      <TableCell className="font-bold text-foreground">{prod}</TableCell>
                      {WEIGHT_CATEGORIES.map((w) => {
                        const cell = matrix[prod]?.[w] || { current_stock: 0, average_selling_price: 0 };
                        const displayPrice = cell.average_selling_price || 500;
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
              No stock movements registered.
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
                    let badgeVariant: 'default' | 'secondary' | 'destructive' = 'secondary';
                    if (isInbound) badgeVariant = 'default';
                    if (isDamage) badgeVariant = 'destructive';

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
                          <Badge variant={badgeVariant} className="font-semibold text-[10px] tracking-wider uppercase">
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
    </div>
  );
}
