
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { paymentService } from "../services/payment.service";
import type { PaymentPayload } from "../types/payment.types";

export const PAYMENTS_QUERY_KEY = ["payments"];

export const usePayments = () => {
  return useQuery({
    queryKey: PAYMENTS_QUERY_KEY,
    queryFn: paymentService.getAll,
  });
};

export const useCreatePayment = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: PaymentPayload) =>
      paymentService.create(data),

    onSuccess: async () => {
      // Refresh payment history.
      await queryClient.invalidateQueries({
        queryKey: PAYMENTS_QUERY_KEY,
      });

      // Refresh invoice list and invoice detail queries.
      await queryClient.invalidateQueries({
        queryKey: ["invoices"],
      });
    },
  });
};
