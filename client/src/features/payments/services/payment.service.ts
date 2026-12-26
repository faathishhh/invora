
import api from "../../../lib/axios";

import type {
  Payment,
  PaymentPayload,
  DjangoPaymentResponse,
} from "../types/payment.types";

const mapPayment = (data: DjangoPaymentResponse): Payment => ({
  id: data.id,
  invoice: data.invoice,
  invoiceNumber: data.invoice_number,
  amount: Number(data.amount || 0),
  paymentDate: data.payment_date,
  paymentMethod: data.payment_method,
  reference: data.reference || "",
  notes: data.notes || "",
  createdAt: data.created_at,
  updatedAt: data.updated_at,
});

export const paymentService = {
  getAll: async (): Promise<Payment[]> => {
    const response = await api.get<DjangoPaymentResponse[]>(
      "payments/",
    );

    return response.data.map(mapPayment);
  },

  create: async (data: PaymentPayload): Promise<Payment> => {
    const response = await api.post<DjangoPaymentResponse>(
      "payments/",
      data,
    );

    return mapPayment(response.data);
  },
};

