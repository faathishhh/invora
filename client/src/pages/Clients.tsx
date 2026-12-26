
import { useMemo, useState, useEffect, useRef } from "react";
import type { LucideIcon } from "lucide-react";

import { useInvoices } from "../features/invoices/hooks/useInvoices";

import {
  useCreateClient,
  useUpdateClient,
  useDeleteClient,
  useClients,
} from "../features/clients/hooks/useClients";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import toast from "react-hot-toast";

import {
  Search,
  Plus,
  Users,
  FileText,
  Wallet,
  MoreHorizontal,
  Pencil,
  Trash2,
  X,
  Mail,
  Phone,
  ArrowUpDown,
  Building2,
  UserRound,
} from "lucide-react";

import DashboardLayout from "../layouts/DashboardLayout";
import { Button } from "../components/ui/button";

const clientSchema = z.object({
  name: z.string().trim().min(2, "Client name must contain at least 2 characters."),
  company: z.string().optional(),
  email: z.string().trim().email("Please enter a valid email address."),
  phone: z.string().optional().refine(
    (value) => !value || /^[+0-9()\-\s]{7,20}$/.test(value),
    "Please enter a valid phone number.",
  ),
  address: z.string().optional(),
});

const emptyForm = {
  name: "",
  company: "",
  email: "",
  phone: "",
  address: "",
};

type ClientFormValues = z.infer<typeof clientSchema>;

interface ClientRecord {
  id?: number | string;
  _id?: string;
  name?: string;
  company?: string;
  email?: string;
  phone?: string;
  address?: string;
  createdAt?: string;
  created_at?: string;
  updatedAt?: string;
  [key: string]: any;
}

interface InvoiceRecord {
  id?: string | number;
  clientId?: string | number | null;
  client_id?: string | number | null;
  client?:
  | string
  | number
  | {
    id?: string | number;
    _id?: string;
  }
  | null;
  total?: number;
  grandTotal?: number;
  grand_total?: number;
  amount?: number;
  amountPaid?: number;
  amount_paid?: number;
  status?: string;
  [key: string]: any;
}

interface ClientStats extends ClientRecord {
  id: number | string;
  invoiceCount: number;
  totalInvoiced: number;
  totalPaid: number;
  outstanding: number;
}

interface StatCardProps {
  icon: LucideIcon;
  label: string;
  value: string | number;
}

const formatCurrency = (amount = 0) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(amount) || 0);

function getClientName(client: ClientRecord | null | undefined): string {
  return client?.name || client?.company || "Unnamed client";
}

function getInvoiceClientId(invoice: InvoiceRecord): string {
  const client = invoice?.client;

  let clientId: string | number | null | undefined =
    invoice?.clientId ?? invoice?.client_id;

  if (clientId == null && typeof client === "object" && client !== null) {
    clientId = client.id ?? client._id;
  }

  if (clientId == null && (typeof client === "string" || typeof client === "number")) {
    clientId = client;
  }

  return clientId == null ? "" : String(clientId);
}

function getClientId(client: ClientRecord | null | undefined): string {
  const id = client?.id ?? client?._id;
  return id == null ? "" : String(id);
}

function getInvoiceTotal(invoice: InvoiceRecord): number {
  return Number(
    invoice?.grandTotal ??
    invoice?.grand_total ??
    invoice?.total ??
    invoice?.amount ??
    0,
  );
}

function getInvoiceAmountPaid(invoice: InvoiceRecord): number {
  return Number(invoice?.amountPaid ?? invoice?.amount_paid ?? 0);
}

