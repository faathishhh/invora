
import JSZip from "jszip";

import { invoiceService } from "./invoice.service";
import { invoicePdfService } from "./invoice-pdf.service";

import type { Invoice } from "../types/invoice.types";

export type InvoiceZipProgress = {
  stage: "pdf" | "zip";
  current: number;
  total: number;
  invoiceName?: string;
};

type ProgressCallback = (progress: InvoiceZipProgress) => void;

const getInvoiceClientId = (invoice: Invoice): string => {
  const client: any = invoice.selectedClient || invoice.client || {};

  return String(
    invoice.clientId ??
      client?.id ??
      client?._id ??
      "unassigned",
  );
};

const getInvoiceClientName = (invoice: Invoice): string => {
  const client: any = invoice.selectedClient || invoice.client || {};

  return (
    client?.name ||
    client?.company ||
    client?.company_name ||
    "Unassigned Client"
  );
};

const getInvoiceDate = (invoice: Invoice): string =>
  String(invoice.invoiceDate || "").slice(0, 10);

const filterInvoicesByDate = (
  invoices: Invoice[],
  from?: string,
  to?: string,
): Invoice[] => {
  return invoices.filter((invoice) => {
    const date = getInvoiceDate(invoice);

    if (!date) return !from && !to;
    if (from && date < from) return false;
    if (to && date > to) return false;

    return true;
  });
};

const safeFileName = (value: string): string => {
  return (
    value
      .replace(/[<>:"/\\|?*\x00-\x1F]/g, "-")
      .replace(/\s+/g, "_")
      .replace(/-+/g, "-")
      .replace(/^[-_.]+|[-_.]+$/g, "")
      .slice(0, 100) || "Invoice"
  );
};

const downloadBlob = (blob: Blob, filename: string): void => {
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = filename;

  document.body.appendChild(link);
  link.click();
  link.remove();

  window.setTimeout(() => {
    window.URL.revokeObjectURL(url);
  }, 1500);
};

const createInvoiceFilename = (invoice: Invoice): string => {
  const number =
    invoice.invoiceNumber ||
    invoice.id ||
    invoice.backendId ||
    "Invoice";

  return `${safeFileName(String(number))}.pdf`;
};

const yieldToBrowser = (): Promise<void> =>
  new Promise((resolve) => {
    window.requestAnimationFrame(() => resolve());
  });

const addInvoicesToZip = async (
  zip: JSZip,
  invoices: Invoice[],
  folder?: JSZip,
  onProgress?: ProgressCallback,
  startingCount = 0,
  totalCount = invoices.length,
): Promise<number> => {
  const target = folder || zip;
  const usedNames = new Set<string>();

  let completed = startingCount;

  for (const invoice of invoices) {
    const pdfBlob = await invoicePdfService.createBlob(invoice);

    let filename = createInvoiceFilename(invoice);
    const originalFilename = filename;
    let duplicate = 1;

    while (usedNames.has(filename)) {
      filename = originalFilename.replace(
        /\.pdf$/i,
        `_${duplicate}.pdf`,
      );
      duplicate += 1;
    }

    usedNames.add(filename);
    target.file(filename, pdfBlob);

    completed += 1;

    onProgress?.({
      stage: "pdf",
      current: completed,
      total: totalCount,
      invoiceName: filename,
    });

    await yieldToBrowser();
  }

  return completed;
};

const generateAndDownloadZip = async (
  zip: JSZip,
  filename: string,
  onProgress?: ProgressCallback,
): Promise<void> => {
  const blob = await zip.generateAsync(
    {
      type: "blob",
      compression: "STORE",
    },
    (metadata) => {
      onProgress?.({
        stage: "zip",
        current: Math.round(metadata.percent),
        total: 100,
      });
    },
  );

  downloadBlob(blob, filename);
};

export const invoiceZipService = {
  downloadClientInvoicesZip: async (
    clientId: number,
    from?: string,
    to?: string,
    onProgress?: ProgressCallback,
  ): Promise<void> => {
    const allInvoices = await invoiceService.getAll();

    const matchingInvoices = filterInvoicesByDate(
      allInvoices.filter(
        (invoice) =>
          getInvoiceClientId(invoice) === String(clientId),
      ),
      from,
      to,
    );

    if (matchingInvoices.length === 0) {
      throw new Error(
        "No invoices found for this client in the selected date range.",
      );
    }

    const zip = new JSZip();

    await addInvoicesToZip(
      zip,
      matchingInvoices,
      undefined,
      onProgress,
      0,
      matchingInvoices.length,
    );

    await generateAndDownloadZip(
      zip,
      `INVORA_Client_${clientId}_Invoices.zip`,
      onProgress,
    );
  },

  downloadAllInvoicesZip: async (
    from?: string,
    to?: string,
    onProgress?: ProgressCallback,
  ): Promise<void> => {
    const allInvoices = await invoiceService.getAll();

    const matchingInvoices = filterInvoicesByDate(
      allInvoices,
      from,
      to,
    );

    if (matchingInvoices.length === 0) {
      throw new Error(
        "No invoices found in the selected date range.",
      );
    }

    const zip = new JSZip();

    const groupedInvoices = new Map<
      string,
      {
        name: string;
        invoices: Invoice[];
      }
    >();

    for (const invoice of matchingInvoices) {
      const clientId = getInvoiceClientId(invoice);
      const clientName = getInvoiceClientName(invoice);

      if (!groupedInvoices.has(clientId)) {
        groupedInvoices.set(clientId, {
          name: clientName,
          invoices: [],
        });
      }

      groupedInvoices.get(clientId)!.invoices.push(invoice);
    }

    let completed = 0;
    const total = matchingInvoices.length;

    for (const [clientId, group] of groupedInvoices) {
      const folderName =
        `${safeFileName(group.name)}_${safeFileName(clientId)}`;

      const folder = zip.folder(folderName);

      if (!folder) {
        throw new Error(
          `Could not create ZIP folder for ${group.name}.`,
        );
      }

      completed = await addInvoicesToZip(
        zip,
        group.invoices,
        folder,
        onProgress,
        completed,
        total,
      );
    }

    await generateAndDownloadZip(
      zip,
      "INVORA_All_Clients_Invoices.zip",
      onProgress,
    );
  },
};
