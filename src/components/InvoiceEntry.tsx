'use client';

import React, { useState, useEffect, useRef, KeyboardEvent } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { getDealers, DealerData } from '@/services/dealerService';
import { submitInvoice } from '@/services/invoiceService';
import '../index.css';

interface LineItemDraft {
  id: string; // internal id for rendering
  sku_id: string;
  qty: string; // using string for native input handling
  unit_price: string;
}

// Catalog of spices with weight categories and default prices (LKR)
const SPICE_CATALOG = [
  // Chilli Powder
  { sku_id: 'CP-50G', product_name: 'Chilli Powder', weight_category: '50g', unit_price: 150 },
  { sku_id: 'CP-100G', product_name: 'Chilli Powder', weight_category: '100g', unit_price: 280 },
  { sku_id: 'CP-500G', product_name: 'Chilli Powder', weight_category: '500g', unit_price: 1350 },
  { sku_id: 'CP-1KG', product_name: 'Chilli Powder', weight_category: '1kg', unit_price: 2600 },
  
  // Chilli Pieces
  { sku_id: 'CC-50G', product_name: 'Chilli Pieces', weight_category: '50g', unit_price: 160 },
  { sku_id: 'CC-100G', product_name: 'Chilli Pieces', weight_category: '100g', unit_price: 300 },
  { sku_id: 'CC-500G', product_name: 'Chilli Pieces', weight_category: '500g', unit_price: 1400 },
  { sku_id: 'CC-1KG', product_name: 'Chilli Pieces', weight_category: '1kg', unit_price: 2750 },
  
  // Turmeric
  { sku_id: 'TM-50G', product_name: 'Turmeric', weight_category: '50g', unit_price: 180 },
  { sku_id: 'TM-100G', product_name: 'Turmeric', weight_category: '100g', unit_price: 350 },
  { sku_id: 'TM-500G', product_name: 'Turmeric', weight_category: '500g', unit_price: 1600 },
  { sku_id: 'TM-1KG', product_name: 'Turmeric', weight_category: '1kg', unit_price: 3100 },

  // Curry Powder
  { sku_id: 'CR-50G', product_name: 'Curry Powder', weight_category: '50g', unit_price: 120 },
  { sku_id: 'CR-100G', product_name: 'Curry Powder', weight_category: '100g', unit_price: 220 },
  { sku_id: 'CR-500G', product_name: 'Curry Powder', weight_category: '500g', unit_price: 1050 },
  { sku_id: 'CR-1KG', product_name: 'Curry Powder', weight_category: '1kg', unit_price: 2000 },

  // Mixed Chilli Powder
  { sku_id: 'MCP-50G', product_name: 'Mixed Chilli Powder', weight_category: '50g', unit_price: 170 },
  { sku_id: 'MCP-100G', product_name: 'Mixed Chilli Powder', weight_category: '100g', unit_price: 320 },
  { sku_id: 'MCP-500G', product_name: 'Mixed Chilli Powder', weight_category: '500g', unit_price: 1500 },
  { sku_id: 'MCP-1KG', product_name: 'Mixed Chilli Powder', weight_category: '1kg', unit_price: 2900 }
];

