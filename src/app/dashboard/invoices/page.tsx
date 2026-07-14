'use client';

import React, { useEffect, useState } from 'react';
import { getInvoices, updateInvoicePaidStatus, InvoiceData } from '@/services/invoiceService';
import Link from 'next/link';

export default function InvoicesPage() {
  const [invoices, setInvoices] = useState<InvoiceData[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'PAID' | 'UNPAID'>('ALL');
  const [loading, setLoading] = useState(true);
  const [expandedInvoiceId, setExpandedInvoiceId] = useState<string | null>(null);

  const fetchInvoicesList = async () => {
    setLoading(true);
    try {
      const list = await getInvoices();
      setInvoices(list);
    } catch (err) {
      console.error('Error fetching invoices:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInvoicesList();
  }, []);

  const handleTogglePaidStatus = async (id: string, currentStatus: 'PAID' | 'UNPAID') => {
    const nextStatus = currentStatus === 'PAID' ? 'UNPAID' : 'PAID';
    try {
      await updateInvoicePaidStatus(id, nextStatus === 'PAID');
      setInvoices(prev => prev.map(inv => inv.id === id ? { ...inv, paid_status: nextStatus } : inv));
    } catch (err) {
      console.error('Error updating paid status:', err);
      alert('Failed to update invoice status.');
    }
  };

  const filteredInvoices = invoices.filter(inv => {
    const matchesSearch = inv.invoice_no.toLowerCase().includes(search.toLowerCase()) ||
                          inv.store_name.toLowerCase().includes(search.toLowerCase()) ||
                          inv.agent_name.toLowerCase().includes(search.toLowerCase());
    
    const matchesStatus = statusFilter === 'ALL' || inv.paid_status === statusFilter;
    
    return matchesSearch && matchesStatus;
  });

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
          SALES_LEDGER // INVOICES
        </h1>
        <Link href="/dashboard/invoices/new" style={{
          background: '#00ffcc',
          color: '#0d0d0d',
          border: 'none',
          padding: '8px 16px',
          fontFamily: 'monospace',
          fontWeight: 'bold',
          cursor: 'pointer',
          textTransform: 'uppercase',
          fontSize: '0.85rem',
          textDecoration: 'none'
        }}>
          [+ New Invoice]
        </Link>
      </div>

      {/* Filter and Search controls */}
      <div style={{
        display: 'flex',
        gap: '20px',
        marginBottom: '30px',
        alignItems: 'center'
      }}>
        <input 
          type="text" 
          className="input-control" 
          value={search} 
          onChange={(e) => setSearch(e.target.value)} 
          placeholder="SEARCH BY INVOICE NO, STORE OR AGENT..." 
          style={{ flex: 1 }}
        />

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as any)}
          style={{
            background: 'transparent',
            color: 'var(--text-color)',
            border: '1px solid var(--border-color)',
            padding: '10px 14px',
            fontSize: '0.95rem',
            outline: 'none',
            borderRadius: '2px',
            height: '42px',
            cursor: 'pointer'
          }}
        >
          <option value="ALL" style={{ background: '#000' }}>STATUS: ALL</option>
          <option value="PAID" style={{ background: '#000' }}>STATUS: PAID</option>
          <option value="UNPAID" style={{ background: '#000' }}>STATUS: UNPAID</option>
        </select>
      </div>

      {/* Invoices List Table */}
      <div style={{
        border: '1px solid #333',
        background: '#000',
        padding: '20px',
        borderRadius: '4px'
      }}>
        {loading ? (
          <div style={{ fontFamily: 'monospace', color: '#888' }}>[LOADING_SALES_LOGS...]</div>
        ) : filteredInvoices.length === 0 ? (
          <div style={{ color: '#666', fontStyle: 'italic', padding: '10px 0' }}>
            No invoice records found.
          </div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid #333', color: '#888', textTransform: 'uppercase' }}>
                <th style={{ textAlign: 'left', padding: '12px' }}>INV_NO</th>
                <th style={{ textAlign: 'left', padding: '12px' }}>STORE / PARTNER</th>
                <th style={{ textAlign: 'left', padding: '12px' }}>AGENT</th>
                <th style={{ textAlign: 'left', padding: '12px' }}>DATE</th>
                <th style={{ textAlign: 'right', padding: '12px' }}>COMMISSION</th>
                <th style={{ textAlign: 'right', padding: '12px' }}>TOTAL BILL</th>
                <th style={{ textAlign: 'center', padding: '12px' }}>STATUS</th>
                <th style={{ width: '120px' }}></th>
              </tr>
            </thead>
            <tbody>
              {filteredInvoices.map((inv) => {
                const isExpanded = expandedInvoiceId === inv.id;
                return (
                  <React.Fragment key={inv.id}>
                    <tr style={{ borderBottom: '1px solid #151515', color: '#f2f2f2' }}>
                      <td style={{ padding: '12px', color: '#00ffcc', fontWeight: 'bold' }}>{inv.invoice_no}</td>
                      <td style={{ padding: '12px' }}>{inv.store_name}</td>
                      <td style={{ padding: '12px', color: '#888' }}>{inv.agent_name}</td>
                      <td style={{ padding: '12px' }}>
                        {inv.timestamp?.seconds 
                          ? new Date(inv.timestamp.seconds * 1000).toLocaleDateString()
                          : new Date().toLocaleDateString()}
                      </td>
                      <td style={{ padding: '12px', textAlign: 'right', color: '#ffff33', fontFamily: 'monospace' }}>
                        Rs. {inv.commission_total.toFixed(2)}
                      </td>
                      <td style={{ padding: '12px', textAlign: 'right', fontWeight: 'bold', fontFamily: 'monospace' }}>
                        Rs. {inv.total_amount.toFixed(2)}
                      </td>
                      <td style={{ padding: '12px', textAlign: 'center' }}>
                        <button
                          onClick={() => handleTogglePaidStatus(inv.id!, inv.paid_status)}
                          style={{
                            background: 'transparent',
                            color: inv.paid_status === 'PAID' ? '#00ffcc' : '#ff3333',
                            border: `1px solid ${inv.paid_status === 'PAID' ? '#00ffcc' : '#ff3333'}`,
                            fontSize: '0.75rem',
                            padding: '3px 8px',
                            borderRadius: '2px',
                            cursor: 'pointer',
                            textTransform: 'uppercase',
                            fontFamily: 'monospace'
                          }}
                          title="Click to toggle status"
                        >
                          {inv.paid_status}
                        </button>
                      </td>
                      <td style={{ padding: '12px', textAlign: 'right' }}>
                        <button
                          onClick={() => setExpandedInvoiceId(isExpanded ? null : inv.id!)}
                          style={{
                            background: '#222',
                            color: '#ccc',
                            border: '1px solid #444',
                            padding: '3px 8px',
                            borderRadius: '2px',
                            cursor: 'pointer',
                            fontSize: '0.75rem',
                            fontFamily: 'monospace'
                          }}
                        >
                          {isExpanded ? '[Hide]' : '[Details]'}
                        </button>
                      </td>
                    </tr>
                    
                    {/* Expanded details row */}
                    {isExpanded && (
                      <tr>
                        <td colSpan={8} style={{ padding: '15px 30px', background: '#090909', borderBottom: '1px solid #222' }}>
                          <div style={{ color: '#00ffcc', fontSize: '0.8rem', textTransform: 'uppercase', marginBottom: '8px', letterSpacing: '0.05em' }}>
                            Line Items Breakdown:
                          </div>
                          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem' }}>
                            <thead>
                              <tr style={{ borderBottom: '1px dashed #222', color: '#666', textTransform: 'uppercase' }}>
                                <th style={{ textAlign: 'left', padding: '6px 0' }}>SKU_ID</th>
                                <th style={{ textAlign: 'left', padding: '6px 0' }}>PRODUCT</th>
                                <th style={{ textAlign: 'center', padding: '6px 0' }}>WEIGHT</th>
                                <th style={{ textAlign: 'center', padding: '6px 0' }}>QTY</th>
                                <th style={{ textAlign: 'right', padding: '6px 0' }}>UNIT_PRICE</th>
                                <th style={{ textAlign: 'right', padding: '6px 0' }}>LINE_TOTAL</th>
                              </tr>
                            </thead>
                            <tbody>
                              {inv.line_items.map((item, idx) => (
                                <tr key={idx} style={{ color: '#eee' }}>
                                  <td style={{ padding: '6px 0', fontFamily: 'monospace' }}>{item.sku_id}</td>
                                  <td style={{ padding: '6px 0' }}>{item.product_name}</td>
                                  <td style={{ padding: '6px 0', textAlign: 'center' }}>{item.weight_category}</td>
                                  <td style={{ padding: '6px 0', textAlign: 'center', fontFamily: 'monospace' }}>{item.qty}</td>
                                  <td style={{ padding: '6px 0', textAlign: 'right', fontFamily: 'monospace' }}>Rs. {item.unit_price.toFixed(2)}</td>
                                  <td style={{ padding: '6px 0', textAlign: 'right', fontFamily: 'monospace', fontWeight: 'bold' }}>Rs. {(item.qty * item.unit_price).toFixed(2)}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
