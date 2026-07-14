'use client';

import React, { useState, useEffect, KeyboardEvent } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { useProject } from '@/context/ProjectContext';
import { getStores, StoreData } from '@/services/storeService';
import { getSkus, SkuData } from '@/services/productService';
import { submitInvoice } from '@/services/invoiceService';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Loader2, BookOpen, Trash2, Plus } from 'lucide-react';

interface LineItemDraft {
  id: string; // internal id for rendering
  sku_id: string;
  qty: string; // using string for native input handling
  unit_price: string;
}

export const InvoiceEntry: React.FC = () => {
  const { user } = useAuth();
  const { activeProject } = useProject();
  const router = useRouter();
  
  const [stores, setStores] = useState<StoreData[]>([]);
  const [skuCatalog, setSkuCatalog] = useState<SkuData[]>([]);
  const [selectedStoreId, setSelectedStoreId] = useState('');
  const [lineItems, setLineItems] = useState<LineItemDraft[]>([
    { id: 'initial-0', sku_id: '', qty: '', unit_price: '' }
  ]);
  const [activeRow, setActiveRow] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [showCatalogHint, setShowCatalogHint] = useState(false);
  const [loading, setLoading] = useState(true);
  
  // Fetch stores & SKUs from database
  useEffect(() => {
    const loadConfiguration = async () => {
      if (!activeProject || !activeProject.id) return;
      setLoading(true);
      try {
        const [storeList, skuList] = await Promise.all([
          getStores(activeProject.id),
          getSkus(activeProject.id)
        ]);
        setStores(storeList);
        setSkuCatalog(skuList);
      } catch (err) {
        console.error('Error fetching invoice config data:', err);
      } finally {
        setLoading(false);
      }
    };
    
    loadConfiguration();
  }, [activeProject]);

  // Global focus management & Command Palette mock
  useEffect(() => {
    const handleGlobalKeyDown = (e: globalThis.KeyboardEvent) => {
      // Command Palette Trigger (Ctrl+K or Cmd+K)
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        setShowCatalogHint(prev => !prev);
      }
      // Submit shortcut (Ctrl+S)
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        handleSubmit(new Event('submit') as any);
      }
    };
    
    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, [lineItems, selectedStoreId, skuCatalog, activeProject]);

  const totalAmount = lineItems.reduce((acc, item) => {
    const q = parseFloat(item.qty) || 0;
    const p = parseFloat(item.unit_price) || 0;
    return acc + (q * p);
  }, 0);

  // Core Keyboard-driven logic
  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>, rowIndex: number, field: keyof LineItemDraft) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      
      if (field === 'sku_id') {
        // Auto-fill price if SKU exists in catalog
        const sku = skuCatalog.find(s => s.sku_id === lineItems[rowIndex].sku_id);
        if (sku) {
          updateLineItem(rowIndex, 'unit_price', sku.unit_price.toString());
        }
        document.getElementById(`qty-${rowIndex}`)?.focus();
      } else if (field === 'qty') {
        document.getElementById(`price-${rowIndex}`)?.focus();
      } else if (field === 'unit_price') {
        // Add new row if it's the last row and has data
        if (rowIndex === lineItems.length - 1) {
          if (lineItems[rowIndex].sku_id && lineItems[rowIndex].qty) {
            const newId = Date.now().toString();
            setLineItems(prev => [...prev, { id: newId, sku_id: '', qty: '', unit_price: '' }]);
            setActiveRow(rowIndex + 1);
            setTimeout(() => {
              document.getElementById(`sku-${rowIndex + 1}`)?.focus();
            }, 0);
          }
        } else {
          setActiveRow(rowIndex + 1);
          document.getElementById(`sku-${rowIndex + 1}`)?.focus();
        }
      }
    } else if (e.key === 'ArrowUp' && rowIndex > 0) {
      e.preventDefault();
      setActiveRow(rowIndex - 1);
      const targetId = `${field === 'sku_id' ? 'sku' : field === 'qty' ? 'qty' : 'price'}-${rowIndex - 1}`;
      document.getElementById(targetId)?.focus();
    } else if (e.key === 'ArrowDown' && rowIndex < lineItems.length - 1) {
      e.preventDefault();
      setActiveRow(rowIndex + 1);
      const targetId = `${field === 'sku_id' ? 'sku' : field === 'qty' ? 'qty' : 'price'}-${rowIndex + 1}`;
      document.getElementById(targetId)?.focus();
    }
  };

  const updateLineItem = (index: number, field: keyof LineItemDraft, value: string) => {
    setLineItems(prev => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      return updated;
    });
  };

  const removeRow = (index: number) => {
    if (lineItems.length === 1) {
      setLineItems([{ id: 'initial-0', sku_id: '', qty: '', unit_price: '' }]);
      setActiveRow(0);
      return;
    }
    setLineItems(prev => prev.filter((_, i) => i !== index));
    setActiveRow(Math.max(0, index - 1));
  };

  const addRow = () => {
    const newId = Date.now().toString();
    setLineItems(prev => [...prev, { id: newId, sku_id: '', qty: '', unit_price: '' }]);
    setActiveRow(lineItems.length);
    setTimeout(() => {
      document.getElementById(`sku-${lineItems.length}`)?.focus();
    }, 0);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    if (!activeProject || !activeProject.id) {
      alert('Error: No active project workspace selected.');
      return;
    }

    const validItems = lineItems.filter(i => i.sku_id && i.qty);
    if (validItems.length === 0 || !selectedStoreId) {
      alert('Error: Store selection and at least one valid Line Item are required.');
      return;
    }
    
    const store = stores.find(d => d.id === selectedStoreId);
    if (!store) {
      alert('Error: Invalid store selected.');
      return;
    }

    setSubmitting(true);
    
    try {
      const agentName = user?.displayName || user?.email?.split('@')[0] || 'Unknown Agent';
      const invoiceNo = `INV-${Date.now().toString().slice(-6)}`;
      const commissionTotal = totalAmount * 0.05; // 5% Agent Commission

      // Compile finalized line items with descriptions from catalog
      const itemsPayload = validItems.map(item => {
        const skuInfo = skuCatalog.find(s => s.sku_id === item.sku_id) || {
          product_name: 'Unknown Product',
          weight_category: 'Standard'
        };
        return {
          sku_id: item.sku_id,
          product_name: skuInfo.product_name,
          weight_category: skuInfo.weight_category,
          qty: parseFloat(item.qty),
          unit_price: parseFloat(item.unit_price)
        };
      });

      await submitInvoice({
        project_id: activeProject.id,
        invoice_no: invoiceNo,
        store_id: selectedStoreId,
        store_name: store.name,
        agent_uid: user?.uid || '',
        agent_name: agentName,
        total_amount: totalAmount,
        paid_status: 'UNPAID', // Invoices default to unpaid on creation
        commission_total: commissionTotal,
        line_items: itemsPayload
      });

      alert(`Invoice ${invoiceNo} Recorded Successfully! Total: Rs. ${totalAmount.toFixed(2)}`);
      
      // Redirect back to invoices list
      router.push('/dashboard/invoices');
    } catch (err: any) {
      console.error('Invoice submit error:', err);
      alert(err.message || 'Error occurred while saving invoice.');
      setSubmitting(false);
    }
  };

  if (!activeProject) return null;

  if (loading) {
    return (
      <div className="flex h-32 items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
        <span className="ml-2 text-sm text-muted-foreground">Loading workspace catalogs...</span>
      </div>
    );
  }

  return (
    <Card className="border border-border shadow-md">
      <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-border pb-6">
        <div>
          <CardTitle className="text-xl font-bold">New Invoice Transaction</CardTitle>
          <CardDescription>Enter SKU code, quantity, and unit prices</CardDescription>
        </div>
        <div className="flex flex-wrap gap-2">
          {skuCatalog.length > 0 && (
            <Button 
              type="button" 
              variant="outline" 
              size="sm"
              onClick={() => setShowCatalogHint(!showCatalogHint)}
              className="cursor-pointer"
            >
              <BookOpen className="mr-2 h-4 w-4" />
              {showCatalogHint ? 'Hide Catalog' : 'Show SKU Codes'}
            </Button>
          )}
        </div>
      </CardHeader>
      
      <form onSubmit={handleSubmit}>
        <CardContent className="space-y-6 pt-6">
          {showCatalogHint && skuCatalog.length > 0 && (
            <div className="rounded-md border border-border bg-muted/40 p-4 max-h-[220px] overflow-y-auto">
              <h3 className="text-sm font-bold text-foreground mb-3 uppercase tracking-wider">
                System SKU Catalog Codes
              </h3>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 text-xs font-mono text-muted-foreground">
                {skuCatalog.map((cat, idx) => (
                  <div key={idx} className="p-1 hover:bg-muted rounded">
                    <span className="font-bold text-primary">{cat.sku_id}</span>: {cat.product_name} ({cat.weight_category})
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="store_select">Select Store Branch / Customer</Label>
            {stores.length === 0 ? (
              <div className="text-sm text-destructive font-medium bg-destructive/5 border border-destructive/10 p-3 rounded">
                No stores registered. Please register a store in the Store Directory first.
              </div>
            ) : (
              <Select 
                value={selectedStoreId} 
                onValueChange={(val) => {
                  if (val) {
                    setSelectedStoreId(val);
                    setTimeout(() => {
                      document.getElementById('sku-0')?.focus();
                    }, 0);
                  }
                }}
              >
                <SelectTrigger id="store_select" className="w-full">
                  <SelectValue placeholder="-- Select Store --" />
                </SelectTrigger>
                <SelectContent>
                  {stores.map((store) => (
                    <SelectItem key={store.id} value={store.id!}>
                      {store.name} ({store.owner_name})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>

          <div className="border border-border rounded-md overflow-hidden bg-card">
            <Table>
              <TableHeader className="bg-muted/50">
                <TableRow>
                  <TableHead className="w-[50px] text-center">#</TableHead>
                  <TableHead className="w-[280px]">SKU ID (e.g. CP-100G)</TableHead>
                  <TableHead className="w-[120px]">Qty</TableHead>
                  <TableHead className="w-[150px]">Unit Price</TableHead>
                  <TableHead className="text-right">Line Total</TableHead>
                  <TableHead className="w-[60px] text-center"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {lineItems.map((item, index) => {
                  const lTotal = (parseFloat(item.qty) || 0) * (parseFloat(item.unit_price) || 0);
                  const isActive = activeRow === index;
                  return (
                    <TableRow key={item.id} className={isActive ? 'bg-primary/5 hover:bg-primary/5' : 'hover:bg-muted/30'}>
                      <TableCell className="text-center font-mono text-sm text-muted-foreground">
                        {(index + 1).toString().padStart(2, '0')}
                      </TableCell>
                      <TableCell>
                        <Input
                          id={`sku-${index}`}
                          type="text"
                          value={item.sku_id}
                          onChange={(e) => updateLineItem(index, 'sku_id', e.target.value.toUpperCase())}
                          onKeyDown={(e) => handleKeyDown(e, index, 'sku_id')}
                          onFocus={() => setActiveRow(index)}
                          placeholder="Enter SKU..."
                          className="font-mono h-8 uppercase bg-transparent"
                          autoComplete="off"
                          disabled={stores.length === 0}
                        />
                      </TableCell>
                      <TableCell>
                        <Input
                          id={`qty-${index}`}
                          type="number"
                          value={item.qty}
                          onChange={(e) => updateLineItem(index, 'qty', e.target.value)}
                          onKeyDown={(e) => handleKeyDown(e, index, 'qty')}
                          onFocus={() => setActiveRow(index)}
                          placeholder="0"
                          className="font-mono h-8 bg-transparent"
                          autoComplete="off"
                          disabled={stores.length === 0}
                        />
                      </TableCell>
                      <TableCell>
                        <Input
                          id={`price-${index}`}
                          type="number"
                          value={item.unit_price}
                          onChange={(e) => updateLineItem(index, 'unit_price', e.target.value)}
                          onKeyDown={(e) => handleKeyDown(e, index, 'unit_price')}
                          onFocus={() => setActiveRow(index)}
                          placeholder="0.00"
                          className="font-mono h-8 bg-transparent"
                          autoComplete="off"
                          disabled={stores.length === 0}
                        />
                      </TableCell>
                      <TableCell className="text-right font-mono font-semibold pr-4">
                        Rs. {lTotal.toFixed(2)}
                      </TableCell>
                      <TableCell className="text-center">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => removeRow(index)}
                          className="h-8 w-8 text-muted-foreground hover:text-destructive cursor-pointer"
                          disabled={stores.length === 0}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>

          <div className="flex justify-between items-center">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={addRow}
              className="cursor-pointer"
              disabled={stores.length === 0}
            >
              <Plus className="mr-2 h-4 w-4" />
              Add Row
            </Button>
            
            <div className="flex flex-col items-end gap-1.5 font-mono text-sm">
              <div className="flex gap-4">
                <span className="text-muted-foreground">Commission (5%):</span>
                <span className="font-bold text-amber-600 dark:text-amber-400">
                  Rs. {(totalAmount * 0.05).toFixed(2)}
                </span>
              </div>
              <div className="flex gap-4 text-base border-t border-border pt-1.5">
                <span className="font-semibold">Subtotal:</span>
                <span className="font-bold text-primary">
                  Rs. {totalAmount.toFixed(2)}
                </span>
              </div>
            </div>
          </div>
        </CardContent>

        <CardFooter className="flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-border pt-6 bg-muted/20">
          <div className="text-xs text-muted-foreground font-mono">
            [Ctrl + S] to Submit // [Ctrl + K] to Toggle SKU Codes
          </div>
          <Button 
            type="submit" 
            disabled={submitting || stores.length === 0} 
            className="w-full sm:w-auto cursor-pointer"
          >
            {submitting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Recording Invoice...
              </>
            ) : (
              'Submit Invoice'
            )}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
};
