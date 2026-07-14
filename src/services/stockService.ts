import { collection, doc, getDocs, writeBatch, serverTimestamp, query, where, increment } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { getProducts, getSkus } from './productService';

export type MovementType = 'Inbound' | 'Outbound' | 'Adjustment' | 'Damage' | 'Transfer';

export interface InventoryTransaction {
  id?: string;
  project_id: string;
  agent_id: string;
  agent_name: string;
  timestamp: any;
  sku_id: string;
  product_name: string;
  weight_category: string;
  movement_type: MovementType;
  quantity: number; // positive for inbound/adjustment/transfer-in, negative for outbound/damage/transfer-out
  unit_price?: number; // sold unit price (if outbound)
  reference_id?: string; // invoice ID or reason description
  notes?: string;        // additional remarks/reasons
  recorded_by: string;
}

export interface StockLevel {
  id?: string;
  project_id: string;
  agent_id: string;
  agent_name: string;
  sku_id: string;
  product_name: string;
  weight_category: string;
  current_stock: number;
  total_sales_qty: number;
  total_revenue: number;
  average_selling_price: number;
}

/**
 * Sorts weight categories numerically (e.g. 50g < 100g < 500g < 1kg).
 */
export const sortWeightCategories = (weights: string[]): string[] => {
  const parseWeight = (w: string): number => {
    const clean = w.toLowerCase().trim();
    const val = parseFloat(clean);
    if (isNaN(val)) return 0;
    if (clean.endsWith('kg') || clean.endsWith('k')) {
      return val * 1000;
    }
    return val; // assume grams
  };

  return [...weights].sort((a, b) => parseWeight(a) - parseWeight(b));
};

/**
 * Fetches stock level rollups from Firestore for a specific project.
 * Optionally filters by agent.
 */
export const getStockLevels = async (projectId: string, agentId?: string): Promise<StockLevel[]> => {
  let q = query(
    collection(db, 'stock_levels'),
    where('project_id', '==', projectId)
  );
  
  if (agentId) {
    q = query(q, where('agent_id', '==', agentId));
  }
  
  const querySnapshot = await getDocs(q);
  const stockLevels: StockLevel[] = [];
  querySnapshot.forEach((doc) => {
    stockLevels.push({ id: doc.id, ...doc.data() } as StockLevel);
  });
  return stockLevels;
};

/**
 * Compiles a structured stock matrix from the flat stock levels.
 * Auto-populates missing matrix combinations with 0 values so the UI displays a clean table.
 */
export const getStockMatrix = async (
  projectId: string,
  agentId: string
): Promise<{
  matrix: Record<string, Record<string, StockLevel>>;
  weightCategories: string[];
  products: string[];
}> => {
  const [productsList, skusList, stockList] = await Promise.all([
    getProducts(projectId),
    getSkus(projectId),
    getStockLevels(projectId, agentId)
  ]);

  const productNames = productsList.map(p => p.name);
  
  // Extract unique weight categories from SKUs
  const uniqueWeights = Array.from(new Set(skusList.map(s => s.weight_category)));
  const sortedWeights = sortWeightCategories(uniqueWeights);

  // Initialize full matrix structure with default values
  const matrix: Record<string, Record<string, StockLevel>> = {};
  
  productNames.forEach((product) => {
    matrix[product] = {};
    sortedWeights.forEach((weight) => {
      // Find if SKU is registered for this product & weight
      const sku = skusList.find(s => s.product_name === product && s.weight_category === weight);
      if (sku) {
        matrix[product][weight] = {
          project_id: projectId,
          agent_id: agentId,
          agent_name: '',
          sku_id: sku.sku_id,
          product_name: product,
          weight_category: weight,
          current_stock: 0,
          total_sales_qty: 0,
          total_revenue: 0,
          average_selling_price: sku.unit_price
        };
      }
    });
  });

  // Overlay actual values from db
  stockList.forEach((level) => {
    if (matrix[level.product_name] && matrix[level.product_name][level.weight_category]) {
      matrix[level.product_name][level.weight_category] = {
        ...matrix[level.product_name][level.weight_category],
        ...level,
        average_selling_price: level.total_sales_qty > 0 
          ? level.total_revenue / level.total_sales_qty 
          : level.average_selling_price || matrix[level.product_name][level.weight_category].average_selling_price
      };
    }
  });

  return {
    matrix,
    weightCategories: sortedWeights,
    products: productNames
  };
};

/**
 * Prepares updates to stock levels inside a batch.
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
  // Scoped by project_agent_sku to support multiple projects and agents cleanly without clash!
  const docId = `${txData.project_id}_${txData.agent_id}_${txData.sku_id}`;
  const stockLevelRef = doc(db, 'stock_levels', docId);
  
  // Calculate updates
  const isSale = txData.movement_type === 'Outbound';
  const qtyChange = txData.quantity; // negative for sales/damages/transfers-out, positive for inbound/transfers-in
  const saleRevenue = isSale && txData.unit_price ? Math.abs(qtyChange) * txData.unit_price : 0;
  const saleQty = isSale ? Math.abs(qtyChange) : 0;

  const updatePayload: any = {
    project_id: txData.project_id,
    agent_id: txData.agent_id,
    agent_name: txData.agent_name,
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

/**
 * Performs an atomic stock transfer between two agents.
 */
export const transferStock = async (
  projectId: string,
  sourceAgentId: string,
  sourceAgentName: string,
  destAgentId: string,
  destAgentName: string,
  skuId: string,
  productName: string,
  weightCategory: string,
  quantity: number,
  notes: string,
  recordedBy: string
): Promise<void> => {
  const batch = writeBatch(db);
  
  // 1. Deduct from source agent
  addStockTransactionToBatch(batch, {
    project_id: projectId,
    agent_id: sourceAgentId,
    agent_name: sourceAgentName,
    sku_id: skuId,
    product_name: productName,
    weight_category: weightCategory,
    movement_type: 'Transfer',
    quantity: -Math.abs(quantity),
    notes: notes || `Transfer to ${destAgentName}`,
    recorded_by: recordedBy
  });

  // 2. Add to destination agent
  addStockTransactionToBatch(batch, {
    project_id: projectId,
    agent_id: destAgentId,
    agent_name: destAgentName,
    sku_id: skuId,
    product_name: productName,
    weight_category: weightCategory,
    movement_type: 'Transfer',
    quantity: Math.abs(quantity),
    notes: notes || `Transfer from ${sourceAgentName}`,
    recorded_by: recordedBy
  });

  await batch.commit();
};
