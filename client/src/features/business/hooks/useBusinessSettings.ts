
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

import { businessService } from "../services/business.service";
import type { BusinessSettings } from "../types/business.types";

export const BUSINESS_SETTINGS_QUERY_KEY = ["business-settings"];

export const useBusinessSettings = () => {
  return useQuery({
    queryKey: BUSINESS_SETTINGS_QUERY_KEY,
    queryFn: businessService.get,
    staleTime: 5 * 60 * 1000,
  });
};

export const useUpdateBusinessSettings = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: BusinessSettings) => businessService.update(data),

    onSuccess: (updatedSettings) => {
      queryClient.setQueryData(
        BUSINESS_SETTINGS_QUERY_KEY,
        updatedSettings,
      );
    },
  });
};
