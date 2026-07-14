import { collection, doc, getDocs, writeBatch, query, orderBy, setDoc, deleteDoc, addDoc, serverTimestamp, where } from 'firebase/firestore';
import { db } from '@/lib/firebase';

export interface ProductData {
  id?: string;
  project_id: string; // scoped to project
  name: string;
  prefix: string;
  created_at?: any;
}

export interface SkuData {
  sku_id: string; // e.g. "CP-50G"
  project_id: string; // scoped to project
  product_name: string;
  weight_category: string;
  unit_price: number;
  commission_rate?: number;
  created_at?: any;
}

const PRODUCTS_COLLECTION = 'products';
const SKUS_COLLECTION = 'skus';

const DEFAULT_PRODUCTS = [
  { name: 'Chilli Powder', prefix: 'CP' },
  { name: 'Chilli Pieces', prefix: 'CC' },
  { name: 'Turmeric', prefix: 'TM' },
  { name: 'Curry Powder', prefix: 'CR' },
  { name: 'Mixed Chilli Powder', prefix: 'MCP' }
];

const DEFAULT_SKUS = [
  { sku_id_suffix: '50G', product_name: 'Chilli Powder', weight_category: '50g', unit_price: 150 },
  { sku_id_suffix: '100G', product_name: 'Chilli Powder', weight_category: '100g', unit_price: 280 },
  { sku_id_suffix: '500G', product_name: 'Chilli Powder', weight_category: '500g', unit_price: 1350 },
  { sku_id_suffix: '1KG', product_name: 'Chilli Powder', weight_category: '1kg', unit_price: 2600 },
  
  { sku_id_suffix: '50G', product_name: 'Chilli Pieces', weight_category: '50g', unit_price: 160 },
  { sku_id_suffix: '100G', product_name: 'Chilli Pieces', weight_category: '100g', unit_price: 300 },
  { sku_id_suffix: '500G', product_name: 'Chilli Pieces', weight_category: '500g', unit_price: 1400 },
  { sku_id_suffix: '1KG', product_name: 'Chilli Pieces', weight_category: '1kg', unit_price: 2750 },
  
  { sku_id_suffix: '50G', product_name: 'Turmeric', weight_category: '50g', unit_price: 180 },
  { sku_id_suffix: '100G', product_name: 'Turmeric', weight_category: '100g', unit_price: 350 },
  { sku_id_suffix: '500G', product_name: 'Turmeric', weight_category: '500g', unit_price: 1600 },
  { sku_id_suffix: '1KG', product_name: 'Turmeric', weight_category: '1kg', unit_price: 3100 },

  { sku_id_suffix: '50G', product_name: 'Curry Powder', weight_category: '50g', unit_price: 120 },
  { sku_id_suffix: '100G', product_name: 'Curry Powder', weight_category: '100g', unit_price: 220 },
  { sku_id_suffix: '500G', product_name: 'Curry Powder', weight_category: '500g', unit_price: 1050 },
  { sku_id_suffix: '1KG', product_name: 'Curry Powder', weight_category: '1kg', unit_price: 2000 },

  { sku_id_suffix: '50G', product_name: 'Mixed Chilli Powder', weight_category: '50g', unit_price: 170 },
  { sku_id_suffix: '100G', product_name: 'Mixed Chilli Powder', weight_category: '100g', unit_price: 320 },
  { sku_id_suffix: '500G', product_name: 'Mixed Chilli Powder', weight_category: '500g', unit_price: 1500 },
  { sku_id_suffix: '1KG', product_name: 'Mixed Chilli Powder', weight_category: '1kg', unit_price: 2900 }
];

/**
 * Fetches all products for a specific project.
 */
export const getProducts = async (projectId: string): Promise<ProductData[]> => {
  const q = query(
    collection(db, PRODUCTS_COLLECTION),
    where('project_id', '==', projectId)
  );
  const querySnapshot = await getDocs(q);
  const products: ProductData[] = [];
  querySnapshot.forEach((doc) => {
    products.push({ id: doc.id, ...doc.data() } as ProductData);
  });
  // Sort in-memory to avoid needing a composite index
  return products.sort((a, b) => a.name.localeCompare(b.name));
};

/**
 * Creates a new product.
 */
