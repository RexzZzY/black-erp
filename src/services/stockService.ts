import { collection, doc, getDocs, writeBatch, serverTimestamp, getDoc, query, setDoc, increment } from 'firebase/firestore';
import { db } from '@/lib/firebase';

export type MovementType = 'Inbound' | 'Outbound' | 'Adjustment' | 'Damage';

export interface InventoryTransaction {
  id?: string;
  timestamp: any;
  sku_id: string;
  product_name: string;
  weight_category: string;
  movement_type: MovementType;
  quantity: number; // positive for inbound/adjustment, negative for outbound/damage
  unit_price?: number; // sold unit price (if outbound)
  reference_id?: string; // invoice ID or reason description
  notes?: string;        // additional remarks/reasons
  recorded_by: string;
}

export interface StockLevel {
  sku_id: string;
  product_name: string;
  weight_category: string;
  current_stock: number;
  total_sales_qty: number;
  total_revenue: number;
  average_selling_price: number;
}

export const SPICE_PRODUCTS = [
  'Chilli Powder',
  'Chilli Pieces',
  'Turmeric',
  'Curry Powder',
  'Mixed Chilli Powder'
];

export const WEIGHT_CATEGORIES = ['50g', '100g', '500g', '1kg'];

/**
 * Maps product name and weight category to a standard SKU ID.
 */
export const getSkuId = (product: string, weight: string): string => {
  const prefixMap: Record<string, string> = {
    'Chilli Powder': 'CP',
    'Chilli Pieces': 'CC',
    'Turmeric': 'TM',
    'Curry Powder': 'CR',
    'Mixed Chilli Powder': 'MCP'
  };
  const prefix = prefixMap[product] || 'SKU';
  const weightClean = weight.replace(/\s+/g, '').toUpperCase();
  return `${prefix}-${weightClean}`;
};

/**
 * Fetches all stock level rollups from Firestore.
 */
export const getStockLevels = async (): Promise<StockLevel[]> => {
  const querySnapshot = await getDocs(collection(db, 'stock_levels'));
  const stockLevels: StockLevel[] = [];
  querySnapshot.forEach((doc) => {
    stockLevels.push(doc.data() as StockLevel);
  });
  return stockLevels;
};

/**
 * Compiles a structured stock matrix from the flat stock levels.
 * Auto-populates missing matrix combinations with 0 values so the UI displays a clean table.
 */
export const getStockMatrix = async (): Promise<Record<string, Record<string, StockLevel>>> => {
  const stockList = await getStockLevels();
  
  // Initialize full matrix structure with defaults
  const matrix: Record<string, Record<string, StockLevel>> = {};
  
  SPICE_PRODUCTS.forEach((product) => {
    matrix[product] = {};
    WEIGHT_CATEGORIES.forEach((weight) => {
      const skuId = getSkuId(product, weight);
      matrix[product][weight] = {
        sku_id: skuId,
        product_name: product,
        weight_category: weight,
        current_stock: 0,
        total_sales_qty: 0,
        total_revenue: 0,
        average_selling_price: 0
      };
    });
  });

  // Overlay actual values from db
  stockList.forEach((level) => {
    if (matrix[level.product_name] && matrix[level.product_name][level.weight_category]) {
      matrix[level.product_name][level.weight_category] = level;
    }
  });

  return matrix;
};

/**
 * Prepares updates to stock levels inside a batch.
 * This can be used independently or passed to an invoice submit transaction.
 */
export const addStockTransactionToBatch = (
  batch: any,
  txData: Omit<InventoryTransaction, 'timestamp'>
) => {
  // 1. Log the transaction document
  const txRef = doc(collection(db, 'inventory_transactions'));
  batch.set(txRef, {
    ...txData,
    timestamp: serverTimestamp()
  });

  // 2. Reference the stock rollup document
  const stockLevelRef = doc(db, 'stock_levels', txData.sku_id);
  
  // Calculate updates
  const isSale = txData.movement_type === 'Outbound';
  const qtyChange = txData.quantity; // negative for sales/damages, positive for inbound
  const saleRevenue = isSale && txData.unit_price ? Math.abs(qtyChange) * txData.unit_price : 0;
  const saleQty = isSale ? Math.abs(qtyChange) : 0;

  // Since Firestore batches can't read-then-write, and standard transactions require reads first,
  // we do a set with merge or assume the caller reads it. To make it extremely robust and atomic, 
  // we will perform the update using field increments if possible.
  // Firestore field increments are native:
  // we can use increment(qtyChange) for stock.
  // For average price calculation, we increment total_sales_qty and total_revenue, then calculate average_selling_price.
  // To avoid divide-by-zero or complex field increments on average_selling_price, we can increment total_revenue and total_sales_qty,
  // and compute average_selling_price on read (which is more accurate and safer).
  
  const updatePayload: any = {
    sku_id: txData.sku_id,
    product_name: txData.product_name,
    weight_category: txData.weight_category,
    current_stock: increment(qtyChange),
    total_sales_qty: increment(saleQty),
    total_revenue: increment(saleRevenue)
  };

  batch.set(stockLevelRef, updatePayload, { merge: true });
};

/**
 * Commits an inventory transaction and updates the rollup stock levels atomically.
 */
export const recordInventoryTransaction = async (
  txData: Omit<InventoryTransaction, 'timestamp'>
): Promise<void> => {
  const batch = writeBatch(db);
  addStockTransactionToBatch(batch, txData);
  await batch.commit();
};
