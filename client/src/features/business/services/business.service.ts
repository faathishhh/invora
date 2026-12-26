
import api from "../../../lib/axios";

import type {
  BusinessSettings,
  BusinessSettingsResponse,
} from "../types/business.types";

const mapBusinessSettings = (
  data: BusinessSettingsResponse
): BusinessSettings => ({
  id: data.id,
  name: data.name,
  email: data.email,
  phone: data.phone,
  address: data.address,
  website: data.website,
  taxNumber: data.tax_number,
  logo: data.logo,
  bankName: data.bank_name,
  accountName: data.account_name,
  accountNumber: data.account_number,
  ifscCode: data.ifsc_code,
  upiId: data.upi_id,
  paymentTerms: data.payment_terms,
  footer: data.footer,
  createdAt: data.created_at,
  updatedAt: data.updated_at,
});

const mapToApi = (data: BusinessSettings) => ({
  name: data.name,
  email: data.email,
  phone: data.phone,
  address: data.address,
  website: data.website,
  tax_number: data.taxNumber,
  logo: data.logo,
  bank_name: data.bankName,
  account_name: data.accountName,
  account_number: data.accountNumber,
  ifsc_code: data.ifscCode,
  upi_id: data.upiId,
  payment_terms: data.paymentTerms,
  footer: data.footer,
});

export const businessService = {
  get: async (): Promise<BusinessSettings> => {
    const response = await api.get<BusinessSettingsResponse>("business/");
    return mapBusinessSettings(response.data);
  },

  update: async (data: BusinessSettings): Promise<BusinessSettings> => {
    const response = await api.patch<BusinessSettingsResponse>(
      "business/",
      mapToApi(data)
    );

    return mapBusinessSettings(response.data);
  },
};
