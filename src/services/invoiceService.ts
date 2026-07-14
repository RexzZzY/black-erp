import { collection, doc, writeBatch, serverTimestamp, getDocs, query, orderBy, updateDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { addStockTransactionToBatch } from './stockService';

export interface LineItem {
  sku_id: string;
  product_name: string;
  weight_category: string;
  qty: number;
  unit_price: number;
}

export interface InvoiceData {
  id?: string;
  invoice_no: string;
  store_id: string;
  store_name: string;
  agent_uid: string;
  agent_name: string;
  total_amount: number;
  paid_status: 'PAID' | 'UNPAID';
  commission_total: number;
  line_items: LineItem[];
  timestamp?: any;
}

const COLLECTION_NAME = 'invoices';

/**
 * Fetches all invoices, ordered by timestamp descending.
 */
export const getInvoices = async (): Promise<InvoiceData[]> => {
  const q = query(collection(db, COLLECTION_NAME), orderBy('timestamp', 'desc'));
  const querySnapshot = await getDocs(q);
  const invoices: InvoiceData[] = [];
  querySnapshot.forEach((doc) => {
    invoices.push({
      id: doc.id,
      ...doc.data()
    } as InvoiceData);
  });
  return invoices;
};

/**
 * Updates the paid status of an invoice.
 */
export const updateInvoicePaidStatus = async (id: string, isPaid: boolean): Promise<void> => {
  const docRef = doc(db, COLLECTION_NAME, id);
  await updateDoc(docRef, {
    paid_status: isPaid ? 'PAID' : 'UNPAID'
  });
};

/**
 * Submits a new invoice, creates inventory transactions, and updates stock level rollups.
 * Commits everything atomically in a batch write.
 */
export const submitInvoice = async (invoiceData: Omit<InvoiceData, 'id' | 'timestamp'>): Promise<string> => {
  const batch = writeBatch(db);

  // 1. Create a reference for the new invoice document
  const invoiceRef = doc(collection(db, COLLECTION_NAME));
  
  // 2. Set the invoice data
  batch.set(invoiceRef, {
    ...invoiceData,
    timestamp: serverTimestamp()
  });

  // 3. Add inventory transactions & update stock levels in the same batch
  invoiceData.line_items.forEach((item) => {
    addStockTransactionToBatch(batch, {
      sku_id: item.sku_id,
      product_name: item.product_name,
      weight_category: item.weight_category,
      movement_type: 'Outbound', // Deduction of stock for sale
      quantity: -Math.abs(item.qty), // Ensure outbound quantity is negative
      unit_price: item.unit_price, // Track sale price for average price calculation
      reference_id: invoiceRef.id, // Back-reference to the parent invoice
      recorded_by: invoiceData.agent_uid
    });
  });

  // 4. Commit the batch write to ensure atomic updates
  await batch.commit();
  
  return invoiceRef.id;
};
