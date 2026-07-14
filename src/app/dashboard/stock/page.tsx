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
      // 1. Fetch stock matrix
      const matrixData = await getStockMatrix();
      setMatrix(matrixData);

      // 2. Fetch 10 most recent transactions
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
      
      // Determine positive/negative quantities based on transaction type
      // Replenishment (Inbound) -> Positive
      // Damage -> Negative
      // Adjustment -> depends on user choice. For simplicity, Adjustment increases stock, 
      // but let's allow negative adjustments if we add a toggle or support negative input.
      // Let's support negative adjustments or let adjustments default to positive,
      // and damages default to negative.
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

      // Clear Form & Close
      setQuantity('');
      setNotes('');
      setShowLogForm(false);
      
      // Refresh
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
        const price = item.average_selling_price || 500; // Placeholder price default
        totalStockValuation += item.current_stock * price;
        totalUnitsStock += item.current_stock;
      });
    });
  }

  return (
    <div>
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        borderBottom: '1px dashed #333',
        paddingBottom: '15px',
        marginBottom: '30px'
      }}>
        <h1 style={{ margin: 0, textTransform: 'uppercase', color: '#00ffcc', fontSize: '1.5rem', letterSpacing: '0.05em' }}>
          STOCK_REGISTRY // INVENTORY
        </h1>
        <button 
          onClick={() => setShowLogForm(!showLogForm)}
          style={{
            background: 'var(--focus-bg)',
            color: '#00ffcc',
            border: '1px solid #00ffcc',
            padding: '8px 16px',
            fontFamily: 'monospace',
            cursor: 'pointer',
            textTransform: 'uppercase',
            fontSize: '0.85rem'
          }}
        >
          {showLogForm ? '[Close Panel]' : '[+ Log Stock Movement]'}
        </button>
      </div>

      {/* Quick Overview Widgets */}
      <div style={{
        display: 'flex',
        gap: '20px',
        marginBottom: '30px'
      }}>
        <div style={{ flex: 1, border: '1px solid #333', background: '#000', padding: '15px 20px', borderRadius: '4px' }}>
          <div style={{ fontSize: '0.75rem', color: '#888', textTransform: 'uppercase', marginBottom: '5px' }}>
            Total Warehouse Units
          </div>
          <div style={{ fontSize: '1.2rem', fontWeight: 'bold', color: '#00ffcc', fontFamily: 'monospace' }}>
            {totalUnitsStock} Units
          </div>
        </div>
        <div style={{ flex: 1, border: '1px solid #333', background: '#000', padding: '15px 20px', borderRadius: '4px' }}>
          <div style={{ fontSize: '0.75rem', color: '#888', textTransform: 'uppercase', marginBottom: '5px' }}>
            Estimated Stock Valuation (LKR)
          </div>
          <div style={{ fontSize: '1.2rem', fontWeight: 'bold', color: '#3399ff', fontFamily: 'monospace' }}>
            Rs. {totalStockValuation.toLocaleString('en-US', { minimumFractionDigits: 2 })}
          </div>
        </div>
      </div>

      {/* Log Stock Transaction Form Panel */}
      {showLogForm && (
        <div style={{
          border: '1px solid #00ffcc',
          background: '#000',
          padding: '25px',
          borderRadius: '4px',
          marginBottom: '30px',
          boxShadow: '0 4px 20px rgba(0, 255, 204, 0.15)'
        }}>
          <h2 style={{ fontSize: '1.1rem', color: '#00ffcc', textTransform: 'uppercase', marginTop: 0, marginBottom: '20px', letterSpacing: '0.05em' }}>
            LOG_STOCK_TRANSACTION
          </h2>

          {formError && (
            <div style={{ color: 'var(--error-color)', marginBottom: '15px', fontSize: '0.85rem' }}>
              ERR: {formError}
            </div>
          )}

          <form onSubmit={handleLogTransaction} style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '15px' }}>
            <div className="input-group">
              <label>Product / Spice</label>
              <select
                className="input-control"
                value={selectedProduct}
                onChange={(e) => setSelectedProduct(e.target.value)}
                style={{ background: '#000', color: '#fff', cursor: 'pointer' }}
              >
                {SPICE_PRODUCTS.map(p => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </div>

            <div className="input-group">
              <label>Weight Category</label>
              <select
                className="input-control"
                value={selectedWeight}
                onChange={(e) => setSelectedWeight(e.target.value)}
                style={{ background: '#000', color: '#fff', cursor: 'pointer' }}
              >
                {WEIGHT_CATEGORIES.map(w => (
                  <option key={w} value={w}>{w}</option>
                ))}
              </select>
            </div>

            <div className="input-group">
              <label>Transaction Type</label>
              <select
                className="input-control"
                value={movementType}
                onChange={(e) => setMovementType(e.target.value as any)}
                style={{ background: '#000', color: '#fff', cursor: 'pointer' }}
              >
                <option value="Inbound">Inbound (Restock)</option>
                <option value="Damage">Damage (Write-off)</option>
                <option value="Adjustment">Adjustment (Audit)</option>
              </select>
            </div>

            <div className="input-group">
              <label>Quantity</label>
              <input
                type="number"
                className="input-control"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                placeholder="e.g. 50"
                min="1"
                required
              />
            </div>

            <div className="input-group" style={{ gridColumn: 'span 3' }}>
              <label>Reference Notes / Reason</label>
              <input
                type="text"
                className="input-control"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. Inbound batch #42, Damaged during transit"
                autoComplete="off"
              />
            </div>

            <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'flex-end' }}>
              <button
                type="submit"
                disabled={submitting}
                style={{
                  background: '#00ffcc',
                  color: '#0d0d0d',
                  border: 'none',
                  padding: '10px 24px',
                  fontFamily: 'monospace',
                  fontWeight: 'bold',
                  cursor: submitting ? 'wait' : 'pointer',
                  textTransform: 'uppercase',
                  borderRadius: '2px',
                  width: '100%',
                  height: '42px'
                }}
              >
                {submitting ? 'RECORDING...' : 'LOG_ENTRY'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Stock Matrix Display Grid */}
      <div style={{
        border: '1px solid #333',
        background: '#000',
        padding: '20px',
        borderRadius: '4px',
        marginBottom: '40px'
      }}>
        <div style={{ color: '#00ffcc', textTransform: 'uppercase', fontSize: '0.9rem', letterSpacing: '0.05em', marginBottom: '15px', borderBottom: '1px solid #111', paddingBottom: '10px' }}>
          REALTIME_STOCK_LEVEL_MATRIX
        </div>

        {loading ? (
          <div style={{ fontFamily: 'monospace', color: '#888' }}>[COMPILING_MATRIX...]</div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid #333', color: '#888' }}>
                <th style={{ textAlign: 'left', padding: '12px' }}>SPICE / PRODUCT</th>
                {WEIGHT_CATEGORIES.map(w => (
                  <th key={w} style={{ textAlign: 'center', padding: '12px' }}>{w.toUpperCase()}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {SPICE_PRODUCTS.map((prod) => (
                <tr key={prod} style={{ borderBottom: '1px solid #151515' }}>
                  <td style={{ padding: '12px', color: '#f2f2f2', fontWeight: 'bold' }}>{prod}</td>
                  {WEIGHT_CATEGORIES.map((w) => {
                    const cell = matrix[prod]?.[w] || { current_stock: 0, average_selling_price: 0 };
                    const displayPrice = cell.average_selling_price || 500;
                    return (
                      <td key={w} style={{ padding: '12px', textAlign: 'center' }}>
                        {/* Current Stock */}
                        <div style={{ fontSize: '1.05rem', fontWeight: 'bold', color: cell.current_stock > 0 ? '#00ffcc' : '#666', fontFamily: 'monospace' }}>
                          {cell.current_stock}
                        </div>
                        {/* Average selling price */}
                        <div style={{ fontSize: '0.7rem', color: '#888', marginTop: '2px', fontFamily: 'monospace' }}>
                          Avg: Rs. {displayPrice.toFixed(0)}
                        </div>
                        {/* Cell Asset Valuation */}
                        <div style={{ fontSize: '0.7rem', color: '#3399ff', marginTop: '2px', fontFamily: 'monospace' }}>
                          Val: Rs. {(cell.current_stock * displayPrice).toFixed(0)}
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Transaction Ledger Log */}
      <div style={{
        border: '1px solid #333',
        background: '#000',
        padding: '20px',
        borderRadius: '4px'
      }}>
        <div style={{ color: '#00ffcc', textTransform: 'uppercase', fontSize: '0.9rem', letterSpacing: '0.05em', marginBottom: '15px', borderBottom: '1px solid #111', paddingBottom: '10px' }}>
          INVENTORY_TRANSACTIONS_LEDGER
        </div>

        {loading ? (
          <div style={{ fontFamily: 'monospace', color: '#888' }}>[LOADING_TRANSACTION_HISTORY...]</div>
        ) : recentTransactions.length === 0 ? (
          <div style={{ color: '#666', fontStyle: 'italic', padding: '10px 0' }}>
            No stock movements registered.
          </div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid #333', color: '#888', textTransform: 'uppercase' }}>
                <th style={{ textAlign: 'left', padding: '10px' }}>TIMESTAMP</th>
                <th style={{ textAlign: 'left', padding: '10px' }}>SKU_ID</th>
                <th style={{ textAlign: 'left', padding: '10px' }}>PRODUCT</th>
                <th style={{ textAlign: 'center', padding: '10px' }}>WEIGHT</th>
                <th style={{ textAlign: 'center', padding: '10px' }}>TYPE</th>
                <th style={{ textAlign: 'right', padding: '10px' }}>QUANTITY</th>
                <th style={{ textAlign: 'left', padding: '10px', paddingLeft: '20px' }}>REFERENCE / NOTES</th>
              </tr>
            </thead>
            <tbody>
              {recentTransactions.map((tx) => (
                <tr key={tx.id} style={{ borderBottom: '1px solid #151515', color: '#f2f2f2' }}>
                  <td style={{ padding: '10px', color: '#888' }}>
                    {tx.timestamp?.seconds 
                      ? new Date(tx.timestamp.seconds * 1000).toLocaleString()
                      : new Date().toLocaleString()}
                  </td>
                  <td style={{ padding: '10px', fontFamily: 'monospace', color: '#00ffcc' }}>{tx.sku_id}</td>
                  <td style={{ padding: '10px' }}>{tx.product_name}</td>
                  <td style={{ padding: '10px', textAlign: 'center' }}>{tx.weight_category}</td>
                  <td style={{ padding: '10px', textAlign: 'center' }}>
                    <span style={{
                      color: tx.movement_type === 'Inbound' ? '#00ffcc' : tx.movement_type === 'Outbound' ? '#ffff33' : '#ff3333',
                      fontSize: '0.75rem',
                      textTransform: 'uppercase'
                    }}>
                      {tx.movement_type}
                    </span>
                  </td>
                  <td style={{ 
                    padding: '10px', 
                    textAlign: 'right', 
                    fontWeight: 'bold', 
                    fontFamily: 'monospace',
                    color: tx.quantity > 0 ? '#00ffcc' : '#ff3333'
                  }}>
                    {tx.quantity > 0 ? `+${tx.quantity}` : tx.quantity}
                  </td>
                  <td style={{ padding: '10px', paddingLeft: '20px', color: '#aaa' }}>{tx.notes || tx.reference_id || '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
