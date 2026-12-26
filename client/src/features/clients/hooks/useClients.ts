
import {
  useQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";

import { clientService } from "../services/client.service";
import type { ClientPayload } from "../types/client.types";

export const CLIENTS_QUERY_KEY = ["clients"];

export const useClients = () => {
  return useQuery({
    queryKey: CLIENTS_QUERY_KEY,
    queryFn: clientService.getAll,
  });
};

export const useCreateClient = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: ClientPayload) => clientService.create(data),

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: CLIENTS_QUERY_KEY,
      });
    },
  });
};

export const useUpdateClient = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      data,
    }: {
      id: number;
      data: ClientPayload;
    }) => clientService.update(id, data),

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: CLIENTS_QUERY_KEY,
      });
    },
  });
};

export const useDeleteClient = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => clientService.delete(id),

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: CLIENTS_QUERY_KEY,
      });
    },
  });
};
