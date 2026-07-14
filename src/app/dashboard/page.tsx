'use client';

import React, { useEffect, useState } from 'react';
import { getInvoices, InvoiceData } from '@/services/invoiceService';
import { getStockLevels, StockLevel } from '@/services/stockService';
import Link from 'next/link';

export default function DashboardPage() {
  const [invoices, setInvoices] = useState<InvoiceData[]>([]);
  const [stockLevels, setStockLevels] = useState<StockLevel[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [invoiceList, stockList] = await Promise.all([
          getInvoices(),
          getStockLevels()
        ]);
        setInvoices(invoiceList);
        setStockLevels(stockList);
      } catch (err) {
        console.error('Error fetching dashboard statistics:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) {
    return (
      <div style={{ fontFamily: 'monospace', color: '#00ffcc' }}>
        [FETCHING_SYSTEM_DATA...]
      </div>
    );
  }

  // Aggregate stats
  const totalSales = invoices.reduce((acc, inv) => acc + inv.total_amount, 0);
  const unpaidSales = invoices.filter(inv => inv.paid_status === 'UNPAID')
                              .reduce((acc, inv) => acc + inv.total_amount, 0);
  const totalCommissions = invoices.reduce((acc, inv) => acc + inv.commission_total, 0);
  
  // Calculate active stock valuation (using 500 LKR default placeholder for pricing if average is 0)
  const totalStockValuation = stockLevels.reduce((acc, item) => {
    const unitPrice = item.average_selling_price || 500; // Placeholder default price
    return acc + (item.current_stock * unitPrice);
  }, 0);

  const stats = [
    { label: 'TOTAL SALES', value: `Rs. ${totalSales.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, color: '#00ffcc' },
    { label: 'UNPAID INVOICES', value: `Rs. ${unpaidSales.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, color: '#ff3333' },
    { label: 'PARTNER COMMISSIONS', value: `Rs. ${totalCommissions.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, color: '#ffff33' },
    { label: 'STOCK HOLDING VALUE', value: `Rs. ${totalStockValuation.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, color: '#3399ff' }
  ];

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
          CONTROL_CENTER // DASHBOARD
        </h1>
        <div style={{ fontSize: '0.85rem', color: '#888' }}>
          LAST_REFRESH: {new Date().toLocaleTimeString()}
        </div>
      </div>

      {/* Grid Stats */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
        gap: '20px',
        marginBottom: '40px'
      }}>
        {stats.map((stat, idx) => (
          <div key={idx} style={{
            border: '1px solid #333',
            background: '#000',
            padding: '20px',
            borderRadius: '4px',
            boxShadow: '0 4px 10px rgba(0,0,0,0.5)',
            borderTop: `4px solid ${stat.color}`
          }}>
            <div style={{ fontSize: '0.8rem', color: '#888', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '8px' }}>
              {stat.label}
            </div>
            <div style={{ fontSize: '1.25rem', fontWeight: 'bold', color: stat.color, fontFamily: 'monospace' }}>
              {stat.value}
            </div>
          </div>
        ))}
      </div>

      {/* Quick Action Commands */}
      <div style={{
        border: '1px solid #333',
        background: '#000',
        padding: '20px',
        borderRadius: '4px',
        marginBottom: '40px'
      }}>
        <div style={{ color: '#00ffcc', marginBottom: '15px', textTransform: 'uppercase', fontSize: '0.9rem', letterSpacing: '0.05em' }}>
          &gt;_ QUICK_ACTIONS
        </div>
        <div style={{ display: 'flex', gap: '15px', flexWrap: 'wrap' }}>
          <Link href="/dashboard/invoices/new" style={{
            color: '#0d0d0d',
            background: '#00ffcc',
            padding: '10px 20px',
            textDecoration: 'none',
            fontSize: '0.9rem',
            fontWeight: 'bold',
            borderRadius: '2px',
            fontFamily: 'monospace',
            textTransform: 'uppercase'
          }}>
            Create New Invoice
          </Link>
          <Link href="/dashboard/stock" style={{
            color: '#00ffcc',
            border: '1px solid #00ffcc',
            background: 'transparent',
            padding: '9px 19px',
            textDecoration: 'none',
            fontSize: '0.9rem',
            borderRadius: '2px',
            fontFamily: 'monospace',
            textTransform: 'uppercase'
          }}>
            Adjust/Replenish Stock
          </Link>
          <Link href="/dashboard/dealers" style={{
            color: '#f2f2f2',
            border: '1px solid #333',
            background: '#111',
            padding: '9px 19px',
            textDecoration: 'none',
            fontSize: '0.9rem',
            borderRadius: '2px',
            fontFamily: 'monospace',
            textTransform: 'uppercase'
          }}>
            Register Dealer Store
          </Link>
        </div>
      </div>

      {/* Recent Invoices Log */}
      <div style={{
        border: '1px solid #333',
        background: '#000',
        padding: '20px',
        borderRadius: '4px'
      }}>
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '15px',
          borderBottom: '1px solid #111',
          paddingBottom: '10px'
        }}>
          <span style={{ color: '#00ffcc', textTransform: 'uppercase', fontSize: '0.9rem', letterSpacing: '0.05em' }}>
            RECENT_TRANSACTION_LEDGER
          </span>
          <Link href="/dashboard/invoices" style={{ color: '#aaa', fontSize: '0.8rem', textDecoration: 'underline' }}>
            View All Invoices
          </Link>
        </div>

        {invoices.length === 0 ? (
          <div style={{ color: '#666', fontSize: '0.9rem', fontStyle: 'italic', padding: '10px 0' }}>
            No sales logged. Initiate a transaction above.
          </div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid #333', color: '#888', textTransform: 'uppercase' }}>
                <th style={{ textAlign: 'left', padding: '10px' }}>INV_NO</th>
                <th style={{ textAlign: 'left', padding: '10px' }}>STORE / CUSTOMER</th>
                <th style={{ textAlign: 'left', padding: '10px' }}>DATE</th>
                <th style={{ textAlign: 'right', padding: '10px' }}>TOTAL_BILL</th>
                <th style={{ textAlign: 'center', padding: '10px' }}>STATUS</th>
              </tr>
            </thead>
            <tbody>
              {invoices.slice(0, 5).map((inv, idx) => (
                <tr key={idx} style={{ borderBottom: '1px solid #151515', color: '#f2f2f2' }}>
                  <td style={{ padding: '10px', color: '#00ffcc' }}>{inv.invoice_no}</td>
                  <td style={{ padding: '10px' }}>{inv.store_name}</td>
                  <td style={{ padding: '10px' }}>
                    {inv.timestamp?.seconds 
                      ? new Date(inv.timestamp.seconds * 1000).toLocaleDateString()
                      : new Date().toLocaleDateString()}
                  </td>
                  <td style={{ padding: '10px', textAlign: 'right', fontFamily: 'monospace' }}>
                    Rs. {inv.total_amount.toFixed(2)}
                  </td>
                  <td style={{ padding: '10px', textAlign: 'center' }}>
                    <span style={{
                      color: inv.paid_status === 'PAID' ? '#00ffcc' : '#ff3333',
                      border: `1px solid ${inv.paid_status === 'PAID' ? '#00ffcc' : '#ff3333'}`,
                      fontSize: '0.75rem',
                      padding: '2px 6px',
                      borderRadius: '2px',
                      textTransform: 'uppercase'
                    }}>
                      {inv.paid_status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
