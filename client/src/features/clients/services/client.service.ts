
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
};
