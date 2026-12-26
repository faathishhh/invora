
import api from "../../../lib/axios";

export const invoicePdfService = {
  download: async (backendId: number): Promise<void> => {
    const response = await api.get(
      `invoices/${backendId}/download-pdf/`,
      {
        responseType: "blob",
      }
    );

    const blob = new Blob([response.data], {
      type: "application/pdf",
    });

    const url = window.URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.download = `INVORA-Invoice-${backendId}.pdf`;

    document.body.appendChild(link);
    link.click();
    link.remove();

    window.URL.revokeObjectURL(url);
  },
};