export const createProduct = async (projectId: string, name: string, prefix: string): Promise<string> => {
  const docRef = await addDoc(collection(db, PRODUCTS_COLLECTION), {
    project_id: projectId,
    name,
    prefix: prefix.toUpperCase(),
    created_at: serverTimestamp()
  });
  return docRef.id;
};

/**
 * Deletes a product by ID.
 */
export const deleteProduct = async (productId: string): Promise<void> => {
  await deleteDoc(doc(db, PRODUCTS_COLLECTION, productId));
};

/**
 * Fetches all SKUs for a specific project.
 */
export const getSkus = async (projectId: string): Promise<SkuData[]> => {
  const q = query(
    collection(db, SKUS_COLLECTION),
    where('project_id', '==', projectId)
  );
  const querySnapshot = await getDocs(q);
  const skus: SkuData[] = [];
  querySnapshot.forEach((doc) => {
    skus.push({ ...doc.data() } as SkuData);
  });
  return skus;
};

/**
 * Creates a new SKU.
 */
export const createSku = async (
  projectId: string,
  productName: string,
  prefix: string,
  weightCategory: string,
  unitPrice: number,
  commissionRate?: number
): Promise<string> => {
  const cleanWeight = weightCategory.replace(/\s+/g, '').toUpperCase();
  // SKU ID is scoped by project internally or globally unique?
  // Let's keep SKU ID format like "CP-50G" but since it is project specific,
  // we can use a composite ID: `${projectId}_${prefix.toUpperCase()}-${cleanWeight}`
  // or keep it clean as `${prefix.toUpperCase()}-${cleanWeight}` but save project_id.
  // Wait, if two projects use "CP-50G", they will clash if we use `CP-50G` as document ID.
  // To avoid clash, the document ID in 'skus' collection MUST be `${projectId}_${prefix.toUpperCase()}-${cleanWeight}`!
  // But we can store the user-facing `sku_id` field as `${prefix.toUpperCase()}-${cleanWeight}`.
  // This is extremely clean and prevents any multi-project clashes.
  const displaySkuId = `${prefix.toUpperCase()}-${cleanWeight}`;
  const docId = `${projectId}_${displaySkuId}`;
  
  const docRef = doc(db, SKUS_COLLECTION, docId);
  await setDoc(docRef, {
    sku_id: displaySkuId,
    project_id: projectId,
    product_name: productName,
    weight_category: weightCategory,
    unit_price: unitPrice,
    commission_rate: commissionRate !== undefined ? commissionRate : 5,
    created_at: serverTimestamp()
  });
  
  return displaySkuId;
};

/**
 * Deletes a SKU by project and user-facing SKU ID.
 */
export const deleteSku = async (projectId: string, displaySkuId: string): Promise<void> => {
  const docId = `${projectId}_${displaySkuId}`;
  await deleteDoc(doc(db, SKUS_COLLECTION, docId));
};

/**
 * Seeds the default spice products and SKUs for a project.
 */
export const seedDefaultSpiceCatalog = async (projectId: string): Promise<void> => {
  const batch = writeBatch(db);
  
  // 1. Seed products
  DEFAULT_PRODUCTS.forEach((prod) => {
    const pRef = doc(collection(db, PRODUCTS_COLLECTION));
    batch.set(pRef, {
      project_id: projectId,
      name: prod.name,
      prefix: prod.prefix,
      created_at: serverTimestamp()
    });
  });

  // 2. Seed SKUs
  DEFAULT_SKUS.forEach((sku) => {
    const prefixMap: Record<string, string> = {
      'Chilli Powder': 'CP',
      'Chilli Pieces': 'CC',
      'Turmeric': 'TM',
      'Curry Powder': 'CR',
      'Mixed Chilli Powder': 'MCP'
    };
    const prefix = prefixMap[sku.product_name] || 'SKU';
    const displaySkuId = `${prefix}-${sku.sku_id_suffix}`;
    const docId = `${projectId}_${displaySkuId}`;
    
    const sRef = doc(db, SKUS_COLLECTION, docId);
    batch.set(sRef, {
      sku_id: displaySkuId,
      project_id: projectId,
      product_name: sku.product_name,
      weight_category: sku.weight_category,
      unit_price: sku.unit_price,
      commission_rate: 5,
      created_at: serverTimestamp()
    });
  });

  await batch.commit();
};
