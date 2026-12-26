
export interface Payment {
  id: number;
  invoice: number;
  invoiceNumber: string;
  amount: number;
  paymentDate: string;
  paymentMethod: string;
  reference: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface PaymentPayload {
  invoice: number;
  amount: number;
  payment_date: string;
  payment_method: string;
  reference?: string;
  notes?: string;
}

export interface DjangoPaymentResponse {
  id: number;
  invoice: number;
  invoice_number: string;
  amount: string | number;
  payment_date: string;
  payment_method: string;
  reference: string;
  notes: string;
  created_at: string;
  updated_at: string;
}
