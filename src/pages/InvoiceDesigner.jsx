
import {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
} from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { Editor, Frame, Element, useEditor, useNode } from "@craftjs/core";

import {
  ArrowLeft,
  Save,
  Undo2,
  Redo2,
  Plus,
  Trash2,
  Type,
  Building2,
  UserRound,
  Table2,
  CreditCard,
  Minus,
  FileText,
  AlignLeft,
  AlignCenter,
  AlignRight,
  GripVertical,
  Upload,
  X,
} from "lucide-react";

import DashboardLayout from "../layouts/DashboardLayout";
import { useData } from "../context/DataContext";

const DARK = "#171916";
const GOLD = "#B49A72";
const TEMPLATE_KEY = "invora_invoice_design_v3";

const A4_WIDTH = 794;
const A4_HEIGHT = 1123;

const DraftContext = createContext(null);
const useInvoiceDraft = () => useContext(DraftContext);

const formatCurrency = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);

const getClientName = (client) =>
  client?.name || client?.companyName || client?.company || "";

const defaultItems = [
  {
    id: 1,
    description: "Website design and development",
    quantity: 1,
    rate: 12000,
    taxRate: 18,
  },
  {
    id: 2,
    description: "Additional design services",
    quantity: 2,
    rate: 2000,
    taxRate: 18,
  },
];

const inputClass =
  "w-full min-w-0 border-b border-dashed border-[#B49A72]/50 bg-transparent py-1 text-inherit outline-none placeholder:text-gray-400 focus:border-[#B49A72]";

const smallInputClass =
  "w-full min-w-0 rounded border border-transparent bg-transparent px-1 py-1 text-right outline-none hover:border-[#B49A72]/40 focus:border-[#B49A72] focus:bg-[#B49A72]/5";

/* ========================================
   A4 INVOICE PAGE
======================================== */

function InvoicePage({ children }) {
  return (
    <div
      className="invoice-a4-page mx-auto bg-white px-[66px] py-[64px] text-[#171916] shadow-2xl"
      style={{
        width: A4_WIDTH,
        minWidth: A4_WIDTH,
        minHeight: A4_HEIGHT,
        boxSizing: "border-box",
        fontFamily: "DM Sans, sans-serif",
      }}
    >
      {children}
    </div>
  );
}

/* ========================================
   RESPONSIVE PREVIEW
   Measures the actual invoice height.
======================================== */

