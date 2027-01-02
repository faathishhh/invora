import { useQueryClient } from "@tanstack/react-query";
import {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
  type ReactNode,
  type Dispatch,
  type SetStateAction,
  type CSSProperties,
  type ChangeEvent,
  type MouseEvent,
} from "react";

import { useNavigate, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import { Editor, Frame, Element, useEditor, useNode } from "@craftjs/core";
import { ElementPanel } from "./ElementSelect";
import { DesignAutosave } from "./DesignAutosave";
import { DraftStarter } from "./DraftStarter";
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
  type LucideIcon,
} from "lucide-react";

import DashboardLayout from "../layouts/DashboardLayout";
import { ReferenceSection, REF_KINDS, getInvoiceNumber } from "./ReferenceInvoice";

import { useBusinessSettings } from "../features/business/hooks/useBusinessSettings";

import { useClients } from "../features/clients/hooks/useClients";
import {
  useInvoices,
  useCreateInvoice,
  useUpdateInvoice,
  useInvoice,
} from "../features/invoices/hooks/useInvoices";

/* ========================================
   CONSTANTS
======================================== */

const DARK = "#171916";
const GOLD = "#B49A72";
const TEMPLATE_KEY = "invora_invoice_design_v5";

const A4_WIDTH = 794;
const A4_HEIGHT = 1123;

/* ========================================
   TYPES
======================================== */

type InvoiceItem = {
  id: number;
  description: string;
  quantity: number;
  rate: number;
  taxRate: number;
  hsnSac?: string;
};

type InvoicePayment = {
  id?: string | number;
  date?: string;
  method?: string;
  amount?: number | string;
  transactionId?: string;
  reference?: string;
  transactionReference?: string;
};

type InvoiceTotals = {
  subtotal: number;
  discountAmount: number;
  taxableAmount?: number;
  taxAmount: number;
  grandTotal: number;
};

type InvoiceDraftState = {
  company: Record<string, any>;
  selectedClientId: string;
  invoiceNumber: string;
  invoiceDate: string;
  dueDate: string;
  paymentTerms: string;
  discountType: "percentage" | "fixed";
  discount: number | string;
  notes: string;
  terms: string;
  items: InvoiceItem[];
};

type InvoiceDraft = InvoiceDraftState & {
  selectedClient: Record<string, any> | null;
  payments: InvoicePayment[];
  amountPaid: number;
  balance: number;
  totals: InvoiceTotals;
  readOnly?: boolean;
};

type DraftContextType = {
  draft: InvoiceDraft;
  setDraft: Dispatch<SetStateAction<InvoiceDraftState>>;
  clients: Record<string, any>[];
  updateItem: (
    id: string | number,
    key: keyof InvoiceItem,
    value: string,
  ) => void;
  addItem: () => void;
  removeItem: (id: string | number) => void;
  readOnly?: boolean;
};

interface InvoicePageProps {
  children?: ReactNode;
}

interface ResponsiveInvoicePreviewProps {
  children?: ReactNode;
  readOnly?: boolean;
}

interface EditableFieldProps {
  value: string | number | null | undefined;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  type?: string;
  multiline?: boolean;
  style?: CSSProperties;
}

interface InvoiceBlockProps {
  kind?: string;
  text?: string;
  fontSize?: number;
  color?: string;
  align?: "left" | "center" | "right";
  bold?: boolean;
  padding?: number;

  showBrandBottomLine?: boolean;
  showDetailsTopLine?: boolean;
  showDetailsBottomLine?: boolean;
  showTableHeaderTopLine?: boolean;
  showTableHeaderBottomLine?: boolean;
  showTableRowLines?: boolean;
  showTableVerticalLines?: boolean;
  tableRowHeight?: number;
  tableCellPadding?: number;
  tableBorderWidth?: number;
  tableBorderColor?: string;
  tableHeaderBackgroundColor?: string;
  tableHeaderTextColor?: string;
  tableHeaderFontSize?: number;
  particularsWidth?: number;
  quantityWidth?: number;
  hsnWidth?: number;
  rateWidth?: number;
  amountWidth?: number;
  showParticularsColumn?: boolean;
  showQuantityColumn?: boolean;
  showHsnColumn?: boolean;
  showRateColumn?: boolean;
  showAmountColumn?: boolean;
  showTotalsTopLine?: boolean;
  showGrandTotalLine?: boolean;
  showPaymentTopLine?: boolean;
  showDividerLine?: boolean;
  showSignatureLine?: boolean;
}

interface ReadOnlyInvoiceBlockProps extends InvoiceBlockProps {
  kind: string;
}

interface EditorToolbarProps {
  onSave: (serializedLayout: string) => void;
  onSaveDraft: (serializedLayout: string) => void;
  saving: boolean;
  isEditing: boolean;
}

interface InvoiceDesignerContentProps {
  clients: Record<string, any>[];
  company: Record<string, any>;
  createInvoice: (invoice: Record<string, any>) => Promise<any>;
  updateInvoice: (
    backendId: number,
    invoice: Record<string, any>,
  ) => Promise<any>;
  invoiceToEdit: Record<string, any> | null;
  navigate: (path: string) => void;
}

interface InvoicePreviewLayoutProps {
  invoice: Record<string, any>;
}

interface ToolboxElement {
  kind: string;
  label: string;
  icon: LucideIcon;
  text?: string;
}

/* ========================================
   DRAFT CONTEXT
======================================== */

const DraftContext = createContext<DraftContextType | null>(null);

const useInvoiceDraft = (): DraftContextType => {
  const context = useContext(DraftContext);

  if (!context) {
    throw new Error("Invoice draft must be used inside its provider.");
  }

  return context;
};

/* ========================================
   HELPERS
======================================== */

const formatCurrency = (value: unknown): string =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);

const getClientName = (
  client: Record<string, any> | null | undefined,
): string =>
  client?.name ||
  client?.companyName ||
  client?.company ||
  client?.businessName ||
  client?.contactName ||
  "Unnamed client";

const getClientId = (
  client: Record<string, any> | null | undefined,
): string | number => client?.id ?? client?._id ?? "";

const getLocalDate = (): string => {
  const date = new Date();

  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
};

const defaultItems: InvoiceItem[] = [
  {
    id: 1,
    description: "Website design and development",
    hsnSac: "",
    quantity: 1,
    rate: 12000,
    taxRate: 18,
  },
  {
    id: 2,
    description: "Additional design services",
    hsnSac: "",
    quantity: 2,
    rate: 2000,
    taxRate: 18,
  },
];

const inputClass =
  "w-full min-w-0 border-b border-dashed border-[#B49A72]/50 bg-transparent py-1 text-inherit outline-none placeholder:text-gray-400 focus:border-[#B49A72]";

const smallInputClass =
  "w-full min-w-0 rounded border border-transparent bg-transparent px-1 py-1 text-right outline-none hover:border-[#B49A72]/40 focus:border-[#B49A72] focus:bg-[#B49A72]/5";

