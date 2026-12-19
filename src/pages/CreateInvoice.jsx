import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import {
  ArrowLeft,
  Plus,
  Trash2,
  Copy,
  FileText,
  UserRound,
  Package,
} from "lucide-react";

import DashboardLayout from "../layouts/DashboardLayout";
import { useData } from "../context/DataContext";

const today = new Date().toISOString().split("T")[0];

const emptyItem = () => ({
  id: crypto.randomUUID(),
  name: "",
  description: "",
  hsn: "",
  quantity: 1,
  unit: "Nos",
  rate: 0,
  taxRate: 18,
});

function CreateInvoice() {
  const navigate = useNavigate();
  const { clients, addInvoice } = useData();

  const [clientId, setClientId] = useState("");
  const [invoiceDate, setInvoiceDate] = useState(today);
  const [dueDate, setDueDate] = useState("");
  const [paymentTerms, setPaymentTerms] = useState("15");
  const [invoiceType, setInvoiceType] = useState("Tax Invoice");
  const [purchaseOrder, setPurchaseOrder] = useState("");
  const [items, setItems] = useState([emptyItem()]);
  const [discountType, setDiscountType] = useState("percentage");
  const [discount, setDiscount] = useState(0);
  const [notes, setNotes] = useState("");
  const [terms, setTerms] = useState(
    "Payment is due within the specified due date.",
  );
  const [saving, setSaving] = useState(false);

  const selectedClient = clients.find((client) => client.id === clientId);

  const subtotal = useMemo(
    () =>
      items.reduce(
        (sum, item) =>
          sum + Number(item.quantity || 0) * Number(item.rate || 0),
        0,
      ),
    [items],
  );

  const discountAmount =
    discountType === "percentage"
      ? (subtotal * Number(discount || 0)) / 100
      : Number(discount || 0);

  const taxableAmount = Math.max(0, subtotal - discountAmount);

  const taxAmount = useMemo(() => {
    const discountRatio = subtotal > 0 ? taxableAmount / subtotal : 0;

    return items.reduce((sum, item) => {
      const itemAmount = Number(item.quantity || 0) * Number(item.rate || 0);

      return (
        sum + itemAmount * discountRatio * (Number(item.taxRate || 0) / 100)
      );
    }, 0);
  }, [items, subtotal, taxableAmount]);

  const grandTotal = taxableAmount + taxAmount;

  const updateItem = (id, field, value) => {
    setItems((previous) =>
      previous.map((item) =>
        item.id === id ? { ...item, [field]: value } : item,
      ),
    );
  };

  const addItem = () => {
    setItems((previous) => [...previous, emptyItem()]);
  };

  const removeItem = (id) => {
    if (items.length === 1) {
      toast.error("At least one item is required.");
      return;
    }

    setItems((previous) => previous.filter((item) => item.id !== id));
  };

  const duplicateItem = (item) => {
    setItems((previous) => [...previous, { ...item, id: crypto.randomUUID() }]);
  };

  const handleTermsChange = (value) => {
    setPaymentTerms(value);

    if (value !== "custom") {
      const date = new Date(invoiceDate + "T00:00:00");
      date.setDate(date.getDate() + Number(value));

      setDueDate(date.toISOString().split("T")[0]);
    }
  };

  const handleInvoiceDateChange = (value) => {
    setInvoiceDate(value);

    if (paymentTerms !== "custom") {
      const date = new Date(value + "T00:00:00");
      date.setDate(date.getDate() + Number(paymentTerms));

      setDueDate(date.toISOString().split("T")[0]);
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    if (!clientId) {
      toast.error("Please select a client.");
      return;
    }

    if (!dueDate || dueDate < invoiceDate) {
      toast.error("Please enter a valid due date.");
      return;
    }

    const invalidItem = items.some(
      (item) =>
        !item.name.trim() ||
        Number(item.quantity) <= 0 ||
        Number(item.rate) < 0 ||
        Number(item.taxRate) < 0,
    );

    if (invalidItem) {
      toast.error("Please complete all item details.");
      return;
    }

    if (grandTotal <= 0) {
      toast.error("Invoice total must be greater than zero.");
      return;
    }

    setSaving(true);

    try {
      const invoice = addInvoice({
        invoiceType,
        clientId,
        client: { ...selectedClient },
        invoiceDate,
        dueDate,
        paymentTerms,
        purchaseOrder,
        items,
        subtotal,
        discountType,
        discount,
        discountAmount,
        taxableAmount,
        taxAmount,
        total: grandTotal,
        amountPaid: 0,
        balance: grandTotal,
        payments: [],
        status: "Pending",
        notes,
        terms,
      });

      toast.success("Invoice created successfully!");
      navigate(`/invoices/${invoice.id}`);
    } catch {
      toast.error("Unable to create invoice.");
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    "w-full rounded-xl border border-[#E4E1D8] bg-[#FCFCFA] px-4 py-3 text-[13px] text-[#171916] outline-none transition focus:border-[#B49A72] focus:bg-white placeholder:text-[#A8A7A0]";
  const labelClass =
    "mb-2 block text-[10px] font-semibold uppercase tracking-[0.16em] text-[#7A7A72]";

  const formatCurrency = (value) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2,
    }).format(value);

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-[1440px] space-y-7 pb-10">
        {/* Page heading */}
        <div className="relative overflow-hidden rounded-[28px] bg-[#171916] px-6 py-8 text-[#F7F6F2] shadow-[0_18px_55px_rgba(23,25,22,0.12)] sm:px-9 lg:px-10">
          <div className="pointer-events-none absolute -right-16 -top-28 h-72 w-72 rounded-full border border-white/10" />
          <div className="pointer-events-none absolute -right-2 -top-16 h-52 w-52 rounded-full border border-[#B49A72]/30" />
          <div className="relative flex flex-col gap-7 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <button
                type="button"
                onClick={() => navigate("/invoices")}
                className="mb-7 inline-flex items-center gap-2 text-xs font-medium text-white/60 transition hover:text-white"
              >
                <ArrowLeft size={15} />
                Back to invoices
              </button>
              <div className="flex items-center gap-3">
                <span className="h-px w-8 bg-[#B49A72]" />
                <p className="text-[10px] font-semibold uppercase tracking-[0.3em] text-[#D0B98F]">
                  INVORA / BILLING
                </p>
              </div>
              <h1 className="mt-4 font-display text-4xl tracking-[-0.045em] sm:text-5xl">
                Create invoice<span className="text-[#B49A72]">.</span>
              </h1>
              <p className="mt-3 max-w-xl text-sm leading-6 text-white/60">
                Prepare a polished invoice, add your services, and review the
                amount before sending it to your client.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:min-w-[320px]">
              <div className="rounded-2xl border border-white/10 bg-white/[0.06] p-4">
                <p className="text-[9px] font-semibold uppercase tracking-[0.2em] text-white/45">
                  Document
                </p>
                <p className="mt-2 text-sm font-medium">Tax invoice</p>
                <p className="mt-1 text-[11px] text-white/45">
                  Generated on save
                </p>
              </div>
              <div className="rounded-2xl border border-[#B49A72]/30 bg-[#B49A72]/10 p-4">
                <p className="text-[9px] font-semibold uppercase tracking-[0.2em] text-[#D0B98F]">
                  Current total
                </p>
                <p className="mt-2 truncate text-lg font-semibold text-white">
                  {formatCurrency(grandTotal)}
                </p>
                <p className="mt-1 text-[11px] text-white/45">
                  {items.length}{" "}
                  {items.length === 1 ? "line item" : "line items"}
                </p>
              </div>
            </div>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_340px]"
        >
          <div className="min-w-0 space-y-5">
            {/* Invoice details */}
            <section className="overflow-hidden rounded-[24px] border border-[#E8E5DC] bg-white shadow-[0_5px_24px_rgba(35,36,30,0.035)]">
              <div className="flex items-center gap-4 border-b border-[#EEECE5] px-6 py-5 sm:px-7">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#F3EFE7] text-[#92784F]">
                  <FileText size={19} strokeWidth={1.7} />
                </div>
                <div>
                  <p className="text-[9px] font-semibold uppercase tracking-[0.23em] text-[#B49A72]">
                    01 / Document setup
                  </p>
                  <h2 className="mt-1 font-display text-[22px] tracking-tight text-[#20221D]">
                    Invoice details
                  </h2>
                </div>
              </div>
              <div className="grid gap-x-5 gap-y-5 p-6 sm:grid-cols-2 sm:p-7 lg:grid-cols-3">
                <div>
                  <label className={labelClass}>Invoice type</label>
                  <select
                    className={inputClass}
                    value={invoiceType}
                    onChange={(e) => setInvoiceType(e.target.value)}
                  >
                    <option>Tax Invoice</option>
                    <option>Proforma Invoice</option>
                  </select>
                </div>
                <div>
                  <label className={labelClass}>Invoice date *</label>
                  <input
                    required
                    type="date"
                    className={inputClass}
                    value={invoiceDate}
                    onChange={(e) => handleInvoiceDateChange(e.target.value)}
                  />
                </div>
                <div>
                  <label className={labelClass}>Due date *</label>
                  <input
                    required
                    type="date"
                    min={invoiceDate}
                    className={inputClass}
                    value={dueDate}
                    onChange={(e) => {
                      setDueDate(e.target.value);
                      setPaymentTerms("custom");
                    }}
                  />
                </div>
                <div>
                  <label className={labelClass}>Payment terms</label>
                  <select
                    className={inputClass}
                    value={paymentTerms}
                    onChange={(e) => handleTermsChange(e.target.value)}
                  >
                    <option value="0">Due on receipt</option>
                    <option value="7">7 Days</option>
                    <option value="15">15 Days</option>
                    <option value="30">30 Days</option>
                    <option value="45">45 Days</option>
                    <option value="custom">Custom</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className={labelClass}>
                    Purchase order number{" "}
                    <span className="font-normal normal-case tracking-normal text-[#A5A49C]">
                      (optional)
                    </span>
                  </label>
                  <input
                    className={inputClass}
                    placeholder="Enter PO reference"
                    value={purchaseOrder}
                    onChange={(e) => setPurchaseOrder(e.target.value)}
                  />
                </div>
              </div>
            </section>

            {/* Client */}
            <section className="overflow-hidden rounded-[24px] border border-[#E8E5DC] bg-white shadow-[0_5px_24px_rgba(35,36,30,0.035)]">
              <div className="flex items-center gap-4 border-b border-[#EEECE5] px-6 py-5 sm:px-7">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#F3EFE7] text-[#92784F]">
                  <UserRound size={19} strokeWidth={1.7} />
                </div>
                <div>
                  <p className="text-[9px] font-semibold uppercase tracking-[0.23em] text-[#B49A72]">
                    02 / Recipient
                  </p>
                  <h2 className="mt-1 font-display text-[22px] tracking-tight text-[#20221D]">
                    Bill to client
                  </h2>
                </div>
                <span className="ml-auto hidden rounded-full bg-[#F6F5F0] px-3 py-1.5 text-[10px] font-medium text-[#77786F] sm:inline-flex">
                  {clients.length} {clients.length === 1 ? "client" : "clients"}{" "}
                  available
                </span>
              </div>
              <div className="p-6 sm:p-7">
                <label className={labelClass}>Choose a client *</label>
                <select
                  required
                  className={inputClass}
                  value={clientId}
                  onChange={(e) => setClientId(e.target.value)}
                >
                  <option value="">Select from your client directory</option>
                  {clients.map((client) => (
                    <option key={client.id} value={client.id}>
                      {client.name || client.companyName} — {client.email}
                    </option>
                  ))}
                </select>

                {selectedClient && (
                  <div className="mt-5 rounded-2xl border border-[#E8E5DC] bg-[#FAF9F6] p-5">
                    <div className="mb-4 flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#EDE7DA] text-sm font-semibold text-[#806A47]">
                        {(
                          selectedClient.name ||
                          selectedClient.companyName ||
                          "C"
                        )
                          .slice(0, 1)
                          .toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[#20221D]">
                          {selectedClient.name || selectedClient.companyName}
                        </p>
                        <p className="mt-0.5 text-xs text-[#85847B]">
                          {selectedClient.email || "No email provided"}
                        </p>
                      </div>
                      <span className="ml-auto rounded-full border border-[#E3DDCF] bg-white px-2.5 py-1 text-[9px] font-semibold uppercase tracking-wider text-[#8B7652]">
                        Selected
                      </span>
                    </div>
                    <div className="grid gap-4 border-t border-[#E9E5DC] pt-4 sm:grid-cols-2">
                      {[
                        { label: "Phone", value: selectedClient.phone || "—" },
                        {
                          label: "GSTIN",
                          value:
                            selectedClient.gstin ||
                            selectedClient.gstNumber ||
                            "—",
                        },
                        {
                          label: "Address",
                          value: selectedClient.address || "—",
                        },
                        { label: "Client ID", value: selectedClient.id || "—" },
                      ].map((item) => (
                        <div key={item.label}>
                          <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-[#99988F]">
                            {item.label}
                          </p>
                          <p className="mt-1.5 break-words text-xs leading-5 text-[#34362F]">
                            {item.value}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                {clients.length === 0 && (
                  <p className="mt-4 rounded-xl border border-[#F0E1C8] bg-[#FBF7F0] px-4 py-3 text-sm text-[#8A6A3D]">
                    No clients available. Add a client before creating an
                    invoice.
                  </p>
                )}
              </div>
            </section>

            {/* Line items */}
            <section className="overflow-hidden rounded-[24px] border border-[#E8E5DC] bg-white shadow-[0_5px_24px_rgba(35,36,30,0.035)]">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#EEECE5] px-6 py-5 sm:px-7">
                <div className="flex items-center gap-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#F3EFE7] text-[#92784F]">
                    <Package size={19} strokeWidth={1.7} />
                  </div>
                  <div>
                    <p className="text-[9px] font-semibold uppercase tracking-[0.23em] text-[#B49A72]">
                      03 / Your charges
                    </p>
                    <h2 className="mt-1 font-display text-[22px] tracking-tight text-[#20221D]">
                      Items & services
                    </h2>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={addItem}
                  className="inline-flex items-center gap-2 rounded-full bg-[#20231F] px-4 py-2.5 text-xs font-medium text-white transition hover:bg-[#3A3D35]"
                >
                  <Plus size={15} /> Add line item
                </button>
              </div>

              <div className="space-y-4 p-5 sm:p-7">
                {items.map((item, index) => (
                  <div
                    key={item.id}
                    className="rounded-2xl border border-[#EAE7DE] bg-[#FCFBF9] p-5"
                  >
                    <div className="mb-5 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#EEE8DC] font-display text-sm text-[#8A744F]">
                          {String(index + 1).padStart(2, "0")}
                        </span>
                        <div>
                          <p className="text-xs font-semibold text-[#292B25]">
                            Line item {index + 1}
                          </p>
                          <p className="mt-0.5 text-[10px] text-[#99988F]">
                            Product or service details
                          </p>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => duplicateItem(item)}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#E5E1D7] bg-white text-[#77786F] transition hover:border-[#B49A72] hover:text-[#806A47]"
                          title="Duplicate item"
                        >
                          <Copy size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeItem(item.id)}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#EADDD9] bg-white text-[#B06256] transition hover:bg-[#FBF1EF]"
                          title="Remove item"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label className={labelClass}>
                          Item / service name *
                        </label>
                        <input
                          required
                          className={inputClass}
                          placeholder="e.g. Website Development"
                          value={item.name}
                          onChange={(e) =>
                            updateItem(item.id, "name", e.target.value)
                          }
                        />
                      </div>
                      <div>
                        <label className={labelClass}>HSN / SAC code</label>
                        <input
                          className={inputClass}
                          placeholder="Optional code"
                          value={item.hsn}
                          onChange={(e) =>
                            updateItem(item.id, "hsn", e.target.value)
                          }
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className={labelClass}>Description</label>
                        <input
                          className={inputClass}
                          placeholder="A short description of this product or service"
                          value={item.description}
                          onChange={(e) =>
                            updateItem(item.id, "description", e.target.value)
                          }
                        />
                      </div>
                      <div>
                        <label className={labelClass}>Quantity *</label>
                        <input
                          required
                          type="number"
                          min="0.01"
                          step="0.01"
                          className={inputClass}
                          value={item.quantity}
                          onChange={(e) =>
                            updateItem(item.id, "quantity", e.target.value)
                          }
                        />
                      </div>
                      <div>
                        <label className={labelClass}>Unit</label>
                        <select
                          className={inputClass}
                          value={item.unit}
                          onChange={(e) =>
                            updateItem(item.id, "unit", e.target.value)
                          }
                        >
                          <option>Nos</option>
                          <option>Hours</option>
                          <option>Days</option>
                          <option>Months</option>
                          <option>Kg</option>
                          <option>Pieces</option>
                          <option>Services</option>
                        </select>
                      </div>
                      <div>
                        <label className={labelClass}>Unit price (₹) *</label>
                        <input
                          required
                          type="number"
                          min="0"
                          step="0.01"
                          className={inputClass}
                          value={item.rate}
                          onChange={(e) =>
                            updateItem(item.id, "rate", e.target.value)
                          }
                        />
                      </div>
                      <div>
                        <label className={labelClass}>Tax rate</label>
                        <select
                          className={inputClass}
                          value={item.taxRate}
                          onChange={(e) =>
                            updateItem(item.id, "taxRate", e.target.value)
                          }
                        >
                          <option value="0">No Tax (0%)</option>
                          <option value="5">GST 5%</option>
                          <option value="12">GST 12%</option>
                          <option value="18">GST 18%</option>
                          <option value="28">GST 28%</option>
                        </select>
                      </div>
                    </div>
                    <div className="mt-5 flex items-center justify-between border-t border-[#EAE7DE] pt-4">
                      <span className="text-[10px] uppercase tracking-[0.15em] text-[#929187]">
                        Line amount
                      </span>
                      <span className="font-display text-xl text-[#24261F]">
                        {formatCurrency(
                          Number(item.quantity || 0) * Number(item.rate || 0),
                        )}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Notes */}
            <section className="rounded-[24px] border border-[#E8E5DC] bg-white p-6 shadow-[0_5px_24px_rgba(35,36,30,0.035)] sm:p-7">
              <div className="mb-5">
                <p className="text-[9px] font-semibold uppercase tracking-[0.23em] text-[#B49A72]">
                  04 / Additional information
                </p>
                <h2 className="mt-1 font-display text-[22px] tracking-tight text-[#20221D]">
                  Notes & terms
                </h2>
              </div>
              <div className="grid gap-5 md:grid-cols-2">
                <div>
                  <label className={labelClass}>Notes to client</label>
                  <textarea
                    rows={4}
                    className={`${inputClass} min-h-[120px] resize-y`}
                    placeholder="Add a personal message for your client..."
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                  />
                </div>
                <div>
                  <label className={labelClass}>Terms & conditions</label>
                  <textarea
                    rows={4}
                    className={`${inputClass} min-h-[120px] resize-y`}
                    value={terms}
                    onChange={(e) => setTerms(e.target.value)}
                  />
                </div>
              </div>
            </section>
          </div>

          {/* Sticky invoice summary */}
          <aside className="space-y-5 xl:sticky xl:top-6">
            <section className="overflow-hidden rounded-[24px] border border-[#E8E5DC] bg-white shadow-[0_8px_30px_rgba(35,36,30,0.05)]">
              <div className="bg-[#F7F5EF] px-6 py-5">
                <p className="text-[9px] font-semibold uppercase tracking-[0.23em] text-[#A1875D]">
                  Invoice overview
                </p>
                <h2 className="mt-1 font-display text-2xl text-[#20221D]">
                  Summary
                </h2>
                <p className="mt-1 text-xs text-[#85847B]">
                  Live calculation as you edit
                </p>
              </div>
              <div className="space-y-4 p-6">
                <div className="flex justify-between gap-3 text-xs">
                  <span className="text-[#77786F]">Subtotal</span>
                  <span className="font-medium tabular-nums text-[#292B25]">
                    {formatCurrency(subtotal)}
                  </span>
                </div>
                <div className="flex justify-between gap-3 text-xs">
                  <span className="text-[#77786F]">Discount</span>
                  <span className="font-medium tabular-nums text-[#292B25]">
                    − {formatCurrency(discountAmount)}
                  </span>
                </div>
                <div className="flex justify-between gap-3 text-xs">
                  <span className="text-[#77786F]">Taxable amount</span>
                  <span className="font-medium tabular-nums text-[#292B25]">
                    {formatCurrency(taxableAmount)}
                  </span>
                </div>
                <div className="flex justify-between gap-3 text-xs">
                  <span className="text-[#77786F]">Tax</span>
                  <span className="font-medium tabular-nums text-[#292B25]">
                    {formatCurrency(taxAmount)}
                  </span>
                </div>
                <div className="border-t border-dashed border-[#DCD7CA] pt-5">
                  <p className="text-[9px] font-semibold uppercase tracking-[0.2em] text-[#8A897F]">
                    Total payable
                  </p>
                  <p className="mt-2 break-words font-display text-[34px] leading-tight tracking-[-0.04em] text-[#20221D]">
                    {formatCurrency(grandTotal)}
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-3 border-t border-[#EEECE5] pt-5">
                  <div>
                    <label className={labelClass}>Discount type</label>
                    <select
                      className={inputClass}
                      value={discountType}
                      onChange={(e) => setDiscountType(e.target.value)}
                    >
                      <option value="percentage">Percent (%)</option>
                      <option value="fixed">Fixed (₹)</option>
                    </select>
                  </div>
                  <div>
                    <label className={labelClass}>Value</label>
                    <input
                      type="number"
                      min="0"
                      className={inputClass}
                      value={discount}
                      onChange={(e) => setDiscount(e.target.value)}
                    />
                  </div>
                </div>
              </div>
            </section>

            <div className="rounded-[22px] border border-[#E8E5DC] bg-[#F9F8F4] p-5">
              <p className="text-[9px] font-semibold uppercase tracking-[0.2em] text-[#A1875D]">
                Before you create
              </p>
              <ul className="mt-3 space-y-2.5 text-xs leading-5 text-[#77786F]">
                <li className="flex gap-2">
                  <span className="text-[#A1875D]">✓</span> Confirm the selected
                  client.
                </li>
                <li className="flex gap-2">
                  <span className="text-[#A1875D]">✓</span> Check item
                  quantities and rates.
                </li>
                <li className="flex gap-2">
                  <span className="text-[#A1875D]">✓</span> Verify the due date
                  and total.
                </li>
              </ul>
            </div>

            <div className="space-y-3 rounded-[22px] bg-[#171916] p-5 shadow-[0_12px_30px_rgba(23,25,22,0.12)]">
              <button
                type="submit"
                disabled={saving || clients.length === 0}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-[#C6AE83] px-5 py-3.5 text-xs font-semibold text-[#171916] transition hover:bg-[#D7C39F] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {saving ? "Creating invoice..." : "Create invoice"}
                <span aria-hidden="true">→</span>
              </button>
              <button
                type="button"
                onClick={() => navigate("/invoices")}
                className="w-full rounded-full border border-white/15 px-5 py-3 text-xs font-medium text-white/70 transition hover:border-white/35 hover:text-white"
              >
                Cancel
              </button>
              <p className="text-center text-[10px] leading-5 text-white/35">
                Your invoice will be saved to the INVORA workspace.
              </p>
            </div>
          </aside>
        </form>
      </div>
    </DashboardLayout>
  );
}

export default CreateInvoice;