function ResponsiveInvoicePreview({ children }) {
  const viewportRef = useRef(null);
  const contentRef = useRef(null);

  const [scale, setScale] = useState(1);
  const [contentHeight, setContentHeight] = useState(A4_HEIGHT);

  useEffect(() => {
    const viewport = viewportRef.current;
    const content = contentRef.current;

    if (!viewport || !content) return;

    let animationFrame;

    const updatePreview = () => {
      cancelAnimationFrame(animationFrame);

      animationFrame = requestAnimationFrame(() => {
        const availableWidth = viewport.clientWidth;
        const nextScale = Math.min(1, availableWidth / A4_WIDTH);

        const actualHeight = Math.max(
          A4_HEIGHT,
          content.scrollHeight,
          content.getBoundingClientRect().height / (scale || 1)
        );

        setScale(nextScale);
        setContentHeight(actualHeight);
      });
    };

    updatePreview();

    const observer = new ResizeObserver(updatePreview);

    observer.observe(viewport);
    observer.observe(content);

    return () => {
      cancelAnimationFrame(animationFrame);
      observer.disconnect();
    };
  }, [scale]);

  return (
    <div className="w-full min-w-0 rounded-2xl bg-[#E9E7E0] p-3 sm:p-4">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 text-xs text-[#85877D]">
        <span>A4 DOCUMENT · CLICK TO EDIT</span>
        <span>210 × 297 mm · A4</span>
      </div>

      <div
        ref={viewportRef}
        className="w-full overflow-hidden"
      >
        <div
          className="mx-auto"
          style={{
            width: `${A4_WIDTH * scale}px`,
            height: `${contentHeight * scale}px`,
            position: "relative",
          }}
        >
          <div
            ref={contentRef}
            style={{
              width: `${A4_WIDTH}px`,
              minHeight: `${A4_HEIGHT}px`,
              transform: `scale(${scale})`,
              transformOrigin: "top left",
            }}
          >
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ========================================
   EDITABLE FIELD
======================================== */

function EditableField({
  value,
  onChange,
  placeholder,
  className = "",
  type = "text",
  multiline = false,
  style,
}) {
  const common = {
    value: value ?? "",
    onChange: (e) => onChange(e.target.value),
    placeholder,
    style,
    className: `${inputClass} ${className}`,
    onMouseDown: (e) => e.stopPropagation(),
    onClick: (e) => e.stopPropagation(),
    onKeyDown: (e) => e.stopPropagation(),
  };

  if (type === "date") {
    return <input type="date" {...common} />;
  }

  if (multiline) {
    return (
      <textarea
        {...common}
        rows={3}
        className={`${common.className} resize-y`}
      />
    );
  }

  return <input type={type} {...common} />;
}

/* ========================================
   INVOICE BLOCK
======================================== */

function InvoiceBlock({
  kind = "text",
  text = "Your text here",
  fontSize = 14,
  color = DARK,
  align = "left",
  bold = false,
  padding = 12,
}) {
  const {
    connectors: { connect, drag },
    actions,
    isActive,
  } = useNode((node) => ({
    isActive: node.events.selected,
  }));

  const {
    draft,
    setDraft,
    clients,
    updateItem,
    addItem,
    removeItem,
  } = useInvoiceDraft();

  const company = draft.company;
  const client = draft.selectedClient;
  const totals = draft.totals;

  const updateDraft = (key, value) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
  };

  const updateCompany = (key, value) => {
    setDraft((prev) => ({
      ...prev,
      company: { ...prev.company, [key]: value },
    }));
  };

  const updateText = (value) => {
    actions.setProp((props) => {
      props.text = value;
    });
  };

  const wrapperStyle = {
    padding: `${padding}px 0`,
    fontSize: `${fontSize}px`,
    color,
    textAlign: align,
    fontWeight: bold ? 700 : 400,
    boxSizing: "border-box",
  };

  const field = (key, placeholder, extra = {}) => (
    <EditableField
      value={company[key]}
      onChange={(value) => updateCompany(key, value)}
      placeholder={placeholder}
      {...extra}
    />
  );

  return (
    <div
      ref={(ref) => {
        if (ref) connect(drag(ref));
      }}
      style={wrapperStyle}
      className={`group relative border transition ${
        isActive
          ? "border-[#B49A72] ring-2 ring-[#B49A72]/20"
          : "border-transparent hover:border-dashed hover:border-[#B49A72]/60"
      }`}
    >
      <div className="pointer-events-none absolute -left-7 top-2 opacity-0 transition group-hover:opacity-100">
        <GripVertical size={16} className="text-[#B49A72]" />
      </div>

      {kind === "brand" && (
        <div className="flex items-center justify-between gap-4 border-b border-[#B49A72]/50 pb-5">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden border border-[#B49A72]/30 bg-[#171916]">
              {company.logo ? (
                <img
                  src={company.logo}
                  alt="Company logo"
                  className="h-full w-full object-contain"
                />
              ) : (
                <span className="font-serif text-2xl text-[#B49A72]">
                  I
                </span>
              )}
            </div>

            <div className="min-w-0">
              <EditableField
                value={company.name}
                onChange={(value) => updateCompany("name", value)}
                placeholder="Your business name"
                className="font-serif tracking-[0.12em]"
              />

              <p className="mt-1 text-[9px] uppercase tracking-[0.3em] text-[#85877D]">
                Business, beautifully managed.
              </p>

              <label className="mt-2 inline-flex cursor-pointer items-center gap-1.5 text-[10px] font-medium text-[#9A7E54] hover:text-[#171916]">
                <Upload size={12} />
                {company.logo ? "Change logo" : "Upload logo"}

                <input
                  type="file"
                  accept="image/png,image/jpeg,image/jpg,image/webp"
                  className="hidden"
                  onMouseDown={(e) => e.stopPropagation()}
                  onChange={(e) => {
                    const file = e.target.files?.[0];

                    if (!file) return;

                    if (!file.type.startsWith("image/")) {
                      toast.error("Please select an image file.");
                      e.target.value = "";
                      return;
                    }

                    if (file.size > 8 * 1024 * 1024) {
                      toast.error("Logo must be smaller than 8 MB.");
                      e.target.value = "";
                      return;
                    }

                    const reader = new FileReader();

                    reader.onload = () => {
                      if (typeof reader.result === "string") {
                        updateCompany("logo", reader.result);
                        toast.success("Logo uploaded successfully!");
                      }
                    };

                    reader.onerror = () => {
                      toast.error("Could not upload logo.");
                    };

                    reader.readAsDataURL(file);
                    e.target.value = "";
                  }}
                />
              </label>

              {company.logo && (
                <button
                  type="button"
                  onMouseDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();
                    updateCompany("logo", "");
                    toast.success("Logo removed.");
                  }}
                  className="ml-3 inline-flex items-center gap-1 text-[10px] text-red-500"
                >
                  <X size={11} />
                  Remove
                </button>
              )}
            </div>
          </div>

          <p className="shrink-0 text-right text-[10px] uppercase tracking-[0.2em] text-[#B49A72]">
            Official document
          </p>
        </div>
      )}

      {kind === "title" && (
        <div>
          <p className="mb-2 text-[10px] uppercase tracking-[0.35em] text-[#B49A72]">
            Business document
          </p>

          <EditableField
            value={text}
            onChange={updateText}
            placeholder="INVOICE"
            className="border-none font-serif text-4xl leading-tight"
            style={{
              color,
              fontSize: `${fontSize}px`,
              fontWeight: bold ? 700 : 400,
              textAlign: align,
            }}
          />
        </div>
      )}

      {kind === "company" && (
        <div>
          <p className="mb-3 text-[9px] uppercase tracking-[0.25em] text-[#B49A72]">
            From
          </p>

          {field("name", "Business name", {
            className: "font-serif text-lg",
          })}

          <div className="mt-2 space-y-1 text-xs leading-6 text-[#66685F]">
            {field("address", "Business address", { multiline: true })}
            {field("email", "Business email", { type: "email" })}
            {field("phone", "Phone number", { type: "tel" })}
            {field("website", "Website")}
            {field("taxNumber", "Tax / GST number")}
          </div>
        </div>
      )}

      {kind === "details" && (
        <div className="grid grid-cols-2 gap-8 border-y border-[#E8E5DE] py-6">
          <div className="min-w-0">
            <p className="mb-3 text-[9px] uppercase tracking-[0.25em] text-[#B49A72]">
              Bill to
            </p>

            <select
              value={draft.selectedClientId}
              onChange={(e) =>
                updateDraft("selectedClientId", e.target.value)
              }
              onMouseDown={(e) => e.stopPropagation()}
              onClick={(e) => e.stopPropagation()}
              className="mb-2 w-full border-b border-dashed border-[#B49A72]/50 bg-transparent py-2 font-serif text-base outline-none"
            >
              <option value="">Select client</option>

              {clients.map((item) => (
                <option key={item.id} value={item.id}>
                  {getClientName(item)} · {item.id}
                </option>
              ))}
            </select>

            {client ? (
              <>
                <p className="font-serif text-base">
                  {getClientName(client)}
                </p>

                <p className="mt-2 whitespace-pre-line text-xs leading-6 text-[#66685F]">
                  {client.address || client.billingAddress || ""}
                  {"\n"}
                  {client.email || ""}
                  {"\n"}
                  {client.phone || ""}
                </p>
              </>
            ) : (
              <p className="text-xs text-gray-400">
                Choose a client from the list above.
              </p>
            )}
          </div>

          <div className="space-y-3 text-xs">
            <div>
              <span className="text-[#85877D]">Invoice number</span>
              <p className="mt-1 font-medium">
                Generated automatically when saved
              </p>
            </div>

            <div>
              <span className="text-[#85877D]">Invoice date</span>
              <EditableField
                type="date"
                value={draft.invoiceDate}
                onChange={(value) => updateDraft("invoiceDate", value)}
              />
            </div>

            <div>
              <span className="text-[#85877D]">Due date</span>
              <EditableField
                type="date"
                value={draft.dueDate}
                onChange={(value) => updateDraft("dueDate", value)}
              />
            </div>

            <div>
              <span className="text-[#85877D]">Payment terms</span>
              <EditableField
                value={draft.paymentTerms}
                onChange={(value) => updateDraft("paymentTerms", value)}
                placeholder="Payment terms"
              />
            </div>
          </div>
        </div>
      )}

      {kind === "table" && (
        <div>
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-y border-[#171916] text-[9px] uppercase tracking-[0.12em] text-[#85877D]">
                <th className="py-4 pr-2 font-medium">Description</th>
                <th className="w-[65px] px-1 py-4 text-right font-medium">
                  Qty
                </th>
                <th className="w-[100px] px-1 py-4 text-right font-medium">
                  Rate
                </th>
                <th className="w-[110px] py-4 pl-2 text-right font-medium">
                  Amount
                </th>
                <th className="w-7"></th>
              </tr>
            </thead>

            <tbody>
              {draft.items.map((item) => (
                <tr key={item.id} className="border-b border-[#EEECE6]">
                  <td className="py-3 pr-2">
                    <input
                      value={item.description}
                      onChange={(e) =>
                        updateItem(item.id, "description", e.target.value)
                      }
                      onMouseDown={(e) => e.stopPropagation()}
                      onClick={(e) => e.stopPropagation()}
                      placeholder="Item description"
                      className="w-full border-b border-dashed border-transparent bg-transparent py-1 outline-none hover:border-[#B49A72]/40 focus:border-[#B49A72]"
                    />

                    <div className="mt-1 flex items-center gap-2 text-[10px] text-[#99998F]">
                      Tax

                      <input
                        type="number"
                        min="0"
                        value={item.taxRate}
                        onChange={(e) =>
                          updateItem(item.id, "taxRate", e.target.value)
                        }
                        onMouseDown={(e) => e.stopPropagation()}
                        onClick={(e) => e.stopPropagation()}
                        className="w-12 border-b border-dashed border-transparent bg-transparent text-center outline-none focus:border-[#B49A72]"
                      />
                      %
                    </div>
                  </td>

                  <td className="px-1 py-3 text-right">
                    <input
                      type="number"
                      min="1"
                      value={item.quantity}
                      onChange={(e) =>
                        updateItem(item.id, "quantity", e.target.value)
                      }
                      onMouseDown={(e) => e.stopPropagation()}
                      onClick={(e) => e.stopPropagation()}
                      className={smallInputClass}
                    />
                  </td>

                  <td className="px-1 py-3 text-right">
                    <input
                      type="number"
                      min="0"
                      value={item.rate}
                      onChange={(e) =>
                        updateItem(item.id, "rate", e.target.value)
                      }
                      onMouseDown={(e) => e.stopPropagation()}
                      onClick={(e) => e.stopPropagation()}
                      className={smallInputClass}
                    />
                  </td>

                  <td className="py-3 pl-2 text-right font-medium">
                    {formatCurrency(
                      Number(item.quantity || 0) *
                        Number(item.rate || 0)
                    )}
                  </td>

                  <td className="text-right">
                    <button
                      type="button"
                      onMouseDown={(e) => e.stopPropagation()}
                      onClick={(e) => {
                        e.stopPropagation();
                        removeItem(item.id);
                      }}
                      className="rounded p-1 text-red-400 hover:bg-red-50"
                      title="Remove item"
                    >
                      <Trash2 size={13} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <button
            type="button"
            onMouseDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              addItem();
            }}
            className="mt-4 flex items-center gap-2 text-xs font-medium text-[#9A7E54] hover:text-[#171916]"
          >
            <Plus size={14} />
            Add line item
          </button>
        </div>
      )}

      {kind === "totals" && (
        <div className="ml-auto max-w-[290px] space-y-3 border-t border-[#E8E5DE] pt-5 text-xs">
          <div className="flex justify-between">
            <span className="text-[#85877D]">Subtotal</span>
            <span>{formatCurrency(totals.subtotal)}</span>
          </div>

          <div>
            <div className="flex items-center justify-between">
              <span className="text-[#85877D]">Discount</span>
              <span>- {formatCurrency(totals.discountAmount)}</span>
            </div>

            <div className="mt-2 flex items-center justify-end gap-2">
              <select
                value={draft.discountType}
                onChange={(e) =>
                  updateDraft("discountType", e.target.value)
                }
                onMouseDown={(e) => e.stopPropagation()}
                onClick={(e) => e.stopPropagation()}
                className="rounded border border-[#B49A72]/30 bg-white px-2 py-1 text-[10px]"
              >
                <option value="percentage">Percentage</option>
                <option value="fixed">Fixed amount</option>
              </select>

              <input
                type="number"
                min="0"
                value={draft.discount}
                onChange={(e) => updateDraft("discount", e.target.value)}
                onMouseDown={(e) => e.stopPropagation()}
                onClick={(e) => e.stopPropagation()}
                className="w-16 rounded border border-[#B49A72]/30 px-2 py-1 text-right text-[10px] outline-none"
              />

              <span className="text-[10px] text-[#85877D]">
                {draft.discountType === "percentage" ? "%" : "₹"}
              </span>
            </div>
          </div>

          <div className="flex justify-between">
            <span className="text-[#85877D]">Tax</span>
            <span>{formatCurrency(totals.taxAmount)}</span>
          </div>

          <div className="mt-3 flex items-center justify-between border-t border-[#171916] pt-4">
            <span className="font-serif text-lg">Total</span>
            <span className="font-serif text-xl">
              {formatCurrency(totals.grandTotal)}
            </span>
          </div>
        </div>
      )}

      {kind === "payment" && (
        <div className="border-t border-[#E8E5DE] pt-5">
          <p className="mb-3 text-[9px] uppercase tracking-[0.25em] text-[#B49A72]">
            Payment information
          </p>

          <div className="grid grid-cols-2 gap-4 text-xs leading-6 text-[#66685F]">
            <div>
              <EditableField
                value={company.bankName}
                onChange={(value) => updateCompany("bankName", value)}
                placeholder="Bank name"
              />

              <EditableField
                value={company.accountName}
                onChange={(value) => updateCompany("accountName", value)}
                placeholder="Account name"
              />

              <EditableField
                value={company.accountNumber}
                onChange={(value) => updateCompany("accountNumber", value)}
                placeholder="Account number"
              />
            </div>

            <div>
              <EditableField
                value={company.ifscCode}
                onChange={(value) => updateCompany("ifscCode", value)}
                placeholder="IFSC code"
              />

              <EditableField
                value={company.upiId}
                onChange={(value) => updateCompany("upiId", value)}
                placeholder="UPI ID"
              />
            </div>
          </div>
        </div>
      )}

      {kind === "divider" && (
        <div className="my-2 border-t border-[#B49A72]" />
      )}

      {kind === "signature" && (
        <div className="mt-10 flex justify-end">
          <div className="w-48 border-t border-[#B49A72] pt-3 text-center">
            <p className="font-serif text-sm">Authorized Signature</p>
            <p className="mt-1 text-[9px] uppercase tracking-widest text-[#99998F]">
              {company.name || "Company"}
            </p>
          </div>
        </div>
      )}

      {kind === "notes" && (
        <div className="space-y-4">
          <div>
            <p className="mb-2 text-[9px] uppercase tracking-[0.25em] text-[#B49A72]">
              Notes
            </p>

            <EditableField
              value={draft.notes}
              onChange={(value) => updateDraft("notes", value)}
              placeholder="Add a note for your client..."
              multiline
              className="text-xs leading-6"
            />
          </div>

          <div>
            <p className="mb-2 text-[9px] uppercase tracking-[0.25em] text-[#B49A72]">
              Terms & conditions
            </p>

            <EditableField
              value={draft.terms}
              onChange={(value) => updateDraft("terms", value)}
              placeholder="Enter your terms and conditions..."
              multiline
              className="text-xs leading-6"
            />
          </div>
        </div>
      )}

      {kind === "text" && (
        <p
          className="whitespace-pre-wrap leading-6"
          style={{
            color,
            fontSize: `${fontSize}px`,
            fontWeight: bold ? 700 : 400,
            textAlign: align,
          }}
        >
          {text}
        </p>
      )}
    </div>
  );
}

/* ========================================
   SETTINGS PANEL
======================================== */

function SettingsPanel() {
  const { selectedId, selectedProps, actions } = useEditor(
    (state, query) => {
      const id = query.getEvent("selected").first();
      const node = id ? query.node(id).get() : null;

      return {
        selectedId: id || null,
        selectedProps: node ? node.data.props : null,
      };
    }
  );

  const updateProp = (key, value) => {
    if (!selectedId) return;

    actions.setProp(selectedId, (props) => {
      props[key] = value;
    });
  };

  return (
    <aside className="rounded-2xl border border-[#171916]/10 bg-white p-5">
      <p className="text-[10px] uppercase tracking-[0.25em] text-[#B49A72]">
        Properties
      </p>

      <h3 className="mt-2 font-serif text-2xl text-[#171916]">
        Customize
      </h3>

      {!selectedProps ? (
        <p className="mt-5 text-sm leading-6 text-[#85877D]">
          Select a section on the invoice to customize its appearance.
        </p>
      ) : (
        <div className="mt-6 space-y-5">
          {(selectedProps.kind === "text" ||
            selectedProps.kind === "title") && (
            <div>
              <label className="mb-2 block text-xs font-medium text-[#66685F]">
                Text content
              </label>

              <textarea
                value={selectedProps.text ?? ""}
                onChange={(e) => updateProp("text", e.target.value)}
                rows={3}
                className="w-full rounded-xl border border-[#171916]/10 bg-[#F7F6F2] p-3 text-sm outline-none focus:border-[#B49A72]"
              />
            </div>
          )}

          <div>
            <label className="mb-2 block text-xs font-medium text-[#66685F]">
              Font size: {selectedProps.fontSize ?? 14}px
            </label>

            <input
              type="range"
              min="9"
              max="60"
              value={selectedProps.fontSize ?? 14}
              onChange={(e) =>
                updateProp("fontSize", Number(e.target.value))
              }
              className="w-full accent-[#B49A72]"
            />
          </div>

          <div>
            <label className="mb-2 block text-xs font-medium text-[#66685F]">
              Text colour
            </label>

            <div className="flex items-center gap-3">
              <input
                type="color"
                value={selectedProps.color || DARK}
                onChange={(e) => updateProp("color", e.target.value)}
                className="h-11 w-16 cursor-pointer rounded-lg border border-[#171916]/10 bg-white p-1"
              />

              <span className="text-xs uppercase text-[#85877D]">
                {selectedProps.color || DARK}
              </span>
            </div>
          </div>

          <div>
            <label className="mb-2 block text-xs font-medium text-[#66685F]">
              Alignment
            </label>

            <div className="grid grid-cols-3 gap-2">
              {[
                { value: "left", icon: AlignLeft },
                { value: "center", icon: AlignCenter },
                { value: "right", icon: AlignRight },
              ].map(({ value, icon: Icon }) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => updateProp("align", value)}
                  className={`flex justify-center rounded-lg border p-3 ${
                    selectedProps.align === value
                      ? "border-[#B49A72] bg-[#B49A72]/10"
                      : "border-[#171916]/10"
                  }`}
                >
                  <Icon size={16} />
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-2 block text-xs font-medium text-[#66685F]">
              Spacing: {selectedProps.padding ?? 12}px
            </label>

            <input
              type="range"
              min="0"
              max="50"
              value={selectedProps.padding ?? 12}
              onChange={(e) =>
                updateProp("padding", Number(e.target.value))
              }
              className="w-full accent-[#B49A72]"
            />
          </div>

          <label className="flex items-center gap-3 text-sm text-[#66685F]">
            <input
              type="checkbox"
              checked={Boolean(selectedProps.bold)}
              onChange={(e) => updateProp("bold", e.target.checked)}
              className="accent-[#B49A72]"
            />
            Bold text
          </label>

          <button
            type="button"
            onClick={() => actions.delete(selectedId)}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-red-200 px-4 py-3 text-sm text-red-600 hover:bg-red-50"
          >
            <Trash2 size={15} />
            Delete element
          </button>
        </div>
      )}
    </aside>
  );
}

/* ========================================
   TOOLBOX
======================================== */

function Toolbox() {
  const { connectors } = useEditor();

  const elements = [
    { kind: "brand", label: "Brand header", icon: Building2 },
    { kind: "title", label: "Invoice title", icon: Type, text: "INVOICE" },
    { kind: "company", label: "Company details", icon: Building2 },
    { kind: "details", label: "Client & dates", icon: UserRound },
    { kind: "table", label: "Items table", icon: Table2 },
    { kind: "totals", label: "Invoice totals", icon: FileText },
    { kind: "payment", label: "Payment details", icon: CreditCard },
    { kind: "notes", label: "Notes & terms", icon: FileText },
    { kind: "divider", label: "Gold divider", icon: Minus },
    { kind: "signature", label: "Signature", icon: AlignRight },
    {
      kind: "text",
      label: "Text block",
      icon: AlignLeft,
      text: "Add your text here.",
    },
  ];

  return (
    <div className="max-h-[calc(100vh-190px)] space-y-5 overflow-y-auto pr-1">
      <aside className="rounded-2xl bg-[#171916] p-5 text-[#F7F6F2]">
        <p className="text-[10px] uppercase tracking-[0.25em] text-[#B49A72]">
          Design studio
        </p>

        <h3 className="mt-2 font-serif text-2xl">Elements</h3>

        <p className="mt-2 text-xs leading-5 text-white/45">
          Drag elements onto your invoice.
        </p>

        <div className="mt-6 space-y-2">
          {elements.map((item) => {
            const Icon = item.icon;

            return (
              <div
                key={item.kind}
                ref={(ref) => {
                  if (ref) {
                    connectors.create(
                      ref,
                      <InvoiceBlock
                        kind={item.kind}
                        text={item.text || ""}
                      />
                    );
                  }
                }}
                className="flex cursor-grab items-center gap-3 rounded-xl border border-white/10 px-3 py-3 text-sm transition hover:border-[#B49A72]/60 hover:bg-white/5 active:cursor-grabbing"
              >
                <Icon size={16} className="shrink-0 text-[#B49A72]" />
                <span>{item.label}</span>
              </div>
            );
          })}
        </div>
      </aside>

      <SettingsPanel />
    </div>
  );
}

/* ========================================
   EDITOR TOOLBAR
======================================== */

function EditorToolbar({ onSave, saving }) {
  const { actions, query } = useEditor();

  const saveTemplate = () => {
    try {
      localStorage.setItem(TEMPLATE_KEY, query.serialize());
      toast.success("Design template saved");
    } catch (error) {
      console.error(error);
      toast.error("Could not save design template.");
    }
  };

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#171916]/10 bg-white p-4">
      <div>
        <p className="text-[10px] uppercase tracking-[0.25em] text-[#B49A72]">
          INVORA / WORKSPACE
        </p>

        <h2 className="mt-1 font-serif text-xl text-[#171916]">
          Invoice designer
        </h2>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => actions.history.undo()}
          title="Undo"
          className="rounded-lg border border-[#171916]/10 p-2.5 hover:bg-[#F7F6F2]"
        >
          <Undo2 size={17} />
        </button>

        <button
          type="button"
          onClick={() => actions.history.redo()}
          title="Redo"
          className="rounded-lg border border-[#171916]/10 p-2.5 hover:bg-[#F7F6F2]"
        >
          <Redo2 size={17} />
        </button>

        <button
          type="button"
          onClick={saveTemplate}
          className="rounded-lg border border-[#171916]/10 px-4 py-2.5 text-sm hover:bg-[#F7F6F2]"
        >
          Save template
        </button>

        <button
          type="button"
          onClick={onSave}
          disabled={saving}
          className="flex items-center gap-2 rounded-lg bg-[#171916] px-4 py-2.5 text-sm text-white hover:bg-[#34362F] disabled:opacity-50"
        >
          <Save size={15} />
          {saving ? "Saving..." : "Create invoice"}
        </button>
      </div>
    </div>
  );
}

/* ========================================
   MAIN DESIGNER CONTENT
======================================== */

function InvoiceDesignerContent({
  clients,
  company,
  addInvoice,
  navigate,
}) {
  const [saving, setSaving] = useState(false);

  const [savedDesign] = useState(() => {
    try {
      return localStorage.getItem(TEMPLATE_KEY) || null;
    } catch {
      return null;
    }
  });

  const [draft, setDraft] = useState(() => ({
    company: { ...company },
    selectedClientId: "",
    invoiceDate: new Date().toISOString().slice(0, 10),
    dueDate: "",
    paymentTerms: company.paymentTerms || "Due within 7 days",
    discountType: "percentage",
    discount: 0,
    notes: "",
    terms: "Please make the payment by the due date.",
    items: defaultItems.map((item) => ({ ...item })),
  }));

  const selectedClient = clients.find(
    (client) =>
      String(client.id) === String(draft.selectedClientId)
  );

  const subtotal = draft.items.reduce(
    (sum, item) =>
      sum +
      Number(item.quantity || 0) * Number(item.rate || 0),
    0
  );

  const discountAmount =
    draft.discountType === "percentage"
      ? (subtotal * Number(draft.discount || 0)) / 100
      : Number(draft.discount || 0);

  const taxableAmount = Math.max(0, subtotal - discountAmount);

  const taxAmount = draft.items.reduce((sum, item) => {
    const itemSubtotal =
      Number(item.quantity || 0) * Number(item.rate || 0);

    const share = subtotal > 0 ? itemSubtotal / subtotal : 0;
    const discountedItem = itemSubtotal - discountAmount * share;

    return (
      sum +
      (Math.max(0, discountedItem) *
        Number(item.taxRate || 0)) /
        100
    );
  }, 0);

  const totals = {
    subtotal,
    discountAmount,
    taxableAmount,
    taxAmount,
    grandTotal: taxableAmount + taxAmount,
  };

  const updateItem = (id, key, value) => {
    setDraft((prev) => ({
      ...prev,
      items: prev.items.map((item) =>
        item.id === id
          ? { ...item, [key]: value }
          : item
      ),
    }));
  };

  const addItem = () => {
    setDraft((prev) => ({
      ...prev,
      items: [
        ...prev.items,
        {
          id: Date.now(),
          description: "",
          quantity: 1,
          rate: 0,
          taxRate: 18,
        },
      ],
    }));
  };

  const removeItem = (id) => {
    setDraft((prev) => ({
      ...prev,
      items: prev.items.filter((item) => item.id !== id),
    }));
  };

  const saveInvoice = () => {
    if (saving) return;

    if (!selectedClient) {
      toast.error("Select a client directly on the invoice.");
      return;
    }

    if (!draft.dueDate) {
      toast.error("Enter the due date on the invoice.");
      return;
    }

    if (draft.dueDate < draft.invoiceDate) {
      toast.error("Due date cannot be before invoice date.");
      return;
    }

    if (
      !draft.items.length ||
      draft.items.some(
        (item) => !String(item.description || "").trim()
      )
    ) {
      toast.error("Please complete every item description.");
      return;
    }

    if (
      draft.items.some(
        (item) =>
          Number(item.quantity) <= 0 ||
          Number(item.rate) < 0 ||
          Number(item.taxRate) < 0
      )
    ) {
      toast.error("Check your quantities, rates and tax values.");
      return;
    }

    if (totals.grandTotal <= 0) {
      toast.error("Invoice total must be greater than zero.");
      return;
    }

    if (
      draft.discountType === "percentage" &&
      Number(draft.discount) > 100
    ) {
      toast.error("Percentage discount cannot exceed 100%.");
      return;
    }

    if (
      draft.discountType === "fixed" &&
      Number(draft.discount) > subtotal
    ) {
      toast.error("Discount cannot exceed the subtotal.");
      return;
    }

    setSaving(true);

    try {
      const invoice = addInvoice({
        invoiceType: "Standard",
        clientId: selectedClient.id,
        client: { ...selectedClient },
        company: { ...draft.company },

        invoiceDate: draft.invoiceDate,
        dueDate: draft.dueDate,
        paymentTerms: draft.paymentTerms,

        items: draft.items.map((item) => ({
          ...item,
          quantity: Number(item.quantity),
          rate: Number(item.rate),
          taxRate: Number(item.taxRate),
        })),

        subtotal: totals.subtotal,
        discountType: draft.discountType,
        discount: Number(draft.discount),
        discountAmount: totals.discountAmount,
        taxableAmount: totals.taxableAmount,
        taxAmount: totals.taxAmount,

        total: totals.grandTotal,
        amountPaid: 0,
        balance: totals.grandTotal,
        payments: [],
        status: "Pending",

        notes: draft.notes,
        terms: draft.terms,

        design: {
          version: 3,
          layout: (() => {
            try {
              return localStorage.getItem(TEMPLATE_KEY) || null;
            } catch {
              return null;
            }
          })(),
        },
      });

      if (!invoice) {
        throw new Error("Invoice was not returned by addInvoice.");
      }

      toast.success("Invoice created successfully!");
      navigate(`/invoices/${invoice.id}`);
    } catch (error) {
      console.error("Invoice creation error:", error);
      toast.error("Could not create invoice.");
      setSaving(false);
    }
  };

  const contextValue = {
    draft: { ...draft, selectedClient, totals },
    setDraft,
    clients,
    updateItem,
    addItem,
    removeItem,
  };

  return (
    <DraftContext.Provider value={contextValue}>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => navigate("/invoices")}
            className="flex items-center gap-2 text-sm text-[#66685F] hover:text-[#171916]"
          >
            <ArrowLeft size={17} />
            Back to invoices
          </button>

          <span className="rounded-full border border-[#B49A72]/40 bg-[#B49A72]/10 px-3 py-1.5 text-[10px] uppercase tracking-[0.2em] text-[#8E744F]">
            Direct invoice editing
          </span>
        </div>

        <Editor resolver={{ InvoicePage, InvoiceBlock }}>
          <EditorToolbar
            onSave={saveInvoice}
            saving={saving}
          />

          <div className="mt-5 grid grid-cols-1 items-start gap-5 xl:grid-cols-[260px_minmax(0,1fr)]">
            <Toolbox />

            <div className="min-w-0">
              <ResponsiveInvoicePreview>
                <Frame data={savedDesign || undefined}>
                  <Element
                    id="invoice-page"
                    is={InvoicePage}
                    canvas
                  >
                    <InvoiceBlock kind="brand" padding={0} />

                    <InvoiceBlock
                      kind="title"
                      text="INVOICE"
                      fontSize={44}
                      padding={30}
                    />

                    <InvoiceBlock kind="company" padding={10} />
                    <InvoiceBlock kind="details" padding={22} />
                    <InvoiceBlock kind="table" padding={20} />
                    <InvoiceBlock kind="totals" padding={20} />
                    <InvoiceBlock kind="payment" padding={25} />
                    <InvoiceBlock kind="notes" padding={20} />

                    <InvoiceBlock
                      kind="text"
                      text="Thank you for your business."
                      color="#85877D"
                      fontSize={11}
                      align="center"
                      padding={20}
                    />

                    <InvoiceBlock kind="signature" padding={10} />
                  </Element>
                </Frame>
              </ResponsiveInvoicePreview>
            </div>
          </div>
        </Editor>
      </div>
    </DraftContext.Provider>
  );
}

/* ========================================
   PAGE EXPORT
======================================== */

export default function InvoiceDesigner() {
  const navigate = useNavigate();

  const { clients, company, addInvoice } = useData();

  return (
    <DashboardLayout>
      <InvoiceDesignerContent
        clients={clients}
        company={company}
        addInvoice={addInvoice}
        navigate={navigate}
      />
    </DashboardLayout>
  );
}
