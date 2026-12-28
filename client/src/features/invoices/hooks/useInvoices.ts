
import {
  useQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";

import { invoiceService } from "../services/invoice.service";
import type { InvoicePayload } from "../types/invoice.types";

export const INVOICES_QUERY_KEY = ["invoices"];

export const useInvoices = () => {
  return useQuery({
    queryKey: INVOICES_QUERY_KEY,
    queryFn: invoiceService.getAll,
    staleTime: 5 * 60 * 1000,
  });
};

export const useInvoice = (backendId: number) => {
  return useQuery({
    queryKey: [...INVOICES_QUERY_KEY, "detail", backendId],
    queryFn: () => invoiceService.getById(backendId),
    enabled: Number.isFinite(backendId) && backendId > 0,
    staleTime: 5 * 60 * 1000,
  });
};

export const useCreateInvoice = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: InvoicePayload) =>
      invoiceService.create(data),

    onSuccess: (invoice) => {
      queryClient.setQueryData(
        [...INVOICES_QUERY_KEY, "detail", invoice.backendId],
        invoice,
      );

      queryClient.invalidateQueries({
        queryKey: INVOICES_QUERY_KEY,
        refetchType: "active",
      });
    },
  });
};

export const useUpdateInvoice = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      backendId,
      data,
    }: {
      backendId: number;
      data: InvoicePayload;
    }) => invoiceService.update(backendId, data),

    onSuccess: (invoice) => {
      queryClient.setQueryData(
        [...INVOICES_QUERY_KEY, "detail", invoice.backendId],
        invoice,
      );

      queryClient.invalidateQueries({
        queryKey: INVOICES_QUERY_KEY,
        refetchType: "active",
      });
    },
  });
};

export const useDeleteInvoice = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (backendId: number) =>
      invoiceService.delete(backendId),

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: INVOICES_QUERY_KEY,
        refetchType: "active",
      });
    },
  });
};
