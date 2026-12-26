
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";

import {
  Plus,
  Search,
  FileText,
  Eye,
  Pencil,
  Trash2,
  ArrowUpRight,
  Receipt,
  Clock3,
  CheckCircle2,
  AlertCircle,
  XCircle,
} from "lucide-react";

import DashboardLayout from "../layouts/DashboardLayout";
import { Button } from "../components/ui/button";

import {
  useInvoices,
  useDeleteInvoice,
} from "../features/invoices/hooks/useInvoices";

type InvoiceStatus =
  | "Paid"
  | "Partially Paid"
  | "Pending"
  | "Overdue"
  | "Draft"
  | "Cancelled";

type InvoiceRecord = {
  id: string;
  backendId: number;
  status?: string;
  clientName?: string;
  clientEmail?: string;
  client?: {
    name?: string;
    companyName?: string;
    fullName?: string;
    email?: string;
  };
  selectedClient?: {
    name?: string;
    companyName?: string;
    fullName?: string;
    email?: string;
  } | null;
  grandTotal?: number | string;
  total?: number | string;
  amount?: number | string;
  amountPaid?: number | string;
  paidAmount?: number | string;
  balance?: number | string;
  dueDate?: string;
  invoiceDate?: string;
  date?: string;
  createdAt?: string;
};

const formatCurrency = (amount: number | string = 0): string =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(amount) || 0);

