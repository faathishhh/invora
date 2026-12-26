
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
  });
};

export const useInvoice = (id: number) => {
  return useQuery({
    queryKey: [...INVOICES_QUERY_KEY, id],
    queryFn: () => invoiceService.getById(id),
    enabled: Number.isFinite(id) && id > 0,
  });
};

export const useCreateInvoice = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: InvoicePayload) =>
      invoiceService.create(data),

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: INVOICES_QUERY_KEY,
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

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: INVOICES_QUERY_KEY,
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
      });
    },
  });
};
 