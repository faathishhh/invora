
import { createElement, type ComponentType } from "react";
import { createRoot } from "react-dom/client";
import html2canvas from "html2canvas-pro";
import { jsPDF } from "jspdf";
import { invoiceService } from "./invoice.service";
import type { Invoice } from "../types/invoice.types";
import { InvoicePreviewLayout } from "../../../pages/InvoiceDesigner";

const A4_WIDTH_PX = 794;

const waitForRender = (): Promise<void> =>
  new Promise((resolve) => {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        resolve();
      });
    });
  });

const waitForImages = async (
  element: HTMLElement,
): Promise<void> => {
  const images = Array.from(element.querySelectorAll("img"));

  await Promise.all(
    images.map((img) => {
      if (img.complete) return Promise.resolve();

      return new Promise<void>((resolve) => {
        let finished = false;

        const finish = () => {
          if (finished) return;
          finished = true;

          window.clearTimeout(timeout);
          img.removeEventListener("load", finish);
          img.removeEventListener("error", finish);

          resolve();
        };

        const timeout = window.setTimeout(finish, 8000);

        img.addEventListener("load", finish, { once: true });
        img.addEventListener("error", finish, { once: true });
      });
    }),
  );
};

/**
 * Uses the exact PDF capture and smart page-break
 * logic from the original InvoicePreview download.
 */
const createBlobFromElement = async (
  invoiceElement: HTMLElement,
): Promise<Blob> => {
  await waitForRender();

  if (document.fonts?.ready) {
    await document.fonts.ready;
  }

  await waitForImages(invoiceElement);
  await waitForRender();

  const canvas = await html2canvas(invoiceElement, {
    scale: 2,
    useCORS: true,
    backgroundColor: "#ffffff",
    logging: false,
    scrollX: 0,
    scrollY: 0,
  });

  try {
    if (!canvas.width || !canvas.height) {
      throw new Error("The invoice PDF is empty.");
    }

    const pdf = new jsPDF({
      orientation: "portrait",
      unit: "mm",
      format: "a4",
    });

    const pageWidth = 210;
    const pageHeight = 297;

    const pagePixelHeight =
      (canvas.width * pageHeight) / pageWidth;

    const rootRect = invoiceElement.getBoundingClientRect();

    // Canvas pixels per displayed CSS pixel.
    const pixelScale = canvas.width / rootRect.width;

    const keepTogetherElements = Array.from(
      invoiceElement.querySelectorAll<HTMLElement>(
        '[data-pdf-keep-together="true"]',
      ),
    ).sort(
      (a, b) =>
        a.getBoundingClientRect().top -
        b.getBoundingClientRect().top,
    );

    let sourceY = 0;
    let pageNumber = 0;

    while (sourceY < canvas.height) {
      let nextPageY = Math.min(
        Math.floor(sourceY + pagePixelHeight),
        canvas.height,
      );

      // Exact smart page-break logic from InvoicePreview.
      for (const element of keepTogetherElements) {
        const rect = element.getBoundingClientRect();

        const elementTop = Math.round(
          (rect.top - rootRect.top) * pixelScale,
        );

        const elementBottom = Math.round(
          (rect.bottom - rootRect.top) * pixelScale,
        );

        const crossesPage =
          elementTop < nextPageY &&
          elementBottom > nextPageY;

        const sectionHeight = elementBottom - elementTop;

        const sectionFitsOnPage =
          sectionHeight <= pagePixelHeight;

        if (
          crossesPage &&
          elementTop > sourceY &&
          sectionFitsOnPage
        ) {
          nextPageY = elementTop;
          break;
        }
      }

      const sourceHeight = Math.min(
        nextPageY - sourceY,
        canvas.height - sourceY,
      );

      if (sourceHeight <= 0) {
        throw new Error(
          "Could not calculate PDF page boundaries.",
        );
      }

      const pageCanvas = document.createElement("canvas");

      pageCanvas.width = canvas.width;
      pageCanvas.height = Math.ceil(sourceHeight);

      try {
        const context = pageCanvas.getContext("2d");

        if (!context) {
          throw new Error("Could not prepare invoice PDF.");
        }

        context.fillStyle = "#ffffff";

        context.fillRect(
          0,
          0,
          pageCanvas.width,
          pageCanvas.height,
        );

        context.drawImage(
          canvas,
          0,
          sourceY,
          canvas.width,
          sourceHeight,
          0,
          0,
          canvas.width,
          sourceHeight,
        );

        // Same JPEG quality as the original Preview download.
        const imageData = pageCanvas.toDataURL(
          "image/jpeg",
          0.95,
        );

        const renderedHeight =
          (sourceHeight * pageWidth) / canvas.width;

        if (pageNumber > 0) {
          pdf.addPage();
        }

        pdf.addImage(
          imageData,
          "JPEG",
          0,
          0,
          pageWidth,
          renderedHeight,
        );

        sourceY += sourceHeight;
        pageNumber++;
      } finally {
        pageCanvas.width = 0;
        pageCanvas.height = 0;
      }
    }

    return pdf.output("blob");
  } finally {
    canvas.width = 0;
    canvas.height = 0;
  }
};

export const invoicePdfService = {
  createBlob: async (invoice: Invoice): Promise<Blob> => {
    const container = document.createElement("div");

    container.style.position = "fixed";
    container.style.left = "-12000px";
    container.style.top = "0";
    container.style.width = "1000px";
    container.style.minHeight = `${A4_WIDTH_PX}px`;
    container.style.background = "#ffffff";
    container.style.pointerEvents = "none";
    container.style.zIndex = "-1";

    document.body.appendChild(container);

    const root = createRoot(container);

    try {
      const PreviewComponent =
        InvoicePreviewLayout as ComponentType<{
          invoice: Invoice;
        }>;

            const saved = await invoiceService.getById(invoice.backendId);

      root.render(
        createElement(PreviewComponent, {
          invoice: { ...invoice, company: saved.company, design: saved.design },
        }),
      );
      await waitForRender();

      if (document.fonts?.ready) {
        await document.fonts.ready;
      }

      const invoiceElement =
        container.querySelector<HTMLElement>(
          '[data-invoice-pdf-content="true"]',
        );

      if (!invoiceElement) {
        throw new Error(
          `Could not render invoice ${
            invoice.invoiceNumber || invoice.id
          }.`,
        );
      }

      return await createBlobFromElement(invoiceElement);
    } finally {
      root.unmount();
      container.remove();
    }
  },
};
