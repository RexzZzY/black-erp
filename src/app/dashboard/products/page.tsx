'use client';

import React, { useEffect, useState } from 'react';
import { 
  getProducts, 
  createProduct, 
  deleteProduct, 
  getSkus, 
  createSku, 
  deleteSku,
  seedDefaultSpiceCatalog,
  ProductData,
  SkuData
} from '@/services/productService';
import { useProject } from '@/context/ProjectContext';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader2, Plus, X, Tag, Trash2, Library, BookOpen } from 'lucide-react';

export default function ProductsPage() {
  const { activeProject } = useProject();
  const [products, setProducts] = useState<ProductData[]>([]);
  const [skus, setSkus] = useState<SkuData[]>([]);
  const [loading, setLoading] = useState(true);

  // Product Form states
  const [showProductForm, setShowProductForm] = useState(false);
  const [productName, setProductName] = useState('');
  const [productPrefix, setProductPrefix] = useState('');
  const [productFormError, setProductFormError] = useState('');
  const [productSubmitting, setProductSubmitting] = useState(false);

  // SKU Form states
  const [showSkuForm, setShowSkuForm] = useState(false);
  const [selectedProductForSku, setSelectedProductForSku] = useState('');
  const [skuWeight, setSkuWeight] = useState('');
  const [skuPrice, setSkuPrice] = useState('');
  const [skuCommissionRate, setSkuCommissionRate] = useState('5');
  const [skuFormError, setSkuFormError] = useState('');
  const [skuSubmitting, setSkuSubmitting] = useState(false);

  const [seeding, setSeeding] = useState(false);

  const loadData = async () => {
    if (!activeProject || !activeProject.id) return;
    setLoading(true);
    try {
      const [prods, skusList] = await Promise.all([
        getProducts(activeProject.id),
        getSkus(activeProject.id)
      ]);
      setProducts(prods);
      setSkus(skusList);
      
      if (prods.length > 0) {
        setSelectedProductForSku(prods[0].name);
      }
    } catch (err) {
      console.error('Error fetching products/SKUs:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [activeProject]);

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setProductFormError('');
    
    if (!activeProject || !activeProject.id) return;
    if (!productName.trim() || !productPrefix.trim()) {
      setProductFormError('All fields are required.');
      return;
    }

    setProductSubmitting(true);
    try {
      await createProduct(activeProject.id, productName.trim(), productPrefix.trim());
      setProductName('');
      setProductPrefix('');
      setShowProductForm(false);
      await loadData();
    } catch (err: any) {
      console.error(err);
      setProductFormError(err.message || 'Failed to create product.');
    } finally {
      setProductSubmitting(false);
    }
  };

  const handleCreateSku = async (e: React.FormEvent) => {
    e.preventDefault();
    setSkuFormError('');

    if (!activeProject || !activeProject.id) return;
    if (!selectedProductForSku || !skuWeight.trim() || !skuPrice) {
      setSkuFormError('All fields are required.');
      return;
    }

    const priceNum = parseFloat(skuPrice);
    if (isNaN(priceNum) || priceNum <= 0) {
      setSkuFormError('Price must be a positive number.');
      return;
    }

    const commissionNum = parseFloat(skuCommissionRate);
    if (isNaN(commissionNum) || commissionNum < 0) {
      setSkuFormError('Commission rate must be a non-negative number.');
      return;
    }

    const product = products.find(p => p.name === selectedProductForSku);
    if (!product) {
      setSkuFormError('Product prefix not found.');
      return;
    }

    setSkuSubmitting(true);
    try {
      await createSku(
        activeProject.id,
        selectedProductForSku,
        product.prefix,
        skuWeight.trim(),
        priceNum,
        commissionNum
      );
      setSkuWeight('');
      setSkuPrice('');
      setSkuCommissionRate('5');
      setShowSkuForm(false);
      await loadData();
    } catch (err: any) {
      console.error(err);
      setSkuFormError(err.message || 'Failed to create SKU.');
    } finally {
      setSkuSubmitting(false);
    }
  };

  const handleDeleteProduct = async (productId: string) => {
    if (!confirm('Are you sure you want to delete this product? All SKUs will remain but will not display correctly.')) return;
    try {
      await deleteProduct(productId);
      await loadData();
    } catch (err) {
      console.error('Delete product error:', err);
    }
  };

  const handleDeleteSku = async (displaySkuId: string) => {
    if (!activeProject || !activeProject.id) return;
    if (!confirm(`Are you sure you want to delete SKU ${displaySkuId}?`)) return;
    try {
      await deleteSku(activeProject.id, displaySkuId);
      await loadData();
    } catch (err) {
      console.error('Delete SKU error:', err);
    }
  };

  const handleSeedDefaults = async () => {
    if (!activeProject || !activeProject.id) return;
    setSeeding(true);
    try {
      await seedDefaultSpiceCatalog(activeProject.id);
      await loadData();
    } catch (err) {
      console.error('Seed defaults error:', err);
    } finally {
      setSeeding(false);
    }
  };

  if (!activeProject) return null;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-border pb-5">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Products & SKUs</h1>
          <p className="text-muted-foreground text-sm">Configure dynamic product lines and weight package prices for {activeProject.name}</p>
        </div>
        
        <div className="flex flex-wrap items-center gap-2">
          {products.length === 0 && (
            <Button 
              onClick={handleSeedDefaults} 
              variant="outline" 
              disabled={seeding}
              className="cursor-pointer"
            >
              {seeding ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Seeding Spices...
                </>
              ) : (
                <>
                  <BookOpen className="mr-2 h-4 w-4" />
                  Seed Ceylon Spices
                </>
              )}
            </Button>
          )}

          <Button 
            onClick={() => {
              setShowProductForm(!showProductForm);
              setShowSkuForm(false);
            }}
            variant={showProductForm ? 'secondary' : 'default'}
            className="cursor-pointer"
          >
            {showProductForm ? <X className="mr-2 h-4 w-4" /> : <Plus className="mr-2 h-4 w-4" />}
            Add Product
          </Button>

          {products.length > 0 && (
            <Button 
              onClick={() => {
                setShowSkuForm(!showSkuForm);
                setShowProductForm(false);
              }}
              variant={showSkuForm ? 'secondary' : 'outline'}
              className="cursor-pointer"
            >
              {showSkuForm ? <X className="mr-2 h-4 w-4" /> : <Plus className="mr-2 h-4 w-4" />}
              Add SKU
            </Button>
          )}
        </div>
      </div>

      {/* Forms Section */}
      {showProductForm && (
        <Card className="border border-primary/20 shadow-md bg-muted/10">
          <CardHeader>
            <CardTitle className="text-lg font-bold">Add New Product line</CardTitle>
            <CardDescription>Create a core product and define its unique SKU prefix</CardDescription>
          </CardHeader>
          <form onSubmit={handleCreateProduct}>
            <CardContent className="space-y-4">
              {productFormError && (
                <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive font-medium">
                  ERR: {productFormError}
                </div>
              )}
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="prodName">Product Name</Label>
                  <Input 
                    id="prodName"
                    type="text" 
                    value={productName} 
                    onChange={(e) => setProductName(e.target.value)} 
                    placeholder="e.g. Chilli Powder, Pepper, Cinnamon"
                    className="bg-card"
                    autoComplete="off"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="prodPrefix">SKU Code Prefix</Label>
                  <Input 
                    id="prodPrefix"
                    type="text" 
                    value={productPrefix} 
                    onChange={(e) => setProductPrefix(e.target.value.toUpperCase())} 
                    placeholder="e.g. CP, PP, CIN"
                    className="bg-card font-mono uppercase"
                    autoComplete="off"
                    required
                  />
                </div>
              </div>
            </CardContent>
            <CardFooter className="flex justify-end border-t border-border pt-4 bg-muted/20">
              <Button type="submit" disabled={productSubmitting} className="cursor-pointer">
                {productSubmitting ? 'Adding...' : 'Add Product'}
              </Button>
            </CardFooter>
          </form>
        </Card>
      )}

      {showSkuForm && (
        <Card className="border border-primary/20 shadow-md bg-muted/10">
          <CardHeader>
            <CardTitle className="text-lg font-bold">Add Product Package (SKU)</CardTitle>
            <CardDescription>Define a specific package weight and default unit price for a product</CardDescription>
          </CardHeader>
          <form onSubmit={handleCreateSku}>
            <CardContent className="space-y-4">
              {skuFormError && (
                <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive font-medium">
                  ERR: {skuFormError}
                </div>
              )}
              <div className="grid gap-4 sm:grid-cols-4">
                <div className="space-y-2">
                  <Label>Core Product</Label>
                  <Select value={selectedProductForSku} onValueChange={(val) => val && setSelectedProductForSku(val)}>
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
                <div className="space-y-2">
                  <Label htmlFor="skuWeight">Weight Category</Label>
                  <Input 
                    id="skuWeight"
                    type="text" 
                    value={skuWeight} 
                    onChange={(e) => setSkuWeight(e.target.value)} 
                    placeholder="e.g. 50g, 250g, 1kg"
                    className="bg-card"
                    autoComplete="off"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="skuPrice">Default Unit Price (LKR)</Label>
                  <Input 
                    id="skuPrice"
                    type="number" 
                    value={skuPrice} 
                    onChange={(e) => setSkuPrice(e.target.value)} 
                    placeholder="e.g. 150"
                    min="1"
                    className="bg-card"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="skuCommission">Commission Rate (%)</Label>
                  <Input 
                    id="skuCommission"
                    type="number" 
                    value={skuCommissionRate} 
                    onChange={(e) => setSkuCommissionRate(e.target.value)} 
                    placeholder="e.g. 5"
                    min="0"
                    max="100"
                    step="0.1"
                    className="bg-card"
                    required
                  />
                </div>
              </div>
            </CardContent>
            <CardFooter className="flex justify-end border-t border-border pt-4 bg-muted/20">
              <Button type="submit" disabled={skuSubmitting} className="cursor-pointer">
                {skuSubmitting ? 'Creating SKU...' : 'Add SKU'}
              </Button>
            </CardFooter>
          </form>
        </Card>
      )}

      {/* Dynamic Products Display */}
      {loading ? (
        <div className="flex h-32 items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
          <span className="ml-2 text-sm text-muted-foreground">Fetching catalog registry...</span>
        </div>
      ) : products.length === 0 ? (
        <Card className="border border-border p-8 text-center space-y-4">
          <div className="mx-auto w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center text-primary">
            <Library className="h-6 w-6" />
          </div>
          <div className="space-y-1">
            <CardTitle className="text-lg">No Products Registered</CardTitle>
            <CardDescription className="text-sm max-w-md mx-auto">
              Your catalog is currently empty. You can register your custom products and packages, or seed the default Ceylon Rasa spice line.
            </CardDescription>
          </div>
          <div className="flex justify-center gap-4">
            <Button onClick={handleSeedDefaults} disabled={seeding} className="cursor-pointer" variant="outline">
              Seed Ceylon Spice Defaults
            </Button>
            <Button onClick={() => setShowProductForm(true)} className="cursor-pointer">
              Register New Product
            </Button>
          </div>
        </Card>
      ) : (
        <div className="grid gap-6 md:grid-cols-3">
          {/* Products List Card */}
          <Card className="border border-border shadow-sm md:col-span-1">
            <CardHeader className="border-b border-border pb-4">
              <CardTitle className="text-sm font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                <Library className="h-4 w-4" />
                Product Catalog
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0 max-h-[500px] overflow-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead className="text-center">Prefix</TableHead>
                    <TableHead className="w-[50px]"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {products.map((prod) => (
                    <TableRow key={prod.id} className="hover:bg-muted/50 transition-colors">
                      <TableCell className="font-semibold">{prod.name}</TableCell>
                      <TableCell className="text-center font-mono font-bold text-primary">{prod.prefix}</TableCell>
                      <TableCell className="text-center">
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          onClick={() => handleDeleteProduct(prod.id!)}
                          className="h-8 w-8 text-muted-foreground hover:text-destructive cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          {/* SKUs List Card */}
          <Card className="border border-border shadow-sm md:col-span-2">
            <CardHeader className="border-b border-border pb-4">
              <CardTitle className="text-sm font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                <Tag className="h-4 w-4" />
                Active SKUs & Packages
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0 max-h-[500px] overflow-auto">
              {skus.length === 0 ? (
                <div className="text-sm text-muted-foreground italic p-6 text-center">
                  No SKUs registered. Add a SKU to a product to allow stock movements and invoicing.
                </div>
              ) : (
                <Table className="min-w-[600px]">
                  <TableHeader>
                    <TableRow>
                      <TableHead>SKU ID</TableHead>
                      <TableHead>Product Line</TableHead>
                      <TableHead className="text-center">Weight</TableHead>
                      <TableHead className="text-right">Default Price</TableHead>
                      <TableHead className="text-center">Commission</TableHead>
                      <TableHead className="w-[50px]"></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {skus.map((sku, idx) => (
                      <TableRow key={idx} className="hover:bg-muted/50 transition-colors">
                        <TableCell className="font-mono font-semibold text-primary">{sku.sku_id}</TableCell>
                        <TableCell className="font-medium">{sku.product_name}</TableCell>
                        <TableCell className="text-center">{sku.weight_category}</TableCell>
                        <TableCell className="text-right font-mono font-bold">Rs. {sku.unit_price.toFixed(2)}</TableCell>
                        <TableCell className="text-center font-mono font-medium">
                          {sku.commission_rate !== undefined ? `${sku.commission_rate}%` : '5%'}
                        </TableCell>
                        <TableCell className="text-center">
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            onClick={() => handleDeleteSku(sku.sku_id)}
                            className="h-8 w-8 text-muted-foreground hover:text-destructive cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
