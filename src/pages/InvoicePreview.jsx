import { useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import {
  ArrowLeft,
  Printer,
  Download,
  CreditCard,
  CheckCircle,
  Clock,
  FileText,
  Building2,
  User,
  CalendarDays,
  Wallet,
  X,
} from "lucide-react";
import DashboardLayout from "../layouts/DashboardLayout";
import { useData } from "../context/DataContext";

const money = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);

const formatDate = (value) => {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

export default function InvoicePreview() {
  const { id } = useParams();
  const navigate = useNavigate();

  const { invoices, updateInvoice, company } = useData();

  const [showPayment, setShowPayment] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("Bank Transfer");
  const [paymentReference, setPaymentReference] = useState("");
  const [paymentDate, setPaymentDate] = useState(
    new Date().toISOString().slice(0, 10),
  );

  const invoice = invoices.find((item) => String(item.id) === String(id));

  const totals = useMemo(() => {
    if (!invoice) return {};

    const subtotal =
      Number(invoice.subtotal) ||
      (invoice.items || []).reduce(
        (sum, item) =>
          sum + Number(item.quantity || 0) * Number(item.rate || 0),
        0,
      );

    const taxAmount = Number(invoice.taxAmount) || 0;
    const discountAmount = Number(invoice.discountAmount) || 0;

    const total =
      Number(invoice.total) ||
      Number(invoice.grandTotal) ||
      subtotal - discountAmount + taxAmount;

    const amountPaid =
      Number(invoice.amountPaid) ||
      (invoice.payments || []).reduce(
        (sum, payment) => sum + Number(payment.amount || 0),
        0,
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
  }, [invoice]);

  if (!invoice) {
    return (
      <DashboardLayout>
        <div className="min-h-[60vh] flex flex-col items-center justify-center text-center">
          <FileText size={42} className="text-[#B49A72] mb-4" />
          <h2 className="text-2xl font-serif text-[#171916]">
            Invoice not found
          </h2>
          <p className="text-sm text-gray-500 mt-2">
            This invoice may have been deleted.
          </p>
          <button
            onClick={() => navigate("/invoices")}
            className="mt-6 px-5 py-3 bg-[#171916] text-white rounded-xl"
          >
            Back to invoices
          </button>
        </div>
      </DashboardLayout>
    );
  }

  const client = invoice.client || {};

  const invoiceCompany = {
    ...company,
    ...(invoice.company || {}),
  };

  const payments = invoice.payments || [];

  const status =
    totals.balance <= 0
      ? "Paid"
      : totals.amountPaid > 0
        ? "Partially Paid"
        : invoice.status || "Pending";

  const recordPayment = (event) => {
    event.preventDefault();

    const amount = Number(paymentAmount);

    if (!amount || amount <= 0) {
      toast.error("Enter a valid payment amount.");
      return;
    }

    if (amount > totals.balance) {
      toast.error("Payment cannot exceed the remaining balance.");
      return;
    }

    const newPayment = {
      id: `PAY-${Date.now()}`,
      amount,
      method: paymentMethod,
      reference: paymentReference.trim(),
      date: paymentDate,
      createdAt: new Date().toISOString(),
    };

    const updatedPayments = [...payments, newPayment];
    const updatedAmountPaid = totals.amountPaid + amount;
    const updatedBalance = Math.max(0, totals.total - updatedAmountPaid);

    const updatedStatus = updatedBalance <= 0 ? "Paid" : "Partially Paid";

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
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <DashboardLayout>
      <div className="space-y-6 pb-10">
        {/* PAGE HEADER */}
        <div className="flex flex-wrap items-center justify-between gap-4 print:hidden">
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate("/invoices")}
              className="w-10 h-10 rounded-xl border border-[#e8e5df] bg-white flex items-center justify-center hover:bg-[#f7f5f0]"
            >
              <ArrowLeft size={18} />
            </button>

            <div>
              <p className="text-xs text-gray-400 uppercase tracking-[0.2em]">
                Invoice details
              </p>
              <h1 className="text-2xl font-serif text-[#171916]">
                {invoice.id}
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setShowPayment(true)}
              disabled={totals.balance <= 0}
              className="px-4 py-2.5 rounded-xl bg-[#171916] text-white text-sm flex items-center gap-2 hover:bg-[#30352f] disabled:opacity-40"
            >
              <CreditCard size={16} />
              Record Payment
            </button>

            <button
              onClick={handlePrint}
              className="px-4 py-2.5 rounded-xl border border-[#dedbd4] bg-white text-sm flex items-center gap-2 hover:bg-[#f7f5f0]"
            >
              <Printer size={16} />
              Print / PDF
            </button>
          </div>
        </div>

        {/* STATUS AND SUMMARY */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 print:hidden">
          <SummaryCard
            label="Invoice Total"
            value={money(totals.total)}
            icon={<FileText size={18} />}
          />
          <SummaryCard
            label="Amount Received"
            value={money(totals.amountPaid)}
            icon={<Wallet size={18} />}
          />
          <SummaryCard
            label="Balance Due"
            value={money(totals.balance)}
            icon={<Clock size={18} />}
          />
        </div>

        {/* A4 INVOICE */}
        <div className="invoice-print-area mx-auto w-full overflow-x-auto">
          <article className="invoice-paper bg-white mx-auto text-[#262923] shadow-[0_12px_55px_rgba(0,0,0,0.08)] border border-[#eeeae2]">
            {/* TOP ACCENT */}
            <div className="h-2 bg-[#B49A72]" />

            <div className="invoice-inner">
              {/* BRAND HEADER */}
              <div className="flex flex-wrap justify-between gap-8 pb-10 border-b border-[#e9e5dc]">
                <div className="flex items-start gap-4">
                  {invoiceCompany.logo ? (
                    <img
                      src={invoiceCompany.logo}
                      alt="Company logo"
                      className="w-20 h-20 object-contain"
                    />
                  ) : (
                    <div className="w-16 h-16 bg-[#171916] text-[#D9C39C] flex items-center justify-center text-2xl font-serif">
                      {(invoiceCompany.name || "I").charAt(0).toUpperCase()}
                    </div>
                  )}

                  <div>
                    <h2 className="text-2xl font-serif tracking-wide text-[#171916]">
                      {invoiceCompany.name || "INVORA"}
                    </h2>

                    <div className="mt-3 space-y-1 text-xs text-gray-500 leading-relaxed">
                      {invoiceCompany.address && (
                        <p>{invoiceCompany.address}</p>
                      )}
                      {invoiceCompany.email && <p>{invoiceCompany.email}</p>}
                      {invoiceCompany.phone && <p>{invoiceCompany.phone}</p>}
                      {invoiceCompany.website && (
                        <p>{invoiceCompany.website}</p>
                      )}
                      {invoiceCompany.taxNumber && (
                        <p>Tax ID: {invoiceCompany.taxNumber}</p>
                      )}
                    </div>
                  </div>
                </div>

                <div className="text-right">
                  <p className="text-xs tracking-[0.35em] text-[#B49A72] uppercase">
                    Invoice
                  </p>
                  <h1 className="text-4xl font-serif tracking-wide mt-2">
                    INVOICE
                  </h1>
                  <p className="text-sm text-gray-500 mt-3">#{invoice.id}</p>

                  <div className="mt-4 inline-flex px-4 py-2 border border-[#d9c9a8] text-xs tracking-wider uppercase text-[#8d744d]">
                    {status}
                  </div>
                </div>
              </div>

              {/* CLIENT AND INVOICE DETAILS */}
              <div className="grid grid-cols-2 gap-10 py-9 border-b border-[#e9e5dc]">
                <div>
                  <p className="text-[10px] uppercase tracking-[0.25em] text-[#B49A72] mb-4">
                    Bill To
                  </p>

                  <h3 className="text-lg font-serif text-[#171916]">
                    {client.name ||
                      client.companyName ||
                      invoice.clientName ||
                      "Client"}
                  </h3>

                  <div className="mt-3 text-xs text-gray-500 leading-6">
                    {client.companyName &&
                      client.name !== client.companyName && (
                        <p>{client.companyName}</p>
                      )}
                    <p>{client.email || invoice.clientEmail || ""}</p>
                    <p>{client.phone || ""}</p>
                    <p>{client.address || ""}</p>
                    {client.taxNumber && <p>Tax ID: {client.taxNumber}</p>}
                  </div>
                </div>

                <div>
                  <p className="text-[10px] uppercase tracking-[0.25em] text-[#B49A72] mb-4">
                    Invoice Information
                  </p>

                  <div className="space-y-3 text-xs">
                    <InfoRow label="Invoice Number" value={invoice.id} />
                    <InfoRow
                      label="Invoice Date"
                      value={formatDate(invoice.invoiceDate || invoice.date)}
                    />
                    <InfoRow
                      label="Due Date"
                      value={formatDate(invoice.dueDate)}
                    />
                    <InfoRow
                      label="Payment Terms"
                      value={invoice.paymentTerms || "As agreed"}
                    />
                  </div>
                </div>
              </div>

              {/* ITEMS TABLE */}
              <div className="py-9">
                <table className="w-full border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#f5f3ee] text-[#6f706a] uppercase tracking-wider">
                      <th className="text-left p-4 font-medium">Description</th>
                      <th className="text-center p-4 font-medium">Qty</th>
                      <th className="text-right p-4 font-medium">Rate</th>
                      <th className="text-right p-4 font-medium">Tax</th>
                      <th className="text-right p-4 font-medium">Amount</th>
                    </tr>
                  </thead>

                  <tbody>
                    {(invoice.items || []).map((item, index) => {
                      const quantity = Number(item.quantity) || 0;
                      const rate = Number(item.rate) || 0;
                      const amount = Number(item.amount) || quantity * rate;

                      return (
                        <tr
                          key={item.id || index}
                          className="border-b border-[#eeeae2]"
                        >
                          <td className="p-4 text-[#292c27]">
                            <p className="font-medium">
                              {item.description || item.name || "Item"}
                            </p>
                          </td>
                          <td className="p-4 text-center text-gray-500">
                            {quantity}
                          </td>
                          <td className="p-4 text-right text-gray-500">
                            {money(rate)}
                          </td>
                          <td className="p-4 text-right text-gray-500">
                            {Number(item.taxRate || 0)}%
                          </td>
                          <td className="p-4 text-right font-medium">
                            {money(amount)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* TOTALS */}
              <div className="flex justify-end">
                <div className="w-full max-w-[310px] space-y-3 text-xs">
                  <InfoRow label="Subtotal" value={money(totals.subtotal)} />

                  {totals.discountAmount > 0 && (
                    <InfoRow
                      label="Discount"
                      value={`- ${money(totals.discountAmount)}`}
                    />
                  )}

                  {totals.taxAmount > 0 && (
                    <InfoRow label="Tax" value={money(totals.taxAmount)} />
                  )}

                  <div className="border-t border-[#dcd5c8] pt-4">
                    <InfoRow label="Total" value={money(totals.total)} strong />
                  </div>

                  <InfoRow
                    label="Amount Paid"
                    value={money(totals.amountPaid)}
                  />

                  <div className="bg-[#171916] text-white p-4 mt-4">
                    <InfoRow
                      label="Balance Due"
                      value={money(totals.balance)}
                      strong
                      light
                    />
                  </div>
                </div>
              </div>

              {/* PAYMENT DETAILS */}
              <div className="grid grid-cols-2 gap-10 mt-12 pt-8 border-t border-[#e9e5dc]">
                <div>
                  <p className="text-[10px] uppercase tracking-[0.25em] text-[#B49A72] mb-4">
                    Payment Information
                  </p>

                  <div className="space-y-2 text-xs text-gray-500">
                    {invoiceCompany.bankName && (
                      <p>
                        <span className="text-[#272a25]">Bank:</span>{" "}
                        {invoiceCompany.bankName}
                      </p>
                    )}
                    {invoiceCompany.accountName && (
                      <p>
                        <span className="text-[#272a25]">Account Name:</span>{" "}
                        {invoiceCompany.accountName}
                      </p>
                    )}
                    {invoiceCompany.accountNumber && (
                      <p>
                        <span className="text-[#272a25]">Account No:</span>{" "}
                        {invoiceCompany.accountNumber}
                      </p>
                    )}
                    {invoiceCompany.ifscCode && (
                      <p>
                        <span className="text-[#272a25]">IFSC:</span>{" "}
                        {invoiceCompany.ifscCode}
                      </p>
                    )}
                    {invoiceCompany.upiId && (
                      <p>
                        <span className="text-[#272a25]">UPI:</span>{" "}
                        {invoiceCompany.upiId}
                      </p>
                    )}
                  </div>
                </div>

                <div>
                  <p className="text-[10px] uppercase tracking-[0.25em] text-[#B49A72] mb-4">
                    Notes
                  </p>

                  <p className="text-xs text-gray-500 leading-6 whitespace-pre-wrap">
                    {invoice.notes ||
                      invoice.terms ||
                      invoiceCompany.paymentTerms ||
                      "Thank you for your business."}
                  </p>
                </div>
              </div>

              {/* PAYMENT HISTORY */}
              {payments.length > 0 && (
                <div className="mt-10 pt-8 border-t border-[#e9e5dc]">
                  <p className="text-[10px] uppercase tracking-[0.25em] text-[#B49A72] mb-4">
                    Payment History
                  </p>

                  <table className="w-full text-xs">
                    <thead>
                      <tr className="text-gray-400 border-b border-[#eeeae2]">
                        <th className="text-left py-3 font-medium">Date</th>
                        <th className="text-left py-3 font-medium">Method</th>
                        <th className="text-left py-3 font-medium">
                          Reference
                        </th>
                        <th className="text-right py-3 font-medium">Amount</th>
                      </tr>
                    </thead>

                    <tbody>
                      {payments.map((payment, index) => (
                        <tr
                          key={payment.id || index}
                          className="border-b border-[#eeeae2]"
                        >
                          <td className="py-3">{formatDate(payment.date)}</td>
                          <td className="py-3">{payment.method || "—"}</td>
                          <td className="py-3">{payment.reference || "—"}</td>
                          <td className="py-3 text-right font-medium">
                            {money(payment.amount)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* FOOTER */}
              <div className="mt-14 pt-8 border-t border-[#e9e5dc] text-center">
                <p className="font-serif text-xl text-[#171916]">
                  {invoiceCompany.footer || "Thank you for your business!"}
                </p>
                <p className="text-[9px] uppercase tracking-[0.3em] text-[#B49A72] mt-3">
                  INVORA · Professional Invoicing
                </p>
              </div>
            </div>
          </article>
        </div>

        {/* RECORD PAYMENT MODAL */}
        {showPayment && (
          <div className="fixed inset-0 z-[100] bg-black/50 flex items-center justify-center p-4 print:hidden">
            <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl overflow-hidden">
              <div className="flex justify-between items-center p-6 border-b border-[#eeeae2]">
                <div>
                  <p className="text-xs uppercase tracking-widest text-[#B49A72]">
                    Invoice payment
                  </p>
                  <h2 className="text-xl font-serif mt-1">Record Payment</h2>
                </div>

                <button
                  onClick={() => setShowPayment(false)}
                  className="w-9 h-9 rounded-full hover:bg-gray-100 flex items-center justify-center"
                >
                  <X size={18} />
                </button>
              </div>

              <form onSubmit={recordPayment} className="p-6 space-y-4">
                <div className="bg-[#f7f5f0] p-4 rounded-xl flex justify-between">
                  <span className="text-sm text-gray-500">
                    Remaining balance
                  </span>
                  <strong className="text-[#171916]">
                    {money(totals.balance)}
                  </strong>
                </div>

                <div>
                  <label className="block text-xs text-gray-500 mb-2">
                    Payment Amount
                  </label>
                  <input
                    type="number"
                    min="0.01"
                    max={totals.balance}
                    step="0.01"
                    required
                    value={paymentAmount}
                    onChange={(e) => setPaymentAmount(e.target.value)}
                    placeholder="Enter amount"
                    className="w-full border border-[#e5e1d9] rounded-xl px-4 py-3 outline-none focus:border-[#B49A72]"
                  />
                </div>

                <div>
                  <label className="block text-xs text-gray-500 mb-2">
                    Payment Date
                  </label>
                  <input
                    type="date"
                    required
                    value={paymentDate}
                    onChange={(e) => setPaymentDate(e.target.value)}
                    className="w-full border border-[#e5e1d9] rounded-xl px-4 py-3 outline-none focus:border-[#B49A72]"
                  />
                </div>

                <div>
                  <label className="block text-xs text-gray-500 mb-2">
                    Payment Method
                  </label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="w-full border border-[#e5e1d9] rounded-xl px-4 py-3 outline-none focus:border-[#B49A72]"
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
                  <label className="block text-xs text-gray-500 mb-2">
                    Reference Number (Optional)
                  </label>
                  <input
                    value={paymentReference}
                    onChange={(e) => setPaymentReference(e.target.value)}
                    placeholder="Transaction ID"
                    className="w-full border border-[#e5e1d9] rounded-xl px-4 py-3 outline-none focus:border-[#B49A72]"
                  />
                </div>

                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowPayment(false)}
                    className="flex-1 py-3 rounded-xl border border-[#e5e1d9] text-sm"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    className="flex-1 py-3 rounded-xl bg-[#171916] text-white text-sm hover:bg-[#30352f]"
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

function SummaryCard({ label, value, icon }) {
  return (
    <div className="bg-white border border-[#ebe8e1] rounded-2xl p-5 flex items-center justify-between">
      <div>
        <p className="text-xs text-gray-400">{label}</p>
        <p className="text-xl font-serif text-[#171916] mt-2">{value}</p>
      </div>
      <div className="w-10 h-10 rounded-xl bg-[#f5f1e8] text-[#A78B5F] flex items-center justify-center">
        {icon}
      </div>
    </div>
  );
}

function InfoRow({ label, value, strong, light }) {
  return (
    <div className="flex justify-between items-center gap-4">
      <span className={light ? "text-gray-300" : "text-gray-500"}>{label}</span>
      <span
        className={`text-right ${
          strong
            ? light
              ? "text-white text-sm font-semibold"
              : "text-[#171916] text-sm font-semibold"
            : light
              ? "text-white"
              : "text-[#292c27]"
        }`}
      >
        {value}
      </span>
    </div>
  );
}