const formatPaymentDate = (value?: string): string => {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const numberToWordsUnderThousand = (number: number): string => {
  const ones = [
    "",
    "One",
    "Two",
    "Three",
    "Four",
    "Five",
    "Six",
    "Seven",
    "Eight",
    "Nine",
    "Ten",
    "Eleven",
    "Twelve",
    "Thirteen",
    "Fourteen",
    "Fifteen",
    "Sixteen",
    "Seventeen",
    "Eighteen",
    "Nineteen",
  ];

  const tens = [
    "",
    "",
    "Twenty",
    "Thirty",
    "Forty",
    "Fifty",
    "Sixty",
    "Seventy",
    "Eighty",
    "Ninety",
  ];

  if (number < 20) return ones[number];

  if (number < 100) {
    return `${tens[Math.floor(number / 10)]}${number % 10 ? ` ${ones[number % 10]}` : ""
      }`;
  }

  return `${ones[Math.floor(number / 100)]} Hundred${number % 100
    ? ` ${numberToWordsUnderThousand(number % 100)}`
    : ""
    }`;
};

const amountInWords = (value: number): string => {
  const amount = Math.round((Number(value) || 0) * 100) / 100;

  if (amount === 0) return "Zero Rupees Only";

  if (amount < 0) return "Negative amounts are not supported";

  const whole = Math.floor(amount);
  const paise = Math.round((amount - whole) * 100);

  const groups: [number, string][] = [
    [10000000, "Crore"],
    [100000, "Lakh"],
    [1000, "Thousand"],
    [1, ""],
  ];

  let remaining = whole;
  const words: string[] = [];

  groups.forEach(([divisor, label]) => {
    if (remaining >= divisor) {
      const count = Math.floor(remaining / divisor);
      remaining %= divisor;

      words.push(
        `${numberToWordsUnderThousand(count)}${label ? ` ${label}` : ""}`,
      );
    }
  });

  let result = `${words.join(" ")} Rupees`;

  if (paise > 0) {
    result += ` and ${numberToWordsUnderThousand(paise)} Paise`;
  }

  return `${result} Only`;
};

/* ========================================
   RECORDED PAYMENTS SECTION
======================================== */

function RecordedPaymentsSection() {
  const { draft } = useInvoiceDraft();

  const payments = Array.isArray(draft.payments) ? draft.payments : [];
  const grandTotal = Number(draft.totals.grandTotal || 0);

  const paymentsTotal = payments.reduce(
    (sum, payment) => sum + Number(payment.amount || 0),
    0,
  );

  const amountPaid = Number(draft.amountPaid ?? paymentsTotal);

  const balance = Math.max(
    0,
    Number(draft.balance ?? grandTotal - amountPaid),
  );

  return (
    <div data-payment-history className="mx-[68px] mt-8 mb-8 border-t border-[#E8E5DE] pt-6">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <p className="text-[9px] uppercase tracking-[0.25em] text-[#B49A72]">
            Payment history
          </p>

          <h3 className="mt-1 font-serif text-xl text-[#171916]">
            Recorded Payments
          </h3>
        </div>

        <span className="rounded-full bg-[#B49A72]/10 px-3 py-1 text-[10px] text-[#8E744F]">
          {payments.length} {payments.length === 1 ? "Payment" : "Payments"}
        </span>
      </div>

      {payments.length > 0 ? (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-y border-[#171916] text-[9px] uppercase tracking-[0.12em] text-[#85877D]">
                <th className="py-3 pr-2 font-medium">Date</th>
                <th className="px-2 py-3 font-medium">Method</th>
                <th className="px-2 py-3 font-medium">Reference</th>
                <th className="py-3 pl-2 text-right font-medium">Amount</th>
              </tr>
            </thead>

            <tbody>
              {payments.map((payment, index) => {
                const paymentData = payment as InvoicePayment & {
                  paymentDate?: string;
                  payment_date?: string;
                  paymentMethod?: string;
                  payment_method?: string;
                };

                return (
                  <tr
                    key={payment.id || index}
                    className="border-b border-[#EEECE6]"
                  >
                    <td className="py-3 pr-2 text-[#66685F]">
                      {formatPaymentDate(
                        paymentData.paymentDate ||
                        paymentData.payment_date ||
                        payment.date,
                      )}
                    </td>

                    <td className="px-2 py-3 text-[#66685F]">
                      {paymentData.paymentMethod ||
                        paymentData.payment_method ||
                        payment.method ||
                        "—"}
                    </td>

                    <td className="max-w-[150px] truncate px-2 py-3 text-[#66685F]">
                      {payment.transactionId ||
                        payment.reference ||
                        payment.transactionReference ||
                        "—"}
                    </td>

                    <td className="py-3 pl-2 text-right font-medium text-[#171916]">
                      {formatCurrency(payment.amount)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-[#B49A72]/40 bg-[#F7F6F2] px-4 py-6 text-center">
          <p className="text-xs text-[#85877D]">
            No payments have been recorded for this invoice yet.
          </p>
        </div>
      )}

      <div className="ml-auto mt-5 max-w-[290px] space-y-3 border-t border-[#E8E5DE] pt-4 text-xs">
        <div className="flex justify-between">
          <span className="text-[#85877D]">Invoice total</span>
          <span>{formatCurrency(grandTotal)}</span>
        </div>

        <div className="flex justify-between">
          <span className="text-[#85877D]">Amount received</span>
          <span className="font-medium text-green-700">
            {formatCurrency(amountPaid)}
          </span>
        </div>

        <div className="flex justify-between border-t border-[#171916] pt-3">
          <span className="font-medium text-[#171916]">Balance due</span>
          <span className="font-serif text-lg text-[#171916]">
            {formatCurrency(balance)}
          </span>
        </div>
      </div>
    </div>
  );
}

/* ========================================
   A4 INVOICE PAGE
======================================== */

export function InvoicePage({ children }: InvoicePageProps) {
  return (
    <div
      className="invoice-a4-page mx-auto bg-white  text-[#171916] shadow-2xl"
      style={{
        width: A4_WIDTH,
        minWidth: A4_WIDTH,
        minHeight: A4_HEIGHT,
        boxSizing: "border-box",
        fontFamily: "DM Sans, sans-serif",
      }}
    >
      {children}
      {useInvoiceDraft().draft.payments.length > 0 && <RecordedPaymentsSection />}
    </div>
  );
}

/* ========================================
   RESPONSIVE PREVIEW
======================================== */

function ResponsiveInvoicePreview({
  children,
  readOnly = false,
}: ResponsiveInvoicePreviewProps) {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);

  const [scale, setScale] = useState<number>(1);
  const [contentHeight, setContentHeight] = useState<number>(A4_HEIGHT);

  useEffect(() => {
    const viewport = viewportRef.current;
    const content = contentRef.current;

    if (!viewport || !content) return;

    const updatePreview = () => {
      const availableWidth = viewport.clientWidth;

      if (!availableWidth) return;

      const nextScale = Math.min(1, availableWidth / A4_WIDTH);

      const actualHeight = Math.max(
        A4_HEIGHT,
        content.scrollHeight,
        content.offsetHeight,
      );

      setScale(nextScale);
      setContentHeight(actualHeight);
    };

    updatePreview();

    const observer = new ResizeObserver(updatePreview);

    observer.observe(viewport);
    observer.observe(content);

    window.addEventListener("resize", updatePreview);

    return () => {
      observer.disconnect();
      window.removeEventListener("resize", updatePreview);
    };
  }, []);

  return (
    <div className="w-full min-w-0 rounded-2xl bg-[#E9E7E0] p-3 sm:p-4">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 text-xs text-[#85877D]">
        <span>
          {readOnly ? "A4 DOCUMENT · PREVIEW" : "A4 DOCUMENT · CLICK TO EDIT"}
        </span>

        <span>210 × 297 mm · A4</span>
      </div>

      <div ref={viewportRef} className="w-full overflow-hidden">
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
            data-invoice-pdf-content={readOnly ? "true" : undefined}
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
}: EditableFieldProps) {
  const fieldValue = value ?? "";

  if (multiline) {
    return (
      <textarea
        value={fieldValue}
        onChange={(e: ChangeEvent<HTMLTextAreaElement>) =>
          onChange(e.target.value)
        }
        onMouseDown={(e: MouseEvent<HTMLTextAreaElement>) =>
          e.stopPropagation()
        }
        onClick={(e: MouseEvent<HTMLTextAreaElement>) => e.stopPropagation()}
        onKeyDown={(e) => e.stopPropagation()}
        placeholder={placeholder}
        rows={3}
        style={style}
        className={`${inputClass} ${className} resize-y`}
      />
    );
  }

  return (
    <input
      type={type}
      value={fieldValue}
      onChange={(e: ChangeEvent<HTMLInputElement>) =>
        onChange(e.target.value)
      }
      onMouseDown={(e: MouseEvent<HTMLInputElement>) => e.stopPropagation()}
      onClick={(e: MouseEvent<HTMLInputElement>) => e.stopPropagation()}
      onKeyDown={(e) => e.stopPropagation()}
      placeholder={placeholder}
      style={style}
      className={`${inputClass} ${className}`}
    />
  );
}

/* ========================================
   READ-ONLY INVOICE BLOCK
======================================== */

function ReadOnlyInvoiceBlock({
  kind,
  text,
  fontSize = 14,
  color = DARK,
  align = "left",
  bold = false,
  padding = 12,
  showBrandBottomLine = true,
  showDetailsTopLine = true,
  showDetailsBottomLine = true,
  showTableHeaderTopLine = true,
  showTableHeaderBottomLine = true,
  showTableRowLines = true,
  showTableVerticalLines = false,
  tableRowHeight = 56,
  tableCellPadding = 8,
  tableBorderWidth = 1,
  tableBorderColor = "#E6E6E2",
  tableHeaderBackgroundColor = "#F0F0ED",
  tableHeaderTextColor = "#171916",
  tableHeaderFontSize = 9,
  particularsWidth = 250,
  quantityWidth = 48,
  hsnWidth = 75,
  rateWidth = 90,
  amountWidth = 105,
  showParticularsColumn = true,
  showQuantityColumn = true,
  showHsnColumn = true,
  showRateColumn = true,
  showAmountColumn = true,
  showTotalsTopLine = true,
  showGrandTotalLine = true,
  showPaymentTopLine = true,
  showDividerLine = true,
  showSignatureLine = true,
}: ReadOnlyInvoiceBlockProps) {
  const { draft } = useInvoiceDraft();

  const company = draft.company || {};
  const client = draft.selectedClient || {};
  const totals = draft.totals || {};
  const items = draft.items || [];
  const tableContentWidth =
    (showParticularsColumn ? particularsWidth : 0) +
    (showQuantityColumn ? quantityWidth : 0) +
    (showHsnColumn ? hsnWidth : 0) +
    (showRateColumn ? rateWidth : 0) +
    (showAmountColumn ? amountWidth : 0);

  if (REF_KINDS.includes(kind)) {
    return (
      <div style={{ color }}>
        <ReferenceSection kind={kind} draft={draft} lines={{ showBrandBottomLine, showTotalsTopLine, showGrandTotalLine, showPaymentTopLine }} />
      </div>
    );
  }

  const wrapperStyle: CSSProperties = {
    padding: `${padding}px 0`,
    fontSize: `${fontSize}px`,
    color,
    textAlign: align,
    fontWeight: bold ? 700 : 400,
    boxSizing: "border-box",
  };

  const DetailLine = ({ children }: { children?: ReactNode }) => (
    <p className="whitespace-pre-line text-[10px] leading-5 text-[#55574F]">
      {children || "—"}
    </p>
  );

  return (
    <div
      style={wrapperStyle}
      data-pdf-keep-together={
        kind === "totals" || kind === "payment" ? "true" : undefined
      }
    >
      {kind === "brand" && (
        <div
          className={`flex items-start justify-between gap-5 pb-5 ${showBrandBottomLine ? "border-b-2 border-[#171916]" : ""
            }`}
        >
          <div className="flex min-w-0 items-start gap-3">
            {company.logo && (
              <img
                src={company.logo}
                alt="Company logo"
                className="h-16 w-16 shrink-0 object-contain"
              />
            )}

            <div className="min-w-0">
              <p className="font-serif text-xl font-semibold uppercase tracking-wide">
                {company.name || "Your Business"}
              </p>

              <div className="mt-2 space-y-0.5">
                <DetailLine>{company.address}</DetailLine>
                <DetailLine>{company.email}</DetailLine>
                <DetailLine>{company.phone}</DetailLine>
                <DetailLine>{company.website}</DetailLine>
                <DetailLine>
                  {company.taxNumber
                    ? `GSTIN: ${company.taxNumber}`
                    : ""}
                </DetailLine>
              </div>
            </div>
          </div>

          <div className="shrink-0 text-right">
            <p className="font-serif text-3xl font-semibold tracking-wide">
              TAX INVOICE
            </p>
            <p className="mt-1 text-[9px] uppercase tracking-[0.2em] text-[#77796F]">
              Original for recipient
            </p>
          </div>
        </div>
      )}

      {kind === "title" && (
        <div>
          <p
            className="font-serif font-semibold"
            style={{
              color,
              fontSize: `${fontSize}px`,
              textAlign: align,
            }}
          >
            {text || "TAX INVOICE"}
          </p>
        </div>
      )}

      {kind === "company" && (
        <div>
          <p className="mb-2 text-[9px] font-semibold uppercase tracking-widest text-[#77796F]">
            Supplier details
          </p>
          <p className="font-semibold">{company.name || "—"}</p>
          <DetailLine>{company.address}</DetailLine>
          <DetailLine>{company.email}</DetailLine>
          <DetailLine>{company.phone}</DetailLine>
          <DetailLine>{company.taxNumber}</DetailLine>
        </div>
      )}

      {kind === "details" && (
        <div
          className={`grid grid-cols-2 gap-6 py-5 ${showDetailsTopLine ? "border-t border-[#D7D7D2]" : ""
            } ${showDetailsBottomLine ? "border-b border-[#D7D7D2]" : ""
            }`}
        >
          <div className="min-w-0">
            <p className="mb-2 text-[9px] font-semibold uppercase tracking-widest text-[#77796F]">
              Bill To
            </p>

            <p className="font-semibold text-sm">{getClientName(client)}</p>

            <div className="mt-1">
              <DetailLine>
                {client.address || client.billingAddress}
              </DetailLine>
              <DetailLine>{client.email}</DetailLine>
              <DetailLine>{client.phone}</DetailLine>
              <DetailLine>
                {client.taxNumber || client.gstin
                  ? `GSTIN: ${client.taxNumber || client.gstin}`
                  : ""}
              </DetailLine>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-x-4 gap-y-3 text-[10px]">
            <div>
              <p className="text-[#77796F]">Invoice Number</p>
              <p className="mt-1 font-semibold">
                {draft.invoiceNumber || "—"}
              </p>
            </div>

            <div>
              <p className="text-[#77796F]">Invoice Date</p>
              <p className="mt-1 font-semibold">
                {draft.invoiceDate || "—"}
              </p>
            </div>

            <div>
              <p className="text-[#77796F]">Due Date</p>
              <p className="mt-1 font-semibold">{draft.dueDate || "—"}</p>
            </div>

            <div>
              <p className="text-[#77796F]">Payment Terms</p>
              <p className="mt-1 font-semibold">
                {draft.paymentTerms || "—"}
              </p>
            </div>
          </div>
        </div>
      )}

      {kind === "table" && (
        <div className="w-full overflow-x-auto">
          <table
            className="border-collapse table-fixed text-[10px]"
            style={{
              width: `${tableContentWidth}px`,
              minWidth: `${tableContentWidth}px`,
              tableLayout: "fixed",
              border: `${tableBorderWidth}px solid ${tableBorderColor}`,
            }}
          >
            <colgroup>
              {showParticularsColumn && <col style={{ width: particularsWidth }} />}
              {showQuantityColumn && <col style={{ width: quantityWidth }} />}
              {showHsnColumn && <col style={{ width: hsnWidth }} />}
              {showRateColumn && <col style={{ width: rateWidth }} />}
              {showAmountColumn && <col style={{ width: amountWidth }} />}
            </colgroup>
            <thead>
              <tr
                className="font-semibold uppercase tracking-wide"
                style={{
                  backgroundColor: tableHeaderBackgroundColor,
                  color: tableHeaderTextColor,
                  fontSize: `${tableHeaderFontSize}px`,
                  height: Math.max(24, tableCellPadding * 2 + tableHeaderFontSize),
                  borderTop: showTableHeaderTopLine ? `${tableBorderWidth}px solid ${tableBorderColor}` : "none",
                  borderBottom: showTableHeaderBottomLine ? `${tableBorderWidth}px solid ${tableBorderColor}` : "none",
                }}
              >
                {showParticularsColumn && <th style={{ width: particularsWidth, padding: tableCellPadding, borderTop: showTableHeaderTopLine ? `${tableBorderWidth}px solid ${tableBorderColor}` : "none", borderBottom: showTableHeaderBottomLine ? `${tableBorderWidth}px solid ${tableBorderColor}` : "none", borderRight: showTableVerticalLines ? `${tableBorderWidth}px solid ${tableBorderColor}` : "none" }} className="text-left">Particulars</th>}
                {showQuantityColumn && <th style={{ width: quantityWidth, padding: tableCellPadding, borderTop: showTableHeaderTopLine ? `${tableBorderWidth}px solid ${tableBorderColor}` : "none", borderBottom: showTableHeaderBottomLine ? `${tableBorderWidth}px solid ${tableBorderColor}` : "none", borderRight: showTableVerticalLines ? `${tableBorderWidth}px solid ${tableBorderColor}` : "none" }} className="text-center">Qty</th>}
                {showHsnColumn && <th style={{ width: hsnWidth, padding: tableCellPadding, borderTop: showTableHeaderTopLine ? `${tableBorderWidth}px solid ${tableBorderColor}` : "none", borderBottom: showTableHeaderBottomLine ? `${tableBorderWidth}px solid ${tableBorderColor}` : "none", borderRight: showTableVerticalLines ? `${tableBorderWidth}px solid ${tableBorderColor}` : "none" }} className="text-center">HSN/SAC</th>}
                {showRateColumn && <th style={{ width: rateWidth, padding: tableCellPadding, borderTop: showTableHeaderTopLine ? `${tableBorderWidth}px solid ${tableBorderColor}` : "none", borderBottom: showTableHeaderBottomLine ? `${tableBorderWidth}px solid ${tableBorderColor}` : "none", borderRight: showTableVerticalLines ? `${tableBorderWidth}px solid ${tableBorderColor}` : "none" }} className="text-right">Rate</th>}
                {showAmountColumn && <th style={{ width: amountWidth, padding: tableCellPadding, borderTop: showTableHeaderTopLine ? `${tableBorderWidth}px solid ${tableBorderColor}` : "none", borderBottom: showTableHeaderBottomLine ? `${tableBorderWidth}px solid ${tableBorderColor}` : "none" }} className="text-right">Amount</th>}
              </tr>
            </thead>
            <tbody>
              {items.map((item, index) => {
                const cellStyle: CSSProperties = {
                  padding: tableCellPadding,
                  height: tableRowHeight,
                  borderBottom: showTableRowLines ? `${tableBorderWidth}px solid ${tableBorderColor}` : "none",
                  borderRight: showTableVerticalLines ? `${tableBorderWidth}px solid ${tableBorderColor}` : "none",
                };
                return (
                  <tr key={item.id || index} style={{ height: tableRowHeight }}>
                    {showParticularsColumn && <td style={{ ...cellStyle, width: particularsWidth }}><p className="font-medium">{item.description || "—"}</p><p className="mt-1 text-[9px] text-[#77796F]">GST: {Number(item.taxRate || 0)}%</p></td>}
                    {showQuantityColumn && <td style={{ ...cellStyle, width: quantityWidth }} className="text-center">{Number(item.quantity || 0)}</td>}
                    {showHsnColumn && <td style={{ ...cellStyle, width: hsnWidth }} className="text-center">{item.hsnSac || "—"}</td>}
                    {showRateColumn && <td style={{ ...cellStyle, width: rateWidth }} className="text-right">{formatCurrency(item.rate)}</td>}
                    {showAmountColumn && <td style={{ ...cellStyle, width: amountWidth, borderRight: "none" }} className="text-right font-semibold">{formatCurrency(Number(item.quantity || 0) * Number(item.rate || 0))}</td>}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {kind === "totals" && (
        <div
          className={`ml-auto max-w-[310px] space-y-2 pt-4 text-[10px] ${showTotalsTopLine ? "border-t border-[#D7D7D2]" : ""
            }`}
        >
          <div className="flex justify-between">
            <span className="text-[#66685F]">Subtotal</span>
            <span>{formatCurrency(totals.subtotal)}</span>
          </div>

          <div className="flex justify-between">
            <span className="text-[#66685F]">Discount</span>
            <span>- {formatCurrency(totals.discountAmount)}</span>
          </div>

          <div className="flex justify-between">
            <span className="text-[#66685F]">Taxable Amount</span>
            <span>{formatCurrency(totals.taxableAmount)}</span>
          </div>

          <div className="flex justify-between">
            <span className="text-[#66685F]">GST / Tax</span>
            <span>{formatCurrency(totals.taxAmount)}</span>
          </div>

          <div
            className={`mt-3 flex justify-between border-t border-[#171916] pt-3 ${showGrandTotalLine ? "" : "border-t-0"
              }`}
          >
            <span className="font-semibold uppercase">Grand Total</span>
            <span className="font-serif text-lg font-semibold">
              {formatCurrency(totals.grandTotal)}
            </span>
          </div>

          <p className="pt-2 text-[9px] leading-5 text-[#66685F]">
            Amount in words: {amountInWords(Number(totals.grandTotal || 0))}
          </p>

          <div className="mt-3 border-t border-[#D7D7D2] pt-3">
            <div className="flex justify-between">
              <span className="font-semibold">Amount Due</span>
              <span className="font-semibold">
                {formatCurrency(draft.balance)}
              </span>
            </div>
          </div>
        </div>
      )}

      {kind === "payment" && (
        <div
          className={`pt-5 ${showPaymentTopLine ? "border-t border-[#D7D7D2]" : ""
            }`}
        >
          <p className="mb-3 text-[9px] font-semibold uppercase tracking-widest">
            Bank & Payment Details
          </p>

          <div className="grid grid-cols-2 gap-4 text-[10px] leading-5 text-[#55574F]">
            <div>
              <DetailLine>
                {company.bankName ? `Bank: ${company.bankName}` : ""}
              </DetailLine>
              <DetailLine>
                {company.accountName
                  ? `Account Name: ${company.accountName}`
                  : ""}
              </DetailLine>
              <DetailLine>
                {company.accountNumber
                  ? `Account Number: ${company.accountNumber}`
                  : ""}
              </DetailLine>
            </div>

            <div>
              <DetailLine>
                {company.ifscCode ? `IFSC: ${company.ifscCode}` : ""}
              </DetailLine>
              <DetailLine>
                {company.upiId ? `UPI: ${company.upiId}` : ""}
              </DetailLine>
            </div>
          </div>
        </div>
      )}

      {kind === "divider" && (
        <div
          className={`my-2 ${showDividerLine ? "border-t border-[#B49A72]" : ""
            }`}
        />
      )}

      {kind === "signature" && (
        <div className="mt-12 flex justify-end">
          <div
            className={`w-48 pt-3 text-center ${showSignatureLine ? "border-t border-[#171916]" : ""
              }`}
          >
            <p className="text-xs font-semibold">Authorised Signatory</p>
            <p className="mt-1 text-[9px] text-[#77796F]">
              {company.name || "Company"}
            </p>
          </div>
        </div>
      )}

      {kind === "notes" && (
        <div className="space-y-4">
          {draft.notes && (
            <div>
              <p className="mb-1 text-[9px] font-semibold uppercase tracking-widest">
                Notes
              </p>
              <p className="whitespace-pre-wrap text-[10px] leading-5">
                {draft.notes}
              </p>
            </div>
          )}

          {draft.terms && (
            <div>
              <p className="mb-1 text-[9px] font-semibold uppercase tracking-widest">
                Terms & Conditions
              </p>
              <p className="whitespace-pre-wrap text-[10px] leading-5">
                {draft.terms}
              </p>
            </div>
          )}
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

type IndividualElementProps = {
  elementId: string;
  label: string;
  children: React.ReactNode;
  fontSize?: number;
  color?: string;
  align?: "left" | "center" | "right";
  padding?: number;
  bold?: boolean;
  visible?: boolean;
};

export function IndividualInvoiceElement({
  elementId,
  label,
  children,
  fontSize = 14,
  color = "#171916",
  align = "left",
  padding = 0,
  bold = false,
  visible = true,
}: IndividualElementProps) {
  const {
    connectors: { connect, drag },
    isSelected,
    actions: { setProp },
  } = useNode((node) => ({
    isSelected: node.events.selected,
  }));

  if (!visible) return null;

  return (
    <div
      ref={(ref) => {
        if (ref) connect(drag(ref));
      }}
      data-invoice-element={elementId}
      data-invoice-label={label}
      onClick={(event) => {
        event.stopPropagation();
      }}
      style={{
        position: "relative",
        fontSize,
        color,
        textAlign: align,
        padding,
        fontWeight: bold ? 700 : 400,
        outline: isSelected ? "1px dashed #B49A72" : "none",
        outlineOffset: 2,
        cursor: "pointer",
        minWidth: 0,
      }}
    >
      {children}
    </div>
  );
}

IndividualInvoiceElement.craft = {
  displayName: "Invoice Element",
  props: {
    elementId: "element",
    label: "Invoice Element",
    fontSize: 14,
    color: "#171916",
    align: "left",
    padding: 0,
    bold: false,
    visible: true,
  },
};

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
  showBrandBottomLine = true,
  showDetailsTopLine = true,
  showDetailsBottomLine = true,
  showTableHeaderTopLine = true,
  showTableHeaderBottomLine = true,
  showTableRowLines = true,
  showTableVerticalLines = false,
  tableRowHeight = 56,
  tableCellPadding = 8,
  tableBorderWidth = 1,
  tableBorderColor = "#E6E6E2",
  tableHeaderBackgroundColor = "#F0F0ED",
  tableHeaderTextColor = "#171916",
  tableHeaderFontSize = 9,
  particularsWidth = 250,
  quantityWidth = 48,
  hsnWidth = 75,
  rateWidth = 90,
  amountWidth = 105,
  showParticularsColumn = true,
  showQuantityColumn = true,
  showHsnColumn = true,
  showRateColumn = true,
  showAmountColumn = true,
  showTotalsTopLine = true,
  showGrandTotalLine = true,
  showPaymentTopLine = true,
  showDividerLine = true,
  showSignatureLine = true,
}: InvoiceBlockProps) {
  const {
    connectors: { connect, drag },
    actions,
    isActive,
    id,
  } = useNode((node) => ({
    isActive: node.events.selected,
    id: node.id,
  }));

  const { actions: editorActions } = useEditor();
  const draftContext = useInvoiceDraft();

  const [clientSearch, setClientSearch] = useState<string>("");

  if (draftContext.readOnly) {
    return (
      <ReadOnlyInvoiceBlock
        kind={kind}
        text={text}
        fontSize={fontSize}
        color={color}
        align={align}
        bold={bold}
        padding={padding}
        showBrandBottomLine={showBrandBottomLine}
        showDetailsTopLine={showDetailsTopLine}
        showDetailsBottomLine={showDetailsBottomLine}
        showTableHeaderTopLine={showTableHeaderTopLine}
        showTableHeaderBottomLine={showTableHeaderBottomLine}
        showTableRowLines={showTableRowLines}
        showTableVerticalLines={showTableVerticalLines}
        tableRowHeight={tableRowHeight}
        tableCellPadding={tableCellPadding}
        tableBorderWidth={tableBorderWidth}
        tableBorderColor={tableBorderColor}
        tableHeaderBackgroundColor={tableHeaderBackgroundColor}
        tableHeaderTextColor={tableHeaderTextColor}
        tableHeaderFontSize={tableHeaderFontSize}
        particularsWidth={particularsWidth}
        quantityWidth={quantityWidth}
        hsnWidth={hsnWidth}
        rateWidth={rateWidth}
        amountWidth={amountWidth}
        showParticularsColumn={showParticularsColumn}
        showQuantityColumn={showQuantityColumn}
        showHsnColumn={showHsnColumn}
        showRateColumn={showRateColumn}
        showAmountColumn={showAmountColumn}
        showTotalsTopLine={showTotalsTopLine}
        showGrandTotalLine={showGrandTotalLine}
        showPaymentTopLine={showPaymentTopLine}
        showDividerLine={showDividerLine}
        showSignatureLine={showSignatureLine}
      />
    );
  }

  const { draft, setDraft, clients, updateItem, addItem, removeItem } =
    draftContext;

  const company = draft.company;
  const client = draft.selectedClient;

  const filteredClients = clients.filter((item) => {
    const search = clientSearch.toLowerCase().trim();

    if (!search) return true;

    return [getClientName(item), item.email, item.phone, item.companyName]
      .filter(Boolean)
      .some((value) => String(value).toLowerCase().includes(search));
  });

  const totals = draft.totals;
  const tableContentWidth =
    (showParticularsColumn ? particularsWidth : 0) +
    (showQuantityColumn ? quantityWidth : 0) +
    (showHsnColumn ? hsnWidth : 0) +
    (showRateColumn ? rateWidth : 0) +
    (showAmountColumn ? amountWidth : 0) + 28;

  const updateDraft = <K extends keyof InvoiceDraftState>(
    key: K,
    value: InvoiceDraftState[K],
  ): void => {
    setDraft((prev) => ({
      ...prev,
      [key]: value,
    }));
  };

  const updateCompany = (key: string, value: string): void => {
    setDraft((prev) => ({
      ...prev,
      company: {
        ...prev.company,
        [key]: value,
      },
    }));
  };

  const updateText = (value: string): void => {
    actions.setProp((props: Record<string, any>) => {
      props.text = value;
    });
  };

  const wrapperStyle: CSSProperties = {
    padding: `${padding}px 0`,
    fontSize: `${fontSize}px`,
    color,
    textAlign: align,
    fontWeight: bold ? 700 : 400,
    boxSizing: "border-box",
  };

  const field = (
    key: string,
    placeholder: string,
    extra: Partial<EditableFieldProps> = {},
  ) => (
    <EditableField
      value={company[key] ?? ""}
      onChange={(value) => updateCompany(key, value)}
      placeholder={placeholder}
      {...extra}
    />
  );

  if (REF_KINDS.includes(kind)) {
    return (
      <div
        ref={(ref: HTMLDivElement | null) => {
          if (ref) connect(drag(ref));
        }}
        style={{ color }}
        className={`relative border ${isActive ? "border-[#B49A72]" : "border-transparent"}`}
      >
        {isActive && (
          <button
            type="button"
            title="Delete this block"
            className="absolute right-0 top-0 z-50 text-red-500"
            onClick={() => editorActions.delete(id)}
          >
            <Trash2 size={15} />
          </button>
        )}
        <ReferenceSection
          kind={kind}
          draft={draft}
          lines={{ showBrandBottomLine, showTotalsTopLine, showGrandTotalLine, showPaymentTopLine }}
          edit={{
            company: updateCompany,
            draft: updateDraft,
            item: updateItem,
            add: addItem,
            remove: removeItem,
            search: clientSearch,
            setSearch: setClientSearch,
            clients: filteredClients.map((c) => ({
              id: String(getClientId(c)),
              name: getClientName(c),
            })),
            logo: (file) => {
              if (!file.type.startsWith("image/") || file.size > 8 * 1024 * 1024) {
                toast.error("Choose an image under 8 MB.");
                return;
              }
              const reader = new FileReader();
              reader.onload = () => updateCompany("logo", String(reader.result));
              reader.onerror = () => toast.error("Could not upload logo.");
              reader.readAsDataURL(file);
            },
          }}
        />
      </div>
    );
  }

  return (
    <div
      ref={(ref: HTMLDivElement | null) => {
        if (ref) connect(drag(ref));
      }}
      style={wrapperStyle}
      className={`group relative border transition ${isActive
        ? "border-[#B49A72] ring-2 ring-[#B49A72]/20"
        : "border-transparent hover:border-dashed hover:border-[#B49A72]/60"
        }`}
    >
      <div className="pointer-events-none absolute -left-7 top-2 opacity-0 transition group-hover:opacity-100">
        <GripVertical size={16} className="text-[#B49A72]" />
      </div>

      {isActive && (
        <button
          type="button"
          title="Delete this block"
          onMouseDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            editorActions.delete(id);
            toast.success("Invoice block deleted");
          }}
          className="absolute -right-2 -top-3 z-50 flex h-8 w-8 items-center justify-center rounded-full border border-red-200 bg-white text-red-500 shadow-md transition hover:bg-red-500 hover:text-white"
        >
          <Trash2 size={15} />
        </button>
      )}

      {kind === "brand" && (
        <div
          className={`flex items-start justify-between gap-4 pb-5 ${showBrandBottomLine ? "border-b-2 border-[#171916]" : ""
            }`}
        >
          <div className="flex min-w-0 items-start gap-3">
            {company.logo && (
              <img
                src={company.logo}
                alt="Company logo"
                className="h-16 w-16 shrink-0 object-contain"
              />
            )}

            <div className="min-w-0">
              <EditableField
                value={company.name}
                onChange={(value) => updateCompany("name", value)}
                placeholder="Your business name"
                className="border-none font-serif text-xl font-semibold uppercase tracking-wide"
              />

              <div className="mt-2 space-y-1 text-[10px] text-[#55574F]">
                {field("address", "Business address", {
                  multiline: true,
                  className: "text-[10px]",
                })}
                {field("email", "Business email", {
                  type: "email",
                  className: "text-[10px]",
                })}
                {field("phone", "Phone number", {
                  type: "tel",
                  className: "text-[10px]",
                })}
                {field("taxNumber", "GSTIN / Tax number", {
                  className: "text-[10px]",
                })}
              </div>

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

          <div className="shrink-0 text-right">
            <p className="font-serif text-3xl font-semibold tracking-wide">
              TAX INVOICE
            </p>
            <p className="mt-1 text-[9px] uppercase tracking-widest text-[#77796F]">
              Original for recipient
            </p>
          </div>
        </div>
      )}

      {kind === "title" && (
        <div>
          <EditableField
            value={text}
            onChange={updateText}
            placeholder="TAX INVOICE"
            className="border-none font-serif text-3xl font-semibold"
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
          <p className="mb-2 text-[9px] font-semibold uppercase tracking-widest text-[#77796F]">
            Supplier details
          </p>

          {field("name", "Business name", {
            className: "font-semibold",
          })}

          <div className="mt-2 space-y-1 text-xs text-[#55574F]">
            {field("address", "Business address", {
              multiline: true,
            })}
            {field("email", "Business email", {
              type: "email",
            })}
            {field("phone", "Phone number", {
              type: "tel",
            })}
            {field("taxNumber", "GSTIN / Tax number")}
          </div>
        </div>
      )}

      {kind === "details" && (
        <div
          className={`grid grid-cols-2 gap-6 py-5 ${showDetailsTopLine ? "border-t border-[#D7D7D2]" : ""
            } ${showDetailsBottomLine ? "border-b border-[#D7D7D2]" : ""
            }`}
        >
          <div className="min-w-0">
            <p className="mb-2 text-[9px] font-semibold uppercase tracking-widest text-[#77796F]">
              Bill To
            </p>

            <input
              type="text"
              value={clientSearch}
              onChange={(e) => setClientSearch(e.target.value)}
              onMouseDown={(e) => e.stopPropagation()}
              onClick={(e) => e.stopPropagation()}
              placeholder="Search clients..."
              className="mb-2 w-full rounded border border-[#D7D7D2] bg-[#FAFAF8] px-2 py-2 text-[10px] outline-none focus:border-[#B49A72]"
            />

            <select
              value={draft.selectedClientId || ""}
              onChange={(e) => {
                updateDraft("selectedClientId", e.target.value);
                setClientSearch("");
              }}
              onMouseDown={(e) => e.stopPropagation()}
              onClick={(e) => e.stopPropagation()}
              className="mb-3 w-full border-b border-dashed border-[#B49A72]/50 bg-transparent py-2 text-xs outline-none"
            >
              <option value="">Select a client</option>

              {filteredClients.map((item) => (
                <option
                  key={getClientId(item)}
                  value={String(getClientId(item))}
                >
                  {getClientName(item)}
                  {item.email ? ` · ${item.email}` : ""}
                </option>
              ))}
            </select>

            {clients.length === 0 ? (
              <p className="text-xs leading-5 text-[#A06A5D]">
                No clients found. Please add a client before creating an
                invoice.
              </p>
            ) : !filteredClients.length ? (
              <p className="text-xs text-[#85877D]">
                No matching clients found.
              </p>
            ) : null}

            {client ? (
              <div className="rounded-lg border border-[#D7D7D2] bg-[#FAFAF8] p-3">
                <p className="text-sm font-semibold text-[#171916]">
                  {getClientName(client)}
                </p>

                <div className="mt-2 space-y-1 text-[10px] leading-5 text-[#55574F]">
                  <p className="whitespace-pre-line">
                    {client.address ||
                      client.billingAddress ||
                      "No address added"}
                  </p>
                  {client.email && <p>{client.email}</p>}
                  {client.phone && <p>{client.phone}</p>}
                  {(client.taxNumber || client.gstin) && (
                    <p>GSTIN: {client.taxNumber || client.gstin}</p>
                  )}
                </div>
              </div>
            ) : (
              <p className="text-xs text-[#85877D]">
                Select a client to automatically add their details.
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-x-4 gap-y-3 text-[10px]">
            <div>
              <span className="text-[#77796F]">Invoice Number</span>
              <p className="mt-1 font-semibold">
                {draft.invoiceNumber || "Generated when saved"}
              </p>
            </div>

            <div>
              <span className="text-[#77796F]">Invoice Date</span>
              <EditableField
                type="date"
                value={draft.invoiceDate}
                onChange={(value) => updateDraft("invoiceDate", value)}
                className="text-[10px]"
              />
            </div>

            <div>
              <span className="text-[#77796F]">Due Date</span>
              <EditableField
                type="date"
                value={draft.dueDate}
                onChange={(value) => updateDraft("dueDate", value)}
                className="text-[10px]"
              />
            </div>

            <div>
              <span className="text-[#77796F]">Payment Terms</span>
              <EditableField
                value={draft.paymentTerms}
                onChange={(value) => updateDraft("paymentTerms", value)}
                placeholder="Payment terms"
                className="text-[10px]"
              />
            </div>
          </div>
        </div>
      )}

      {kind === "table" && (
        <div className="min-w-0 w-full overflow-x-auto">
          <table
            className="table-fixed border-collapse text-left text-[10px]"
            style={{
              width: `${tableContentWidth}px`,
              minWidth: `${tableContentWidth}px`,
              tableLayout: "fixed",
              border: `${tableBorderWidth}px solid ${tableBorderColor}`,
            }}
          >
            <colgroup>
              {showParticularsColumn && <col style={{ width: particularsWidth }} />}
              {showQuantityColumn && <col style={{ width: quantityWidth }} />}
              {showHsnColumn && <col style={{ width: hsnWidth }} />}
              {showRateColumn && <col style={{ width: rateWidth }} />}
              {showAmountColumn && <col style={{ width: amountWidth }} />}
              <col style={{ width: 28 }} />
            </colgroup>
            <thead>
              <tr
                className="font-semibold uppercase tracking-wide"
                style={{
                  backgroundColor: tableHeaderBackgroundColor,
                  color: tableHeaderTextColor,
                  fontSize: `${tableHeaderFontSize}px`,
                  height: Math.max(24, tableCellPadding * 2 + tableHeaderFontSize),
                  borderTop: showTableHeaderTopLine ? `${tableBorderWidth}px solid ${tableBorderColor}` : "none",
                  borderBottom: showTableHeaderBottomLine ? `${tableBorderWidth}px solid ${tableBorderColor}` : "none",
                }}
              >
                {showParticularsColumn && <th style={{ width: particularsWidth, padding: tableCellPadding, borderTop: showTableHeaderTopLine ? `${tableBorderWidth}px solid ${tableBorderColor}` : "none", borderBottom: showTableHeaderBottomLine ? `${tableBorderWidth}px solid ${tableBorderColor}` : "none", borderRight: showTableVerticalLines ? `${tableBorderWidth}px solid ${tableBorderColor}` : "none" }}>Particulars</th>}
                {showQuantityColumn && <th style={{ width: quantityWidth, padding: tableCellPadding, borderTop: showTableHeaderTopLine ? `${tableBorderWidth}px solid ${tableBorderColor}` : "none", borderBottom: showTableHeaderBottomLine ? `${tableBorderWidth}px solid ${tableBorderColor}` : "none", borderRight: showTableVerticalLines ? `${tableBorderWidth}px solid ${tableBorderColor}` : "none" }} className="text-center">Qty</th>}
                {showHsnColumn && <th style={{ width: hsnWidth, padding: tableCellPadding, borderTop: showTableHeaderTopLine ? `${tableBorderWidth}px solid ${tableBorderColor}` : "none", borderBottom: showTableHeaderBottomLine ? `${tableBorderWidth}px solid ${tableBorderColor}` : "none", borderRight: showTableVerticalLines ? `${tableBorderWidth}px solid ${tableBorderColor}` : "none" }} className="text-center">HSN/SAC</th>}
                {showRateColumn && <th style={{ width: rateWidth, padding: tableCellPadding, borderTop: showTableHeaderTopLine ? `${tableBorderWidth}px solid ${tableBorderColor}` : "none", borderBottom: showTableHeaderBottomLine ? `${tableBorderWidth}px solid ${tableBorderColor}` : "none", borderRight: showTableVerticalLines ? `${tableBorderWidth}px solid ${tableBorderColor}` : "none" }} className="text-right">Rate</th>}
                {showAmountColumn && <th style={{ width: amountWidth, padding: tableCellPadding, borderTop: showTableHeaderTopLine ? `${tableBorderWidth}px solid ${tableBorderColor}` : "none", borderBottom: showTableHeaderBottomLine ? `${tableBorderWidth}px solid ${tableBorderColor}` : "none" }} className="text-right">Amount</th>}
                <th style={{ width: 28, padding: 2 }} />
              </tr>
            </thead>
            <tbody>
              {draft.items.map((item) => {
                const cellStyle: CSSProperties = {
                  padding: tableCellPadding,
                  height: tableRowHeight,
                  borderBottom: showTableRowLines ? `${tableBorderWidth}px solid ${tableBorderColor}` : "none",
                  borderRight: showTableVerticalLines ? `${tableBorderWidth}px solid ${tableBorderColor}` : "none",
                  verticalAlign: "middle",
                };
                return (
                  <tr key={item.id} style={{ height: tableRowHeight }}>
                    {showParticularsColumn && <td style={{ ...cellStyle, width: particularsWidth }}>
                      <input value={item.description} onChange={(e) => updateItem(item.id, "description", e.target.value)} onMouseDown={(e) => e.stopPropagation()} onClick={(e) => e.stopPropagation()} placeholder="Item description" className="w-full min-w-0 border-b border-dashed border-transparent bg-transparent py-1 outline-none hover:border-[#B49A72]/40 focus:border-[#B49A72]" />
                      <div className="mt-1 flex items-center gap-2 text-[9px] text-[#77796F]">GST
                        <input type="number" min="0" value={item.taxRate} onChange={(e) => updateItem(item.id, "taxRate", e.target.value)} onMouseDown={(e) => e.stopPropagation()} onClick={(e) => e.stopPropagation()} className="w-12 border-b border-dashed border-transparent bg-transparent text-center outline-none focus:border-[#B49A72]" />%
                      </div>
                    </td>}
                    {showQuantityColumn && <td style={{ ...cellStyle, width: quantityWidth }} className="text-center"><input type="number" min="1" value={item.quantity} onChange={(e) => updateItem(item.id, "quantity", e.target.value)} onMouseDown={(e) => e.stopPropagation()} onClick={(e) => e.stopPropagation()} className={smallInputClass} /></td>}
                    {showHsnColumn && <td style={{ ...cellStyle, width: hsnWidth }}><input type="text" value={item.hsnSac || ""} onChange={(e) => updateItem(item.id, "hsnSac", e.target.value)} onMouseDown={(e) => e.stopPropagation()} onClick={(e) => e.stopPropagation()} placeholder="HSN/SAC" className="w-full min-w-0 border-b border-dashed border-transparent bg-transparent px-1 py-1 text-center outline-none hover:border-[#B49A72]/40 focus:border-[#B49A72]" /></td>}
                    {showRateColumn && <td style={{ ...cellStyle, width: rateWidth }} className="text-right"><input type="number" min="0" value={item.rate} onChange={(e) => updateItem(item.id, "rate", e.target.value)} onMouseDown={(e) => e.stopPropagation()} onClick={(e) => e.stopPropagation()} className={smallInputClass} /></td>}
                    {showAmountColumn && <td style={{ ...cellStyle, width: amountWidth, borderRight: "none" }} className="text-right font-semibold">{formatCurrency(Number(item.quantity || 0) * Number(item.rate || 0))}</td>}
                    <td style={{ ...cellStyle, width: 28, padding: 2, borderRight: "none" }} className="text-right"><button type="button" onMouseDown={(e) => e.stopPropagation()} onClick={(e) => { e.stopPropagation(); removeItem(item.id); }} className="rounded p-1 text-red-400 hover:bg-red-50" title="Remove item"><Trash2 size={13} /></button></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <button type="button" onMouseDown={(e) => e.stopPropagation()} onClick={(e) => { e.stopPropagation(); addItem(); }} className="mt-4 flex items-center gap-2 text-xs font-medium text-[#9A7E54] hover:text-[#171916]"><Plus size={14} />Add line item</button>
        </div>
      )}

      {kind === "totals" && (
        <div
          className={`ml-auto max-w-[310px] space-y-2 pt-4 text-[10px] ${showTotalsTopLine ? "border-t border-[#D7D7D2]" : ""
            }`}
        >
          <div className="flex justify-between">
            <span className="text-[#66685F]">Subtotal</span>
            <span>{formatCurrency(totals.subtotal)}</span>
          </div>

          <div>
            <div className="flex items-center justify-between">
              <span className="text-[#66685F]">Discount</span>
              <span>- {formatCurrency(totals.discountAmount)}</span>
            </div>

            <div className="mt-2 flex items-center justify-end gap-2">
              <select
                value={draft.discountType}
                onChange={(e) =>
                  updateDraft(
                    "discountType",
                    e.target.value as "percentage" | "fixed",
                  )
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
            <span className="text-[#66685F]">Taxable Amount</span>
            <span>{formatCurrency(totals.taxableAmount)}</span>
          </div>

          <div className="flex justify-between">
            <span className="text-[#66685F]">GST / Tax</span>
            <span>{formatCurrency(totals.taxAmount)}</span>
          </div>

          <div
            className={`mt-3 flex items-center justify-between border-t border-[#171916] pt-3 ${showGrandTotalLine ? "" : "border-t-0"
              }`}
          >
            <span className="font-semibold uppercase">Grand Total</span>
            <span className="font-serif text-xl font-semibold">
              {formatCurrency(totals.grandTotal)}
            </span>
          </div>

          <p className="pt-2 text-[9px] leading-5 text-[#66685F]">
            Amount in words: {amountInWords(Number(totals.grandTotal || 0))}
          </p>

          <div className="mt-3 flex justify-between border-t border-[#D7D7D2] pt-3">
            <span className="font-semibold">Amount Due</span>
            <span className="font-semibold">
              {formatCurrency(draft.balance)}
            </span>
          </div>
        </div>
      )}

      {kind === "payment" && (
        <div
          className={`pt-5 ${showPaymentTopLine ? "border-t border-[#D7D7D2]" : ""
            }`}
        >
          <p className="mb-3 text-[9px] font-semibold uppercase tracking-widest">
            Bank & Payment Details
          </p>

          <div className="grid grid-cols-2 gap-4 text-[10px] leading-6 text-[#55574F]">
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
        <div
          className={`my-2 ${showDividerLine ? "border-t border-[#B49A72]" : ""
            }`}
        />
      )}

      {kind === "signature" && (
        <div className="mt-10 flex justify-end">
          <div
            className={`w-48 pt-3 text-center ${showSignatureLine ? "border-t border-[#171916]" : ""
              }`}
          >
            <p className="text-xs font-semibold">Authorised Signatory</p>
            <p className="mt-1 text-[9px] text-[#77796F]">
              {company.name || "Company"}
            </p>
          </div>
        </div>
      )}

      {kind === "notes" && (
        <div className="space-y-4">
          <div>
            <p className="mb-2 text-[9px] font-semibold uppercase tracking-widest">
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
            <p className="mb-2 text-[9px] font-semibold uppercase tracking-widest">
              Terms & Conditions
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

type SelectedInvoiceProps = Record<string, any> & { kind?: string };

function SettingsPanel() {
  const { selectedId, selectedProps, actions } = useEditor(
    (state, query) => {
      const id = query.getEvent("selected").first();
      const node = id ? query.node(id).get() : null;

      return {
        selectedId: id || null,
        selectedProps: node
          ? (node.data.props as SelectedInvoiceProps)
          : null,
      };
    },
  );

  const updateProp = (key: string, value: unknown): void => {
    if (!selectedId) return;

    actions.setProp(selectedId, (props) => {
      props[key] = value;
    });
  };

  const lineOptions: Record<string, { key: string; label: string }[]> = {
    brand: [
      { key: "showBrandBottomLine", label: "Brand header bottom line" },
    ],
    details: [
      { key: "showDetailsTopLine", label: "Details top line" },
      { key: "showDetailsBottomLine", label: "Details bottom line" },
    ],
    table: [
      { key: "showTableHeaderTopLine", label: "Table header top line" },
      {
        key: "showTableHeaderBottomLine",
        label: "Table header bottom line",
      },
      { key: "showTableRowLines", label: "Horizontal item row lines" },
      { key: "showTableVerticalLines", label: "Vertical column lines" },
    ],
    totals: [
      { key: "showTotalsTopLine", label: "Totals top line" },
      { key: "showGrandTotalLine", label: "Grand total line" },
    ],
    payment: [
      { key: "showPaymentTopLine", label: "Payment section top line" },
    ],
    divider: [{ key: "showDividerLine", label: "Gold divider line" }],
    signature: [
      { key: "showSignatureLine", label: "Signature underline" },
    ],
  };

  const currentLineOptions = lineOptions[selectedProps?.kind ?? ""] || [];

  return (
    <aside className="rounded-2xl border border-[#171916]/10 bg-white p-5">
      <p className="text-[10px] uppercase tracking-[0.25em] text-[#B49A72]">
        Properties
      </p>

      <h3 className="mt-2 font-serif text-2xl text-[#171916]">Customize</h3>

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
                  className={`flex justify-center rounded-lg border p-3 ${selectedProps.align === value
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
          {selectedProps.kind === "table" && (
            <div className="space-y-5 border-t border-[#E9E7E0] pt-5">
              <p className="text-[10px] uppercase tracking-[0.2em] text-[#B49A72]">Table layout</p>
              {[
                { key: "tableRowHeight", label: "Item row height", min: 30, max: 120, fallback: 56 },
                { key: "tableCellPadding", label: "Cell spacing", min: 0, max: 24, fallback: 8 },
                { key: "tableBorderWidth", label: "Border thickness", min: 0, max: 4, fallback: 1 },
              ].map((item) => (
                <div key={item.key}>
                  <label className="mb-2 block text-xs text-[#66685F]">{item.label}: {selectedProps[item.key] ?? item.fallback}px</label>
                  <input type="range" min={item.min} max={item.max} value={selectedProps[item.key] ?? item.fallback} onChange={(e) => updateProp(item.key, Number(e.target.value))} className="w-full accent-[#B49A72]" />
                </div>
              ))}
              <div>
                <label className="mb-2 block text-xs text-[#66685F]">Border colour</label>
                <input type="color" value={selectedProps.tableBorderColor ?? "#E6E6E2"} onChange={(e) => updateProp("tableBorderColor", e.target.value)} className="h-10 w-16" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="mb-2 block text-xs text-[#66685F]">Header background</label>
                  <input type="color" value={selectedProps.tableHeaderBackgroundColor ?? "#F0F0ED"} onChange={(e) => updateProp("tableHeaderBackgroundColor", e.target.value)} className="h-10 w-full cursor-pointer" />
                </div>
                <div>
                  <label className="mb-2 block text-xs text-[#66685F]">Header text colour</label>
                  <input type="color" value={selectedProps.tableHeaderTextColor ?? "#171916"} onChange={(e) => updateProp("tableHeaderTextColor", e.target.value)} className="h-10 w-full cursor-pointer" />
                </div>
              </div>
              <div>
                <label className="mb-2 block text-xs text-[#66685F]">Header text size: {selectedProps.tableHeaderFontSize ?? 9}px</label>
                <input type="range" min="8" max="18" value={selectedProps.tableHeaderFontSize ?? 9} onChange={(e) => updateProp("tableHeaderFontSize", Number(e.target.value))} className="w-full accent-[#B49A72]" />
              </div>
              <p className="text-[10px] uppercase tracking-[0.2em] text-[#B49A72]">Column widths (px)</p>
              {[
                { key: "particularsWidth", label: "Particulars", min: 100, max: 400, fallback: 250 },
                { key: "quantityWidth", label: "Quantity", min: 35, max: 100, fallback: 48 },
                { key: "hsnWidth", label: "HSN/SAC", min: 45, max: 150, fallback: 75 },
                { key: "rateWidth", label: "Rate", min: 50, max: 150, fallback: 90 },
                { key: "amountWidth", label: "Amount", min: 60, max: 180, fallback: 105 },
              ].map((item) => (
                <div key={item.key}>
                  <label className="mb-2 block text-xs text-[#66685F]">{item.label}: {selectedProps[item.key] ?? item.fallback}px</label>
                  <input type="range" min={item.min} max={item.max} value={selectedProps[item.key] ?? item.fallback} onChange={(e) => updateProp(item.key, Number(e.target.value))} className="w-full accent-[#B49A72]" />
                </div>
              ))}
              <p className="text-[10px] uppercase tracking-[0.2em] text-[#B49A72]">Show / hide columns</p>
              {[
                { key: "showParticularsColumn", label: "Particulars" },
                { key: "showQuantityColumn", label: "Quantity" },
                { key: "showHsnColumn", label: "HSN/SAC" },
                { key: "showRateColumn", label: "Rate" },
                { key: "showAmountColumn", label: "Amount" },
              ].map((item) => (
                <label key={item.key} className="flex cursor-pointer items-center gap-3 text-sm text-[#66685F]">
                  <input type="checkbox" checked={selectedProps[item.key] !== false} onChange={(e) => updateProp(item.key, e.target.checked)} className="h-4 w-4 accent-[#B49A72]" />
                  {item.label}
                </label>
              ))}
              <p className="text-[10px] leading-5 text-[#85877D]">Hiding a column keeps its data and lets you show it again later.</p>
            </div>
          )}

          {currentLineOptions.length > 0 && (
            <div className="border-t border-[#E9E7E0] pt-5">
              <p className="text-[10px] uppercase tracking-[0.2em] text-[#B49A72]">
                Design lines
              </p>

              <p className="mt-1 text-xs leading-5 text-[#85877D]">
                Show or hide decorative lines in this section.
              </p>

              <div className="mt-4 space-y-3">
                {currentLineOptions.map(({ key, label }) => (
                  <label
                    key={key}
                    className="flex cursor-pointer items-center gap-3 text-sm text-[#66685F]"
                  >
                    <input
                      type="checkbox"
                      checked={selectedProps[key] !== false}
                      onChange={(e) =>
                        updateProp(key, e.target.checked)
                      }
                      className="h-4 w-4 accent-[#B49A72]"
                    />
                    {label}
                  </label>
                ))}
              </div>
            </div>
          )}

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

  const elements: ToolboxElement[] = [
    { kind: "brand", label: "Business header", icon: Building2 },
    {
      kind: "title",
      label: "Invoice title",
      icon: Type,
      text: "TAX INVOICE",
    },
    { kind: "company", label: "Company details", icon: Building2 },
    { kind: "details", label: "Client & invoice details", icon: UserRound },
    { kind: "table", label: "Items table", icon: Table2 },
    { kind: "totals", label: "Invoice totals", icon: FileText },
    { kind: "payment", label: "Bank details", icon: CreditCard },
    { kind: "notes", label: "Notes & terms", icon: FileText },
    { kind: "divider", label: "Divider", icon: Minus },
    { kind: "signature", label: "Signature", icon: AlignRight },
    {
      kind: "text",
      label: "Text block",
      icon: AlignLeft,
      text: "Add your text here.",
    },
  ];

  return (
    <div className="toolbox space-y-5 pr-1">
      <style>{`
        @media (min-width: 1280px) {
          .toolbox:has(> [data-el-panel]) { align-self: stretch; }
          .toolbox:has(> [data-el-panel]) > .element-list { display: none; }
          .toolbox > [data-el-panel] { height: 100%; margin-top: 0; }
        }
      `}</style>
            <aside className="element-list rounded-2xl bg-[#171916] p-5 text-[#F7F6F2]">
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
                ref={(ref: HTMLDivElement | null) => {
                  if (ref) {
                    connectors.create(
                      ref,
                      <InvoiceBlock
                        kind={item.kind}
                        text={item.text || ""}
                      />,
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

      <ElementPanel fallback={<SettingsPanel />} />
    </div>
  );
}

/* ========================================
   EDITOR TOOLBAR
======================================== */

function EditorToolbar({
  onSave,
  onSaveDraft,
  saving,
  isEditing,
}: EditorToolbarProps) {
  const { actions, query } = useEditor();

  const saveTemplate = (): void => {
    try {
      localStorage.setItem(TEMPLATE_KEY, query.serialize());
      toast.success("Design template saved");
    } catch (error) {
      console.error(error);
      toast.error("Could not save design template.");
    }
  };

  const handleSaveInvoice = (): void => {
    onSave(query.serialize());
  };

  const handleSaveDraft = (): void => {
    onSaveDraft(query.serialize());
  };

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#171916]/10 bg-white p-4">
      <div>
        <p className="text-[10px] uppercase tracking-[0.25em] text-[#B49A72]">
          INVORA / WORKSPACE
        </p>

        <h2 className="mt-1 font-serif text-xl text-[#171916]">
          {isEditing ? "Edit invoice" : "Invoice designer"}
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
          onClick={handleSaveDraft}
          disabled={saving}
          className="rounded-lg border border-[#B49A72] px-4 py-2.5 text-sm text-[#171916] hover:bg-[#B49A72]/10 disabled:opacity-50"
        >
          {saving ? "Saving..." : "Save as Draft"}
        </button>

        <button
          type="button"
          onClick={handleSaveInvoice}
          disabled={saving}
          className="flex items-center gap-2 rounded-lg bg-[#171916] px-4 py-2.5 text-sm text-white hover:bg-[#34362F] disabled:opacity-50"
        >
          <Save size={15} />

          {saving
            ? "Saving..."
            : isEditing
              ? "Update invoice"
              : "Create invoice"}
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
  createInvoice,
  updateInvoice,
  invoiceToEdit,
  navigate,
}: InvoiceDesignerContentProps) {
  const [saving, setSaving] = useState<boolean>(false);
  const queryClient = useQueryClient();

  const [savedDesign] = useState<string | null>(() => {
    try {
      return (
        (invoiceToEdit?.design?.version === 5 ? invoiceToEdit.design.layout : null) ||
        localStorage.getItem(TEMPLATE_KEY) ||
        null
      );
    } catch {
      return (invoiceToEdit?.design?.version === 5 ? invoiceToEdit.design.layout : null) || null;
    }
  });

  const [draft, setDraft] = useState<InvoiceDraftState>(() => ({
    company: {
      ...(invoiceToEdit?.company || company || {}),
    },

    selectedClientId: String(
      invoiceToEdit?.clientId ??
      invoiceToEdit?.selectedClient?.id ??
      invoiceToEdit?.client?.id ??
      invoiceToEdit?.client?._id ??
      "",
    ),

    invoiceNumber: String(invoiceToEdit?.id || ""),

    invoiceDate:
      invoiceToEdit?.invoiceDate || invoiceToEdit?.date || getLocalDate(),

    dueDate: invoiceToEdit?.dueDate || "",

    paymentTerms:
      invoiceToEdit?.paymentTerms ||
      company?.paymentTerms ||
      "Due within 7 days",

    discountType:
      invoiceToEdit?.discountType === "fixed" ? "fixed" : "percentage",

    discount: invoiceToEdit?.discount ?? 0,

    notes: invoiceToEdit?.notes || "",

    terms:
      invoiceToEdit?.terms || "Please make the payment by the due date.",

    items:
      invoiceToEdit?.items?.length > 0
        ? (invoiceToEdit?.items ?? []).map(
          (item: Record<string, any>, index: number) => ({
            ...item,
            hsnSac: item.hsnSac || item.hsn_sac || "",
            id: item.id ?? Date.now() + index,
          }),
        )
        : defaultItems.map((item) => ({ ...item })),
  }));

  const selectedClient =
    clients.find(
      (client) =>
        String(getClientId(client)) === String(draft.selectedClientId),
    ) ||
    invoiceToEdit?.selectedClient ||
    invoiceToEdit?.client ||
    null;

  const subtotal = draft.items.reduce(
    (sum: number, item: InvoiceItem) =>
      sum + Number(item.quantity || 0) * Number(item.rate || 0),
    0,
  );

  const discountAmount =
    draft.discountType === "percentage"
      ? (subtotal * Number(draft.discount || 0)) / 100
      : Number(draft.discount || 0);

  const taxableAmount = Math.max(0, subtotal - discountAmount);

  const taxAmount = draft.items.reduce(
    (sum: number, item: InvoiceItem) => {
      const itemSubtotal =
        Number(item.quantity || 0) * Number(item.rate || 0);

      const share = subtotal > 0 ? itemSubtotal / subtotal : 0;

      const discountedItem = itemSubtotal - discountAmount * share;

      return (
        sum + (Math.max(0, discountedItem) * Number(item.taxRate || 0)) / 100
      );
    },
    0,
  );

  const totals: InvoiceTotals = {
    subtotal,
    discountAmount,
    taxableAmount,
    taxAmount,
    grandTotal: taxableAmount + taxAmount,
  };

  const updateItem = (
    id: string | number,
    key: keyof InvoiceItem,
    value: string,
  ): void => {
    setDraft((prev) => ({
      ...prev,
      items: prev.items.map((item) =>
        item.id === id ? { ...item, [key]: value } : item,
      ),
    }));
  };

  const addItem = (): void => {
    setDraft((prev) => ({
      ...prev,
      items: [
        ...prev.items,
        {
          id: Date.now(),
          description: "",
          hsnSac: "",
          quantity: 1,
          rate: 0,
          taxRate: 18,
        },
      ],
    }));
  };

  const removeItem = (id: string | number): void => {
    setDraft((prev) => ({
      ...prev,
      items: prev.items.filter((item) => item.id !== id),
    }));
  };

  /* ========================================
     SAVE INVOICE TO DJANGO API
  ======================================== */

  const saveInvoice = async (
    serializedLayout: string,
    saveAsDraft = false,
  ): Promise<void> => {
    if (saving) return;

    if (!draft.invoiceDate) {
      toast.error("Enter the invoice date.");
      return;
    }

    if (!draft.dueDate) {
      toast.error("Enter the due date.");
      return;
    }

    if (draft.dueDate < draft.invoiceDate) {
      toast.error("Due date cannot be before invoice date.");
      return;
    }

    if (!saveAsDraft) {
      if (!selectedClient) {
        toast.error("Select a client directly on the invoice.");
        return;
      }

      const selectedClientId = Number(getClientId(selectedClient));

      if (!Number.isInteger(selectedClientId) || selectedClientId <= 0) {
        toast.error("The selected client is invalid. Please select again.");
        return;
      }

      if (
        !draft.items.length ||
        draft.items.some((item) => !String(item.description || "").trim())
      ) {
        toast.error("Please complete every item description.");
        return;
      }

      if (
        draft.items.some(
          (item) =>
            !Number.isFinite(Number(item.quantity)) ||
            Number(item.quantity) <= 0 ||
            !Number.isFinite(Number(item.rate)) ||
            Number(item.rate) < 0 ||
            !Number.isFinite(Number(item.taxRate)) ||
            Number(item.taxRate) < 0,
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
    }

    setSaving(true);

    try {
      const selectedClientId = selectedClient
        ? Number(getClientId(selectedClient))
        : null;

      const existingPaid = invoiceToEdit
        ? Number(invoiceToEdit.amountPaid ?? invoiceToEdit.paidAmount ?? 0)
        : 0;

      const existingPayments: InvoicePayment[] = Array.isArray(
        invoiceToEdit?.payments,
      )
        ? invoiceToEdit.payments
        : [];

      const balance = Math.max(0, totals.grandTotal - existingPaid);

      let status = "Draft";

      if (!saveAsDraft) {
        if (invoiceToEdit?.status === "Cancelled") {
          status = "Cancelled";
        } else if (totals.grandTotal > 0 && balance <= 0) {
          status = "Paid";
        } else if (existingPaid > 0) {
          status = "Partially Paid";
        } else if (draft.dueDate < getLocalDate()) {
          status = "Overdue";
        } else {
          status = "Pending";
        }
      }

      const currentLayout = serializedLayout || savedDesign;

      const invoiceData: Record<string, any> = {
        invoiceType: invoiceToEdit?.invoiceType || "Standard",

        clientId: selectedClientId,
        selectedClient: selectedClient ? { ...selectedClient } : {},

        company: { ...draft.company },

        invoiceDate: draft.invoiceDate,
        dueDate: draft.dueDate,
        paymentTerms: draft.paymentTerms,

        items: draft.items.map((item) => ({
          ...item,
          hsnSac: item.hsnSac || "",
          quantity: Number(item.quantity || 0),
          rate: Number(item.rate || 0),
          taxRate: Number(item.taxRate || 0),
        })),

        subtotal: totals.subtotal,
        discountType: draft.discountType,
        discount: Number(draft.discount || 0),
        discountAmount: totals.discountAmount,
        taxableAmount: totals.taxableAmount,
        taxAmount: totals.taxAmount,

        total: totals.grandTotal,
        grandTotal: totals.grandTotal,

        amountPaid: existingPaid,
        balance,
        payments: existingPayments,

        status,

        notes: draft.notes,
        terms: draft.terms,

        design: {
          ...(invoiceToEdit?.design || {}),
          version: 5,
          layout: currentLayout,
        },
      };

      let savedInvoice;

      if (invoiceToEdit) {
        if (!invoiceToEdit.backendId) {
          throw new Error(
            "This invoice is missing its database ID. Please refresh and try again.",
          );
        }

        savedInvoice = await updateInvoice(
          Number(invoiceToEdit.backendId),
          invoiceData,
        );
      } else {
        savedInvoice = await createInvoice(invoiceData);

        if (!savedInvoice?.id || !savedInvoice?.backendId) {
          throw new Error(
            "Invoice was saved, but the server did not return its invoice details.",
          );
        }
      }

      toast.success(
        saveAsDraft
          ? "Draft saved successfully!"
          : invoiceToEdit?.status === "Draft"
            ? "Draft finalized successfully!"
            : invoiceToEdit
              ? "Invoice updated successfully!"
              : "Invoice created successfully!",
      );
      await queryClient.invalidateQueries();
      navigate(`/invoices/${savedInvoice.id}`);
    } catch (error: any) {
      console.error("Invoice save error:", error);

      const serverErrors = error?.response?.data;

      const firstFieldError =
        serverErrors &&
        typeof serverErrors === "object" &&
        Object.values(serverErrors).find(
          (value) => Array.isArray(value) && value.length > 0,
        );

      const errorMessage =
        serverErrors?.detail ||
        serverErrors?.message ||
        (Array.isArray(firstFieldError) ? firstFieldError[0] : null) ||
        error?.message ||
        "Could not save invoice.";

      toast.error(String(errorMessage));
    } finally {
      setSaving(false);
    }
  };

  const payments: InvoicePayment[] = Array.isArray(invoiceToEdit?.payments)
    ? invoiceToEdit.payments
    : [];

  const calculatedPaid = Number(
    invoiceToEdit?.amountPaid ??
    invoiceToEdit?.paidAmount ??
    payments.reduce(
      (sum: number, payment: InvoicePayment) =>
        sum + Number(payment.amount || 0),
      0,
    ),
  );

  const contextValue: DraftContextType = {
    draft: {
      ...draft,
      selectedClient,
      invoiceNumber: getInvoiceNumber(invoiceToEdit),
      totals,
      payments,
      amountPaid: calculatedPaid,
      balance: Math.max(0, totals.grandTotal - calculatedPaid),
    },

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
            {invoiceToEdit ? `Editing ${invoiceToEdit.id}` : "New invoice"}
          </span>
        </div>

        <Editor resolver={{ InvoicePage, InvoiceBlock }}>
          <EditorToolbar
            onSave={(layout) => saveInvoice(layout, false)}
            onSaveDraft={(layout) => saveInvoice(layout, true)}
            saving={saving}
            isEditing={Boolean(invoiceToEdit)}
          />
          <DesignAutosave
            backendId={Number(invoiceToEdit?.backendId)}
            design={invoiceToEdit?.design}
            content={invoiceToEdit?.status === "Draft"
              ? { draft, selectedClient, totals, paid: calculatedPaid }
              : undefined}
          />

          <div className="mt-5 grid grid-cols-1 items-start gap-5 xl:grid-cols-[260px_minmax(0,1fr)]">
            <Toolbox />

            <div className="min-w-0">
              <ResponsiveInvoicePreview>
                <Frame data={savedDesign || undefined}>
                  <Element id="invoice-page" is={InvoicePage} canvas>
                    <InvoiceBlock kind="brand" padding={0} />
                    <InvoiceBlock kind="details" padding={0} />
                    <InvoiceBlock kind="table" padding={0} />
                    <InvoiceBlock kind="totals" padding={0} />
                    <InvoiceBlock kind="payment" padding={0} />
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
   READ-ONLY INVOICE PREVIEW EXPORT
======================================== */

export function InvoicePreviewLayout({
  invoice,
}: InvoicePreviewLayoutProps) {
  const savedLayout =
    invoice?.design?.version === 5 ? invoice.design.layout : null;

  const items: InvoiceItem[] = Array.isArray(invoice?.items)
    ? invoice.items.map((item: any, index: number) => ({
      id: Number(item.id ?? index + 1),
      description: String(item.description ?? ""),
      quantity: Number(item.quantity ?? 1),
      rate: Number(item.rate ?? 0),
      taxRate: Number(item.taxRate ?? item.tax_rate ?? 0),
      hsnSac: String(item.hsnSac ?? item.hsn_sac ?? ""),
    }))
    : defaultItems;

  const company = invoice?.company || {};
  const client = invoice?.selectedClient || invoice?.client || {};

  const subtotal =
    Number(invoice?.subtotal) ||
    items.reduce(
      (sum, item) =>
        sum + Number(item.quantity || 0) * Number(item.rate || 0),
      0,
    );

  const discountAmount = Number(invoice?.discountAmount) || 0;
  const taxAmount = Number(invoice?.taxAmount) || 0;

  const taxableAmount =
    Number(invoice?.taxableAmount) ||
    Math.max(0, subtotal - discountAmount);

  const grandTotal =
    Number(invoice?.grandTotal) ||
    Number(invoice?.total) ||
    taxableAmount + taxAmount;

  const payments: InvoicePayment[] = Array.isArray(invoice?.payments)
    ? invoice.payments
    : [];

  const paymentsTotal = payments.reduce(
    (sum, payment) => sum + Number(payment.amount || 0),
    0,
  );

  const amountPaid = Number(
    invoice?.amountPaid ?? invoice?.paidAmount ?? paymentsTotal,
  );

  const balance = Math.max(0, grandTotal - amountPaid);

  const draft: InvoiceDraft = {
    readOnly: true,

    company,
    selectedClient: client,
    selectedClientId: String(invoice?.clientId || client.id || ""),

    invoiceNumber: getInvoiceNumber(invoice),
    invoiceDate: invoice?.invoiceDate || "",
    dueDate: invoice?.dueDate || "",
    paymentTerms: invoice?.paymentTerms || "",

    discountType:
      invoice?.discountType === "fixed" ? "fixed" : "percentage",
    discount: invoice?.discount ?? 0,

    items,
    notes: invoice?.notes || "",
    terms: invoice?.terms || "",

    payments,
    amountPaid,
    balance,

    totals: {
      subtotal,
      discountAmount,
      taxableAmount,
      taxAmount,
      grandTotal,
    },
  };

  const defaultLayout = (
    <Element id="invoice-page" is={InvoicePage} canvas>
      <InvoiceBlock kind="brand" padding={0} />
      <InvoiceBlock kind="details" padding={0} />
      <InvoiceBlock kind="table" padding={0} />
      <InvoiceBlock kind="totals" padding={0} />
      <InvoiceBlock kind="payment" padding={0} />
    </Element>
  );

  return (
    <DraftContext.Provider
      value={{
        readOnly: true,
        draft,
        clients: [],
        setDraft: () => { },
        updateItem: () => { },
        addItem: () => { },
        removeItem: () => { },
      }}
    >
      <Editor enabled={false} resolver={{ InvoicePage, InvoiceBlock }}>
        <ResponsiveInvoicePreview readOnly>
          {savedLayout ? (
            <Frame data={savedLayout} />
          ) : (
            <Frame>{defaultLayout}</Frame>
          )}
        </ResponsiveInvoicePreview>
      </Editor>
    </DraftContext.Provider>
  );
}

/* ========================================
   PAGE EXPORT — DJANGO API
======================================== */

export default function InvoiceDesigner() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const {
    data: businessSettings,
    isLoading: businessSettingsLoading,
    isError: businessSettingsError,
  } = useBusinessSettings();

  const company = {
    name: businessSettings?.name || "",
    email: businessSettings?.email || "",
    phone: businessSettings?.phone || "",
    address: businessSettings?.address || "",
    website: businessSettings?.website || "",
    taxNumber: businessSettings?.taxNumber || "",
    logo: businessSettings?.logo || "",
    bankName: businessSettings?.bankName || "",
    accountName: businessSettings?.accountName || "",
    accountNumber: businessSettings?.accountNumber || "",
    ifscCode: businessSettings?.ifscCode || "",
    upiId: businessSettings?.upiId || "",
    paymentTerms: businessSettings?.paymentTerms || "",
    footer: businessSettings?.footer || "",
  };

  const {
    data: clients = [],
    isLoading: clientsLoading,
    isError: clientsError,
  } = useClients();

  const {
    data: invoices = [],
    isLoading: invoicesLoading,
    isError: invoicesError,
  } = useInvoices();

  const createInvoiceMutation = useCreateInvoice();
  const updateInvoiceMutation = useUpdateInvoice();

  const editId = searchParams.get("edit");

  const listed = editId
    ? invoices.find((invoice: Record<string, any>) => String(invoice.id) === String(editId))
    : undefined;
  const detail = useInvoice(listed?.backendId ?? 0);
  const invoiceToEdit = detail.data ?? null;

  const isLoading =
    clientsLoading || invoicesLoading || businessSettingsLoading ||
    (detail.isFetching && !detail.data);

  const hasError =
    clientsError || invoicesError || businessSettingsError || detail.isError;

  return (
    <DashboardLayout>
      {isLoading ? (
        <div className="flex min-h-[60vh] flex-col items-center justify-center">
          <div className="h-9 w-9 animate-spin rounded-full border-2 border-[#B49A72]/20 border-t-[#B49A72]" />

          <p className="mt-4 text-sm text-[#85877D]">
            Loading invoice designer...
          </p>
        </div>
      ) : hasError ? (
        <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
          <FileText size={40} className="mb-4 text-red-400" />

          <h2 className="font-serif text-2xl text-[#171916]">
            Could not load invoice data
          </h2>

          <p className="mt-2 max-w-md text-sm text-[#85877D]">
            Please check your connection and make sure you are logged in.
            Then refresh the page and try again.
          </p>

          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-6 rounded-xl bg-[#171916] px-5 py-3 text-sm text-white hover:bg-[#30342D]"
          >
            Try again
          </button>
        </div>
      ) : editId && !invoiceToEdit ? (
        <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
          <FileText size={40} className="mb-4 text-[#B49A72]" />

          <h2 className="font-serif text-2xl text-[#171916]">
            Invoice not found
          </h2>

          <p className="mt-2 text-sm text-[#85877D]">
            This invoice may have been deleted or is no longer available.
          </p>

          <button
            type="button"
            onClick={() => navigate("/invoices")}
            className="mt-6 rounded-xl bg-[#171916] px-5 py-3 text-sm text-white hover:bg-[#30342D]"
          >
            Back to invoices
          </button>
        </div>
      ) : !editId ? (
        <DraftStarter company={company} />
      ) : (
        <InvoiceDesignerContent
          key={editId || "new-invoice"}
          clients={clients}
          company={company}
          createInvoice={(data) =>
            createInvoiceMutation.mutateAsync(data)
          }
          updateInvoice={(backendId, data) =>
            updateInvoiceMutation.mutateAsync({
              backendId,
              data,
            })
          }
          invoiceToEdit={invoiceToEdit}
          navigate={navigate}
        />
      )}
    </DashboardLayout>
  );
}
