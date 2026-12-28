
import { useMemo, useState, type FormEvent } from "react";
import DashboardLayout from "../layouts/DashboardLayout";

import { useInvoices } from "../features/invoices/hooks/useInvoices";

import {
  usePayments,
  useCreatePayment,
} from "../features/payments/hooks/usePayments";

import type { Invoice } from "../features/invoices/types/invoice.types";
import type { PaymentPayload } from "../features/payments/types/payment.types";

import toast from "react-hot-toast";

import {
  Wallet,
  IndianRupee,
  Clock,
  CheckCircle2,
  Plus,
  Search,
  X,
  ArrowUpRight,
} from "lucide-react";

type PaymentStatus =
  | "Paid"
  | "Partially Paid"
  | "Pending"
  | "Overdue"
  | "Draft"
  | "Cancelled";

const currency = (
  value: number | string | undefined | null,
): string =>
  Number(value || 0).toLocaleString("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  });

const statusStyles: Record<PaymentStatus, string> = {
  Paid: "bg-[#EDF4EE] text-[#4F7A5A]",
  "Partially Paid": "bg-[#F6F1E7] text-[#8A6D45]",
  Pending: "bg-[#F6F1E7] text-[#8A6D45]",
  Overdue: "bg-[#FAF0EE] text-[#B06256]",
  Draft: "bg-[#F1F0EC] text-[#77786F]",
  Cancelled: "bg-[#F1F0EC] text-[#77786F]",
};

const getClientName = (invoice: Invoice): string =>
  invoice.client?.name ||
  invoice.client?.companyName ||
  invoice.selectedClient?.name ||
  invoice.selectedClient?.companyName ||
  "Unknown Client";

const getToday = (): string => {
  const today = new Date();
  const offset = today.getTimezoneOffset();

  return new Date(today.getTime() - offset * 60000)
    .toISOString()
    .split("T")[0];
};

// Skeleton components
function Skeleton({ className = "" }: { className?: string }) {
  return (
    <div
      className={`animate-pulse rounded-xl bg-[#EAE7DF] ${className}`}
    />
  );
}

function PaymentsSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-5 border-b border-[#E9E7E0] pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="w-full space-y-3">
          <Skeleton className="h-3 w-36" />
          <Skeleton className="h-10 w-48" />
          <Skeleton className="h-4 w-72 max-w-full" />
        </div>
        <Skeleton className="h-11 w-40 rounded-full" />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="rounded-[24px] border border-[#E9E7E0] bg-white p-6"
          >
            <div className="flex justify-between gap-4">
              <div className="flex-1 space-y-4">
                <Skeleton className="h-3 w-28" />
                <Skeleton className="h-8 w-32" />
              </div>
              <Skeleton className="h-11 w-11 rounded-2xl" />
            </div>
          </div>
        ))}
      </div>

      <div className="overflow-hidden rounded-[28px] border border-[#E9E7E0] bg-white">
        <div className="flex flex-col gap-4 border-b border-[#ECEAE3] px-6 py-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-3">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-7 w-44" />
            <Skeleton className="h-3 w-64" />
          </div>
          <Skeleton className="h-11 w-full rounded-full md:max-w-xs" />
        </div>

        {Array.from({ length: 5 }).map((_, index) => (
          <div
            key={index}
            className="grid grid-cols-2 gap-5 border-b border-[#F0EEEA] px-6 py-5 sm:grid-cols-4 lg:grid-cols-7"
          >
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-4 w-20" />
            <Skeleton className="h-4 w-20" />
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-4 w-20" />
            <Skeleton className="h-4 w-20" />
          </div>
        ))}
      </div>

      <div className="overflow-hidden rounded-[28px] border border-[#E9E7E0] bg-white">
        <div className="border-b border-[#ECEAE3] px-6 py-5">
          <Skeleton className="h-3 w-20" />
          <Skeleton className="mt-3 h-7 w-52" />
          <Skeleton className="mt-3 h-3 w-64" />
        </div>

        {Array.from({ length: 3 }).map((_, index) => (
          <div
            key={index}
            className="grid grid-cols-2 gap-5 border-b border-[#F0EEEA] px-6 py-5 sm:grid-cols-5"
          >
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-4 w-20" />
            <Skeleton className="h-7 w-24 rounded-full" />
            <Skeleton className="h-4 w-20" />
          </div>
        ))}
      </div>
    </div>
  );
}

