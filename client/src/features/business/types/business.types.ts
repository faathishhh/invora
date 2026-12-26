
export interface BusinessSettings {
  id?: number;
  name: string;
  email: string;
  phone: string;
  address: string;
  website: string;
  taxNumber: string;
  logo: string;
  bankName: string;
  accountName: string;
  accountNumber: string;
  ifscCode: string;
  upiId: string;
  paymentTerms: string;
  footer: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface BusinessSettingsResponse {
  id: number;
  name: string;
  email: string;
  phone: string;
  address: string;
  website: string;
  tax_number: string;
  logo: string;
  bank_name: string;
  account_name: string;
  account_number: string;
  ifsc_code: string;
  upi_id: string;
  payment_terms: string;
  footer: string;
  created_at: string;
  updated_at: string;
}
