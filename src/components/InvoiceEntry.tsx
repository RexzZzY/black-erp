import React, { useState, useEffect, useRef, KeyboardEvent } from 'react';
import '../index.css'; // Importing the command-line aesthetic styles

// Interfaces mapping to our backend service
interface LineItemDraft {
  id: string; // internal id for rendering
  sku_id: string;
  qty: string; // using string for native input handling
  unit_price: string;
}

// Mock catalog for rapid keyboard-driven entry testing
const mockCatalog = [
  { id: 'SKU001', name: 'Rasa Black Tea 500g', price: 1500 },
  { id: 'SKU002', name: 'Rasa Green Tea 250g', price: 900 },
  { id: 'SKU003', name: 'Rasa Spiced Tea 100g', price: 450 }
];

export const InvoiceEntry: React.FC = () => {
  const [storeId, setStoreId] = useState('');
  const [lineItems, setLineItems] = useState<LineItemDraft[]>([
    { id: 'initial-0', sku_id: '', qty: '', unit_price: '' }
  ]);
  const [activeRow, setActiveRow] = useState(0);
  
  const storeInputRef = useRef<HTMLInputElement>(null);

  // Global focus management & Command Palette mock
  useEffect(() => {
    storeInputRef.current?.focus();
    
    const handleGlobalKeyDown = (e: globalThis.KeyboardEvent) => {
      // Command Palette Trigger (Ctrl+K or Cmd+K)
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        alert('>>> COMMAND PALETTE OPENED <<<\nSearch: /catalog, /ledger, /invoices...');
      }
      // Submit shortcut (Ctrl+S)
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        handleSubmit(new Event('submit') as any);
      }
    };
    
    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, [lineItems, storeId]);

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
        const sku = mockCatalog.find(s => s.id === lineItems[rowIndex].sku_id);
        if (sku) {
          updateLineItem(rowIndex, 'unit_price', sku.price.toString());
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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validItems = lineItems.filter(i => i.sku_id && i.qty);
    if (validItems.length === 0 || !storeId) {
      alert('Error: Store ID and at least one valid Line Item are required.');
      return;
    }
    
    // In a real app, you would dispatch to `submitInvoice` from `invoiceService.ts` here
    console.log('--- INVOICE PAYLOAD ---', {
      store_id: storeId,
      agent_uid: 'current-user-uid', // from Auth context
      total_amount: totalAmount,
      paid_status: 'UNPAID',
      commission_total: totalAmount * 0.05, // Example 5% commission calculation
      line_items: validItems.map(i => ({
        sku_id: i.sku_id,
        qty: parseFloat(i.qty),
        unit_price: parseFloat(i.unit_price)
      }))
    });
    
    alert(`Invoice Saved! Total: Rs. ${totalAmount.toFixed(2)}`);
    
    // Reset Form
    setStoreId('');
    setLineItems([{ id: Date.now().toString(), sku_id: '', qty: '', unit_price: '' }]);
    storeInputRef.current?.focus();
  };

  return (
    <div className="terminal-container">
      <div className="terminal-header">
        <h1>Ceylon Rasa ERP // INVOICE_ENTRY</h1>
        <div className="cmd-palette-hint">Cmd/Ctrl + K : Command Palette</div>
      </div>
      
      <form onSubmit={handleSubmit}>
        <div className="input-group">
          <label htmlFor="store_id">Store ID / Name [Enter]</label>
          <input
            ref={storeInputRef}
            id="store_id"
            type="text"
            className="input-control"
            value={storeId}
            onChange={(e) => setStoreId(e.target.value.toUpperCase())}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                document.getElementById('sku-0')?.focus();
              }
            }}
            placeholder="e.g. STR-001"
            autoComplete="off"
          />
        </div>

        <table className="line-items-table">
          <thead>
            <tr>
              <th style={{ width: '5%' }}>#</th>
              <th style={{ width: '40%' }}>SKU_ID</th>
              <th style={{ width: '15%' }}>QTY</th>
              <th style={{ width: '20%' }}>UNIT_PRICE</th>
              <th style={{ width: '20%', textAlign: 'right' }}>L_TOTAL</th>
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
                    {lTotal.toFixed(2)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        <div className="total-row">
          <span>SUBTOTAL:</span>
          <span className="total-amount">Rs. {totalAmount.toFixed(2)}</span>
        </div>

        <div className="status-bar">
          <div>[CTRL+S] to SUBMIT</div>
          <div className="mode-indicator">MODE: INSERT</div>
        </div>
      </form>
    </div>
  );
};