function Payments() {
  const {
    data: invoices = [],
    isLoading: invoicesLoading,
    isError: invoicesError,
  } = useInvoices();

  const {
    data: payments = [],
    isLoading: paymentsLoading,
    isError: paymentsError,
  } = usePayments();

  const createPaymentMutation = useCreatePayment();

  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState("");

  const [selectedInvoiceId, setSelectedInvoiceId] = useState("");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(getToday());
  const [method, setMethod] = useState("UPI");
  const [transactionId, setTransactionId] = useState("");
  const [note, setNote] = useState("");

  const outstandingInvoices = useMemo(
    () =>
      invoices.filter(
        (invoice) =>
          !["Cancelled", "Draft"].includes(invoice.status) &&
          Number(invoice.balance) > 0,
      ),
    [invoices],
  );

  const selectedInvoice = invoices.find(
    (invoice) => invoice.invoiceNumber === selectedInvoiceId,
  );

  const selectedBalance = selectedInvoice
    ? Number(selectedInvoice.balance || 0)
    : 0;

  const totalReceived = invoices.reduce(
    (sum, invoice) => sum + Number(invoice.amountPaid || 0),
    0,
  );

  const totalOutstanding = outstandingInvoices.reduce(
    (sum, invoice) => sum + Number(invoice.balance || 0),
    0,
  );

  const overdueAmount = outstandingInvoices.reduce(
    (sum, invoice) =>
      sum +
      (invoice.status === "Overdue"
        ? Number(invoice.balance || 0)
        : 0),
    0,
  );

  const filteredPayments = payments
    .filter((payment) => {
      const query = search.toLowerCase().trim();

      const invoice = invoices.find(
        (item) => item.backendId === payment.invoice,
      );

      const clientName = invoice ? getClientName(invoice) : "";

      return (
        payment.invoiceNumber.toLowerCase().includes(query) ||
        clientName.toLowerCase().includes(query) ||
        payment.reference.toLowerCase().includes(query) ||
        payment.paymentMethod.toLowerCase().includes(query) ||
        payment.notes.toLowerCase().includes(query)
      );
    })
    .map((payment) => {
      const invoice = invoices.find(
        (item) => item.backendId === payment.invoice,
      );

      return {
        ...payment,
        clientName: invoice ? getClientName(invoice) : "Unknown Client",
      };
    });

  const resetForm = (): void => {
    setSelectedInvoiceId("");
    setAmount("");
    setDate(getToday());
    setMethod("UPI");
    setTransactionId("");
    setNote("");
  };

  const closeForm = (): void => {
    setShowForm(false);
    resetForm();
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>): void => {
    e.preventDefault();

    if (!selectedInvoice) {
      toast.error("Please select an invoice.");
      return;
    }

    const paymentAmount = Number(amount);

    if (!Number.isFinite(paymentAmount) || paymentAmount <= 0) {
      toast.error("Enter a valid payment amount.");
      return;
    }

    if (paymentAmount > selectedBalance) {
      toast.error("Payment cannot exceed the outstanding balance.");
      return;
    }

    if (!date || Number.isNaN(new Date(`${date}T00:00:00`).getTime())) {
      toast.error("Please select a valid payment date.");
      return;
    }

    const payload: PaymentPayload = {
      invoice: selectedInvoice.backendId,
      amount: paymentAmount,
      payment_date: date,
      payment_method: method,
      reference: transactionId.trim(),
      notes: note.trim(),
    };

    createPaymentMutation.mutate(payload, {
      onSuccess: () => {
        toast.success(
          paymentAmount >= selectedBalance
            ? "Invoice fully paid!"
            : "Payment recorded successfully!",
        );

        closeForm();
      },
      onError: (error: any) => {
        console.error("Payment creation failed:", error);

        const data = error?.response?.data;

        const message =
          data?.amount?.[0] ||
          data?.invoice?.[0] ||
          data?.detail ||
          "Unable to record payment.";

        toast.error(message);
      },
    });
  };

  const inputClass =
    "w-full rounded-xl border border-[#E4E1D8] bg-[#FCFCFA] px-4 py-3 text-[13px] text-[#171916] outline-none transition focus:border-[#B49A72] focus:bg-white placeholder:text-[#A8A7A0]";

  const labelClass =
    "mb-2 block text-[10px] font-semibold uppercase tracking-[0.16em] text-[#7A7A72]";

  const summaryCards = [
    {
      title: "Total received",
      value: currency(totalReceived),
      icon: Wallet,
      color: "text-[#6A7A70]",
      bg: "bg-[#EEF2EE]",
    },
    {
      title: "Outstanding",
      value: currency(totalOutstanding),
      icon: Clock,
      color: "text-[#8A6D45]",
      bg: "bg-[#F6F1E7]",
    },
    {
      title: "Overdue amount",
      value: currency(overdueAmount),
      icon: ArrowUpRight,
      color: "text-[#A06A5D]",
      bg: "bg-[#F8F1EF]",
    },
    {
      title: "Recorded payments",
      value: payments.length,
      icon: CheckCircle2,
      color: "text-[#7A6A52]",
      bg: "bg-[#F5F1E9]",
    },
  ];

  if (invoicesLoading || paymentsLoading) {
    return (
      <DashboardLayout>
        <PaymentsSkeleton />
      </DashboardLayout>
    );
  }

  if (invoicesError || paymentsError) {
    return (
      <DashboardLayout>
        <div className="rounded-2xl border border-[#E9E7E0] bg-white p-8 text-center">
          <p className="text-sm text-[#A06A5D]">
            Unable to load payment information. Please refresh the page.
          </p>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-col gap-5 border-b border-[#E9E7E0] pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-[#B49A72]">
              Financial management
            </p>

            <h2 className="mt-3 font-display text-4xl tracking-[-0.03em] text-[#171916]">
              Payments
            </h2>

            <p className="mt-3 text-sm leading-7 text-[#77786F]">
              Track received payments and outstanding balances with ease.
            </p>
          </div>

          <button
            onClick={() => setShowForm(true)}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-[#20231F] px-5 py-3 text-sm font-medium text-[#F7F6F2] transition hover:bg-[#171916]"
          >
            <Plus size={16} />
            Record payment
          </button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {summaryCards.map((item) => {
            const Icon = item.icon;

            return (
              <div
                key={item.title}
                className="rounded-[24px] border border-[#E9E7E0] bg-white p-6"
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-[12px] font-medium text-[#77786F]">
                      {item.title}
                    </p>

                    <p className="mt-5 font-display text-2xl tracking-[-0.02em] text-[#171916] sm:text-3xl">
                      {item.value}
                    </p>
                  </div>

                  <div
                    className={`flex h-11 w-11 items-center justify-center rounded-2xl ${item.bg} ${item.color}`}
                  >
                    <Icon size={20} strokeWidth={1.7} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="overflow-hidden rounded-[28px] border border-[#E9E7E0] bg-white">
          <div className="flex flex-col gap-4 border-b border-[#ECEAE3] px-6 py-5 sm:px-7 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[#B49A72]">
                Ledger
              </p>

              <h3 className="mt-2 font-display text-2xl tracking-[-0.02em] text-[#171916]">
                Payment history
              </h3>

              <p className="mt-1 text-sm text-[#77786F]">
                All payments recorded against your invoices.
              </p>
            </div>

            <div className="relative w-full md:max-w-xs">
              <Search
                size={15}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#9A9A91]"
              />

              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search payments..."
                className="h-11 w-full rounded-full border border-[#E4E1D8] bg-[#FCFCFA] pl-10 pr-4 text-[13px] text-[#171916] outline-none transition focus:border-[#B49A72]"
              />
            </div>
          </div>

          {filteredPayments.length === 0 ? (
            <div className="px-6 py-16 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F7F6F2] text-[#B49A72]">
                <IndianRupee size={24} />
              </div>

              <p className="mt-5 font-display text-2xl text-[#171916]">
                No payments found
              </p>

              <p className="mt-2 text-sm text-[#77786F]">
                Record a payment to see it in your history.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[850px] text-left">
                <thead>
                  <tr className="border-b border-[#ECEAE3] bg-[#FBFAF7] text-[10px] uppercase tracking-[0.18em] text-[#8A8A82]">
                    <th className="px-6 py-4 font-medium sm:px-7">Invoice</th>
                    <th className="px-6 py-4 font-medium">Client</th>
                    <th className="px-6 py-4 font-medium">Date</th>
                    <th className="px-6 py-4 font-medium">Method</th>
                    <th className="px-6 py-4 font-medium">Transaction ID</th>
                    <th className="px-6 py-4 font-medium">Note</th>
                    <th className="px-6 py-4 text-right font-medium sm:px-7">
                      Amount
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-[#F0EEEA]">
                  {filteredPayments.map((payment) => (
                    <tr
                      key={payment.id}
                      className="transition hover:bg-[#FAFAF8]"
                    >
                      <td className="px-6 py-5 text-sm font-semibold text-[#171916] sm:px-7">
                        {payment.invoiceNumber}
                      </td>

                      <td className="px-6 py-5 text-[13px] text-[#55564F]">
                        {payment.clientName}
                      </td>

                      <td className="px-6 py-5 text-[13px] text-[#77786F]">
                        {payment.paymentDate
                          ? new Date(
                            `${payment.paymentDate}T00:00:00`,
                          ).toLocaleDateString("en-IN")
                          : "—"}
                      </td>

                      <td className="px-6 py-5 text-[13px] text-[#55564F]">
                        {payment.paymentMethod || "—"}
                      </td>

                      <td className="px-6 py-5 text-[13px] text-[#8A8A82]">
                        {payment.reference || "—"}
                      </td>

                      <td className="max-w-[180px] truncate px-6 py-5 text-[13px] text-[#77786F]">
                        {payment.notes || "—"}
                      </td>

                      <td className="px-6 py-5 text-right text-sm font-semibold text-[#4F7A5A] sm:px-7">
                        {currency(payment.amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="overflow-hidden rounded-[28px] border border-[#E9E7E0] bg-white">
          <div className="border-b border-[#ECEAE3] px-6 py-5 sm:px-7">
            <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[#B49A72]">
              Attention
            </p>

            <h3 className="mt-2 font-display text-2xl tracking-[-0.02em] text-[#171916]">
              Outstanding invoices
            </h3>

            <p className="mt-1 text-sm text-[#77786F]">
              Invoices that still have an unpaid balance.
            </p>
          </div>

          {outstandingInvoices.length === 0 ? (
            <p className="px-6 py-14 text-center text-sm text-[#77786F]">
              No outstanding invoices. Everything is settled.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[700px] text-left">
                <thead>
                  <tr className="border-b border-[#ECEAE3] bg-[#FBFAF7] text-[10px] uppercase tracking-[0.18em] text-[#8A8A82]">
                    <th className="px-6 py-4 font-medium sm:px-7">Invoice</th>
                    <th className="px-6 py-4 font-medium">Client</th>
                    <th className="px-6 py-4 font-medium">Due date</th>
                    <th className="px-6 py-4 font-medium">Status</th>
                    <th className="px-6 py-4 text-right font-medium sm:px-7">
                      Balance
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-[#F0EEEA]">
                  {outstandingInvoices.map((invoice) => {
                    const status = invoice.status as PaymentStatus;

                    return (
                      <tr
                        key={invoice.id}
                        className="transition hover:bg-[#FAFAF8]"
                      >
                        <td className="px-6 py-5 text-sm font-semibold text-[#171916] sm:px-7">
                          {invoice.invoiceNumber}
                        </td>

                        <td className="px-6 py-5 text-[13px] text-[#55564F]">
                          {getClientName(invoice)}
                        </td>

                        <td className="px-6 py-5 text-[13px] text-[#77786F]">
                          {invoice.dueDate
                            ? new Date(
                              `${invoice.dueDate}T00:00:00`,
                            ).toLocaleDateString("en-IN")
                            : "—"}
                        </td>

                        <td className="px-6 py-5">
                          <span
                            className={`inline-flex rounded-full px-3 py-1.5 text-[10px] font-semibold ${statusStyles[status] || statusStyles.Pending
                              }`}
                          >
                            {status}
                          </span>
                        </td>

                        <td className="px-6 py-5 text-right text-sm font-semibold text-[#171916] sm:px-7">
                          {currency(invoice.balance)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#171916]/35 p-4 backdrop-blur-sm">
          <div className="my-auto w-full max-w-xl rounded-[28px] border border-[#E9E7E0] bg-white shadow-2xl">
            <div className="flex items-start justify-between gap-4 border-b border-[#ECEAE3] px-6 py-6">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[#B49A72]">
                  New entry
                </p>

                <h2 className="mt-2 font-display text-3xl tracking-[-0.02em] text-[#171916]">
                  Record payment
                </h2>

                <p className="mt-2 text-sm text-[#77786F]">
                  Add a payment to an existing invoice.
                </p>
              </div>

              <button
                onClick={closeForm}
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#E4E1D8] text-[#77786F] hover:border-[#B49A72] hover:text-[#171916]"
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5 p-6">
              <div>
                <label className={labelClass}>Select invoice *</label>

                <select
                  required
                  value={selectedInvoiceId}
                  onChange={(e) => {
                    setSelectedInvoiceId(e.target.value);
                    setAmount("");
                  }}
                  className={inputClass}
                >
                  <option value="">Choose an invoice</option>

                  {outstandingInvoices.map((invoice) => (
                    <option
                      key={invoice.backendId}
                      value={invoice.invoiceNumber}
                    >
                      {invoice.invoiceNumber} — {getClientName(invoice)} —{" "}
                      {currency(invoice.balance)}
                    </option>
                  ))}
                </select>
              </div>

              {selectedInvoice && (
                <div className="rounded-2xl border border-[#ECEAE3] bg-[#FBFAF7] p-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#8A8A82]">
                        Invoice total
                      </p>

                      <p className="mt-2 font-display text-xl text-[#171916]">
                        {currency(selectedInvoice.grandTotal)}
                      </p>
                    </div>

                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#8A8A82]">
                        Already paid
                      </p>

                      <p className="mt-2 font-display text-xl text-[#4F7A5A]">
                        {currency(selectedInvoice.amountPaid)}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 border-t border-[#E9E7E0] pt-4">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#8A8A82]">
                      Outstanding balance
                    </p>

                    <p className="mt-2 font-display text-2xl text-[#171916]">
                      {currency(selectedBalance)}
                    </p>
                  </div>
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className={labelClass}>Payment amount *</label>

                  <input
                    required
                    type="number"
                    min="0.01"
                    max={selectedBalance || undefined}
                    step="0.01"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="Enter amount"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>Payment date *</label>

                  <input
                    required
                    type="date"
                    value={date}
                    max={getToday()}
                    onChange={(e) => setDate(e.target.value)}
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className={labelClass}>Payment method *</label>

                  <select
                    value={method}
                    onChange={(e) => setMethod(e.target.value)}
                    className={inputClass}
                  >
                    <option>UPI</option>
                    <option>Cash</option>
                    <option>Bank Transfer</option>
                    <option>Card</option>
                    <option>Cheque</option>
                    <option>Other</option>
                  </select>
                </div>

                <div>
                  <label className={labelClass}>Transaction ID</label>

                  <input
                    value={transactionId}
                    onChange={(e) => setTransactionId(e.target.value)}
                    placeholder="Optional"
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <label className={labelClass}>Note</label>

                <textarea
                  rows={2}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Add a payment note..."
                  className={`${inputClass} resize-none`}
                />
              </div>

              <div className="flex flex-col-reverse gap-3 border-t border-[#F0EEEA] pt-5 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={closeForm}
                  className="rounded-full border border-[#E4E1D8] px-5 py-3 text-sm font-medium text-[#66675F] hover:bg-[#FAFAF8]"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={
                    !outstandingInvoices.length ||
                    !selectedInvoice ||
                    !amount ||
                    createPaymentMutation.isPending
                  }
                  className="rounded-full bg-[#20231F] px-6 py-3 text-sm font-medium text-[#F7F6F2] hover:bg-[#171916] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {createPaymentMutation.isPending
                    ? "Saving..."
                    : "Save payment"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}

export default Payments;
