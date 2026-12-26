
export interface Client {
  id: number;
  name: string;
  company: string;
  email: string;
  phone: string;
  address: string;
  createdAt: string;
  updatedAt: string;
}

export interface ClientPayload {
  name: string;
  company?: string;
  email: string;
  phone?: string;
  address?: string;
}
