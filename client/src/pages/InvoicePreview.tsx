
import {
  useMemo,
  useState,
  type FormEvent,
  type ChangeEvent,
} from "react";
import { useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import type { LucideIcon } from "lucide-react";
import html2canvas from "html2canvas-pro";
import { jsPDF } from "jspdf";
import { downloadWithHistoryPrompt } from "./downloadWithHistoryPrompt";
import {
  ArrowLeft,
  FileText,
  CreditCard,
  Clock,
  Wallet,
  X,
} from "lucide-react";

import DashboardLayout from "../layouts/DashboardLayout";
import { InvoicePreviewLayout } from "./InvoiceDesigner";

import { useInvoices, useInvoice } from "../features/invoices/hooks/useInvoices";
import { useCreatePayment } from "../features/payments/hooks/usePayments";

import type { Invoice } from "../features/invoices/types/invoice.types";

const money = (value: number | string | null | undefined): string =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);

const formatDate = (
  value: string | Date | null | undefined
): string => {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return String(value);

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const getLocalDate = (): string => {
  const date = new Date();

  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
};

interface InvoiceTotals {
  subtotal: number;
  taxAmount: number;
  discountAmount: number;
  total: number;
  amountPaid: number;
  balance: number;
}

export default function InvoicePreview() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const {
    data: invoices = [],
    isLoading,
    isError,
    refetch,
  } = useInvoices();

  const createPaymentMutation = useCreatePayment();

  const [showPayment, setShowPayment] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("Bank Transfer");
  const [paymentReference, setPaymentReference] = useState("");
  const [paymentDate, setPaymentDate] = useState<string>(getLocalDate);

  const [savingPayment, setSavingPayment] = useState(false);

  const typedInvoices = invoices as Invoice[];

  const invoice = typedInvoices.find(
    (item) => String(item.id) === String(id)
  );
  const detail = useInvoice(invoice?.backendId ?? 0);

  const payments = Array.isArray(invoice?.payments)
    ? invoice.payments
    : [];

  const totals = useMemo<InvoiceTotals>(() => {
    if (!invoice) {
      return {
        subtotal: 0,
        taxAmount: 0,
        discountAmount: 0,
        total: 0,
        amountPaid: 0,
        balance: 0,
      };
    }

    const subtotal =
      Number(invoice.subtotal) ||
      (invoice.items || []).reduce(
        (sum, item) =>
          sum +
          Number(item.quantity || 0) * Number(item.rate || 0),
        0
      );

    const taxAmount = Number(invoice.taxAmount) || 0;
    const discountAmount = Number(invoice.discountAmount) || 0;

    const total =
      Number(invoice.grandTotal ?? invoice.total) ||
      subtotal - discountAmount + taxAmount;

    const paymentsTotal = payments.reduce(
      (sum, payment) =>
        sum + Number(payment.amount || 0),
      0
    );

    const amountPaid = Number(
      invoice.amountPaid ?? paymentsTotal
    );

    const balance = Math.max(0, total - amountPaid);

    return {
      subtotal,
      taxAmount,
      discountAmount,
      total,
      amountPaid,
      balance,
    };
  }, [invoice, payments]);

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="flex min-h-[60vh] flex-col items-center justify-center">
          <div className="h-9 w-9 animate-spin rounded-full border-2 border-[#B49A72]/20 border-t-[#B49A72]" />

          <p className="mt-4 text-sm text-[#85877D]">
            Loading invoice details...
          </p>
        </div>
      </DashboardLayout>
    );
  }

  if (isError) {
    return (
      <DashboardLayout>
        <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
          <FileText size={42} className="mb-4 text-red-400" />

          <h2 className="font-serif text-2xl text-[#171916]">
            Could not load invoice
          </h2>

          <p className="mt-2 max-w-md text-sm text-gray-500">
            Please check your connection and try again.
          </p>

          <button
            type="button"
            onClick={() => refetch()}
            className="mt-6 rounded-xl bg-[#171916] px-5 py-3 text-white"
          >
            Try again
          </button>
        </div>
      </DashboardLayout>
    );
  }

  if (!invoice) {
    return (
      <DashboardLayout>
        <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
          <FileText size={42} className="mb-4 text-[#B49A72]" />

          <h2 className="font-serif text-2xl text-[#171916]">
            Invoice not found
          </h2>

          <p className="mt-2 text-sm text-gray-500">
            This invoice may have been deleted or is no longer available.
          </p>

          <button
            type="button"
            onClick={() => navigate("/invoices")}
            className="mt-6 rounded-xl bg-[#171916] px-5 py-3 text-white"
          >
            Back to invoices
          </button>
        </div>
      </DashboardLayout>
    );
  }

  const status =
    invoice.status === "Cancelled"
      ? "Cancelled"
      : invoice.status === "Draft"
        ? "Draft"
        : totals.balance <= 0
          ? "Paid"
          : totals.amountPaid > 0
            ? "Partially Paid"
            : invoice.status || "Pending";

  const recordPayment = async (
    event: FormEvent<HTMLFormElement>
  ): Promise<void> => {
    event.preventDefault();

    const amount = Number(paymentAmount);

    if (!Number.isFinite(amount) || amount <= 0) {
      toast.error("Enter a valid payment amount.");
      return;
    }

    if (amount > totals.balance) {
      toast.error("Payment cannot exceed the remaining balance.");
      return;
    }

    if (["Draft", "Cancelled"].includes(invoice.status || "")) {
      toast.error("Payments cannot be recorded for this invoice.");
      return;
    }

    if (!invoice.backendId || invoice.backendId <= 0) {
      toast.error("Invoice database ID is missing. Please refresh.");
      return;
    }

    if (!paymentDate) {
      toast.error("Select the payment date.");
      return;
    }

    setSavingPayment(true);

    try {
      await createPaymentMutation.mutateAsync({
        invoice: Number(invoice.backendId),
        amount,
        payment_date: paymentDate,
        payment_method: paymentMethod,
        reference: paymentReference.trim(),
        notes: "",
      });

      toast.success("Payment recorded successfully!");

      setShowPayment(false);
      setPaymentAmount("");
      setPaymentReference("");
      setPaymentMethod("Bank Transfer");
      setPaymentDate(getLocalDate());

      await refetch();
    } catch (error: any) {
      console.error("Payment recording error:", error);

      const serverErrors = error?.response?.data;

      const errorMessage =
        serverErrors?.detail ||
        serverErrors?.message ||
        serverErrors?.amount?.[0] ||
        serverErrors?.invoice?.[0] ||
        error?.message ||
        "Could not record payment.";

      toast.error(String(errorMessage));
    } finally {
      setSavingPayment(false);
    }
  };

  const handlePrint = (): void => {
    window.print();
  };

  const handlePaymentAmountChange = (
    event: ChangeEvent<HTMLInputElement>
  ): void => {
    setPaymentAmount(event.target.value);
  };

  const handlePaymentDateChange = (
    event: ChangeEvent<HTMLInputElement>
  ): void => {
    setPaymentDate(event.target.value);
  };

  const handlePaymentMethodChange = (
    event: ChangeEvent<HTMLSelectElement>
  ): void => {
    setPaymentMethod(event.target.value);
  };

  const handlePaymentReferenceChange = (
    event: ChangeEvent<HTMLInputElement>
  ): void => {
    setPaymentReference(event.target.value);
  };

  // ========================================
  // DOWNLOAD PDF WITH SMART PAGE BREAKS
  // ========================================

  const handleDownloadPDF = async (): Promise<void> => {
    const invoiceElement = document.querySelector<HTMLElement>(
      '[data-invoice-pdf-content="true"]'
    );

    if (!invoiceElement) {
      toast.error("Invoice preview is not ready. Please try again.");
      return;
    }

    try {
      toast.loading("Preparing your invoice PDF...", {
        id: "invoice-pdf",
      });

      await document.fonts.ready;

      // Wait for images to load before capturing.
      const images = Array.from(
        invoiceElement.querySelectorAll("img")
      );

      await Promise.all(
        images.map((img) => {
          if (img.complete) return Promise.resolve();

          return new Promise<void>((resolve) => {
            img.onload = () => resolve();
            img.onerror = () => resolve();
          });
        })
      );

      const canvas = await html2canvas(invoiceElement, {
        scale: 2,
        useCORS: true,
        backgroundColor: "#ffffff",
        logging: false,
        scrollX: 0,
        scrollY: 0,
      });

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
          '[data-pdf-keep-together="true"]'
        )
      ).sort(
        (a, b) =>
          a.getBoundingClientRect().top -
          b.getBoundingClientRect().top
      );

      let sourceY = 0;
      let pageNumber = 0;

      while (sourceY < canvas.height) {
        let nextPageY = Math.min(
          Math.floor(sourceY + pagePixelHeight),
          canvas.height
        );

        // Check whether a marked section crosses this page boundary.
        for (const element of keepTogetherElements) {
          const rect = element.getBoundingClientRect();

          const elementTop = Math.round(
            (rect.top - rootRect.top) * pixelScale
          );

          const elementBottom = Math.round(
            (rect.bottom - rootRect.top) * pixelScale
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
          canvas.height - sourceY
        );

        if (sourceHeight <= 0) {
          throw new Error("Could not calculate PDF page boundaries.");
        }

        const pageCanvas = document.createElement("canvas");

        pageCanvas.width = canvas.width;
        pageCanvas.height = Math.ceil(sourceHeight);

        const context = pageCanvas.getContext("2d");

        if (!context) {
          throw new Error("Could not prepare invoice PDF.");
        }

        context.fillStyle = "#ffffff";

        context.fillRect(
          0,
          0,
          pageCanvas.width,
          pageCanvas.height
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
          sourceHeight
        );

        const imageData = pageCanvas.toDataURL(
          "image/jpeg",
          0.95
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
          renderedHeight
        );

        sourceY += sourceHeight;
        pageNumber++;
      }

      pdf.save(`${invoice.invoiceNumber || invoice.id}.pdf`);

      toast.success("Your designed invoice PDF is ready!", {
        id: "invoice-pdf",
      });
    } catch (error) {
      console.error("PDF generation error:", error);

      toast.error("Could not generate invoice PDF.", {
        id: "invoice-pdf",
      });
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6 pb-10">

        {/* PAGE HEADER */}
        <div className="flex flex-wrap items-center justify-between gap-4 print:hidden">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => navigate("/invoices")}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#e8e5df] bg-white hover:bg-[#f7f5f0]"
            >
              <ArrowLeft size={18} />
            </button>

            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-gray-400">
                Invoice details
              </p>

              <h1 className="font-serif text-2xl text-[#171916]">
                {invoice.id}
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setShowPayment(true)}
              disabled={
                totals.balance <= 0 ||
                ["Draft", "Cancelled"].includes(invoice.status || "")
              }
              className="flex items-center gap-2 rounded-xl bg-[#171916] px-4 py-2.5 text-sm text-white hover:bg-[#30352f] disabled:opacity-40"
            >
              <CreditCard size={16} />
              Record Payment
            </button>


            <button onClick={() => downloadWithHistoryPrompt(() => handleDownloadPDF())}>
              Download PDF
            </button>
          </div>
        </div>

        {/* SUMMARY CARDS */}
        <div className="grid grid-cols-1 gap-4 print:hidden sm:grid-cols-3">
          <SummaryCard
            label="Invoice Total"
            value={money(totals.total)}
            icon={FileText}
          />

          <SummaryCard
            label="Amount Received"
            value={money(totals.amountPaid)}
            icon={Wallet}
          />

          <SummaryCard
            label="Balance Due"
            value={money(totals.balance)}
            icon={Clock}
          />
        </div>

        {/* STATUS */}
        <div className="flex items-center justify-between rounded-xl border border-[#ebe8e1] bg-white px-5 py-4 print:hidden">
          <div>
            <p className="text-xs text-gray-400">
              Current status
            </p>

            <p className="mt-1 text-sm font-medium text-[#171916]">
              {status}
            </p>
          </div>

          <span
            className={`rounded-full px-4 py-2 text-xs font-medium ${status === "Paid"
              ? "bg-green-50 text-green-700"
              : status === "Partially Paid"
                ? "bg-amber-50 text-amber-700"
                : status === "Overdue"
                  ? "bg-red-50 text-red-700"
                  : "bg-gray-100 text-gray-600"
              }`}
          >
            {status}
          </span>
        </div>

        {/* INVOICE PREVIEW */}
        <div className="invoice-print-area mx-auto w-full min-w-0">
          {detail.data ? (
            <InvoicePreviewLayout
              key={detail.data.updatedAt}
              invoice={{ ...invoice, company: detail.data.company, design: detail.data.design }}
            />
          ) : (
            <p className="py-10 text-center text-sm">
              {detail.isError ? "Could not load the preview." : "Loading preview..."}
            </p>
          )}
        </div>

        {/* PAYMENT HISTORY */}
        <div className="rounded-2xl border border-[#ebe8e1] bg-white p-5">
          <div className="mb-5">
            <h2 className="font-serif text-xl text-[#171916]">
              Payment History
            </h2>

            <p className="mt-1 text-sm text-gray-400">
              All payments received for this invoice.
            </p>
          </div>

          {payments.length === 0 ? (
            <p className="py-6 text-center text-sm text-gray-400">
              No payments recorded yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] text-left">
                <thead>
                  <tr className="border-b border-[#ebe8e1] text-xs text-gray-400">
                    <th className="pb-3 pr-4 font-medium">Date</th>
                    <th className="pb-3 pr-4 font-medium">Method</th>
                    <th className="pb-3 pr-4 font-medium">Reference</th>
                    <th className="pb-3 text-right font-medium">Amount</th>
                  </tr>
                </thead>

                <tbody>
                  {payments.map((payment, index) => (
                    <tr
                      key={payment.id ?? index}
                      className="border-b border-[#f0eee9] last:border-0"
                    >
                      <td className="py-4 pr-4 text-sm text-[#171916]">
                        {formatDate(
                          payment.paymentDate ??
                          payment.payment_date ??
                          payment.date
                        )}
                      </td>

                      <td className="py-4 pr-4 text-sm text-[#171916]">
                        {payment.paymentMethod ??
                          payment.payment_method ??
                          payment.method ??
                          "—"}
                      </td>

                      <td className="py-4 pr-4 text-sm text-gray-500">
                        {payment.reference ??
                          payment.transactionReference ??
                          payment.transactionId ??
                          "—"}
                      </td>

                      <td className="py-4 text-right text-sm font-semibold text-[#171916]">
                        {money(payment.amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* RECORD PAYMENT MODAL */}
        {showPayment && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4 print:hidden">
            <div className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl">

              <div className="flex items-center justify-between border-b border-[#eeeae2] p-6">
                <div>
                  <p className="text-xs uppercase tracking-widest text-[#B49A72]">
                    Invoice payment
                  </p>

                  <h2 className="mt-1 font-serif text-xl">
                    Record Payment
                  </h2>
                </div>

                <button
                  type="button"
                  onClick={() => setShowPayment(false)}
                  className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-gray-100"
                >
                  <X size={18} />
                </button>
              </div>

              <form
                onSubmit={recordPayment}
                className="space-y-4 p-6"
              >
                <div className="flex justify-between rounded-xl bg-[#f7f5f0] p-4">
                  <span className="text-sm text-gray-500">
                    Remaining balance
                  </span>

                  <strong className="text-[#171916]">
                    {money(totals.balance)}
                  </strong>
                </div>

                <div>
                  <label className="mb-2 block text-xs text-gray-500">
                    Payment Amount
                  </label>

                  <input
                    type="number"
                    min="0.01"
                    max={totals.balance}
                    step="0.01"
                    required
                    value={paymentAmount}
                    onChange={handlePaymentAmountChange}
                    placeholder="Enter amount"
                    className="w-full rounded-xl border border-[#e5e1d9] px-4 py-3 outline-none focus:border-[#B49A72]"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-xs text-gray-500">
                    Payment Date
                  </label>

                  <input
                    type="date"
                    required
                    value={paymentDate}
                    onChange={handlePaymentDateChange}
                    className="w-full rounded-xl border border-[#e5e1d9] px-4 py-3 outline-none focus:border-[#B49A72]"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-xs text-gray-500">
                    Payment Method
                  </label>

                  <select
                    value={paymentMethod}
                    onChange={handlePaymentMethodChange}
                    className="w-full rounded-xl border border-[#e5e1d9] px-4 py-3 outline-none focus:border-[#B49A72]"
                  >
                    <option>Bank Transfer</option>
                    <option>UPI</option>
                    <option>Cash</option>
                    <option>Cheque</option>
                    <option>Card</option>
                    <option>Other</option>
                  </select>
                </div>

                <div>
                  <label className="mb-2 block text-xs text-gray-500">
                    Reference Number (Optional)
                  </label>

                  <input
                    value={paymentReference}
                    onChange={handlePaymentReferenceChange}
                    placeholder="Transaction ID"
                    className="w-full rounded-xl border border-[#e5e1d9] px-4 py-3 outline-none focus:border-[#B49A72]"
                  />
                </div>

                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowPayment(false)}
                    disabled={savingPayment}
                    className="flex-1 rounded-xl border border-[#e5e1d9] py-3 text-sm disabled:opacity-50"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={savingPayment}
                    className="flex-1 rounded-xl bg-[#171916] py-3 text-sm text-white hover:bg-[#30352f] disabled:opacity-50"
                  >
                    {savingPayment ? "Saving..." : "Save Payment"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}

interface SummaryCardProps {
  label: string;
  value: string | number;
  icon: LucideIcon;
}

function SummaryCard({
  label,
  value,
  icon: Icon,
}: SummaryCardProps) {
  return (
    <div className="flex items-center justify-between rounded-2xl border border-[#ebe8e1] bg-white p-5">
      <div>
        <p className="text-xs text-gray-400">
          {label}
        </p>

        <p className="mt-2 font-serif text-xl text-[#171916]">
          {value}
        </p>
      </div>

      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#f5f1e8] text-[#A78B5F]">
        <Icon size={18} />
      </div>
    </div>
  );
}
