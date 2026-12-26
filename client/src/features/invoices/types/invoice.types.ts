
export interface InvoiceItem {
  id: string | number;
  description: string;
  quantity: number | string;
  rate: number | string;
  taxRate: number | string;
  [key: string]: any;
}

export interface InvoicePayment {
  id?: string | number;
  date?: string;
  method?: string;
  amount?: number | string;
  transactionId?: string;
  reference?: string;
  transactionReference?: string;
  [key: string]: any;
}

export interface Invoice {
  // Frontend invoice number, e.g. INV-2026-001
  id: string;
  invoiceNumber: string;

  // Numeric Django database ID
  backendId: number;

  clientId: string | number | null;
  client?: Record<string, any>;
  selectedClient?: Record<string, any> | null;
  company?: Record<string, any>;

  invoiceDate: string;
  dueDate: string;
  paymentTerms: string;

  items: InvoiceItem[];

  discountType: "percentage" | "fixed";
  discount: number | string;
  discountAmount: number;

  subtotal: number;
  taxableAmount: number;
  taxAmount: number;

  grandTotal: number;
  total: number;

  amountPaid: number;
  balance: number;

  status: string;
  payments: InvoicePayment[];

  notes: string;
  terms: string;
  invoiceType: string;

  // Craft.js saved layout
  design: Record<string, any>;

  createdAt: string;
  updatedAt: string;

  [key: string]: any;
}

export type InvoicePayload = Partial<
  Omit<Invoice, "backendId" | "createdAt" | "updatedAt">
>;
