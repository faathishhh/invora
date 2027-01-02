import type { CSSProperties, ReactNode } from "react";
import { useNode, useEditor } from "@craftjs/core";
import { El, ElContext, SECTION_CSS } from "./ElementSelect";

export const REF_KINDS = ["brand", "details", "table", "totals", "payment", "notes", "signature"];

export const getInvoiceNumber = (inv: any): string =>
  String(
    inv?.invoiceNumber ||
    inv?.invoice_number ||
    (String(inv?.id ?? "") !== String(inv?.backendId ?? "") ? inv?.id : "") ||
    "",
  );

const num = (v: unknown, d = 0) =>
  new Intl.NumberFormat("en-IN", {
    minimumFractionDigits: d,
    maximumFractionDigits: 2,
  }).format(Number(v) || 0);

const ONES = "Zero One Two Three Four Five Six Seven Eight Nine Ten Eleven Twelve Thirteen Fourteen Fifteen Sixteen Seventeen Eighteen Nineteen".split(" ");
const TENS = "x x Twenty Thirty Forty Fifty Sixty Seventy Eighty Ninety".split(" ");

const words = (n: number): string => {
  if (n < 20) return ONES[n];
  if (n < 100) return TENS[Math.floor(n / 10)] + (n % 10 ? `-${ONES[n % 10]}` : "");
  for (const [size, name] of [[1e7, "Crore"], [1e5, "Lakh"], [1e3, "Thousand"], [100, "Hundred"]] as const) {
    if (n >= size) {
      const rest = n % size;
      const joiner = rest ? (rest < 100 ? " and " : " ") : "";
      return `${words(Math.floor(n / size))} ${name}${joiner}${rest ? words(rest) : ""}`;
    }
  }
  return "";
};

const inWords = (value: number) => {
  const total = Math.round((Number(value) || 0) * 100);
  const paise = total % 100;
  return `INR ${words(Math.floor(total / 100))} Rupees${paise ? ` and ${words(paise)} Paise` : ""} Only.`;
};

const date = (v: string) => (v ? v.slice(0, 10).split("-").reverse().join("-") : "—");

export type RefEdit = {
  company: (key: string, value: string) => void;
  draft: (key: any, value: any) => void;
  item: (id: any, key: any, value: string) => void;
  add: () => void;
  remove: (id: any) => void;
  logo: (file: File) => void;
  clients: { id: string; name: string }[];
  search: string;
  setSearch: (v: string) => void;
};

type Props = { kind: string; draft: any; edit?: RefEdit; lines?: Record<string, boolean> };

const HEAD = "#dcdedf";
const RULE = "1.5px solid #77787a";

/* Plain text in preview/PDF, an input in the editor */
const field = (
  value: any,
  onChange: ((v: string) => void) | undefined,
  placeholder: string,
  style: CSSProperties = {},
  type = "text",
): ReactNode =>
  onChange ? (
    <input
      type={type}
      value={value ?? ""}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value)}
      onMouseDown={(e) => e.stopPropagation()}
      onKeyDown={(e) => e.stopPropagation()}
      style={{ width: "100%", background: "transparent", outline: "none", font: "inherit", textAlign: "inherit", ...style }}
    />
  ) : (
    <span style={style}>{value}</span>
  );

/* A line that can be selected, moved, resized, coloured, thickened or hidden */
const Rule = ({ k, at, v, color = "#77787a" }: { k: string; at: CSSProperties; v?: boolean; color?: string }) => (
  <div style={{ position: "absolute", zIndex: 5, ...(v ? { width: 8 } : { height: 13 }), ...at, ...(!v && at.top !== undefined ? { top: Number(at.top) - 5 } : {}) }}>
    <El k={k} style={{ display: "block", color, ...(v ? { width: 8, height: "100%" } : { width: "100%", height: 13 }) }}>
      <span style={v
        ? { display: "block", height: "100%", marginLeft: 4, borderLeft: "var(--line, 1.5px) solid currentColor" }
        : { display: "block", marginTop: 5, borderTop: "var(--line, 1.5px) solid currentColor" }} />
    </El>
  </div>
);

/* Continuous vertical column lines */
const ColumnLines = ({ cols }: { cols: number[] }) => (
  <>
    {[794 - cols[0] - cols[1] - cols[2], 794 - cols[1] - cols[2], 794 - cols[2]].map((left, n) => (
      <Rule key={n} k={`vline${n}`} v at={{ top: 0, bottom: 0, left: left - 4 }} />
    ))}
  </>
);

