
import api from "../../../lib/axios";

import type {
  Invoice,
  InvoicePayload,
} from "../types/invoice.types";

interface DjangoInvoiceResponse {
  id: number;
  invoice_number: string;
  client: number | null;
  client_snapshot: Record<string, any>;
  company_snapshot: Record<string, any>;
  invoice_date: string;
  due_date: string;
  payment_terms: string;
  items: any[];
  discount_type: string;
  discount: string | number;
  subtotal: string | number;
  discount_amount: string | number;
  taxable_amount: string | number;
  tax_amount: string | number;
  grand_total: string | number;
  amount_paid: string | number;
  balance: string | number;
  status: string;
  payments: any[];
  notes: string;
  terms: string;
  invoice_type: string;
  design: Record<string, any>;
  created_at: string;
  updated_at: string;
}

// Convert Django response into frontend format
const mapInvoice = (data: DjangoInvoiceResponse): Invoice => {
  const total = Number(data.grand_total || 0);
  const paid = Number(data.amount_paid || 0);

  return {
    id: data.invoice_number,
    invoiceNumber: data.invoice_number,
    backendId: data.id,

    clientId: data.client,
    client: data.client_snapshot || {},
    selectedClient: data.client_snapshot || null,

    company: data.company_snapshot || {},

    invoiceDate: data.invoice_date,
    dueDate: data.due_date,
    paymentTerms: data.payment_terms,

    items: data.items || [],

    discountType:
      data.discount_type === "fixed" ? "fixed" : "percentage",

    discount: Number(data.discount || 0),
    discountAmount: Number(data.discount_amount || 0),

    subtotal: Number(data.subtotal || 0),
    taxableAmount: Number(data.taxable_amount || 0),
    taxAmount: Number(data.tax_amount || 0),

    grandTotal: total,
    total,

    amountPaid: paid,
    balance: Number(data.balance ?? Math.max(0, total - paid)),

    status: data.status,
    payments: data.payments || [],

    notes: data.notes || "",
    terms: data.terms || "",
    invoiceType: data.invoice_type || "Standard",

    design: data.design || {},

    createdAt: data.created_at,
    updatedAt: data.updated_at,
  };
};

// Convert frontend invoice data into Django format
const mapInvoicePayload = (data: InvoicePayload) => {
  const payload: Record<string, any> = {};

  // Only send invoice number when one is available.
  // Django generates it automatically for new invoices.
  const invoiceNumber = data.invoiceNumber || data.id;

  if (invoiceNumber) {
    payload.invoice_number = invoiceNumber;
  }

  if (data.clientId !== undefined) {
    payload.client = data.clientId
      ? Number(data.clientId)
      : null;
  }

  if (
    data.selectedClient !== undefined ||
    data.client !== undefined
  ) {
    payload.client_snapshot =
      data.selectedClient ?? data.client ?? {};
  }

  if (data.company !== undefined) {
    payload.company_snapshot = data.company ?? {};
  }

  if (data.invoiceDate !== undefined) {
    payload.invoice_date = data.invoiceDate;
  }

  if (data.dueDate !== undefined) {
    payload.due_date = data.dueDate;
  }

  if (data.paymentTerms !== undefined) {
    payload.payment_terms = data.paymentTerms;
  }

  if (data.items !== undefined) {
    payload.items = data.items;
  }

  if (data.discountType !== undefined) {
    payload.discount_type = data.discountType;
  }

  if (data.discount !== undefined) {
    payload.discount = data.discount;
  }

  if (data.subtotal !== undefined) {
    payload.subtotal = data.subtotal;
  }

  if (data.discountAmount !== undefined) {
    payload.discount_amount = data.discountAmount;
  }

  if (data.taxableAmount !== undefined) {
    payload.taxable_amount = data.taxableAmount;
  }

  if (data.taxAmount !== undefined) {
    payload.tax_amount = data.taxAmount;
  }

  if (
    data.grandTotal !== undefined ||
    data.total !== undefined
  ) {
    payload.grand_total = data.grandTotal ?? data.total;
  }

  if (data.amountPaid !== undefined) {
    payload.amount_paid = data.amountPaid;
  }

  if (data.balance !== undefined) {
    payload.balance = data.balance;
  }

  if (data.status !== undefined) {
    payload.status = data.status;
  }

  // Do not send an empty payment array during partial updates.
  if (data.payments !== undefined) {
    payload.payments = data.payments;
  }

  if (data.notes !== undefined) {
    payload.notes = data.notes;
  }

  if (data.terms !== undefined) {
    payload.terms = data.terms;
  }

  if (data.invoiceType !== undefined) {
    payload.invoice_type = data.invoiceType;
  }

  if (data.design !== undefined) {
    payload.design = data.design;
  }

  return payload;
};

const downloadBlob = (blob: Blob, filename: string) => {
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = filename;

  document.body.appendChild(link);
  link.click();
  link.remove();

  window.URL.revokeObjectURL(url);
};

export const invoiceService = {
  getAll: async (): Promise<Invoice[]> => {
    const response = await api.get<DjangoInvoiceResponse[]>(
      "invoices/",
    );

    return response.data.map(mapInvoice);
  },

  downloadAllInvoicesZip: async (
  from?: string,
  to?: string,
): Promise<void> => {
  const response = await api.get(
    "invoices/export-all/",
    {
      params: {
        ...(from ? { from } : {}),
        ...(to ? { to } : {}),
      },
      responseType: "blob",
    },
  );

  downloadBlob(
    response.data,
    "INVORA_All_Clients_Invoices.zip",
  );
},

  getById: async (id: number): Promise<Invoice> => {
    const response = await api.get<DjangoInvoiceResponse>(
      `invoices/${id}/`,
    );

    return mapInvoice(response.data);
  },

  create: async (data: InvoicePayload): Promise<Invoice> => {
    const response = await api.post<DjangoInvoiceResponse>(
      "invoices/",
      mapInvoicePayload(data),
    );

    return mapInvoice(response.data);
  },

  update: async (
    backendId: number,
    data: InvoicePayload,
  ): Promise<Invoice> => {
    const response = await api.patch<DjangoInvoiceResponse>(
      `invoices/${backendId}/`,
      mapInvoicePayload(data),
    );

    return mapInvoice(response.data);
  },

  delete: async (backendId: number): Promise<void> => {
    await api.delete(`invoices/${backendId}/`);
  },
};

