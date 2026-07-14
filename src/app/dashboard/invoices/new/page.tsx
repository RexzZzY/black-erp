'use client';

import React from 'react';
import { InvoiceEntry } from '@/components/InvoiceEntry';
import Link from 'next/link';
import { buttonVariants } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function NewInvoicePage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4 border-b border-border pb-5">
        <Link 
          href="/dashboard/invoices" 
          className={cn(buttonVariants({ variant: "outline", size: "sm" }), "cursor-pointer")}
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back
        </Link>
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Invoice Entry</h1>
          <p className="text-muted-foreground text-sm">Log a new sales transaction</p>
        </div>
      </div>

      <InvoiceEntry />
    </div>
  );
}