export function ReferenceSection(props: Props) {
  const { id, els } = useNode((node) => ({ els: (node.data.props.els || {}) as Record<string, any> }));
  return (
    <ElContext.Provider value={{ nodeId: id, els, editing: Boolean(props.edit) }}>
      <div className="ref-section">
        <style>{SECTION_CSS}</style>
        <El k="section" style={{ display: "block" }}><Body {...props} /></El>
      </div>
    </ElContext.Provider>
  );
}

function Body({ kind, draft, edit, lines = {} }: Props) {
  const { labels, actions } = useNode((node) => ({
    labels: (node.data.props.labels || {}) as Record<string, string>,
  }));
  /* Click-to-edit text, saved with the Craft.js layout */
  const L = (key: string, fallback: string) => (
    <El k={key}><span
      key={`${key}:${labels[key] ?? fallback}`}
      contentEditable={Boolean(edit)}
      suppressContentEditableWarning
      onMouseDown={(e) => e.stopPropagation()}
      onKeyDown={(e) => e.stopPropagation()}
      onBlur={(e) => {
        const text = e.currentTarget.innerText;
        if (edit && text !== (labels[key] ?? fallback))
          actions.setProp((props: any) => { props.labels = { ...props.labels, [key]: text }; });
      }}
      style={{ whiteSpace: "pre-line", outline: "none", minWidth: 8, display: "inline-block" }}
    >
      {labels[key] ?? fallback}
    </span></El>
  );
  const { cols } = useEditor((state) => ({
    cols: (Object.values(state.nodes).find((n: any) => n.data.props.kind === "table") as any)?.data.props.cols || [50, 82, 190],
  }));
  const COLS = `1fr ${cols.map((w: number) => `${w}px`).join(" ")}`;
  const co = draft.company || {};
  const cl = draft.selectedClient || {};
  const t = draft.totals;
  const on = (key: string) => lines[key] !== false;
  const co_ = (key: string, placeholder: string) => (
    <El k={`company.${key}`}>{field(co[key], edit && ((v) => edit.company(key, v)), placeholder)}</El>
  );
  const base: CSSProperties = { fontFamily: "'Source Sans 3', 'Myriad Pro', sans-serif", color: "inherit", lineHeight: 1.3, textAlign: "left" };
  const head: CSSProperties = { fontFamily: "Montserrat, sans-serif" };

  if (kind === "brand")
    return (
      <div style={{ ...base, ...head, position: "relative", minHeight: 216, paddingTop: 68, paddingLeft: 86 }}>
        <div style={{ minHeight: 52, width: 420, display: "flex", alignItems: "center", fontSize: 24, fontWeight: 700 }}>
          <El k={"logo"}>{co.logo ? <img src={co.logo} alt="Company logo" style={{ height: "var(--logo-h, auto)", maxHeight: "var(--logo-h, 52px)", maxWidth: 420 }} /> : co_("name", "Business name")}</El>
        </div>
        {edit && (
          <label style={{ position: "absolute", top: 40, left: 86, fontSize: 11, cursor: "pointer" }}>
            {co.logo ? "Change logo" : "Upload logo"}
            <input type="file" hidden accept="image/png,image/jpeg,image/webp"
              onChange={(e) => { const f = e.target.files?.[0]; if (f) edit.logo(f); e.target.value = ""; }} />
            {co.logo && <button type="button" style={{ marginLeft: 12 }} onClick={(e) => { e.preventDefault(); edit.company("logo", ""); }}>Remove</button>}
          </label>
        )}
        <div style={{ width: 340, marginTop: 4, fontSize: 13.3, textTransform: "uppercase" }}>
          <El k={"company.address"}>{edit ? (
            <textarea rows={3} value={co.address || ""} placeholder="Business address"
              onChange={(e) => edit.company("address", e.target.value)}
              onMouseDown={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}
              style={{ width: "100%", resize: "none", background: "transparent", outline: "none" }} />
          ) : (
            <div style={{ whiteSpace: "pre-line" }}>{co.address}</div>
          )}</El>
          <div style={{ display: "flex", gap: 6 }}><span style={{ whiteSpace: "nowrap" }}>{L("gstLabel", "GSTIN/UIN:")}</span>{co_("taxNumber", "GSTIN")}</div>
        </div>
        <div style={{ position: "absolute", zIndex: 10, left: 483, top: 154, width: 270 }}>
        <El k="invoice.group" style={{ display: "block" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 30, fontSize: 13.5, ...base, lineHeight: "22px" }}>
          <El k="invoice.numberRow" style={{ display: "block" }}><div style={{ display: "grid", gridTemplateColumns: "119px 42px 1fr", alignItems: "center" }}>
          <span>{L("numLabel", "Invoice Number")}</span><span>{L("numColon", ":")}</span>
          <El k={"invoice.number"}><b style={{ ...head, fontSize: draft.invoiceNumber ? 19 : 11 }}>{draft.invoiceNumber || "Generated when saved"}</b></El>
          </div></El>
          <El k="invoice.dateRow" style={{ display: "block" }}><div style={{ display: "grid", gridTemplateColumns: "119px 42px 1fr", alignItems: "center" }}>
          <span>{L("dateLabel", "Invoice Date")}</span><span>{L("dateColon", ":")}</span>
          <El k={"invoice.date"}><span style={{ fontSize: 15 }}>
            {edit ? field(draft.invoiceDate, (v) => edit.draft("invoiceDate", v), "", {}, "date") : date(draft.invoiceDate)}
          </span></El>
          </div></El>
        </div>
        </El>
        </div>
        {on("showBrandBottomLine") && <Rule k="brand.line" at={{ left: 0, bottom: -1, width: 364 }} />}
      </div>
    );

  if (kind === "details")
    return (
      <div style={{ ...base, ...head, minHeight: 147, padding: "8px 0 4px 86px", fontSize: 13.3 }}>
        <div style={{ marginBottom: 8 }}>{L("billTo", "BILL TO")}</div>
        {edit && (
          <div style={{ width: 400, marginBottom: 6, fontSize: 11 }}>
            {field(edit.search, edit.setSearch, "Search clients...")}
            <select value={draft.selectedClientId || ""} style={{ width: "100%" }}
              onMouseDown={(e) => e.stopPropagation()}
              onChange={(e) => { edit.draft("selectedClientId", e.target.value); edit.setSearch(""); }}>
              <option value="">Select a client</option>
              {edit.clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <div style={{ display: "flex", gap: 8, marginTop: 4 }}>
              Due {field(draft.dueDate, (v) => edit.draft("dueDate", v), "", {}, "date")}
              {field(draft.paymentTerms, (v) => edit.draft("paymentTerms", v), "Payment terms")}
            </div>
          </div>
        )}
        <div style={{ fontWeight: 700, textTransform: "uppercase", letterSpacing: 0.3 }}>
          {L(`name:${cl.id}`, cl.name || cl.companyName || cl.company || cl.businessName || cl.contactName || "")}
        </div>
        <div style={{ whiteSpace: "pre-line", textTransform: "uppercase", width: 340 }}>{L(`address:${cl.id}`, cl.address || cl.billingAddress || "")}</div>
        {(cl.taxNumber || cl.gstin) && <div>{L("gstLabel", "GSTIN/UIN:")}&nbsp; {L(`gst:${cl.id}`, cl.taxNumber || cl.gstin)}</div>}
      </div>
    );

  if (kind === "table")
    return (
      <div style={{ ...base, fontSize: 14.5 }}>
        <div style={{ display: "grid", gridTemplateColumns: COLS, height: 44, lineHeight: "48px", position: "relative" }}>
          <div style={{ position: "absolute", inset: 0 }}>
            <El k="table.headerBg" style={{ display: "block", width: "100%", height: "100%", backgroundColor: HEAD }}><span /></El>
          </div>
          <span style={{ paddingLeft: 108, position: "relative", pointerEvents: "none" }}><span style={{ pointerEvents: "auto" }}>{L("particulars", "Particulars")}</span></span>
          {["Nos", "HSN/SAC", "Amount"].map((h, n) => (
            <span key={h} style={{ position: "relative", pointerEvents: "none", ...(h === "Amount" ? { paddingLeft: 41 } : { textAlign: "center" }) }}>
              <span style={{ pointerEvents: "auto" }}><Rule k={`header.vline${n}`} v color="#ffffff" at={{ top: 0, bottom: 0, left: -4 }} />{L(h, h)}</span>
            </span>
          ))}
        </div>
        <div style={{ position: "relative", minHeight: 310, paddingTop: 40 }}>
          <ColumnLines cols={cols} />
          {draft.items.map((i: any, n: number) => (
            <div key={i.id} style={{ position: "relative", display: "grid", gridTemplateColumns: COLS, minHeight: 30, textAlign: "center" }}>
              <div style={{ paddingLeft: 113, textAlign: "left" }}>
                <El k={`row${n}.description`}>{field(i.description, edit && ((v) => edit.item(i.id, "description", v)), "Item description")}</El>
                {edit && (
                  <div style={{ display: "flex", gap: 4, fontSize: 11, color: "#777" }}>
                    Rate {field(i.rate, (v) => edit.item(i.id, "rate", v), "0", { width: 70 }, "number")}
                    GST% {field(i.taxRate, (v) => edit.item(i.id, "taxRate", v), "0", { width: 40 }, "number")}
                    <button type="button" onClick={() => edit.remove(i.id)}>Remove</button>
                  </div>
                )}
              </div>
              <El k={`row${n}.qty`}><span>{field(i.quantity, edit && ((v) => edit.item(i.id, "quantity", v)), "1", {}, edit ? "number" : "text")}</span></El>
              <El k={`row${n}.hsn`}><span>{field(i.hsnSac, edit && ((v) => edit.item(i.id, "hsnSac", v)), "HSN")}</span></El>
              <span style={{ textAlign: "right", paddingRight: 91 }}>
                <El k={`row${n}.amount`}>{edit ? (
                  <input
                    key={`${i.id}:${i.quantity}:${i.rate}`}
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="Amount"
                    defaultValue={Math.round(Number(i.quantity) * Number(i.rate) * 100) / 100 || ""}
                    onMouseDown={(e) => e.stopPropagation()}
                    onKeyDown={(e) => { e.stopPropagation(); if (e.key === "Enter") e.currentTarget.blur(); }}
                    onBlur={(e) => {
                      const qty = Number(i.quantity);
                      const amount = Number(e.target.value);
                      const old = Math.round(qty * Number(i.rate) * 100) / 100;
                      if (qty > 0 && amount >= 0 && amount !== old)
                        edit.item(i.id, "rate", String(Math.round((amount / qty) * 100) / 100));
                    }}
                    style={{ width: "100%", textAlign: "right", background: "transparent", borderBottom: "1px dashed #B49A72", outline: "none", font: "inherit" }}
                  />
                ) : (
                  num(Number(i.quantity) * Number(i.rate))
                )}</El>
              </span>
            </div>
          ))}
          {edit && <button type="button" onClick={edit.add} style={{ position: "relative", marginLeft: 113, fontSize: 12 }}>+ Add line item</button>}
        </div>
      </div>
    );

  if (kind === "totals") {
    const rates = Array.from(new Set(draft.items.map((i: any) => Number(i.taxRate || 0))));
    const half = rates.length === 1 ? ` ${Number(rates[0]) / 2}%` : "";
    const row = (label: ReactNode, value: string, k: string) => (
      <div style={{ position: "relative", display: "grid", gridTemplateColumns: COLS, lineHeight: "19px" }}>
        <span style={{ textAlign: "right", paddingRight: 12 }}>{label}</span><span /><span />
        <span style={{ textAlign: "right", paddingRight: 76 }}><El k={k}>{value}</El></span>
      </div>
    );
    return (
      <div style={{ ...base, fontSize: 14.5 }}>
        <div style={{ position: "relative", minHeight: 92, display: "flex", flexDirection: "column", justifyContent: "flex-end", paddingBottom: 44 }}>
          <ColumnLines cols={cols} />
          {edit && (
            <div style={{ position: "relative", paddingLeft: 113, fontSize: 11 }}>
              Discount{" "}
              <select value={draft.discountType} onChange={(e) => edit.draft("discountType", e.target.value)}>
                <option value="percentage">%</option>
                <option value="fixed">₹</option>
              </select>
              {field(draft.discount, (v) => edit.draft("discount", v), "0", { width: 70 }, "number")}
            </div>
          )}
          {t.discountAmount > 0 && <>{row(L("subtotal", "Subtotal"), num(t.subtotal, 2), "subtotal.value")}{row(L("discount", "Discount"), `- ${num(t.discountAmount, 2)}`, "discount.value")}</>}
          {row(L("cgst", `CGST${half}`), num(t.taxAmount / 2, 2), "cgst.value")}
          {row(L("sgst", `SGST${half}`), num(t.taxAmount / 2, 2), "sgst.value")}
        </div>
        <div style={{ position: "relative", display: "grid", gridTemplateColumns: "472px 132px 190px", height: 39, lineHeight: "34px" }}>
          {on("showTotalsTopLine") && <Rule k="total.topLine" at={{ left: 0, top: 0, width: 794 }} />}
          {on("showGrandTotalLine") && <Rule k="total.bottomLine" at={{ left: 0, bottom: -7, width: 794 }} />}
          <span /><span style={{ paddingLeft: 31 }}>{L("total", "Total")}</span>
          <span style={{ textAlign: "right", paddingRight: 77 }}><El k={"total.value"}>₹ {num(t.grandTotal, 2)}</El></span>
        </div>
        <div style={{ position: "relative", display: "grid", gridTemplateColumns: "434px 1fr", minHeight: 79 }}>
          <Rule k="words.line" color="#b5b6b8" at={{ left: 0, bottom: -6, width: 794 }} />
          <div style={{ textAlign: "center", paddingTop: 12 }}>
            <div style={{ fontSize: 13 }}>{L("wordsLabel", "Amount Chargeable (in words)")}</div>
            <div style={{ fontSize: 11.3, marginTop: 8 }}><El k={"total.words"}>{inWords(t.grandTotal)}</El></div>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "169px 1fr 114px", paddingTop: 33, paddingLeft: 18 }}>
            <span>{L("due", "Amount Due (INR)")}</span><span>{L("dueColon", ":")}</span><span><El k={"due.value"}>₹{num(draft.balance, 2)}</El></span>
          </div>
        </div>
      </div>
    );
  }

  if (kind === "notes")
    return (
      <div style={{ ...base, fontSize: 12, padding: "8px 68px" }}>
        {(["notes", "terms"] as const).map((key) =>
          edit || draft[key] ? (
            <div key={key} style={{ marginBottom: 8 }}>
              <b>{L(`${key}Title`, key === "notes" ? "Notes" : "Terms & Conditions")}</b>
              <div style={{ whiteSpace: "pre-wrap" }}>
                <El k={`${key}.text`}>{field(draft[key], edit && ((v) => edit.draft(key, v)), `Add ${key}`)}</El>
              </div>
            </div>
          ) : null,
        )}
      </div>
    );

  if (kind === "signature")
    return <div style={{ ...base, textAlign: "right", padding: "40px 68px 8px" }}>{L("signatory", "Authorised Signatory")}</div>;

  const bank = [["Bank Name", "bankName"], ["A/c NO", "accountNumber"], ["Branch", "branch"], ["IFSC", "ifscCode"], ["UPI", "upiId"]];
  return (
    <div style={{ ...base, fontSize: 12.3 }}>
      <div style={{ position: "relative", display: "grid", gridTemplateColumns: "440px 1fr", minHeight: 108 }}>
        <Rule k="bank.line" color="#b5b6b8" at={{ left: 0, bottom: -6, width: 794 }} />
        <div style={{ paddingLeft: 68, paddingTop: 5 }}>
          <div style={{ ...head, fontStyle: "italic", fontSize: 13, width: 178, position: "relative" }}>{L("bankTitle", "Bank Details")}{on("showPaymentTopLine") && <Rule k="bankTitle.line" color="#999999" at={{ left: 0, bottom: -7, width: 178 }} />}</div>
          <div style={{ paddingLeft: 4, paddingTop: 8, lineHeight: "13px" }}>
            <div>{co_("accountName", "Account name")}</div>
            {bank.filter(([, k]) => co[k] || (edit && k !== "branch")).map(([label, k]) => (
              <El key={k} k={`bank.row.${k}`} style={{ display: "block" }}><div style={{ display: "grid", gridTemplateColumns: "65px 9px 180px" }}>
                <span>{L(k, label)}</span><span>{L(`${k}Colon`, ":")}</span>{co_(k, label)}
              </div></El>
            ))}
          </div>
        </div>
        <div style={{ textAlign: "center", paddingTop: 13, fontSize: 14.5, display: "flex", flexDirection: "column", justifyContent: "space-between", paddingBottom: 8 }}>
          <span>{L("forName", `for ${String(co.name || "").toUpperCase()}`)}</span>
          <span>{L("signatory", "Authorised Signatory")}</span>
        </div>
      </div>
      <div style={{ ...head, display: "flex", gap: 10, padding: "10px 0 30px 64px", fontSize: 11.5 }}>
        <span style={{ display: "flex", gap: 4 }}>{L("phoneIcon", "✆")} {co_("phone", "Phone")}</span>
        <span style={{ display: "flex", gap: 4 }}>{L("emailIcon", "✉")} {co_("email", "Email")}</span>
        <span style={{ display: "flex", gap: 4 }}>{L("webIcon", "🌐︎")} {co_("website", "Website")}</span>
      </div>
    </div>
  );
}