const formatDate = (date: string | Date | undefined): string => {
  if (!date) return "—";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return "—";

  return parsedDate.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const getClientName = (invoice: InvoiceRecord): string =>
  invoice.clientName ||
  invoice.selectedClient?.name ||
  invoice.selectedClient?.companyName ||
  invoice.selectedClient?.fullName ||
  invoice.client?.name ||
  invoice.client?.companyName ||
  invoice.client?.fullName ||
  "Unknown Client";

const getClientEmail = (invoice: InvoiceRecord): string =>
  invoice.clientEmail ||
  invoice.selectedClient?.email ||
  invoice.client?.email ||
  "No email";

const getInvoiceTotal = (invoice: InvoiceRecord): number =>
  Number(invoice.grandTotal ?? invoice.total ?? invoice.amount ?? 0);

const getPaidAmount = (invoice: InvoiceRecord): number =>
  Number(invoice.amountPaid ?? invoice.paidAmount ?? 0);

const getBalance = (invoice: InvoiceRecord): number =>
  Math.max(
    0,
    Number(
      invoice.balance ?? getInvoiceTotal(invoice) - getPaidAmount(invoice),
    ),
  );

const getStatus = (invoice: InvoiceRecord): InvoiceStatus => {
  const total = getInvoiceTotal(invoice);
  const paid = getPaidAmount(invoice);
  const balance = getBalance(invoice);

  if (invoice.status === "Cancelled") return "Cancelled";
  if (invoice.status === "Draft") return "Draft";

  if (total > 0 && balance <= 0) return "Paid";
  if (paid > 0 && balance > 0) return "Partially Paid";

  if (invoice.dueDate) {
    const dueDate = new Date(invoice.dueDate);
    dueDate.setHours(0, 0, 0, 0);

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (dueDate < today && balance > 0) return "Overdue";
  }

  const validStatuses: InvoiceStatus[] = [
    "Paid",
    "Partially Paid",
    "Pending",
    "Overdue",
    "Draft",
    "Cancelled",
  ];

  return validStatuses.includes(invoice.status as InvoiceStatus)
    ? (invoice.status as InvoiceStatus)
    : "Pending";
};

const statusStyles: Record<InvoiceStatus, string> = {
  Paid: "bg-emerald-50 text-emerald-700 border-emerald-100",
  "Partially Paid": "bg-amber-50 text-amber-700 border-amber-100",
  Pending: "bg-orange-50 text-orange-700 border-orange-100",
  Overdue: "bg-red-50 text-red-700 border-red-100",
  Draft: "bg-gray-100 text-gray-600 border-gray-200",
  Cancelled: "bg-red-50 text-red-600 border-red-100",
};

const StatusBadge = ({ status }: { status: InvoiceStatus }) => {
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
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[10px] font-semibold tracking-wide ${statusStyles[status]}`}
    >
      <Icon size={12} />
      {status}
    </span>
  );
};

export default function Invoices() {
  // Fetch invoices from Django
  const {
    data: invoices = [],
    isLoading,
    isError,
  } = useInvoices();

  // Delete invoice through Django
  const deleteInvoiceMutation = useDeleteInvoice();

  const typedInvoices = invoices as unknown as InvoiceRecord[];

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<InvoiceStatus | "All">(
    "All",
  );

  const activeInvoices = useMemo(
    () =>
      typedInvoices.filter(
        (invoice) => !["Draft", "Cancelled"].includes(getStatus(invoice)),
      ),
    [typedInvoices],
  );

  const filteredInvoices = useMemo(() => {
    const searchValue = search.toLowerCase().trim();

    return typedInvoices.filter((invoice) => {
      const clientName = getClientName(invoice);
      const clientEmail = getClientEmail(invoice);
      const status = getStatus(invoice);

      const matchesSearch =
        !searchValue ||
        invoice.id.toLowerCase().includes(searchValue) ||
        clientName.toLowerCase().includes(searchValue) ||
        clientEmail.toLowerCase().includes(searchValue);

      const matchesStatus = statusFilter === "All" || status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [typedInvoices, search, statusFilter]);

  const totalAmount = activeInvoices.reduce(
    (sum, invoice) => sum + getInvoiceTotal(invoice),
    0,
  );

  const totalPaid = activeInvoices.reduce(
    (sum, invoice) => sum + getPaidAmount(invoice),
    0,
  );

  const totalOutstanding = activeInvoices.reduce(
    (sum, invoice) => sum + getBalance(invoice),
    0,
  );

  // Delete invoice
  // Delete invoice with React Hot Toast confirmation
  const handleDelete = (invoice: InvoiceRecord): void => {
    toast(
      (t) => (
        <div className="w-[340px] rounded-2xl border border-[#E9E7E0] bg-[#FDFCF9] p-5 shadow-xl">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-50">
              <Trash2 size={19} className="text-red-600" />
            </div>

            <div>
              <h3 className="text-sm font-semibold text-[#171916]">
                Delete Invoice?
              </h3>

              <p className="mt-1 text-xs leading-5 text-[#85877F]">
                Are you sure you want to delete invoice{" "}
                <span className="font-semibold text-[#171916]">
                  {invoice.id}
                </span>
                ? This action cannot be undone.
              </p>
            </div>
          </div>

          <div className="mt-5 flex justify-end gap-2">
            <button
              onClick={() => toast.dismiss(t.id)}
              className="rounded-lg border border-[#E9E7E0] px-4 py-2 text-xs font-medium text-[#55574F] hover:bg-[#F7F6F2]"
            >
              Cancel
            </button>

            <button
              onClick={() => {
                toast.dismiss(t.id);

                deleteInvoiceMutation.mutate(invoice.backendId, {
                  onSuccess: () => {
                    toast.success("Invoice deleted successfully!");
                  },
                  onError: (error: any) => {
                    console.error("Invoice deletion failed:", error);
                    toast.error(
                      error?.response?.data?.detail ||
                      "Unable to delete invoice.",
                    );
                  },
                });
              }}
              className="rounded-lg bg-[#A94442] px-4 py-2 text-xs font-medium text-white hover:bg-[#913936]"
            >
              Delete Invoice
            </button>
          </div>
        </div>
      ),
      {
        duration: Infinity,
        position: "top-center",
        style: {
          background: "transparent",
          boxShadow: "none",
          padding: 0,
          maxWidth: "none",
        },
      },
    );
  };
  const summaryCards = [
    {
      label: "Total Invoiced",
      value: formatCurrency(totalAmount),
      icon: Receipt,
      description: `${activeInvoices.length} active invoices`,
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
            to="/invoices/create"
            className="group inline-flex items-center gap-3 self-start rounded-xl bg-[#171916] py-2.5 pl-3 pr-5 text-white shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#292D26] hover:shadow-lg sm:self-auto"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#B49A72] text-[#171916] transition-transform duration-300 group-hover:rotate-90">
              <Plus size={19} strokeWidth={1.8} />
            </span>

            <span className="text-left">
              <span className="block text-xs font-semibold tracking-wide">
                Create Invoice
              </span>
              <span className="mt-0.5 block text-[9px] tracking-wider text-white/50">
                NEW DOCUMENT
              </span>
            </span>

            <ArrowUpRight
              size={16}
              className="ml-2 text-[#B49A72] transition-transform duration-300 group-hover:translate-x-1 group-hover:-translate-y-1"
            />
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
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search invoices..."
                  className="w-full rounded-xl border border-[#EAE8E0] bg-[#FCFBF9] py-2.5 pl-9 pr-4 text-xs outline-none transition focus:border-[#B49A72] sm:w-60"
                />
              </div>

              <select
                value={statusFilter}
                onChange={(event) =>
                  setStatusFilter(event.target.value as InvoiceStatus | "All")
                }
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

          {/* Loading / Error / Table */}
          {isLoading ? (
            <div className="py-20 text-center text-sm text-[#85877F]">
              Loading invoices...
            </div>
          ) : isError ? (
            <div className="py-20 text-center text-sm text-red-500">
              Failed to load invoices. Please refresh and try again.
            </div>
          ) : filteredInvoices.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[950px] text-left">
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

                            <Link
                              to={`/invoices/create?edit=${encodeURIComponent(invoice.id)}`}
                              title="Edit invoice"
                              className="rounded-lg border border-[#EAE8E0] p-2 text-[#77796F] transition hover:border-[#B49A72] hover:bg-[#F8F6F1] hover:text-[#9B7850]"
                            >
                              <Pencil size={15} />
                            </Link>

                            <Button
                              type="button"
                              variant="outline"
                              size="icon"
                              onClick={() => handleDelete(invoice)}
                              disabled={deleteInvoiceMutation.isPending}
                              title="Delete invoice"
                              className="border-[#EAE8E0] text-[#A1A197] hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                            >
                              <Trash2 size={15} />
                            </Button>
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
                  to="/invoices/create"
                  className="mt-6 inline-flex h-auto items-center gap-2 rounded-xl bg-[#171916] px-5 py-3 text-xs font-semibold text-white transition hover:bg-[#30342D]"
                >
                  <Plus size={15} />
                  Create Your First Invoice
                </Link>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <p className="text-center text-[10px] tracking-wide text-[#A5A69E]">
          INVORA · Your invoices, organised beautifully.
        </p>
      </div>
    </DashboardLayout>
  );
}
