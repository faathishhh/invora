import { createContext, isValidElement, useContext, useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { CSSProperties, PointerEvent as ReactPointerEvent, ReactNode } from "react";
import { useEditor } from "@craftjs/core";

type Selection = { nodeId: string; k: string } | null;
let selection: Selection = null;
const listeners = new Set<() => void>();
export const select = (next: Selection) => { selection = next; listeners.forEach((f) => f()); };
export const useSelection = () =>
  useSyncExternalStore((f) => { listeners.add(f); return () => { listeners.delete(f); }; }, () => selection);

export const ElContext = createContext<{ nodeId: string; els: Record<string, any>; editing: boolean }>({
  nodeId: "", els: {}, editing: false,
});

/* Removes the whole-section highlight and delete button */
export const SECTION_CSS = `div:has(> .ref-section){border-color:transparent!important;box-shadow:none!important}
div:has(> .ref-section) > button{display:none}`;

const clamp = (v: number, min: number, max: number) => Math.min(Math.max(v, min), max);

/* The logo image is sized by a CSS variable, so keep it in step with height */
const withLogo = (k: string, patch: Record<string, any>) =>
  k === "logo" && patch.height ? { ...patch, "--logo-h": `${patch.height}px` } : patch;

/* Lets an element select the portion that contains it */
const ParentKey = createContext("");

export function El({ k, children, style }: { k: string; children: ReactNode; style?: CSSProperties }) {
  const { nodeId, els, editing } = useContext(ElContext);
  const { actions } = useEditor();
  const current = useSelection();
  const parent = useContext(ParentKey);
  const ref = useRef<HTMLSpanElement>(null);
  const [live, setLive] = useState<Record<string, any> | null>(null);
  const { hidden, x = 0, y = 0, ...own } = { ...els[k], ...live } as Record<string, any>;
  const active = editing && current?.nodeId === nodeId && current?.k === k;
  const isInput = isValidElement(children) && (children.type === "input" || children.type === "textarea");

  const begin = (e: ReactPointerEvent, mode: "move" | "size") => {
    const el = ref.current;
    const page = el?.closest<HTMLElement>(".invoice-a4-page");
    if (!el || !page || e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();

    const p = page.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    const scale = p.width / page.offsetWidth; // the preview is zoomed on small screens
    const startX = e.clientX;
    const startY = e.clientY;
    let patch: Record<string, any> | null = null;

    // Stop the Craft.js section (which is draggable) from taking over the mouse
    const block = (ev: Event) => { ev.preventDefault(); ev.stopPropagation(); };
    window.addEventListener("dragstart", block, true);

    const move = (ev: PointerEvent) => {
      const dx = ev.clientX - startX;
      const dy = ev.clientY - startY;
      if (!patch && Math.hypot(dx, dy) < 3) return;
      patch = mode === "move"
        ? {
            x: Math.round(x + clamp(dx, p.left - r.left, p.right - r.right) / scale),
            y: Math.round(y + clamp(dy, p.top - r.top, p.bottom - r.bottom) / scale),
          }
        : withLogo(k, {
            width: Math.round(clamp(r.width + dx, 20, p.right - r.left) / scale),
            height: Math.round(clamp(r.height + dy, 10, p.bottom - r.top) / scale),
          });
      setLive(patch);
    };
    const up = () => {
      window.removeEventListener("dragstart", block, true);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      if (patch) actions.setProp(nodeId, (props: any) => {
        props.els = { ...props.els, [k]: { ...props.els?.[k], ...patch } };
      });
      setLive(null);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  };

  const css: CSSProperties = {
    display: own.textAlign ? "block" : "inline-block",
    ...(isInput || own.textAlign ? { width: "100%" } : {}),
    ...style,
    ...own,
    position: "relative",
    left: x,
    top: y,
    ...(own.borderWidth ? { borderStyle: "solid" } : {}),
  };

  if (hidden && !editing) return <span style={{ ...css, visibility: "hidden" }}>{children}</span>;

  const handle: CSSProperties = {
    position: "absolute", width: 14, height: 14, background: "#B49A72", color: "#fff",
    fontSize: 10, lineHeight: "14px", textAlign: "center", borderRadius: 3, touchAction: "none", zIndex: 60,
  };

  return (
    <span
      ref={ref}
      data-el={k}
      onPointerDownCapture={editing ? () => select({ nodeId, k }) : undefined}
      onPointerDown={editing ? (e) => {
        if (k === "section") return; // move a whole section with its handle only
        // Typing areas keep normal text selection; use the gold handle to move them
        if (!(e.target as HTMLElement).closest("input,textarea,select,button,[contenteditable='true']")) begin(e, "move");
      } : undefined}
      style={{ ...css, opacity: hidden ? 0.25 : 1, outline: active ? "2px solid #B49A72" : "none" }}
    >
      <ParentKey.Provider value={k}>{children}</ParentKey.Provider>
      {active && (
        <>
          <span contentEditable={false} title="Drag to move" onPointerDown={(e) => begin(e, "move")}
            style={{ ...handle, left: k === "section" ? 2 : -14, top: k === "section" ? 2 : -14, cursor: "move" }}>✥</span>
          {parent && (
            <span contentEditable={false} title="Select the whole portion around this"
              onPointerDown={(e) => { e.preventDefault(); e.stopPropagation(); select({ nodeId, k: parent }); }}
              style={{ ...handle, left: k === "section" ? 20 : 4, top: -14, cursor: "pointer" }}>⤴</span>
          )}
          <span contentEditable={false} title="Drag to resize" onPointerDown={(e) => begin(e, "size")}
            style={{ ...handle, right: -8, bottom: -8, cursor: "nwse-resize" }} />
        </>
      )}
    </span>
  );
}

const FONTS = ["Montserrat", "Source Sans 3", "DM Sans", "Playfair Display", "Arial", "Georgia"];
const NUMBERS: [string, string][] = [
  ["fontSize", "Font size"], ["lineHeight", "Line height (px)"], ["letterSpacing", "Letter spacing"],
  ["padding", "Padding"], ["margin", "Margin"], ["borderWidth", "Border width"],
];
const COLOURS: [string, string][] = [["color", "Text colour"], ["backgroundColor", "Background"], ["borderColor", "Border colour"]];
const GEOMETRY: [string, string][] = [["x", "X offset"], ["y", "Y offset"], ["width", "Width"], ["height", "Height"]];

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
      const next = { ...p.els?.[k], ...withLogo(k, { [key]: value }) };
      if (value === "" || value === undefined) delete next[key];
      p.els = { ...p.els, [k]: next };
    });
  const remove = (keys?: string[]) =>
    actions.setProp(nodeId, (p: any) => {
      const all = { ...p.els };
      const next = { ...all[k] };
      keys?.forEach((key) => delete next[key]);
      if (keys) all[k] = next; else delete all[k];
      p.els = all;
    });
  const cols: number[] = node.data.props.cols || [50, 82, 190];
  const box = "w-24 rounded border border-gray-200 px-2 py-1 text-xs";
  const button = "w-full rounded-lg border py-2 text-xs";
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
      <button type="button" className={`${button} border-red-200 text-red-600`}
        onClick={() => set("hidden", style.hidden ? undefined : true)}>
        {style.hidden ? "Restore this element" : "Delete this element"}
      </button>
      {GEOMETRY.map(([key, label]) =>
        row(label, (
          <input type="number" className={box} value={style[key] ?? ""} placeholder={key.length === 1 ? "0" : "auto"}
            onChange={(e) => set(key, e.target.value === "" ? "" : Number(e.target.value))} />
        )),
      )}
      <button type="button" className={button} onClick={() => remove(["x", "y", "width", "height"])}>Reset position and size</button>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" className={button} onClick={() => set("zIndex", (style.zIndex || 0) + 1)}>Bring forward</button>
        <button type="button" className={button} onClick={() => set("zIndex", (style.zIndex || 0) - 1)}>Send backward</button>
      </div>
      {/line/i.test(k) && row("Line thickness (px)", (
        <input type="number" min={0.5} max={10} step={0.5} className={box} value={parseFloat(style["--line"]) || 1.5}
          onChange={(e) => set("--line", e.target.value ? `${e.target.value}px` : "")} />
      ))}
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
      {row("Visible (off = delete element)", <input type="checkbox" checked={!style.hidden} onChange={(e) => set("hidden", e.target.checked ? undefined : true)} />)}
      {node.data.props.kind === "table" &&
        ["Nos", "HSN/SAC", "Amount"].map((name, i) =>
          row(`${name} column width`, (
            <input type="number" min={40} max={220} className={box} value={cols[i]}
              onChange={(e) => actions.setProp(nodeId, (p: any) => {
                p.cols = cols.map((w, j) => (j === i ? Number(e.target.value) : w));
              })} />
          )),
        )}
      <button type="button" className={button} onClick={() => remove()}>Reset element style</button>
      <button type="button" className={`${button} border-red-200 text-red-600`}
        onClick={() => { select(null); actions.delete(nodeId); }}>
        Delete whole section
      </button>
    </aside>
  );
}