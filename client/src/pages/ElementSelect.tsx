import { createContext, isValidElement, useContext, useEffect, useSyncExternalStore } from "react";
import type { CSSProperties, ReactNode } from "react";
import { useEditor } from "@craftjs/core";

type Selection = { nodeId: string; k: string } | null;
let selection: Selection = null;
const listeners = new Set<() => void>();
const select = (next: Selection) => { selection = next; listeners.forEach((f) => f()); };
const useSelection = () =>
  useSyncExternalStore((f) => { listeners.add(f); return () => { listeners.delete(f); }; }, () => selection);

export const ElContext = createContext<{ nodeId: string; els: Record<string, any>; editing: boolean }>({
  nodeId: "", els: {}, editing: false,
});

/* Removes the whole-section highlight and delete button */
export const SECTION_CSS = `div:has(> .ref-section){border-color:transparent!important;box-shadow:none!important}
div:has(> .ref-section) > button{display:none}`;

export function El({ k, children, style }: { k: string; children: ReactNode; style?: CSSProperties }) {
  const { nodeId, els, editing } = useContext(ElContext);
  const current = useSelection();
  const { hidden, ...own } = els[k] || {};
  const active = editing && current?.nodeId === nodeId && current?.k === k;
  const isInput = isValidElement(children) && (children.type === "input" || children.type === "textarea");
  if (hidden && !editing) return <span style={{ ...style, visibility: "hidden" }}>{children}</span>;
  return (
    <span
      data-el={k}
      onMouseDownCapture={editing ? () => select({ nodeId, k }) : undefined}
      style={{
        display: own.textAlign ? "block" : "inline-block",
        ...(isInput ? { width: "100%" } : {}), ...style, ...own,
        ...(own.borderWidth ? { borderStyle: "solid" } : {}),
        opacity: hidden ? 0.25 : 1,
        outline: active ? "2px solid #B49A72" : "none",
      }}
    >
      {children}
    </span>
  );
}

const FONTS = ["Montserrat", "Source Sans 3", "DM Sans", "Playfair Display", "Arial", "Georgia"];
const NUMBERS: [string, string][] = [
  ["fontSize", "Font size"], ["lineHeight", "Line height (px)"], ["letterSpacing", "Letter spacing"],
  ["padding", "Padding"], ["margin", "Margin"], ["borderWidth", "Border width"],
];
const COLOURS: [string, string][] = [["color", "Text colour"], ["backgroundColor", "Background"], ["borderColor", "Border colour"]];

export function ElementPanel({ fallback }: { fallback: ReactNode }) {
  const current = useSelection();
  const { actions, node } = useEditor((state) => ({
    node: current ? state.nodes[current.nodeId] : undefined,
  }));

  useEffect(() => {
    const clear = (e: Event) => {
      if (!(e.target as HTMLElement).closest("[data-el],[data-el-panel]")) select(null);
    };
    document.addEventListener("mousedown", clear);
    return () => { document.removeEventListener("mousedown", clear); select(null); };
  }, []);

  if (!current || !node) return <>{fallback}</>;

  const { nodeId, k } = current;
  const style: Record<string, any> = node.data.props.els?.[k] || {};
  const set = (key: string, value: unknown) =>
    actions.setProp(nodeId, (p: any) => {
      const next = { ...p.els?.[k], [key]: value };
      if (value === "" || value === undefined) delete next[key];
      p.els = { ...p.els, [k]: next };
    });
  const cols: number[] = node.data.props.cols || [50, 82, 190];
  const box = "w-24 rounded border border-gray-200 px-2 py-1 text-xs";
  const row = (label: string, control: ReactNode) => (
    <label key={label} className="flex items-center justify-between gap-2 text-xs text-[#66685F]">{label}{control}</label>
  );
  const select_ = (label: string, key: string, options: string[]) =>
    row(label, (
      <select className={box} value={style[key] ?? ""} onChange={(e) => set(key, e.target.value)}>
        <option value="">Default</option>
        {options.map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
    ));

  return (
    <aside data-el-panel className="space-y-3 rounded-2xl border border-[#171916]/10 bg-white p-5">
      <p className="text-sm font-semibold">Element: {k}</p>
      {k === "logo" && row("Logo height (px)", (
        <input type="range" min={20} max={130} value={parseFloat(style["--logo-h"]) || 52}
          onChange={(e) => set("--logo-h", `${e.target.value}px`)} />
      ))}
      {select_("Font family", "fontFamily", FONTS)}
      {select_("Font weight", "fontWeight", ["300", "400", "500", "600", "700", "800"])}
      {select_("Alignment", "textAlign", ["left", "center", "right"])}
      {NUMBERS.map(([key, label]) =>
        row(label, (
          <input type="number" className={box} value={parseFloat(style[key]) || ""}
            onChange={(e) => set(key, e.target.value === "" ? "" : key === "lineHeight" ? `${e.target.value}px` : Number(e.target.value))} />
        )),
      )}
      {COLOURS.map(([key, label]) =>
        row(label, <input type="color" value={style[key] || (key === "backgroundColor" ? "#ffffff" : "#171916")} onChange={(e) => set(key, e.target.value)} />),
      )}
      {row("Visible", <input type="checkbox" checked={!style.hidden} onChange={(e) => set("hidden", e.target.checked ? undefined : true)} />)}
      {node.data.props.kind === "table" &&
        ["Nos", "HSN/SAC", "Amount"].map((name, i) =>
          row(`${name} column width`, (
            <input type="number" min={40} max={220} className={box} value={cols[i]}
              onChange={(e) => actions.setProp(nodeId, (p: any) => {
                p.cols = cols.map((w, j) => (j === i ? Number(e.target.value) : w));
              })} />
          )),
        )}
      <button type="button" className="w-full rounded-lg border py-2 text-xs"
        onClick={() => actions.setProp(nodeId, (p: any) => { const next = { ...p.els }; delete next[k]; p.els = next; })}>
        Reset element style
      </button>
      <button type="button" className="w-full rounded-lg border border-red-200 py-2 text-xs text-red-600"
        onClick={() => { select(null); actions.delete(nodeId); }}>
        Delete whole section
      </button>
    </aside>
  );
}