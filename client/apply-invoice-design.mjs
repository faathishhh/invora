// Run from your frontend folder:  node apply-invoice-design.mjs
import fs from "node:fs";

const file = process.argv[2] || "src/pages/InvoiceDesigner.tsx";
const original = fs.readFileSync(file, "utf8");
let code = original.replace(/\r\n/g, "\n");

if (code.includes("./ReferenceInvoice")) {
  console.log("Already updated. Nothing changed.");
  process.exit(0);
}

// Match ignoring differences in spacing and line breaks
const pattern = (s) =>
  new RegExp(
    s.trim().split(/\s+/).map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("\\s*"),
    "g",
  );

const problems = [];
function edit(anchor, replace, expected = 1) {
  const re = anchor instanceof RegExp ? anchor : pattern(anchor);
  const found = (code.match(re) || []).length;
  if (found !== expected) problems.push(`${anchor} (found ${found}, expected ${expected})`);
  else code = code.replace(re, replace);
}
const after = (anchor, text) => edit(anchor, (m) => m + text);

after(`import DashboardLayout from "../layouts/DashboardLayout";`,
  `\nimport { ReferenceSection, REF_KINDS, getInvoiceNumber } from "./ReferenceInvoice";`);

edit(`"invora_invoice_design_v4"`, () => `"invora_invoice_design_v5"`);
edit(`px-[58px] py-[52px] `, () => "");
edit(`<RecordedPaymentsSection />`,
  () => `{useInvoiceDraft().draft.payments.length > 0 && <RecordedPaymentsSection />}`);

const LINES = `{{ showBrandBottomLine, showTotalsTopLine, showGrandTotalLine, showPaymentTopLine }}`;

after(`const items = draft.items || [];`, `

  if (REF_KINDS.includes(kind)) {
    return (
      <div style={{ color }}>
        <ReferenceSection kind={kind} draft={draft} lines=${LINES} />
      </div>
    );
  }`);

edit(`return ( <div ref={(ref: HTMLDivElement | null) => { if (ref) connect(drag(ref));`,
  (m) => `if (REF_KINDS.includes(kind)) {
    return (
      <div
        ref={(ref: HTMLDivElement | null) => {
          if (ref) connect(drag(ref));
        }}
        style={{ color }}
        className={\`relative border \${isActive ? "border-[#B49A72]" : "border-transparent"}\`}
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
          lines=${LINES}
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

  ${m}`);

after(`...draft, selectedClient,`, `\n      invoiceNumber: getInvoiceNumber(invoiceToEdit),`);

edit(`invoiceNumber: String( invoice?.invoiceNumber || invoice?.id || "", ),`,
  () => `invoiceNumber: getInvoiceNumber(invoice),`);

edit(/<InvoiceBlock kind="brand" padding=\{0\} \/>[\s\S]*?<InvoiceBlock kind="signature" padding=\{16\} \/>/g,
  () => ["brand", "details", "table", "totals", "payment"]
    .map((k) => `<InvoiceBlock kind="${k}" padding={0} />`)
    .join("\n      "), 2);

edit(`const savedLayout = invoice?.design?.layout || null;`,
  () => `const savedLayout =
    invoice?.design?.version === 5 ? invoice.design.layout : null;`);

edit(/invoiceToEdit\?\.design\?\.layout/g,
  () => `(invoiceToEdit?.design?.version === 5 ? invoiceToEdit.design.layout : null)`, 2);

edit(`version: 4,`, () => `version: 5,`);

if (problems.length) {
  console.error("Nothing was changed. These parts did not match:\n" + problems.join("\n"));
  process.exit(1);
}

fs.writeFileSync(file + ".bak", original);
fs.writeFileSync(file, code);

if (fs.existsSync("index.html")) {
  const html = fs.readFileSync("index.html", "utf8");
  if (!html.includes("Source+Sans+3")) {
    fs.writeFileSync("index.html", html.replace("</head>",
      `  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Montserrat:ital,wght@0,400;0,700;1,400&family=Source+Sans+3:wght@400;700&display=swap" />\n  </head>`));
  }
}
console.log(`Updated ${file} (backup: ${file}.bak)`);