function Clients() {
  const {
    data: clients = [],
    isLoading: clientsLoading,
    isError: clientsError,
  } = useClients();

  // Get invoices from the Django API instead of the old DataContext.
  const {
    data: invoices = [],
    isLoading: invoicesLoading,
    isError: invoicesError,
  } = useInvoices();

  const addClientMutation = useCreateClient();
  const updateClientMutation = useUpdateClient();
  const deleteClientMutation = useDeleteClient();

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<ClientFormValues>({
    resolver: zodResolver(clientSchema),
    defaultValues: emptyForm,
  });

  const [search, setSearch] = useState("");
  const [activityFilter, setActivityFilter] = useState("all");
  const [sortBy, setSortBy] = useState("recent");
  const [amountFilter, setAmountFilter] = useState("all");

  const [showModal, setShowModal] = useState(false);
  const [editingClient, setEditingClient] = useState<ClientRecord | null>(null);
  const [menuClientId, setMenuClientId] = useState<string | null>(null);

  const menuRef = useRef<HTMLDivElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  const [menuPosition, setMenuPosition] = useState({
    top: 0,
    left: 0,
    openUpward: false,
  });

  const updateMenuPosition = () => {
    const button = menuButtonRef.current;
    if (!button) return;

    const rect = button.getBoundingClientRect();
    const menuHeight = 100;
    const openUpward =
      window.innerHeight - rect.bottom < menuHeight + 20;

    setMenuPosition({
      top: openUpward ? rect.top - menuHeight - 8 : rect.bottom + 8,
      left: Math.max(12, Math.min(rect.right - 160, window.innerWidth - 172)),
      openUpward,
    });
  };

  useEffect(() => {
    if (!menuClientId) return;

    updateMenuPosition();

    const handleOutsideClick = (event: MouseEvent) => {
      const target = event.target as Node;

      if (
        menuRef.current?.contains(target) ||
        menuButtonRef.current?.contains(target)
      ) {
        return;
      }

      setMenuClientId(null);
    };

    const handleScroll = () => {
      updateMenuPosition();
    };

    document.addEventListener("mousedown", handleOutsideClick);
    window.addEventListener("scroll", handleScroll, true);
    window.addEventListener("resize", handleScroll);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      window.removeEventListener("scroll", handleScroll, true);
      window.removeEventListener("resize", handleScroll);
    };
  }, [menuClientId]);

  const clientStats = useMemo<ClientStats[]>(() => {
    return clients.map((client) => {
      const clientId = getClientId(client);

      const clientInvoices = invoices.filter((invoice: InvoiceRecord) => {
        const invoiceClientId = getInvoiceClientId(invoice);

        return (
          invoiceClientId === clientId &&
          invoice.status !== "Cancelled"
        );
      });

      const totalInvoiced = clientInvoices.reduce(
        (sum: number, invoice: InvoiceRecord) =>
          sum + getInvoiceTotal(invoice),
        0,
      );

      const totalPaid = clientInvoices.reduce(
        (sum: number, invoice: InvoiceRecord) =>
          sum + getInvoiceAmountPaid(invoice),
        0,
      );

      return {
        ...client,
        invoiceCount: clientInvoices.length,
        totalInvoiced,
        totalPaid,
        outstanding: Math.max(0, totalInvoiced - totalPaid),
      };
    });
  }, [clients, invoices]);

  const totalClients = clients.length;

  const totalInvoiced = clientStats.reduce(
    (sum, client) => sum + client.totalInvoiced,
    0,
  );

  const totalOutstanding = clientStats.reduce(
    (sum, client) => sum + client.outstanding,
    0,
  );

  const filteredClients = useMemo(() => {
    let result = [...clientStats];

    const query = search.trim().toLowerCase();

    if (query) {
      result = result.filter((client) =>
        [client.name, client.company, client.email, client.phone].some(
          (value) => (value || "").toLowerCase().includes(query),
        ),
      );
    }

    if (activityFilter === "active") {
      result = result.filter((client) => client.invoiceCount > 0);
    } else if (activityFilter === "inactive") {
      result = result.filter((client) => client.invoiceCount === 0);
    }

    if (amountFilter === "high") {
      result = result.filter((client) => client.totalInvoiced >= 100000);
    } else if (amountFilter === "low") {
      result = result.filter(
        (client) => client.totalInvoiced > 0 && client.totalInvoiced < 100000,
      );
    } else if (amountFilter === "none") {
      result = result.filter((client) => client.totalInvoiced === 0);
    }

    if (sortBy === "name") {
      result.sort((a, b) => getClientName(a).localeCompare(getClientName(b)));
    } else if (sortBy === "amount-high") {
      result.sort((a, b) => b.totalInvoiced - a.totalInvoiced);
    } else if (sortBy === "amount-low") {
      result.sort((a, b) => a.totalInvoiced - b.totalInvoiced);
    } else {
      result.sort(
        (a, b) =>
          new Date(b.createdAt || b.created_at || 0).getTime() -
          new Date(a.createdAt || a.created_at || 0).getTime(),
      );
    }

    return result;
  }, [clientStats, search, activityFilter, amountFilter, sortBy]);

  const openAddModal = () => {
    setMenuClientId(null);
    setEditingClient(null);
    reset(emptyForm);
    setShowModal(true);
  };

  const openEditModal = (client: ClientRecord) => {
    setEditingClient(client);

    reset({
      name: client.name || "",
      company: client.company || "",
      email: client.email || "",
      phone: client.phone || "",
      address: client.address || "",
    });

    setShowModal(true);
    setMenuClientId(null);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingClient(null);
    reset(emptyForm);
  };

  const onSubmit = (values: ClientFormValues) => {
    const name = values.name.trim();
    const email = values.email.trim().toLowerCase();

    const duplicateEmail = clients.some(
      (client) =>
        (client.email || "").toLowerCase() === email &&
        getClientId(client) !== getClientId(editingClient),
    );

    if (duplicateEmail) {
      setError("email", {
        type: "manual",
        message: "A client with this email already exists.",
      });
      return;
    }

    const clientData = {
      name,
      email,
      company: (values.company || "").trim(),
      phone: (values.phone || "").trim(),
      address: (values.address || "").trim(),
    };

    if (editingClient) {
      updateClientMutation.mutate(
        {
          id: Number(getClientId(editingClient)),
          data: clientData,
        },
        {
          onSuccess: () => {
            toast.success("Client updated successfully.");
            closeModal();
          },
          onError: () => {
            toast.error("Unable to update client. Please try again.");
          },
        },
      );
    } else {
      addClientMutation.mutate(clientData, {
        onSuccess: () => {
          toast.success("Client added successfully.");
          closeModal();
        },
        onError: () => {
          toast.error("Unable to add client. Please try again.");
        },
      });
    }
  };

  const handleDelete = (client: ClientStats) => {
    const clientId = Number(getClientId(client));

    if (!Number.isFinite(clientId) || clientId <= 0) {
      toast.error("Invalid client ID.");
      return;
    }

    setMenuClientId(null);

    toast(
      (t) => (
        <div className="w-[340px] rounded-2xl border border-[#E9E7E0] bg-[#FDFCF9] p-5 shadow-xl">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-600">
              <Trash2 size={18} />
            </div>

            <div>
              <h3 className="text-sm font-semibold text-[#171916]">
                Delete Client?
              </h3>
              <p className="mt-1 text-xs leading-5 text-[#85877F]">
                Are you sure you want to delete{" "}
                <span className="font-semibold text-[#45483F]">
                  {getClientName(client)}
                </span>
                ? This action cannot be undone.
              </p>
            </div>
          </div>

          <div className="mt-5 flex justify-end gap-2 border-t border-[#EEECE6] pt-4">
            <button
              type="button"
              onClick={() => toast.dismiss(t.id)}
              className="rounded-xl border border-[#E9E7E0] px-4 py-2.5 text-xs font-semibold text-[#686A61] transition hover:bg-[#F5F3EE]"
            >
              Cancel
            </button>

            <button
              type="button"
              onClick={() => {
                toast.dismiss(t.id);

                deleteClientMutation.mutate(clientId, {
                  onSuccess: () => {
                    toast.success("Client deleted successfully!");
                    setMenuClientId(null);
                  },
                  onError: (error: any) => {
                    console.error("Delete client error:", error);
                    toast.error(
                      error?.response?.data?.detail ||
                      "Failed to delete client.",
                    );
                  },
                });
              }}
              className="rounded-xl bg-[#A84D45] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#913D36]"
            >
              Delete Client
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

  const isSaving =
    addClientMutation.isPending || updateClientMutation.isPending;

  return (
    <DashboardLayout>
      <div className="space-y-8">
        {/* Header */}
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.25em] text-[#B49A72]">
              Relationship Management
            </p>

            <h1 className="font-serif text-3xl text-[#171916] sm:text-4xl">
              Clients
            </h1>

            <p className="mt-2 text-sm text-[#85877F]">
              Manage your client relationships and invoice activity.
            </p>
          </div>

          <Button
            type="button"
            onClick={openAddModal}
            className="group relative h-auto overflow-hidden rounded-xl border border-[#B49A72] bg-[#171916] px-6 py-3.5 text-sm font-semibold text-[#F7F6F2] shadow-[0_4px_14px_rgba(23,25,22,0.12)] transition-all duration-300 hover:-translate-y-0.5 hover:border-[#171916] hover:bg-[#B49A72] hover:text-[#171916] hover:shadow-[0_8px_22px_rgba(180,154,114,0.22)]"
          >
            <Plus
              size={18}
              className="transition-transform duration-300 group-hover:rotate-90"
            />
            Add New Client
          </Button>
        </div>

        {/* Statistics */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <StatCard icon={Users} label="Total Clients" value={totalClients} />

          <StatCard
            icon={FileText}
            label="Total Invoiced"
            value={formatCurrency(totalInvoiced)}
          />

          <StatCard
            icon={Wallet}
            label="Outstanding"
            value={formatCurrency(totalOutstanding)}
          />
        </div>

        {/* Filters */}
        <div className="rounded-2xl border border-[#E9E7E0] bg-white p-4 sm:p-5">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
            <div className="relative">
              <Search
                size={17}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#999B94]"
              />
              <input
                type="text"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search clients..."
                className="w-full rounded-xl border border-[#E9E7E0] bg-[#FAFAF8] py-3 pl-10 pr-4 text-sm outline-none transition focus:border-[#B49A72]"
              />
            </div>

            <select
              value={activityFilter}
              onChange={(event) => setActivityFilter(event.target.value)}
              className="rounded-xl border border-[#E9E7E0] bg-[#FAFAF8] px-4 py-3 text-sm outline-none focus:border-[#B49A72]"
            >
              <option value="all">All clients</option>
              <option value="active">With invoices</option>
              <option value="inactive">Without invoices</option>
            </select>

            <select
              value={amountFilter}
              onChange={(event) => setAmountFilter(event.target.value)}
              className="rounded-xl border border-[#E9E7E0] bg-[#FAFAF8] px-4 py-3 text-sm outline-none focus:border-[#B49A72]"
            >
              <option value="all">All invoice amounts</option>
              <option value="high">₹1,00,000 and above</option>
              <option value="low">Below ₹1,00,000</option>
              <option value="none">No invoices</option>
            </select>

            <div className="relative">
              <ArrowUpDown
                size={16}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#999B94]"
              />
              <select
                value={sortBy}
                onChange={(event) => setSortBy(event.target.value)}
                className="w-full appearance-none rounded-xl border border-[#E9E7E0] bg-[#FAFAF8] py-3 pl-10 pr-4 text-sm outline-none focus:border-[#B49A72]"
              >
                <option value="recent">Recently added</option>
                <option value="name">Name: A to Z</option>
                <option value="amount-high">Highest invoiced</option>
                <option value="amount-low">Lowest invoiced</option>
              </select>
            </div>
          </div>
        </div>

        {/* Client table */}
        <div className="overflow-hidden rounded-2xl border border-[#E9E7E0] bg-white">
          <div className="flex items-center justify-between border-b border-[#EEECE6] px-5 py-4 sm:px-6">
            <div>
              <h2 className="font-serif text-xl text-[#171916]">
                Client Directory
              </h2>
              <p className="mt-1 text-xs text-[#85877F]">
                {filteredClients.length} clients found
              </p>
            </div>
          </div>

          {clientsLoading || invoicesLoading ? (
            <div className="py-16 text-center text-sm text-[#85877F]">
              Loading clients and invoice activity...
            </div>
          ) : clientsError || invoicesError ? (
            <div className="py-16 text-center text-sm text-red-500">
              Unable to load clients or invoice activity. Please refresh the page.
            </div>
          ) : filteredClients.length === 0 ? (
            <div className="flex flex-col items-center px-5 py-16 text-center">
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F5F3EE] text-[#B49A72]">
                <Users size={25} />
              </div>
              <h3 className="font-serif text-xl text-[#171916]">
                No clients found
              </h3>
              <p className="mt-2 max-w-sm text-sm text-[#85877F]">
                Add a new client or change your search and filters.
              </p>
              <Button
                type="button"
                onClick={openAddModal}
                className="group mt-5 h-auto rounded-xl border border-[#B49A72] bg-[#171916] px-5 py-3 text-sm font-semibold text-white transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#B49A72] hover:text-[#171916]"
              >
                <Plus
                  size={17}
                  className="transition-transform duration-300 group-hover:rotate-90"
                />
                Add your first client
              </Button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[850px] text-left">
                <thead>
                  <tr className="bg-[#FAFAF8] text-[11px] font-semibold uppercase tracking-[0.15em] text-[#999B94]">
                    <th className="px-6 py-4">Client</th>
                    <th className="px-6 py-4">Contact</th>
                    <th className="px-6 py-4">Invoices</th>
                    <th className="px-6 py-4">Total Invoiced</th>
                    <th className="px-6 py-4">Outstanding</th>
                    <th className="px-6 py-4 text-right">Actions</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-[#F0EEE8]">
                  {filteredClients.map((client) => (
                    <tr
                      key={getClientId(client)}
                      className="transition hover:bg-[#FCFBF9]"
                    >
                      <td className="px-6 py-5">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F2EFE8] text-[#9D8058]">
                            {client.company ? (
                              <Building2 size={18} />
                            ) : (
                              <UserRound size={18} />
                            )}
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-[#252821]">
                              {getClientName(client)}
                            </p>
                            {client.company && (
                              <p className="mt-1 text-xs text-[#999B94]">
                                {client.company}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>

                      <td className="px-6 py-5">
                        <p className="flex items-center gap-2 text-sm text-[#55584F]">
                          <Mail size={14} className="text-[#B49A72]" />
                          {client.email || "—"}
                        </p>
                        <p className="mt-2 flex items-center gap-2 text-xs text-[#999B94]">
                          <Phone size={13} />
                          {client.phone || "—"}
                        </p>
                      </td>

                      <td className="px-6 py-5">
                        <span className="rounded-lg bg-[#F5F3EE] px-3 py-1.5 text-xs font-medium text-[#6E705F]">
                          {client.invoiceCount}
                        </span>
                      </td>

                      <td className="px-6 py-5 text-sm font-medium text-[#252821]">
                        {formatCurrency(client.totalInvoiced)}
                      </td>

                      <td className="px-6 py-5 text-sm font-medium text-[#9D8058]">
                        {formatCurrency(client.outstanding)}
                      </td>

                      <td className="px-6 py-5 text-right">
                        <button
                          type="button"
                          ref={
                            menuClientId === getClientId(client)
                              ? menuButtonRef
                              : null
                          }
                          onClick={(event) => {
                            if (menuClientId === getClientId(client)) {
                              setMenuClientId(null);
                            } else {
                              const rect = event.currentTarget.getBoundingClientRect();
                              const menuHeight = 100;
                              const openUpward =
                                window.innerHeight - rect.bottom < menuHeight + 20;

                              setMenuPosition({
                                top: openUpward
                                  ? rect.top - menuHeight - 8
                                  : rect.bottom + 8,
                                left: Math.max(
                                  12,
                                  Math.min(rect.right - 160, window.innerWidth - 172),
                                ),
                                openUpward,
                              });

                              setMenuClientId(getClientId(client));
                            }
                          }}
                          className="rounded-lg p-2 text-[#85877F] transition hover:bg-[#F2F0EA] hover:text-[#171916]"
                        >
                          <MoreHorizontal size={19} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Floating action menu */}
        {menuClientId && (
          <div
            ref={menuRef}
            style={{
              position: "fixed",
              top: menuPosition.top,
              left: menuPosition.left,
              zIndex: 100,
            }}
            className="w-40 origin-top-right rounded-xl border border-[#E9E7E0] bg-[#FDFCF9] p-1.5 text-left shadow-[0_8px_30px_rgba(23,25,22,0.14)] animate-in fade-in zoom-in-95 duration-150"
          >
            {(() => {
              const selectedClient = clientStats.find(
                (client) => getClientId(client) === menuClientId,
              );

              if (!selectedClient) return null;

              return (
                <>
                  <button
                    type="button"
                    onClick={() => openEditModal(selectedClient)}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-sm text-[#45483F] transition hover:bg-[#F2F0EA]"
                  >
                    <Pencil size={15} />
                    Edit client
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDelete(selectedClient)}
                    disabled={deleteClientMutation.isPending}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-sm text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                  >
                    <Trash2 size={15} />
                    Delete client
                  </button>
                </>
              );
            })()}
          </div>
        )}
      </div>

      {/* Add / Edit Modal */}
      {showModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/40 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeModal();
          }}
        >
          <div className="my-auto w-full max-w-xl rounded-2xl border border-[#E9E7E0] bg-[#FDFCF9] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#EEECE6] px-6 py-5">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#B49A72]">
                  Client Management
                </p>
                <h2 className="mt-1 font-serif text-2xl text-[#171916]">
                  {editingClient ? "Edit Client" : "Add New Client"}
                </h2>
              </div>
              <button
                type="button"
                onClick={closeModal}
                className="rounded-lg p-2 text-[#85877F] hover:bg-[#F0EEE8]"
              >
                <X size={19} />
              </button>
            </div>

            <form
              onSubmit={handleSubmit(onSubmit)}
              noValidate
              className="space-y-5 p-6"
            >
              <div>
                <label className="mb-2 block text-xs font-semibold text-[#55584F]">
                  Client Name *
                </label>
                <input
                  {...register("name")}
                  placeholder="Enter client name"
                  className="w-full rounded-xl border border-[#E9E7E0] bg-white px-4 py-3 text-sm outline-none focus:border-[#B49A72]"
                />
                {errors.name && (
                  <p className="mt-1.5 text-xs text-red-500">
                    {errors.name.message}
                  </p>
                )}
              </div>

              <div>
                <label className="mb-2 block text-xs font-semibold text-[#55584F]">
                  Company Name
                </label>
                <input
                  {...register("company")}
                  placeholder="Enter company name"
                  className="w-full rounded-xl border border-[#E9E7E0] bg-white px-4 py-3 text-sm outline-none focus:border-[#B49A72]"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-xs font-semibold text-[#55584F]">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    {...register("email")}
                    placeholder="client@email.com"
                    className="w-full rounded-xl border border-[#E9E7E0] bg-white px-4 py-3 text-sm outline-none focus:border-[#B49A72]"
                  />
                  {errors.email && (
                    <p className="mt-1.5 text-xs text-red-500">
                      {errors.email.message}
                    </p>
                  )}
                </div>

                <div>
                  <label className="mb-2 block text-xs font-semibold text-[#55584F]">
                    Phone Number
                  </label>
                  <input
                    {...register("phone")}
                    placeholder="+91 00000 00000"
                    className="w-full rounded-xl border border-[#E9E7E0] bg-white px-4 py-3 text-sm outline-none focus:border-[#B49A72]"
                  />
                  {errors.phone && (
                    <p className="mt-1.5 text-xs text-red-500">
                      {errors.phone.message}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label className="mb-2 block text-xs font-semibold text-[#55584F]">
                  Address
                </label>
                <textarea
                  {...register("address")}
                  rows={3}
                  placeholder="Enter client address"
                  className="w-full resize-none rounded-xl border border-[#E9E7E0] bg-white px-4 py-3 text-sm outline-none focus:border-[#B49A72]"
                />
              </div>

              <div className="flex flex-col-reverse gap-3 border-t border-[#EEECE6] pt-5 sm:flex-row sm:justify-end">
                <Button
                  type="button"
                  variant="outline"
                  onClick={closeModal}
                  className="h-auto rounded-xl border-[#E5E2DA] px-5 py-3 text-sm font-medium text-[#55584F] hover:bg-[#F5F3EE]"
                >
                  Cancel
                </Button>

                <Button
                  type="submit"
                  disabled={isSaving}
                  className="h-auto rounded-xl bg-[#171916] px-6 py-3 text-sm font-medium text-white hover:bg-[#30352E]"
                >
                  {isSaving
                    ? "Saving..."
                    : editingClient
                      ? "Save Changes"
                      : "Add Client"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}

function StatCard({ icon: Icon, label, value }: StatCardProps) {
  return (
    <div className="rounded-2xl border border-[#E9E7E0] bg-white p-5">
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium text-[#85877F]">{label}</p>
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F5F3EE] text-[#A58A61]">
          <Icon size={18} />
        </div>
      </div>
      <p className="mt-4 text-2xl font-semibold tracking-tight text-[#171916]">
        {value}
      </p>
    </div>
  );
}

export default Clients;
