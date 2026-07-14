import { collection, doc, writeBatch, serverTimestamp, getFirestore } from 'firebase/firestore';

// Note: Ensure you initialize Firebase in your app entry point before using this service.
const db = getFirestore();

export interface LineItem {
  sku_id: string;
  qty: number;
  unit_price: number;
}

export interface InvoiceData {
  store_id: string;
  agent_uid: string;
  total_amount: number;
  paid_status: 'PAID' | 'UNPAID';
  commission_total: number;
  line_items: LineItem[];
}

/**
 * Submits a new invoice and creates corresponding inventory transactions via a batch write.
 * 
 * @param invoiceData The data for the invoice to be created.
 * @returns A promise that resolves to the newly created invoice ID.
 */
export const submitInvoice = async (invoiceData: InvoiceData): Promise<string> => {
  const batch = writeBatch(db);

  // 1. Create a reference for the new invoice document
  const invoiceRef = doc(collection(db, 'invoices'));
  
  // 2. Set the invoice data
  batch.set(invoiceRef, {
    store_id: invoiceData.store_id,
    agent_uid: invoiceData.agent_uid,
    timestamp: serverTimestamp(),
    total_amount: invoiceData.total_amount,
    paid_status: invoiceData.paid_status,
    commission_total: invoiceData.commission_total,
    line_items: invoiceData.line_items // Embedded line items to save document reads
  });

  // 3. Create corresponding inventory transactions for each line item (append-only ledger)
  invoiceData.line_items.forEach((item) => {
    const txRef = doc(collection(db, 'inventory_transactions'));
    batch.set(txRef, {
      timestamp: serverTimestamp(),
      sku_id: item.sku_id,
      batch_id: 'auto-batch', // In a real system, you might derive this from specific stock batches
      movement_type: 'Outbound', // Deduction of stock for sale
      quantity: -Math.abs(item.qty), // Ensure quantity is negative for outbound transactions
      invoice_id: invoiceRef.id // Back-reference to the parent invoice
    });
  });

  // 4. Commit the batch write to ensure atomicity
  await batch.commit();
  
  return invoiceRef.id;
};
