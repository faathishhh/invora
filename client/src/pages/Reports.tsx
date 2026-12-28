
import { useMemo } from "react";
import DashboardLayout from "../layouts/DashboardLayout";

import { useInvoices } from "../features/invoices/hooks/useInvoices";
import { usePayments } from "../features/payments/hooks/usePayments";

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
} from "recharts";

import {
  IndianRupee,
  TrendingUp,
  Clock,
  FileText,
  Download,
} from "lucide-react";

type InvoiceStatus =
  | "Paid"
  | "Partially Paid"
  | "Pending"
  | "Overdue"
  | "Draft"
  | "Cancelled";

type ReportPayment = {
  amount?: number | string;
  date?: string;
  paymentDate?: string;
  createdAt?: string;
};

type ReportInvoice = {
  id?: string;
  grandTotal?: number | string;
  total?: number | string;
  amount?: number | string;
  amountPaid?: number | string;
  paidAmount?: number | string;
  status?: string;
  dueDate?: string;
  invoiceDate?: string;
  createdAt?: string;
  payments?: ReportPayment[];
  client?: {
    name?: string;
    company?: string;
    companyName?: string;
  };
  clientName?: string;
  [key: string]: any;
};

type MonthlyRevenue = {
  key: string;
  month: string;
  revenue: number;
};

type StatusData = {
  name: InvoiceStatus;
  value: number;
};

const currency = (
  value: number | string | undefined | null,
): string =>
  Number(value || 0).toLocaleString("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  });

const getTotal = (invoice: ReportInvoice): number =>
  Number(invoice.grandTotal ?? invoice.total ?? invoice.amount ?? 0);

const getPaid = (invoice: ReportInvoice): number =>
  Number(invoice.amountPaid ?? invoice.paidAmount ?? 0);

const getBalance = (invoice: ReportInvoice): number =>
  Math.max(0, getTotal(invoice) - getPaid(invoice));

const getStatus = (invoice: ReportInvoice): InvoiceStatus => {
  const rawStatus = String(invoice.status || "").toLowerCase();

  if (rawStatus === "cancelled") return "Cancelled";
  if (rawStatus === "draft") return "Draft";

  const total = getTotal(invoice);
  const paid = getPaid(invoice);
  const balance = getBalance(invoice);

  if (total > 0 && balance <= 0) return "Paid";
  if (paid > 0) return "Partially Paid";

  if (invoice.dueDate) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const due = new Date(`${invoice.dueDate}T00:00:00`);

    if (!Number.isNaN(due.getTime()) && due < today) {
      return "Overdue";
    }
  }

  return "Pending";
};

const chartColors = [
  "#B49A72",
  "#8FA28B",
  "#D7C7A4",
  "#C9897D",
  "#CFCBC2",
  "#8A8A82",
];

const formatDate = (date?: string): string => {
  if (!date) return "—";

  const parsedDate = new Date(
    `${date.slice(0, 10)}T00:00:00`,
  );

  if (Number.isNaN(parsedDate.getTime())) return "—";

  return parsedDate.toLocaleDateString("en-IN");
};

const getClientName = (invoice: ReportInvoice): string =>
  invoice.client?.name ||
  invoice.clientName ||
  invoice.client?.company ||
  invoice.client?.companyName ||
  "—";

// Skeleton component
function Skeleton({
  className = "",
  style,
}: {
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <div
      style={style}
      className={`animate-pulse rounded-xl bg-[#EAE7DF] ${className}`}
    />
  );
}

function ReportsSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-5 border-b border-[#E9E7E0] pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="w-full space-y-3">
          <Skeleton className="h-3 w-36" />
          <Skeleton className="h-10 w-48" />
          <Skeleton className="h-4 w-80 max-w-full" />
        </div>
        <Skeleton className="h-11 w-32 rounded-full" />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="rounded-[24px] border border-[#E9E7E0] bg-white p-6"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1 space-y-4">
                <Skeleton className="h-3 w-28" />
                <Skeleton className="h-8 w-36" />
              </div>
              <Skeleton className="h-11 w-11 rounded-2xl" />
            </div>
          </div>
        ))}
      </div>

      <div className="grid gap-5 xl:grid-cols-3">
        <div className="rounded-[28px] border border-[#E9E7E0] bg-white p-6 sm:p-7 xl:col-span-2">
          <Skeleton className="h-3 w-20" />
          <Skeleton className="mt-3 h-7 w-52" />
          <Skeleton className="mt-3 h-3 w-72 max-w-full" />

          <div className="mt-8 flex h-[300px] items-end justify-around gap-4 border-b border-[#F0EEE9] px-4 pb-2">
            {[45, 70, 55, 85, 62, 95].map((height, index) => (
              <Skeleton
                key={index}
                className="w-full max-w-12 rounded-t-lg"
                style={{ height: `${height}%` }}
              />
            ))}
          </div>
        </div>

        <div className="rounded-[28px] border border-[#E9E7E0] bg-white p-6 sm:p-7">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="mt-3 h-7 w-40" />
          <Skeleton className="mt-3 h-3 w-56 max-w-full" />

          <div className="flex h-[260px] items-center justify-center">
            <div className="h-40 w-40 animate-pulse rounded-full border-[18px] border-[#EAE7DF]">
              <div className="h-full w-full rounded-full border-[18px] border-white" />
            </div>
          </div>

          <div className="space-y-4">
            {Array.from({ length: 3 }).map((_, index) => (
              <div key={index} className="flex justify-between">
                <Skeleton className="h-3 w-28" />
                <Skeleton className="h-3 w-8" />
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="overflow-hidden rounded-[28px] border border-[#E9E7E0] bg-white">
        <div className="border-b border-[#ECEAE3] px-6 py-5 sm:px-7">
          <Skeleton className="h-3 w-20" />
          <Skeleton className="mt-3 h-7 w-48" />
          <Skeleton className="mt-3 h-3 w-64" />
        </div>

        {Array.from({ length: 5 }).map((_, index) => (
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

function Reports() {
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

  const typedInvoices = invoices as ReportInvoice[];

  const isLoading = invoicesLoading || paymentsLoading;
  const isError = invoicesError || paymentsError;

  const activeInvoices = useMemo(
    () =>
      typedInvoices.filter(
        (invoice) =>
          !["Cancelled", "Draft"].includes(getStatus(invoice)),
      ),
    [typedInvoices],
  );

  const totalInvoiced = useMemo(
    () =>
      activeInvoices.reduce(
        (sum, invoice) => sum + getTotal(invoice),
        0,
      ),
    [activeInvoices],
  );

  const totalReceived = useMemo(() => {
    if (payments.length > 0) {
      return payments.reduce(
        (sum, payment) => sum + Number(payment.amount || 0),
        0,
      );
    }

    return activeInvoices.reduce(
      (sum, invoice) => sum + getPaid(invoice),
      0,
    );
  }, [payments, activeInvoices]);

  const totalOutstanding = useMemo(
    () =>
      activeInvoices.reduce(
        (sum, invoice) => sum + getBalance(invoice),
        0,
      ),
    [activeInvoices],
  );

  const overdueAmount = useMemo(
    () =>
      activeInvoices.reduce(
        (sum, invoice) =>
          sum +
          (getStatus(invoice) === "Overdue"
            ? getBalance(invoice)
            : 0),
        0,
      ),
    [activeInvoices],
  );

  const monthlyRevenue = useMemo<MonthlyRevenue[]>(() => {
    const months: MonthlyRevenue[] = [];

    for (let i = 5; i >= 0; i--) {
      const date = new Date();

      date.setDate(1);
      date.setMonth(date.getMonth() - i);

      months.push({
        key: `${date.getFullYear()}-${String(
          date.getMonth() + 1,
        ).padStart(2, "0")}`,
        month: date.toLocaleDateString("en-IN", {
          month: "short",
        }),
        revenue: 0,
      });
    }

    const addPaymentToMonth = (
      amount: number | string | undefined,
      dateValue: string | undefined,
    ) => {
      if (!dateValue) return;

      const paymentDate = new Date(
        `${dateValue.slice(0, 10)}T00:00:00`,
      );

      if (Number.isNaN(paymentDate.getTime())) return;

      const key = `${paymentDate.getFullYear()}-${String(
        paymentDate.getMonth() + 1,
      ).padStart(2, "0")}`;

      const month = months.find((item) => item.key === key);

      if (month) {
        month.revenue += Number(amount || 0);
      }
    };

    if (payments.length > 0) {
      payments.forEach((payment) => {
        addPaymentToMonth(
          payment.amount,
          payment.paymentDate || payment.createdAt,
        );
      });
    } else {
      typedInvoices.forEach((invoice) => {
        (invoice.payments || []).forEach((payment) => {
          addPaymentToMonth(
            payment.amount,
            payment.paymentDate ||
              payment.date ||
              payment.createdAt,
          );
        });
      });
    }

    return months;
  }, [payments, typedInvoices]);

  const statusData = useMemo<StatusData[]>(() => {
    const statuses: InvoiceStatus[] = [
      "Paid",
      "Partially Paid",
      "Pending",
      "Overdue",
      "Draft",
      "Cancelled",
    ];

    return statuses
      .map((status) => ({
        name: status,
        value: typedInvoices.filter(
          (invoice) => getStatus(invoice) === status,
        ).length,
      }))
      .filter((item) => item.value > 0);
  }, [typedInvoices]);

  const recentInvoices = useMemo(
    () =>
      [...typedInvoices]
        .sort(
          (a, b) =>
            new Date(
              b.createdAt || b.invoiceDate || 0,
            ).getTime() -
            new Date(
              a.createdAt || a.invoiceDate || 0,
            ).getTime(),
        )
        .slice(0, 6),
    [typedInvoices],
  );

  const downloadReport = (): void => {
    if (typedInvoices.length === 0) return;

    const rows: (string | number)[][] = [
      [
        "Invoice ID",
        "Client",
        "Invoice Date",
        "Due Date",
        "Total",
        "Received",
        "Balance",
        "Status",
      ],
      ...typedInvoices.map((invoice) => [
        invoice.id || "",
        getClientName(invoice),
        invoice.invoiceDate || "",
        invoice.dueDate || "",
        getTotal(invoice),
        getPaid(invoice),
        getBalance(invoice),
        getStatus(invoice),
      ]),
    ];

    const escapeCSV = (
      value: string | number | null | undefined,
    ): string => {
      let text = String(value ?? "");

      if (/^[\s]*[=+\-@]/.test(text)) {
        text = `'${text}`;
      }

      return `"${text.replace(/"/g, '""')}"`;
    };

    const csv = rows
      .map((row) => row.map(escapeCSV).join(","))
      .join("\n");

    const blob = new Blob(["\uFEFF", csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "invora-financial-report.csv";

    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);
  };

  const stats = [
    {
      title: "Total invoiced",
      value: currency(totalInvoiced),
      icon: FileText,
      color: "text-[#8E744F]",
      bg: "bg-[#F5F1E9]",
    },
    {
      title: "Total received",
      value: currency(totalReceived),
      icon: TrendingUp,
      color: "text-[#6A7A70]",
      bg: "bg-[#EEF2EE]",
    },
    {
      title: "Outstanding",
      value: currency(totalOutstanding),
      icon: IndianRupee,
      color: "text-[#8A6D45]",
      bg: "bg-[#F6F1E7]",
    },
    {
      title: "Overdue amount",
      value: currency(overdueAmount),
      icon: Clock,
      color: "text-[#A06A5D]",
      bg: "bg-[#F8F1EF]",
    },
  ];

  const statusPill = (status: InvoiceStatus): string => {
    const map: Record<InvoiceStatus, string> = {
      Paid: "bg-[#EDF4EE] text-[#4F7A5A]",
      "Partially Paid": "bg-[#F6F1E7] text-[#8A6D45]",
      Pending: "bg-[#F6F1E7] text-[#8A6D45]",
      Overdue: "bg-[#FAF0EE] text-[#B06256]",
      Draft: "bg-[#F1F0EC] text-[#77786F]",
      Cancelled: "bg-[#F1F0EC] text-[#77786F]",
    };

    return map[status] || "bg-[#F1F0EC] text-[#77786F]";
  };

  if (isLoading) {
    return (
      <DashboardLayout>
        <ReportsSkeleton />
      </DashboardLayout>
    );
  }

  if (isError) {
    return (
      <DashboardLayout>
        <div className="rounded-2xl border border-[#E8C9C3] bg-white p-10 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[#FAF0EE] text-[#A05B50]">
            <Clock size={22} />
          </div>

          <h2 className="mt-4 text-lg font-semibold text-[#171916]">
            Unable to load report data
          </h2>

          <p className="mt-2 text-sm text-[#77786F]">
            Please check your connection and try again.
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
              Business analytics
            </p>

            <h2 className="mt-3 font-display text-4xl tracking-[-0.03em] text-[#171916]">
              Reports
            </h2>

            <p className="mt-3 text-sm leading-7 text-[#77786F]">
              Understand your performance and make decisions with confidence.
            </p>
          </div>

          <button
            type="button"
            onClick={downloadReport}
            disabled={typedInvoices.length === 0}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-[#20231F] px-5 py-3 text-sm font-medium text-[#F7F6F2] transition hover:bg-[#171916] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Download size={16} />
            Export CSV
          </button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map((item) => {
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

                    <p className="mt-5 font-display text-3xl tracking-[-0.02em] text-[#171916]">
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

        <div className="grid gap-5 xl:grid-cols-3">
          <div className="rounded-[28px] border border-[#E9E7E0] bg-white p-6 sm:p-7 xl:col-span-2">
            <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[#B49A72]">
              Revenue
            </p>

            <h3 className="mt-2 font-display text-2xl tracking-[-0.02em] text-[#171916]">
              Monthly collections
            </h3>

            <p className="mt-2 text-sm text-[#77786F]">
              Payments actually received over the last six months.
            </p>

            <div className="mt-8 h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyRevenue} barSize={42}>
                  <CartesianGrid
                    strokeDasharray="4 6"
                    vertical={false}
                    stroke="#EFEEEA"
                  />

                  <XAxis
                    dataKey="month"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "#8C8C84", fontSize: 11 }}
                  />

                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "#8C8C84", fontSize: 11 }}
                    tickFormatter={(value: number) =>
                      value >= 1000
                        ? `₹${(value / 1000).toFixed(1)}k`
                        : `₹${value}`
                    }
                  />

                  <Tooltip
                    formatter={(value) => [
                      currency(Number(value ?? 0)),
                      "Revenue",
                    ]}
                    contentStyle={{
                      borderRadius: "14px",
                      border: "1px solid #E9E7E0",
                      fontSize: "12px",
                    }}
                    cursor={{ fill: "#F7F6F2" }}
                  />

                  <Bar
                    dataKey="revenue"
                    fill="#B49A72"
                    radius={[8, 8, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-[28px] border border-[#E9E7E0] bg-white p-6 sm:p-7">
            <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[#B49A72]">
              Distribution
            </p>

            <h3 className="mt-2 font-display text-2xl tracking-[-0.02em] text-[#171916]">
              Invoice status
            </h3>

            <p className="mt-2 text-sm text-[#77786F]">
              A snapshot of your invoice portfolio.
            </p>

            {statusData.length === 0 ? (
              <div className="flex h-[300px] items-center justify-center text-sm text-[#8A8A82]">
                No invoice data available.
              </div>
            ) : (
              <>
                <div className="mt-4 h-[220px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={statusData}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={58}
                        outerRadius={86}
                        paddingAngle={3}
                        stroke="none"
                      >
                        {statusData.map((entry, index) => (
                          <Cell
                            key={entry.name}
                            fill={
                              chartColors[index % chartColors.length]
                            }
                          />
                        ))}
                      </Pie>

                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>

                <div className="space-y-3">
                  {statusData.map((item, index) => (
                    <div
                      key={item.name}
                      className="flex items-center justify-between text-sm"
                    >
                      <div className="flex items-center gap-2.5 text-[#66675F]">
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{
                            backgroundColor:
                              chartColors[index % chartColors.length],
                          }}
                        />
                        {item.name}
                      </div>

                      <span className="font-semibold text-[#171916]">
                        {item.value}
                      </span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>

        <div className="overflow-hidden rounded-[28px] border border-[#E9E7E0] bg-white">
          <div className="border-b border-[#ECEAE3] px-6 py-5 sm:px-7">
            <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[#B49A72]">
              Activity
            </p>

            <h3 className="mt-2 font-display text-2xl tracking-[-0.02em] text-[#171916]">
              Recent invoices
            </h3>

            <p className="mt-1 text-sm text-[#77786F]">
              Latest invoices and their payment status.
            </p>
          </div>

          {recentInvoices.length === 0 ? (
            <p className="p-12 text-center text-sm text-[#77786F]">
              No invoices available yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[700px] text-left">
                <thead>
                  <tr className="border-b border-[#ECEAE3] bg-[#FBFAF7] text-[10px] uppercase tracking-[0.18em] text-[#8A8A82]">
                    <th className="px-6 py-4 font-medium sm:px-7">
                      Invoice
                    </th>

                    <th className="px-6 py-4 font-medium">Client</th>

                    <th className="px-6 py-4 font-medium">Date</th>

                    <th className="px-6 py-4 font-medium">Status</th>

                    <th className="px-6 py-4 text-right font-medium sm:px-7">
                      Total
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-[#F0EEEA]">
                  {recentInvoices.map((invoice) => {
                    const status = getStatus(invoice);

                    return (
                      <tr
                        key={invoice.id}
                        className="transition hover:bg-[#FAFAF8]"
                      >
                        <td className="px-6 py-5 text-sm font-semibold text-[#171916] sm:px-7">
                          {invoice.id || "—"}
                        </td>

                        <td className="px-6 py-5 text-[13px] text-[#55564F]">
                          {getClientName(invoice)}
                        </td>

                        <td className="px-6 py-5 text-[13px] text-[#77786F]">
                          {formatDate(invoice.invoiceDate)}
                        </td>

                        <td className="px-6 py-5">
                          <span
                            className={`inline-flex rounded-full px-3 py-1.5 text-[10px] font-semibold ${statusPill(
                              status,
                            )}`}
                          >
                            {status}
                          </span>
                        </td>

                        <td className="px-6 py-5 text-right text-sm font-semibold text-[#171916] sm:px-7">
                          {currency(getTotal(invoice))}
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
    </DashboardLayout>
  );
}

export default Reports;
