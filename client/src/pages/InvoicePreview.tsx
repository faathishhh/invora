
import { useMemo, useState, type FormEvent, type ChangeEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import type { LucideIcon } from "lucide-react";

import {
  ArrowLeft,
  Printer,
  CreditCard,
  Clock,
  FileText,
  Wallet,
  X,
} from "lucide-react";

import DashboardLayout from "../layouts/DashboardLayout";
import { useData } from "../context/DataContext";
import { InvoicePreviewLayout } from "./InvoiceDesigner";

interface InvoiceItem {
  id?: string;
  name?: string;
  description?: string;
  quantity?: number | string;
  rate?: number | string;
  amount?: number | string;
  [key: string]: unknown;
}

interface InvoicePayment {
  id: string;
  amount: number;
  method: string;
  reference: string;
  transactionId: string;
  note: string;
  date: string;
  createdAt: string;
}

interface PreviewInvoice {
  id: string;
  status?: string;
  subtotal?: number | string;
  taxAmount?: number | string;
  discountAmount?: number | string;
  grandTotal?: number | string;
  total?: number | string;
  amount?: number | string;
  amountPaid?: number | string;
  paidAmount?: number | string;
  balance?: number | string;
  items?: InvoiceItem[];
  payments?: InvoicePayment[];
  [key: string]: unknown;
}

interface InvoiceTotals {
  subtotal: number;
  taxAmount: number;
  discountAmount: number;
  total: number;
  amountPaid: number;
  balance: number;
}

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

export default function InvoicePreview() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const { invoices = [], updateInvoice } = useData();

  const typedInvoices = invoices as PreviewInvoice[];

  const [showPayment, setShowPayment] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("Bank Transfer");
  const [paymentReference, setPaymentReference] = useState("");
  const [paymentDate, setPaymentDate] = useState<string>(getLocalDate);

  const invoice = typedInvoices.find(
    (item) => String(item.id) === String(id)
  );

  const payments: InvoicePayment[] = Array.isArray(invoice?.payments)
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
        (sum: number, item: InvoiceItem) =>
          sum +
          Number(item.quantity || 0) * Number(item.rate || 0),
        0
      );

    const taxAmount = Number(invoice.taxAmount) || 0;
    const discountAmount = Number(invoice.discountAmount) || 0;

    const total =
      Number(invoice.grandTotal ?? invoice.total ?? invoice.amount) ||
      subtotal - discountAmount + taxAmount;

    const paymentsTotal = payments.reduce(
      (sum: number, payment: InvoicePayment) =>
        sum + Number(payment.amount || 0),
      0
    );

    const amountPaid = Number(
      invoice.amountPaid ?? invoice.paidAmount ?? paymentsTotal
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

  if (!invoice) {
    return (
      <DashboardLayout>
        <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
          <FileText size={42} className="mb-4 text-[#B49A72]" />

          <h2 className="font-serif text-2xl text-[#171916]">
            Invoice not found
          </h2>

          <p className="mt-2 text-sm text-gray-500">
            This invoice may have been deleted.
          </p>

          <button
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

  const recordPayment = (event: FormEvent<HTMLFormElement>): void => {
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

    const reference = paymentReference.trim();

    const newPayment: InvoicePayment = {
      id: `PAY-${Date.now()}`,
      amount,
      method: paymentMethod,
      reference,
      transactionId: reference,
      note: "",
      date: paymentDate,
      createdAt: new Date().toISOString(),
    };

    const updatedPayments = [...payments, newPayment];

    const updatedAmountPaid = totals.amountPaid + amount;
    const updatedBalance = Math.max(0, totals.total - updatedAmountPaid);

    const updatedStatus =
      updatedBalance <= 0 ? "Paid" : "Partially Paid";

    try {
      updateInvoice(invoice.id, {
        payments: updatedPayments,
        amountPaid: updatedAmountPaid,
        balance: updatedBalance,
        status: updatedStatus,
      });

      toast.success("Payment recorded successfully!");

      setShowPayment(false);
      setPaymentAmount("");
      setPaymentReference("");
      setPaymentMethod("Bank Transfer");
      setPaymentDate(getLocalDate());
    } catch (error: unknown) {
      console.error("Payment recording error:", error);
      toast.error("Could not record payment.");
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

  return (
    <DashboardLayout>
      <div className="space-y-6 pb-10">
        {/* PAGE HEADER */}
        <div className="flex flex-wrap items-center justify-between gap-4 print:hidden">
          <div className="flex items-center gap-3">
            <button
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

            <button
              onClick={handlePrint}
              className="flex items-center gap-2 rounded-xl border border-[#dedbd4] bg-white px-4 py-2.5 text-sm hover:bg-[#f7f5f0]"
            >
              <Printer size={16} />
              Print / PDF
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
            <p className="text-xs text-gray-400">Current status</p>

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
          <InvoicePreviewLayout invoice={invoice} />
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

              <form onSubmit={recordPayment} className="space-y-4 p-6">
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
                    className="flex-1 rounded-xl border border-[#e5e1d9] py-3 text-sm"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    className="flex-1 rounded-xl bg-[#171916] py-3 text-sm text-white hover:bg-[#30352f]"
                  >
                    Save Payment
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

function SummaryCard({ label, value, icon: Icon }: SummaryCardProps) {
  return (
    <div className="flex items-center justify-between rounded-2xl border border-[#ebe8e1] bg-white p-5">
      <div>
        <p className="text-xs text-gray-400">{label}</p>

        <p className="mt-2 font-serif text-xl text-[#171916]">{value}</p>
      </div>

      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#f5f1e8] text-[#A78B5F]">
        <Icon size={18} />
      </div>
    </div>
  );
}
