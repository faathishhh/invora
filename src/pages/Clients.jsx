import { useMemo, useState } from "react";
import toast from "react-hot-toast";
import {
  Plus,
  Search,
  Users,
  Pencil,
  Trash2,
  X,
  Mail,
  Phone,
  Building2,
  SlidersHorizontal,
  RotateCcw,
  FileText,
  IndianRupee,
  MapPin,
} from "lucide-react";

import DashboardLayout from "../layouts/DashboardLayout";
import { useData } from "../context/DataContext";

const emptyForm = {
  name: "",
  company: "",
  email: "",
  phone: "",
  address: "",
};

const formatCurrency = (amount) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(amount) || 0);

function Clients() {
  const {
    clients = [],
    invoices = [],
    addClient,
    updateClient,
    deleteClient,
  } = useData();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [amountFilter, setAmountFilter] = useState("all");
  const [sortBy, setSortBy] = useState("recent");

  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState(emptyForm);
  const [error, setError] = useState("");

  const clientInvoiceData = useMemo(() => {
    return clients.map((client) => {
      const clientInvoices = invoices.filter((invoice) => {
        const invoiceClientId = invoice.clientId || invoice.client?.id;
        return String(invoiceClientId) === String(client.id);
      });

      const totalAmount = clientInvoices
        .filter((invoice) => invoice.status !== "Cancelled")
        .reduce((sum, invoice) => sum + Number(invoice.total || 0), 0);

      return {
        ...client,
        invoiceCount: clientInvoices.length,
        totalAmount,
      };
    });
  }, [clients, invoices]);

  const filteredClients = useMemo(() => {
    const query = search.toLowerCase().trim();

    let result = clientInvoiceData.filter((client) => {
      const matchesSearch = [client.id, client.name, client.company, client.email, client.phone]
        .join(" ")
        .toLowerCase()
        .includes(query);

      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "withInvoices" && client.invoiceCount > 0) ||
        (statusFilter === "withoutInvoices" && client.invoiceCount === 0);

      const matchesAmount =
        amountFilter === "under10"
          ? client.totalAmount < 10000
          : amountFilter === "10to50"
            ? client.totalAmount >= 10000 && client.totalAmount < 50000
            : amountFilter === "50to100"
              ? client.totalAmount >= 50000 && client.totalAmount <= 100000
              : amountFilter === "above100"
                ? client.totalAmount > 100000
                : true;

      return matchesSearch && matchesStatus && matchesAmount;
    });

    result = [...result];
    if (sortBy === "name") result.sort((a, b) => a.name.localeCompare(b.name));
    else if (sortBy === "amountHigh") result.sort((a, b) => b.totalAmount - a.totalAmount);
    else if (sortBy === "amountLow") result.sort((a, b) => a.totalAmount - b.totalAmount);
    else if (sortBy === "oldest") result.sort((a, b) => new Date(a.createdAt || 0) - new Date(b.createdAt || 0));
    else result.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));

    return result;
  }, [clientInvoiceData, search, statusFilter, amountFilter, sortBy]);

  const totalInvoiced = clientInvoiceData.reduce((sum, client) => sum + client.totalAmount, 0);
  const activeFilters = search !== "" || statusFilter !== "all" || amountFilter !== "all" || sortBy !== "recent";

  const clearFilters = () => {
    setSearch("");
    setStatusFilter("all");
    setAmountFilter("all");
    setSortBy("recent");
  };

  const openAddModal = () => {
    setEditingId(null);
    setFormData(emptyForm);
    setError("");
    setShowModal(true);
  };

  const openEditModal = (client) => {
    setEditingId(client.id);
    setFormData({
      name: client.name || "",
      company: client.company || "",
      email: client.email || "",
      phone: client.phone || "",
      address: client.address || "",
    });
    setError("");
    setShowModal(true);
  };

  const handleChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!formData.name.trim() || !formData.email.trim()) {
      const msg = "Client name and email are required.";
      setError(msg);
      toast.error(msg);
      return;
    }

    const duplicateEmail = clients.some(
      (client) =>
        client.email.toLowerCase() === formData.email.trim().toLowerCase() &&
        client.id !== editingId,
    );

    if (duplicateEmail) {
      const msg = "A client with this email already exists.";
      setError(msg);
      toast.error(msg);
      return;
    }

    if (editingId) {
      updateClient(editingId, {
        ...formData,
        name: formData.name.trim(),
        email: formData.email.trim(),
      });
      toast.success("Client updated successfully!");
    } else {
      const newClient = addClient({
        ...formData,
        name: formData.name.trim(),
        email: formData.email.trim(),
      });
      toast.success(`Client created! ID: ${newClient.id}`);
    }

    setShowModal(false);
    setFormData(emptyForm);
    setError("");
  };

  const handleDelete = (client) => {
    toast(
      (t) => (
        <div className="flex flex-col gap-3">
          <p className="text-sm font-medium text-[#171916]">Delete {client.name}?</p>
          <p className="text-xs text-[#77786F]">Existing invoices will not be deleted automatically.</p>
          <div className="flex gap-2">
            <button
              onClick={() => {
                deleteClient(client.id);
                toast.dismiss(t.id);
                toast.success("Client deleted successfully!");
              }}
              className="rounded-lg bg-[#A45D52] px-3 py-2 text-xs font-medium text-white"
            >
              Delete
            </button>
            <button
              onClick={() => toast.dismiss(t.id)}
              className="rounded-lg border border-[#E4E1D8] bg-white px-3 py-2 text-xs font-medium text-[#66675F]"
            >
              Cancel
            </button>
          </div>
        </div>
      ),
      { duration: 5000, style: { background: "#fff", color: "#171916", border: "1px solid #E9E7E0" } },
    );
  };

  const inputClass =
    "w-full h-11 px-3.5 bg-[#FCFCFA] border border-[#E4E1D8] rounded-xl text-[13px] text-[#171916] outline-none transition focus:border-[#B49A72] focus:bg-white placeholder:text-[#A8A7A0]";
  const labelClass = "text-[10px] font-semibold uppercase tracking-[0.16em] text-[#7A7A72]";

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-col gap-5 border-b border-[#E9E7E0] pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-[#B49A72]">
              Relationship management
            </p>
            <h2 className="mt-3 font-display text-4xl tracking-[-0.03em] text-[#171916]">Clients</h2>
            <p className="mt-3 text-sm leading-7 text-[#77786F]">
              A considered directory of the people and businesses you work with.
            </p>
          </div>

          <button
            onClick={openAddModal}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-[#20231F] px-5 py-3 text-sm font-medium text-[#F7F6F2] transition hover:bg-[#171916]"
          >
            <Plus size={16} />
            Add client
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {[
            { label: "Total clients", value: clients.length, note: "Registered profiles", icon: Users },
            { label: "With invoices", value: clientInvoiceData.filter((c) => c.invoiceCount > 0).length, note: "Active billing relationships", icon: FileText },
            { label: "Total invoiced", value: formatCurrency(totalInvoiced), note: "Across all clients", icon: IndianRupee },
          ].map((stat) => {
            const Icon = stat.icon;
            return (
              <div key={stat.label} className="rounded-[24px] border border-[#E9E7E0] bg-white p-6">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-[12px] font-medium text-[#77786F]">{stat.label}</p>
                    <p className="mt-5 font-display text-3xl tracking-[-0.02em] text-[#171916]">{stat.value}</p>
                  </div>
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#F5F1E9] text-[#8E744F]">
                    <Icon size={20} strokeWidth={1.7} />
                  </div>
                </div>
                <p className="mt-5 text-[11px] uppercase tracking-[0.16em] text-[#9A9A91]">{stat.note}</p>
              </div>
            );
          })}
        </div>

        <div className="rounded-[24px] border border-[#E9E7E0] bg-white p-5 sm:p-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F7F6F2] text-[#8E744F]">
                <SlidersHorizontal size={18} />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-[#171916]">Filter clients</h3>
                <p className="mt-1 text-[12px] text-[#77786F]">Refine by details, activity, and value.</p>
              </div>
            </div>
            <button
              onClick={clearFilters}
              disabled={!activeFilters}
              className="inline-flex items-center gap-2 text-[12px] font-medium text-[#8E744F] transition hover:text-[#171916] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <RotateCcw size={14} />
              Clear filters
            </button>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div>
              <label className={labelClass}>Search</label>
              <div className="relative mt-2">
                <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#9A9A91]" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Name, ID, email, phone..."
                  className={`${inputClass} pl-10`}
                />
              </div>
            </div>

            <div>
              <label className={labelClass}>Invoice activity</label>
              <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className={`${inputClass} mt-2`}>
                <option value="all">All clients</option>
                <option value="withInvoices">With invoices</option>
                <option value="withoutInvoices">Without invoices</option>
              </select>
            </div>

            <div>
              <label className={labelClass}>Total invoiced</label>
              <select value={amountFilter} onChange={(e) => setAmountFilter(e.target.value)} className={`${inputClass} mt-2`}>
                <option value="all">All amounts</option>
                <option value="under10">Below ₹10,000</option>
                <option value="10to50">₹10,000 – ₹50,000</option>
                <option value="50to100">₹50,000 – ₹1,00,000</option>
                <option value="above100">Above ₹1,00,000</option>
              </select>
            </div>

            <div>
              <label className={labelClass}>Sort by</label>
              <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} className={`${inputClass} mt-2`}>
                <option value="recent">Recently added</option>
                <option value="oldest">Oldest first</option>
                <option value="name">Client name</option>
                <option value="amountHigh">Highest amount</option>
                <option value="amountLow">Lowest amount</option>
              </select>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[#F0EEEA] pt-4">
            <p className="text-[12px] text-[#77786F]">
              Showing <span className="font-semibold text-[#171916]">{filteredClients.length}</span> of {clients.length} clients
            </p>
            {activeFilters && <span className="text-[11px] font-medium text-[#8E744F]">Filters applied</span>}
          </div>
        </div>

        <div className="overflow-hidden rounded-[28px] border border-[#E9E7E0] bg-white">
          <div className="border-b border-[#ECEAE3] px-6 py-5 sm:px-7">
            <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[#B49A72]">Directory</p>
            <h3 className="mt-2 font-display text-2xl tracking-[-0.02em] text-[#171916]">All clients</h3>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[980px] text-left">
              <thead>
                <tr className="border-b border-[#ECEAE3] bg-[#FBFAF7] text-[10px] uppercase tracking-[0.18em] text-[#8A8A82]">
                  <th className="px-6 py-4 font-medium sm:px-7">Client</th>
                  <th className="px-6 py-4 font-medium">Contact</th>
                  <th className="px-6 py-4 font-medium">Company</th>
                  <th className="px-6 py-4 font-medium">Invoices</th>
                  <th className="px-6 py-4 font-medium">Total invoiced</th>
                  <th className="px-6 py-4 font-medium text-right sm:px-7">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0EEEA]">
                {filteredClients.map((client) => (
                  <tr key={client.id} className="align-top transition hover:bg-[#FAFAF8]">
                    <td className="px-6 py-5 sm:px-7">
                      <div className="flex items-start gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#F3EEE5] font-display text-lg text-[#8E744F]">
                          {client.name?.charAt(0)?.toUpperCase() || "C"}
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-[#171916]">{client.name}</p>
                          <p className="mt-1 text-[11px] font-medium tracking-[0.06em] text-[#B49A72]">{client.id}</p>
                          {client.address && (
                            <p className="mt-2 flex max-w-xs items-start gap-1.5 text-[12px] leading-5 text-[#77786F]">
                              <MapPin size={13} className="mt-0.5 shrink-0 text-[#A8A7A0]" />
                              <span className="line-clamp-2">{client.address}</span>
                            </p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-5">
                      <p className="flex items-center gap-2 text-[13px] text-[#444640]">
                        <Mail size={13} className="text-[#A8A7A0]" />
                        <span className="break-all">{client.email}</span>
                      </p>
                      <p className="mt-2 flex items-center gap-2 text-[12px] text-[#77786F]">
                        <Phone size={13} className="text-[#A8A7A0]" />
                        {client.phone || "Not provided"}
                      </p>
                    </td>
                    <td className="px-6 py-5 text-[13px] text-[#55564F]">
                      <span className="inline-flex items-center gap-2">
                        <Building2 size={14} className="text-[#A8A7A0]" />
                        {client.company || "Individual"}
                      </span>
                    </td>
                    <td className="px-6 py-5 text-[13px] text-[#55564F]">{client.invoiceCount}</td>
                    <td className="px-6 py-5">
                      <p className="text-sm font-semibold text-[#171916]">{formatCurrency(client.totalAmount)}</p>
                      <p className="mt-1 text-[11px] text-[#8A8A82]">Billed total</p>
                    </td>
                    <td className="px-6 py-5 sm:px-7">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => openEditModal(client)}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#E4E1D8] text-[#77786F] transition hover:border-[#B49A72] hover:text-[#8E744F]"
                          title="Edit client"
                          aria-label={`Edit ${client.name}`}
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          onClick={() => handleDelete(client)}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#EADDD9] text-[#B06256] transition hover:bg-[#FBF4F3]"
                          title="Delete client"
                          aria-label={`Delete ${client.name}`}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}

                {filteredClients.length === 0 && (
                  <tr>
                    <td colSpan="6" className="px-6 py-20 text-center">
                      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F7F6F2] text-[#B49A72]">
                        <Users size={24} />
                      </div>
                      <p className="mt-5 font-display text-2xl text-[#171916]">No clients found</p>
                      <p className="mt-2 text-sm text-[#77786F]">
                        Try adjusting your filters or add a new client to get started.
                      </p>
                      {activeFilters && (
                        <button onClick={clearFilters} className="mt-5 text-sm font-medium text-[#8E744F] hover:text-[#171916]">
                          Clear all filters
                        </button>
                      )}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[#171916]/35 p-4 backdrop-blur-sm">
          <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-[28px] border border-[#E9E7E0] bg-white shadow-2xl">
            <div className="flex items-start justify-between gap-4 border-b border-[#ECEAE3] px-6 py-6 sm:px-7">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[#B49A72]">
                  {editingId ? "Edit client" : "New client"}
                </p>
                <h2 className="mt-2 font-display text-3xl tracking-[-0.02em] text-[#171916]">
                  {editingId ? "Update client details" : "Add a new client"}
                </h2>
                <p className="mt-2 text-sm text-[#77786F]">Keep your client information clear and up to date.</p>
              </div>
              <button
                onClick={() => setShowModal(false)}
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#E4E1D8] text-[#77786F] hover:border-[#B49A72] hover:text-[#171916]"
                aria-label="Close modal"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5 px-6 py-6 sm:px-7">
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className={labelClass}>Client name *</label>
                  <input name="name" value={formData.name} onChange={handleChange} placeholder="Enter full name" className={`${inputClass} mt-2`} />
                </div>
                <div className="sm:col-span-2">
                  <label className={labelClass}>Company name</label>
                  <input name="company" value={formData.company} onChange={handleChange} placeholder="Company or organization" className={`${inputClass} mt-2`} />
                </div>
                <div>
                  <label className={labelClass}>Email address *</label>
                  <input type="email" name="email" value={formData.email} onChange={handleChange} placeholder="client@example.com" className={`${inputClass} mt-2`} />
                </div>
                <div>
                  <label className={labelClass}>Phone number</label>
                  <input type="tel" name="phone" value={formData.phone} onChange={handleChange} placeholder="+91 98765 43210" className={`${inputClass} mt-2`} />
                </div>
                <div className="sm:col-span-2">
                  <label className={labelClass}>Address</label>
                  <textarea name="address" value={formData.address} onChange={handleChange} placeholder="Enter client address" rows="3" className="mt-2 w-full rounded-xl border border-[#E4E1D8] bg-[#FCFCFA] px-3.5 py-3 text-[13px] text-[#171916] outline-none transition focus:border-[#B49A72] focus:bg-white placeholder:text-[#A8A7A0] resize-none" />
                </div>
              </div>

              {error && (
                <p className="rounded-xl border border-[#EBCFCB] bg-[#FBF3F2] px-4 py-3 text-[13px] text-[#A34F45]">
                  {error}
                </p>
              )}

              <div className="flex flex-col-reverse gap-3 border-t border-[#F0EEEA] pt-5 sm:flex-row sm:justify-end">
                <button type="button" onClick={() => setShowModal(false)} className="rounded-full border border-[#E4E1D8] px-5 py-3 text-sm font-medium text-[#66675F] hover:bg-[#FAFAF8]">
                  Cancel
                </button>
                <button type="submit" className="rounded-full bg-[#20231F] px-6 py-3 text-sm font-medium text-[#F7F6F2] hover:bg-[#171916]">
                  {editingId ? "Save changes" : "Create client"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}

export default Clients;
