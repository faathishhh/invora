
import api from "../../../lib/axios";

import type {
  Client,
  ClientPayload,
} from "../types/client.types";

interface DjangoClientResponse {
  id: number;
  name: string;
  company: string;
  email: string;
  phone: string;
  address: string;
  created_at: string;
  updated_at: string;
}

const mapClient = (client: DjangoClientResponse): Client => ({
  id: client.id,
  name: client.name,
  company: client.company,
  email: client.email,
  phone: client.phone,
  address: client.address,
  createdAt: client.created_at,
  updatedAt: client.updated_at,
});

const downloadBlob = (blob: Blob, filename: string) => {
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = filename;

  document.body.appendChild(link);
  link.click();
  link.remove();

  window.URL.revokeObjectURL(url);
};

export const clientService = {
  getAll: async (): Promise<Client[]> => {
    const response = await api.get<DjangoClientResponse[]>("clients/");

    return response.data.map(mapClient);
  },

  create: async (data: ClientPayload): Promise<Client> => {
    const response = await api.post<DjangoClientResponse>(
      "clients/",
      data,
    );

    return mapClient(response.data);
  },

  update: async (
    id: number,
    data: ClientPayload,
  ): Promise<Client> => {
    const response = await api.patch<DjangoClientResponse>(
      `clients/${id}/`,
      data,
    );

    return mapClient(response.data);
  },

  delete: async (id: number): Promise<void> => {
    await api.delete(`clients/${id}/`);
  },

  downloadInvoicesZip: async (
    clientId: number,
    from?: string,
    to?: string,
  ): Promise<void> => {
    const response = await api.get(
      `clients/${clientId}/invoices/export/`,
      {
        params: {
          ...(from ? { from } : {}),
          ...(to ? { to } : {}),
        },
        responseType: "blob",
      },
    );

    const filename = `INVORA_Client_${clientId}_Invoices.zip`;

    downloadBlob(response.data, filename);
  },
};