export const InvoiceEntry: React.FC = () => {
  const { user } = useAuth();
  const router = useRouter();
  
  const [dealers, setDealers] = useState<DealerData[]>([]);
  const [selectedStoreId, setSelectedStoreId] = useState('');
  const [lineItems, setLineItems] = useState<LineItemDraft[]>([
    { id: 'initial-0', sku_id: '', qty: '', unit_price: '' }
  ]);
  const [activeRow, setActiveRow] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [showCatalogHint, setShowCatalogHint] = useState(false);
  
  const storeInputRef = useRef<HTMLSelectElement>(null);

  // Fetch dealers from database
  useEffect(() => {
    const fetchStores = async () => {
      try {
        const storeList = await getDealers();
        setDealers(storeList);
      } catch (err) {
        console.error('Error fetching stores:', err);
      }
    };
    fetchStores();
  }, []);

  // Global focus management & Command Palette mock
  useEffect(() => {
    storeInputRef.current?.focus();
    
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
  }, [lineItems, selectedStoreId]);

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
        const sku = SPICE_CATALOG.find(s => s.sku_id === lineItems[rowIndex].sku_id);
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    const validItems = lineItems.filter(i => i.sku_id && i.qty);
    if (validItems.length === 0 || !selectedStoreId) {
      alert('Error: Store selection and at least one valid Line Item are required.');
      return;
    }
    
    const store = dealers.find(d => d.id === selectedStoreId);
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
        const skuInfo = SPICE_CATALOG.find(s => s.sku_id === item.sku_id) || {
          product_name: 'Unknown Spice',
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

  return (
    <div className="terminal-container" style={{ margin: '0 auto', maxWidth: '850px' }}>
      <div className="terminal-header">
        <h1>Ceylon Rasa ERP // INVOICE_ENTRY</h1>
        <div className="cmd-palette-hint">Cmd/Ctrl + K : Toggle SKU Codes List</div>
      </div>

      {showCatalogHint && (
        <div style={{
          border: '1px solid #333',
          background: '#090909',
          padding: '15px',
          borderRadius: '4px',
          marginBottom: '20px',
          maxHeight: '220px',
          overflowY: 'auto',
          fontSize: '0.8rem'
        }}>
          <div style={{ color: '#00ffcc', fontWeight: 'bold', marginBottom: '8px', textTransform: 'uppercase' }}>
            System SKU Catalog codes:
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '8px' }}>
            {SPICE_CATALOG.map((cat, idx) => (
              <div key={idx} style={{ color: '#aaa', fontFamily: 'monospace' }}>
                <span style={{ color: '#00ffcc' }}>{cat.sku_id}</span>: {cat.product_name} ({cat.weight_category})
              </div>
            ))}
          </div>
        </div>
      )}
      
      <form onSubmit={handleSubmit}>
        <div className="input-group">
          <label htmlFor="store_select">Select Store / Dealer [Enter]</label>
          <select
            ref={storeInputRef}
            id="store_select"
            className="input-control"
            value={selectedStoreId}
            onChange={(e) => setSelectedStoreId(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                document.getElementById('sku-0')?.focus();
              }
            }}
            required
            style={{
              background: 'transparent',
              color: 'var(--text-color)',
              border: '1px solid var(--border-color)',
              cursor: 'pointer'
            }}
          >
            <option value="" style={{ background: '#000' }}>-- SELECT STORE --</option>
            {dealers.map((dealer) => (
              <option key={dealer.id} value={dealer.id} style={{ background: '#000' }}>
                {dealer.name} ({dealer.owner_name})
              </option>
            ))}
          </select>
        </div>

        <table className="line-items-table">
          <thead>
            <tr>
              <th style={{ width: '5%' }}>#</th>
              <th style={{ width: '35%' }}>SKU_ID [e.g. CP-100G]</th>
              <th style={{ width: '15%' }}>QTY</th>
              <th style={{ width: '20%' }}>UNIT_PRICE</th>
              <th style={{ width: '25%', textAlign: 'right' }}>L_TOTAL</th>
            </tr>
          </thead>
          <tbody>
            {lineItems.map((item, index) => {
              const lTotal = (parseFloat(item.qty) || 0) * (parseFloat(item.unit_price) || 0);
              return (
                <tr key={item.id} className={activeRow === index ? 'active-row' : ''}>
                  <td style={{ color: '#666' }}>{(index + 1).toString().padStart(2, '0')}</td>
                  <td>
                    <input
                      id={`sku-${index}`}
                      type="text"
                      value={item.sku_id}
                      onChange={(e) => updateLineItem(index, 'sku_id', e.target.value.toUpperCase())}
                      onKeyDown={(e) => handleKeyDown(e, index, 'sku_id')}
                      onFocus={() => setActiveRow(index)}
                      placeholder="SKU..."
                      autoComplete="off"
                    />
                  </td>
                  <td>
                    <input
                      id={`qty-${index}`}
                      type="number"
                      value={item.qty}
                      onChange={(e) => updateLineItem(index, 'qty', e.target.value)}
                      onKeyDown={(e) => handleKeyDown(e, index, 'qty')}
                      onFocus={() => setActiveRow(index)}
                      placeholder="0"
                      autoComplete="off"
                    />
                  </td>
                  <td>
                    <input
                      id={`price-${index}`}
                      type="number"
                      value={item.unit_price}
                      onChange={(e) => updateLineItem(index, 'unit_price', e.target.value)}
                      onKeyDown={(e) => handleKeyDown(e, index, 'unit_price')}
                      onFocus={() => setActiveRow(index)}
                      placeholder="0.00"
                      autoComplete="off"
                    />
                  </td>
                  <td style={{ textAlign: 'right', paddingRight: '12px' }}>
                    Rs. {lTotal.toFixed(2)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        <div className="total-row" style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '8px' }}>
          <div>
            <span style={{ fontSize: '0.9rem', color: '#888' }}>COMMISSION (5%):</span>
            <span style={{ fontSize: '1.1rem', color: '#ffff33', marginLeft: '10px', fontFamily: 'monospace' }}>
              Rs. {(totalAmount * 0.05).toFixed(2)}
            </span>
          </div>
          <div>
            <span>SUBTOTAL:</span>
            <span className="total-amount">Rs. {totalAmount.toFixed(2)}</span>
          </div>
        </div>

        <div className="status-bar">
          <div>[CTRL+S] to SUBMIT // [CTRL+K] to SHOW SKUS</div>
          <button
            type="submit"
            disabled={submitting}
            style={{
              background: 'transparent',
              color: 'var(--accent-color)',
              border: '1px solid var(--accent-color)',
              padding: '2px 8px',
              fontFamily: 'monospace',
              fontSize: '0.8rem',
              cursor: submitting ? 'wait' : 'pointer'
            }}
          >
            {submitting ? 'RECORDING...' : 'MODE: INSERT'}
          </button>
        </div>
      </form>
    </div>
  );
};
