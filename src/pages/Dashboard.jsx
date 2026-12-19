import { useMemo } from "react";
import { Link } from "react-router-dom";
import {
  Users,
  FileText,
  Wallet,
  TrendingUp,
  ArrowUpRight,
  Plus,
  Download,
  CalendarClock,
  Receipt,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import DashboardLayout from "../layouts/DashboardLayout";
import { useData } from "../context/DataContext";

const currency = (value) =>
  Number(value || 0).toLocaleString("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  });

const formatDate = (date) => {
  if (!date) return "—";
  const d = new Date(String(date).length === 10 ? `${date}T00:00:00` : date);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
};

const getBalance = (invoice) =>
  Math.max(0, Number(invoice.total || 0) - Number(invoice.amountPaid || 0));

const getDisplayStatus = (invoice) => {
  const raw = String(invoice.status || "").toLowerCase();
  if (raw === "cancelled") return "Cancelled";
  if (raw === "draft") return "Draft";
  const balance = getBalance(invoice);
  const paid = Number(invoice.amountPaid || 0);
  if (balance <= 0 && Number(invoice.total || 0) > 0) return "Paid";
  if (paid > 0) return "Partially Paid";
  if (invoice.dueDate) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const due = new Date(`${invoice.dueDate}T00:00:00`);
    if (!Number.isNaN(due.getTime()) && due < today) return "Overdue";
  }
  return "Pending";
};

function Dashboard() {
  const { clients = [], invoices = [] } = useData();

  const activeInvoices = useMemo(
    () => invoices.filter((inv) => !["Cancelled", "Draft"].includes(getDisplayStatus(inv))),
    [invoices],
  );

  const totalRevenue = useMemo(
    () => activeInvoices.reduce((sum, inv) => sum + Number(inv.amountPaid || 0), 0),
    [activeInvoices],
  );

  const totalOutstanding = useMemo(
    () => activeInvoices.reduce((sum, inv) => sum + getBalance(inv), 0),
    [activeInvoices],
  );

  const paidCount = useMemo(
    () => invoices.filter((inv) => getDisplayStatus(inv) === "Paid").length,
    [invoices],
  );
  const pendingCount = useMemo(
    () =>
      invoices.filter((inv) => ["Pending", "Partially Paid"].includes(getDisplayStatus(inv))).length,
    [invoices],
  );
  const overdueCount = useMemo(
    () => invoices.filter((inv) => getDisplayStatus(inv) === "Overdue").length,
    [invoices],
  );

  const revenueData = useMemo(() => {
    const months = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date();
      d.setDate(1);
      d.setMonth(d.getMonth() - i);
      months.push({
        key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`,
        month: d.toLocaleDateString("en-IN", { month: "short" }),
        revenue: 0,
      });
    }
    invoices.forEach((inv) => {
      (inv.payments || []).forEach((p) => {
        if (!p.date) return;
        const pd = new Date(`${p.date}T00:00:00`);
        const key = `${pd.getFullYear()}-${String(pd.getMonth() + 1).padStart(2, "0")}`;
        const m = months.find((x) => x.key === key);
        if (m) m.revenue += Number(p.amount || 0);
      });
    });
    return months;
  }, [invoices]);

  const recentInvoices = useMemo(() => {
    return [...invoices]
      .sort(
        (a, b) =>
          new Date(b.createdAt || b.invoiceDate || 0) - new Date(a.createdAt || a.invoiceDate || 0),
      )
      .slice(0, 6);
  }, [invoices]);

  const stats = [
    {
      title: "Total Clients",
      value: String(clients.length),
      note: "Active relationships",
      icon: Users,
      tone: "text-[#7A6A52]",
      bg: "bg-[#F5F1E9]",
    },
    {
      title: "Total Invoices",
      value: String(invoices.length),
      note: "All documents",
      icon: FileText,
      tone: "text-[#6A7A70]",
      bg: "bg-[#EEF2EE]",
    },
    {
      title: "Revenue Received",
      value: currency(totalRevenue),
      note: "Collected payments",
      icon: Wallet,
      tone: "text-[#7A6A52]",
      bg: "bg-[#F5F1E9]",
    },
    {
      title: "Outstanding",
      value: currency(totalOutstanding),
      note: "Awaiting collection",
      icon: TrendingUp,
      tone: "text-[#A06A5D]",
      bg: "bg-[#F8F1EF]",
    },
  ];

  const totalForBar = Math.max(invoices.length, 1);
  const summaryBars = [
    { name: "Paid", count: paidCount, color: "bg-[#B49A72]" },
    { name: "Pending / Partial", count: pendingCount, color: "bg-[#D7D2C7]" },
    { name: "Overdue", count: overdueCount, color: "bg-[#C9897D]" },
  ];

  const handleExport = () => {
    const rows = [
      ["Invoice ID", "Client", "Date", "Amount", "Status"],
      ...recentInvoices.map((inv) => [
        inv.id,
        inv.client?.name || inv.clientName || "—",
        inv.invoiceDate || "",
        Number(inv.total || 0),
        getDisplayStatus(inv),
      ]),
    ];
    const csv = rows
      .map((row) => row.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "invora-recent-invoices.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  const statusPill = (status) => {
    const map = {
      Paid: "bg-[#EDF4EE] text-[#4F7A5A]",
      "Partially Paid": "bg-[#F6F1E7] text-[#8A6D45]",
      Pending: "bg-[#F6F1E7] text-[#8A6D45]",
      Overdue: "bg-[#FAF0EE] text-[#B06256]",
      Draft: "bg-[#F1F0EC] text-[#77786F]",
      Cancelled: "bg-[#F1F0EC] text-[#77786F]",
    };
    return map[status] || "bg-[#F1F0EC] text-[#77786F]";
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-col gap-5 border-b border-[#E9E7E0] pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-[#B49A72]">
              Dashboard
            </p>
            <h2 className="mt-3 font-display text-4xl tracking-[-0.03em] text-[#171916] sm:text-5xl">
              Good day, <span className="italic text-[#8E7A5A]">here’s your overview.</span>
            </h2>
            <p className="mt-3 max-w-2xl text-sm leading-7 text-[#77786F]">
              A refined snapshot of your clients, invoices, and cash flow.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              to="/invoices"
              className="inline-flex items-center justify-center gap-2 rounded-full border border-[#DCD7CA] bg-white px-5 py-3 text-sm font-medium text-[#171916] transition hover:border-[#B49A72] hover:text-[#8E744F]"
            >
              <Receipt size={16} />
              View invoices
            </Link>
            <Link
              to="/invoices/create"
              className="inline-flex items-center justify-center gap-2 rounded-full bg-[#20231F] px-5 py-3 text-sm font-medium text-[#F7F6F2] transition hover:bg-[#171916]"
            >
              <Plus size={16} />
              Create invoice
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map((stat) => {
            const Icon = stat.icon;
            return (
              <div
                key={stat.title}
                className="group rounded-[24px] border border-[#E9E7E0] bg-white p-6 transition duration-300 hover:-translate-y-0.5 hover:border-[#DDD6C8]"
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-[12px] font-medium tracking-[0.01em] text-[#77786F]">
                      {stat.title}
                    </p>
                    <p className="mt-5 font-display text-3xl tracking-[-0.02em] text-[#171916]">
                      {stat.value}
                    </p>
                  </div>
                  <div className={`flex h-11 w-11 items-center justify-center rounded-2xl ${stat.bg} ${stat.tone}`}>
                    <Icon size={20} strokeWidth={1.7} />
                  </div>
                </div>
                <p className="mt-5 text-[11px] uppercase tracking-[0.16em] text-[#9A9A91]">
                  {stat.note}
                </p>
              </div>
            );
          })}
        </div>

        <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1.7fr_1fr]">
          <div className="rounded-[28px] border border-[#E9E7E0] bg-white p-6 sm:p-7">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[#B49A72]">
                  Performance
                </p>
                <h3 className="mt-2 font-display text-2xl tracking-[-0.02em] text-[#171916]">
                  Revenue overview
                </h3>
                <p className="mt-2 text-sm text-[#77786F]">
                  Payments received over the last six months.
                </p>
              </div>
              <div className="rounded-full bg-[#F7F6F2] px-4 py-2 text-[11px] font-medium text-[#66675F]">
                Last 6 months
              </div>
            </div>

            <div className="mt-8 h-[280px] w-full sm:h-[320px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={revenueData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                  <defs>
                    <linearGradient id="revGold" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#B49A72" stopOpacity={0.28} />
                      <stop offset="100%" stopColor="#B49A72" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="#EFEEEA" vertical={false} strokeDasharray="4 6" />
                  <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: "#8C8C84", fontSize: 11 }} />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "#8C8C84", fontSize: 11 }}
                    tickFormatter={(v) => (v >= 1000 ? `₹${v / 1000}k` : `₹${v}`)}
                    width={52}
                  />
                  <Tooltip
                    formatter={(value) => [currency(value), "Revenue"]}
                    contentStyle={{
                      borderRadius: "14px",
                      border: "1px solid #E9E7E0",
                      background: "#FFFFFF",
                      boxShadow: "0 10px 30px rgba(23,25,22,0.06)",
                      fontSize: "12px",
                    }}
                  />
                  <Area type="monotone" dataKey="revenue" stroke="#B49A72" strokeWidth={2.2} fill="url(#revGold)" activeDot={{ r: 4, fill: "#B49A72" }} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-[28px] border border-[#2A2D29] bg-[#20231F] p-6 text-[#F7F6F2] sm:p-7">
            <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[#C9B48E]">
              Invoice health
            </p>
            <div className="mt-5 flex items-end justify-between gap-4">
              <div>
                <p className="font-display text-4xl tracking-[-0.02em]">{invoices.length}</p>
                <p className="mt-1 text-sm text-[#CFCBC2]/70">Total invoices</p>
              </div>
              <div className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-[11px] text-[#D8C7A4]">
                Live status
              </div>
            </div>

            <div className="mt-8 space-y-6">
              {summaryBars.map((item) => (
                <div key={item.name}>
                  <div className="mb-2 flex items-center justify-between gap-3 text-[13px]">
                    <span className="text-[#E7E4DC]">{item.name}</span>
                    <span className="text-[#CFCBC2]/70">{item.count}</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                    <div
                      className={`h-full rounded-full ${item.color}`}
                      style={{ width: `${(item.count / totalForBar) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-10 space-y-4 border-t border-white/10 pt-6">
              <div className="flex items-center gap-3 text-sm text-[#DAD7CF]">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/[0.05] text-[#D8C7A4]">
                  <CalendarClock size={16} />
                </span>
                <div>
                  <p className="text-[13px]">Overdue attention</p>
                  <p className="text-[11px] text-[#B9B7AE]">{overdueCount} invoice{overdueCount === 1 ? "" : "s"} need follow-up</p>
                </div>
              </div>
              <p className="font-display text-xl italic text-[#D8C7A4]">
                “Clarity is the foundation of growth.”
              </p>
            </div>
          </div>
        </div>

        <div className="overflow-hidden rounded-[28px] border border-[#E9E7E0] bg-white">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#ECEAE3] px-6 py-5 sm:px-7">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[#B49A72]">
                Recent activity
              </p>
              <h3 className="mt-2 font-display text-2xl tracking-[-0.02em] text-[#171916]">
                Latest invoices
              </h3>
            </div>
            <button
              type="button"
              onClick={handleExport}
              className="inline-flex items-center gap-2 rounded-full border border-[#E4E1D8] px-4 py-2.5 text-[12px] font-medium text-[#66675F] transition hover:border-[#B49A72] hover:text-[#8E744F]"
            >
              <Download size={14} />
              Export
            </button>
          </div>

          {recentInvoices.length === 0 ? (
            <div className="px-6 py-16 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F7F6F2] text-[#B49A72]">
                <FileText size={24} />
              </div>
              <p className="mt-5 font-display text-2xl text-[#171916]">No invoices yet</p>
              <p className="mt-2 text-sm text-[#77786F]">Create your first invoice to see activity here.</p>
              <Link
                to="/invoices/create"
                className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#20231F] px-5 py-3 text-sm font-medium text-[#F7F6F2]"
              >
                <Plus size={15} /> Create invoice
              </Link>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-left">
                <thead>
                  <tr className="border-b border-[#ECEAE3] text-[10px] uppercase tracking-[0.18em] text-[#8A8A82]">
                    <th className="px-6 py-4 font-medium sm:px-7">Invoice</th>
                    <th className="px-6 py-4 font-medium">Client</th>
                    <th className="px-6 py-4 font-medium">Date</th>
                    <th className="px-6 py-4 font-medium">Amount</th>
                    <th className="px-6 py-4 font-medium">Status</th>
                    <th className="px-6 py-4 font-medium text-right sm:px-7"> </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0EEEA]">
                  {recentInvoices.map((inv) => {
                    const status = getDisplayStatus(inv);
                    return (
                      <tr key={inv.id} className="transition hover:bg-[#FAFAF8]">
                        <td className="px-6 py-5 text-sm font-semibold text-[#171916] sm:px-7">
                          {inv.id}
                        </td>
                        <td className="px-6 py-5">
                          <p className="text-sm text-[#34352F]">{inv.client?.name || inv.clientName || "—"}</p>
                          <p className="mt-1 text-[11px] text-[#8A8A82]">{inv.client?.email || inv.clientEmail || ""}</p>
                        </td>
                        <td className="px-6 py-5 text-[13px] text-[#77786F]">{formatDate(inv.invoiceDate)}</td>
                        <td className="px-6 py-5 text-sm font-medium text-[#171916]">{currency(inv.total)}</td>
                        <td className="px-6 py-5">
                          <span className={`inline-flex rounded-full px-3 py-1.5 text-[10px] font-semibold tracking-[0.02em] ${statusPill(status)}`}>
                            {status}
                          </span>
                        </td>
                        <td className="px-6 py-5 text-right sm:px-7">
                          <Link
                            to={`/invoices/${inv.id}`}
                            className="inline-flex items-center gap-1 text-[12px] font-medium text-[#8E744F] transition hover:text-[#171916]"
                          >
                            Open <ArrowUpRight size={14} />
                          </Link>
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

export default Dashboard;
