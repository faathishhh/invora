
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import {
  Plus,
  Search,
  FileText,
  Eye,
  Trash2,
  ArrowUpRight,
  Receipt,
  Clock3,
  CheckCircle2,
  AlertCircle,
  XCircle,
} from "lucide-react";

import DashboardLayout from "../layouts/DashboardLayout";
import { useData } from "../context/DataContext";

const formatCurrency = (amount = 0) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(amount) || 0);

const formatDate = (date) => {
  if (!date) return "—";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return "—";

  return parsedDate.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const getClientName = (invoice) =>
  invoice.clientName ||
  invoice.client?.name ||
  invoice.client?.companyName ||
  invoice.client?.fullName ||
  "Unknown Client";

const getClientEmail = (invoice) =>
  invoice.clientEmail ||
  invoice.client?.email ||
  "No email";

const getInvoiceTotal = (invoice) =>
  Number(invoice.grandTotal ?? invoice.total ?? invoice.amount ?? 0);

const getPaidAmount = (invoice) =>
  Number(invoice.amountPaid ?? invoice.paidAmount ?? 0);

const getBalance = (invoice) =>
  Math.max(
    0,
    Number(invoice.balance ?? getInvoiceTotal(invoice) - getPaidAmount(invoice))
  );

const getStatus = (invoice) => {
  const total = getInvoiceTotal(invoice);
  const paid = getPaidAmount(invoice);
  const balance = getBalance(invoice);

  if (total > 0 && balance <= 0) return "Paid";
  if (paid > 0 && balance > 0) return "Partially Paid";

  return invoice.status || "Pending";
};

const statusStyles = {
  Paid: "bg-emerald-50 text-emerald-700 border-emerald-100",
  "Partially Paid": "bg-amber-50 text-amber-700 border-amber-100",
  Pending: "bg-orange-50 text-orange-700 border-orange-100",
  Overdue: "bg-red-50 text-red-700 border-red-100",
  Draft: "bg-gray-100 text-gray-600 border-gray-200",
  Cancelled: "bg-red-50 text-red-600 border-red-100",
};

const StatusBadge = ({ status }) => {
  const Icon =
    status === "Paid"
      ? CheckCircle2
      : status === "Overdue" || status === "Cancelled"
      ? XCircle
      : status === "Partially Paid"
      ? AlertCircle
      : Clock3;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[10px] font-semibold tracking-wide ${
        statusStyles[status] || statusStyles.Pending
      }`}
    >
      <Icon size={12} />
      {status}
    </span>
  );
};

export default function Invoices() {
  const { invoices = [], deleteInvoice } = useData();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  const filteredInvoices = useMemo(() => {
    return invoices.filter((invoice) => {
      const clientName = getClientName(invoice);
      const clientEmail = getClientEmail(invoice);
      const status = getStatus(invoice);

      const searchValue = search.toLowerCase().trim();

      const matchesSearch =
        !searchValue ||
        String(invoice.id || "").toLowerCase().includes(searchValue) ||
        clientName.toLowerCase().includes(searchValue) ||
        clientEmail.toLowerCase().includes(searchValue);

      const matchesStatus =
        statusFilter === "All" || status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [invoices, search, statusFilter]);

  const totalAmount = invoices.reduce(
    (sum, invoice) => sum + getInvoiceTotal(invoice),
    0
  );

  const totalPaid = invoices.reduce(
    (sum, invoice) => sum + getPaidAmount(invoice),
    0
  );

  const totalOutstanding = invoices.reduce(
    (sum, invoice) => sum + getBalance(invoice),
    0
  );

  const handleDelete = (invoice) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete invoice ${invoice.id}?`
    );

    if (!confirmed) return;

    deleteInvoice(invoice.id);
    toast.success("Invoice deleted successfully");
  };

  const summaryCards = [
    {
      label: "Total Invoiced",
      value: formatCurrency(totalAmount),
      icon: Receipt,
      description: `${invoices.length} invoices created`,
    },
    {
      label: "Total Received",
      value: formatCurrency(totalPaid),
      icon: CheckCircle2,
      description: "Payments received",
    },
    {
      label: "Outstanding",
      value: formatCurrency(totalOutstanding),
      icon: Clock3,
      description: "Remaining balance",
    },
  ];

  return (
    <DashboardLayout>
      <div className="min-h-screen space-y-8 pb-10">

        {/* Header */}
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.28em] text-[#B49A72]">
              Financial Management
            </p>

            <h1 className="font-serif text-3xl tracking-tight text-[#171916] sm:text-4xl">
              Invoices
            </h1>

            <p className="mt-2 text-sm text-[#85877F]">
              Create, manage and track all your client invoices.
            </p>
          </div>

          <Link
            to="/invoices/designer"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#171916] px-5 py-3 text-xs font-semibold tracking-wide text-white shadow-sm transition hover:bg-[#30342D]"
          >
            <Plus size={16} />
            Create Invoice
            <ArrowUpRight size={14} />
          </Link>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {summaryCards.map((card) => {
            const Icon = card.icon;

            return (
              <div
                key={card.label}
                className="rounded-2xl border border-[#EAE8E0] bg-white p-5 transition hover:shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <p className="text-[10px] font-bold uppercase tracking-[0.17em] text-[#92938B]">
                    {card.label}
                  </p>

                  <div className="rounded-xl bg-[#F6F4EF] p-2.5 text-[#B49A72]">
                    <Icon size={17} />
                  </div>
                </div>

                <h2 className="mt-4 text-2xl font-semibold tracking-tight text-[#171916]">
                  {card.value}
                </h2>

                <p className="mt-1 text-xs text-[#A0A097]">
                  {card.description}
                </p>
              </div>
            );
          })}
        </div>

        {/* Invoice List */}
        <div className="overflow-hidden rounded-2xl border border-[#EAE8E0] bg-white">

          {/* Toolbar */}
          <div className="flex flex-col justify-between gap-4 border-b border-[#EEECE6] p-5 lg:flex-row lg:items-center">
            <div>
              <h2 className="font-serif text-xl text-[#171916]">
                All Invoices
              </h2>

              <p className="mt-1 text-xs text-[#96978F]">
                {filteredInvoices.length} invoices found
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <div className="relative">
                <Search
                  size={15}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-[#A5A69E]"
                />

                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search invoices..."
                  className="w-full rounded-xl border border-[#EAE8E0] bg-[#FCFBF9] py-2.5 pl-9 pr-4 text-xs outline-none transition focus:border-[#B49A72] sm:w-60"
                />
              </div>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="rounded-xl border border-[#EAE8E0] bg-[#FCFBF9] px-4 py-2.5 text-xs text-[#55574F] outline-none focus:border-[#B49A72]"
              >
                <option value="All">All Status</option>
                <option value="Paid">Paid</option>
                <option value="Partially Paid">Partially Paid</option>
                <option value="Pending">Pending</option>
                <option value="Overdue">Overdue</option>
                <option value="Draft">Draft</option>
                <option value="Cancelled">Cancelled</option>
              </select>
            </div>
          </div>

          {/* Table */}
          {filteredInvoices.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[850px] text-left">
                <thead>
                  <tr className="bg-[#FAF9F6]">
                    {[
                      "Invoice",
                      "Client",
                      "Issue Date",
                      "Due Date",
                      "Amount",
                      "Balance",
                      "Status",
                      "Actions",
                    ].map((heading) => (
                      <th
                        key={heading}
                        className="px-5 py-4 text-[9px] font-bold uppercase tracking-[0.16em] text-[#999A91]"
                      >
                        {heading}
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody className="divide-y divide-[#F0EEE9]">
                  {filteredInvoices.map((invoice) => {
                    const total = getInvoiceTotal(invoice);
                    const paid = getPaidAmount(invoice);
                    const balance = getBalance(invoice);
                    const status = getStatus(invoice);

                    return (
                      <tr
                        key={invoice.id}
                        className="transition hover:bg-[#FCFBF8]"
                      >
                        <td className="px-5 py-5">
                          <div className="flex items-center gap-3">
                            <div className="rounded-xl bg-[#F5F2EC] p-2.5 text-[#B49A72]">
                              <FileText size={17} />
                            </div>

                            <div>
                              <p className="text-xs font-bold text-[#252720]">
                                {invoice.id}
                              </p>

                              <p className="mt-1 text-[10px] text-[#A1A197]">
                                Created {formatDate(invoice.createdAt)}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="px-5 py-5">
                          <p className="text-xs font-semibold text-[#34362F]">
                            {getClientName(invoice)}
                          </p>

                          <p className="mt-1 text-[10px] text-[#A1A197]">
                            {getClientEmail(invoice)}
                          </p>
                        </td>

                        <td className="px-5 py-5 text-xs text-[#686A61]">
                          {formatDate(invoice.invoiceDate || invoice.date)}
                        </td>

                        <td className="px-5 py-5 text-xs text-[#686A61]">
                          {formatDate(invoice.dueDate)}
                        </td>

                        <td className="px-5 py-5">
                          <p className="text-xs font-bold text-[#252720]">
                            {formatCurrency(total)}
                          </p>

                          <p className="mt-1 text-[10px] text-[#A1A197]">
                            Paid: {formatCurrency(paid)}
                          </p>
                        </td>

                        <td className="px-5 py-5">
                          <p className="text-xs font-semibold text-[#9B7850]">
                            {formatCurrency(balance)}
                          </p>
                        </td>

                        <td className="px-5 py-5">
                          <StatusBadge status={status} />
                        </td>

                        <td className="px-5 py-5">
                          <div className="flex items-center gap-2">
                            <Link
                              to={`/invoices/${invoice.id}`}
                              title="View invoice"
                              className="rounded-lg border border-[#EAE8E0] p-2 text-[#77796F] transition hover:border-[#B49A72] hover:bg-[#F8F6F1] hover:text-[#9B7850]"
                            >
                              <Eye size={15} />
                            </Link>

                            <button
                              type="button"
                              onClick={() => handleDelete(invoice)}
                              title="Delete invoice"
                              className="rounded-lg border border-[#EAE8E0] p-2 text-[#A1A197] transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center px-6 py-20 text-center">
              <div className="mb-5 rounded-2xl bg-[#F6F4EF] p-5 text-[#B49A72]">
                <FileText size={30} strokeWidth={1.3} />
              </div>

              <h3 className="font-serif text-xl text-[#252720]">
                {search || statusFilter !== "All"
                  ? "No matching invoices"
                  : "No invoices yet"}
              </h3>

              <p className="mt-2 max-w-sm text-xs leading-6 text-[#999A91]">
                {search || statusFilter !== "All"
                  ? "Try changing your search or status filter."
                  : "Your invoices will appear here once you create your first invoice."}
              </p>

              {!search && statusFilter === "All" && (
                <Link
                  to="/invoices/designer"
                  className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#171916] px-5 py-3 text-xs font-semibold text-white transition hover:bg-[#30342D]"
                >
                  <Plus size={15} />
                  Create Your First Invoice
                </Link>
              )}
            </div>
          )}
        </div>

        {/* Footer note */}
        <p className="text-center text-[10px] tracking-wide text-[#A5A69E]">
          INVORA · Your invoices, organised beautifully.
        </p>
      </div>
    </DashboardLayout>
  );
}
