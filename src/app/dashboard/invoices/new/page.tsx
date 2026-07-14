'use client';

import React from 'react';
import { InvoiceEntry } from '@/components/InvoiceEntry';
import Link from 'next/link';

export default function NewInvoicePage() {
  return (
    <div>
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: '20px',
        borderBottom: '1px dashed #333',
        paddingBottom: '15px',
        marginBottom: '30px'
      }}>
        <Link href="/dashboard/invoices" style={{
          color: '#aaa',
          textDecoration: 'none',
          fontSize: '0.9rem',
          fontFamily: 'monospace',
          border: '1px solid #333',
          padding: '4px 10px',
          borderRadius: '2px',
          background: '#111'
        }}>
          &lt;- BACK
        </Link>
        <h1 style={{ margin: 0, textTransform: 'uppercase', color: '#00ffcc', fontSize: '1.5rem', letterSpacing: '0.05em' }}>
          NEW_INVOICE_TRANSACTION
        </h1>
      </div>

      <InvoiceEntry />
    </div>
  );
}
