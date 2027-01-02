import { useEffect, useRef, useState } from "react";
import { useEditor } from "@craftjs/core";
import { useQueryClient } from "@tanstack/react-query";
import { invoiceService } from "../features/invoices/services/invoice.service";
import { INVOICES_QUERY_KEY } from "../features/invoices/hooks/useInvoices";

type Content = { draft: any; selectedClient: any; totals: any; paid: number };
type Props = { backendId: number; design?: Record<string, any>; content?: Content };

const money = (v: unknown) => Math.round((Number(v) || 0) * 100) / 100;

const toPayload = ({ draft, selectedClient, totals, paid }: Content) => ({
    company: draft.company,
    clientId: Number(selectedClient?.id) || null,
    selectedClient: selectedClient || {},
    ...(draft.invoiceDate ? { invoiceDate: draft.invoiceDate } : {}),
    ...(draft.dueDate ? { dueDate: draft.dueDate } : {}),
    paymentTerms: draft.paymentTerms,
    items: draft.items.map((i: any) => ({
        ...i, quantity: Number(i.quantity || 0), rate: Number(i.rate || 0), taxRate: Number(i.taxRate || 0),
    })),
    discountType: draft.discountType,
    discount: money(draft.discount),
    subtotal: money(totals.subtotal),
    discountAmount: money(totals.discountAmount),
    taxableAmount: money(totals.taxableAmount),
    taxAmount: money(totals.taxAmount),
    grandTotal: money(totals.grandTotal),
    balance: money(Math.max(0, totals.grandTotal - paid)),
    notes: draft.notes,
    terms: draft.terms,
});

export function DesignAutosave({ backendId, design, content }: Props) {
    const queryClient = useQueryClient();
    const { layout } = useEditor((state, query) => ({
        layout: state.nodes.ROOT ? query.serialize() : "",
    }));
    const [status, setStatus] = useState<"saved" | "saving" | "failed">("saved");
    const [error, setError] = useState("");
    const latest = useRef("");
    const saved = useRef<string | null>(null);
    const busy = useRef(false);

    const body = layout
        ? JSON.stringify({ design: { ...design, version: 5, layout }, ...(content ? toPayload(content) : {}) })
        : "";

    // One request at a time; if edits arrive meanwhile, send the newest next
    const flush = async () => {
        if (busy.current) return;
        busy.current = true;
        try {
            while (saved.current !== null && latest.current !== saved.current) {
                setStatus("saving");
                const sending = latest.current;
                const invoice = await invoiceService.update(backendId, JSON.parse(sending));
                saved.current = sending;
                queryClient.setQueryData([...INVOICES_QUERY_KEY, "detail", backendId], invoice);
                queryClient.setQueryData<any[]>(INVOICES_QUERY_KEY, (list) =>
                    list?.map((item) => (item.backendId === backendId ? invoice : item)),
                );
            }
            setStatus("saved");
        } catch (e: any) {
            console.error("Autosave failed:", e);
            setError(JSON.stringify(e?.response?.data ?? e?.message));
            setStatus("failed");
        } finally {
            busy.current = false;
        }
    };
    const flushRef = useRef(flush);
    flushRef.current = flush;

    useEffect(() => {
        if (!body) return;
        latest.current = body;
        // A stored layout is already saved; a brand-new one still needs saving
        if (saved.current === null) saved.current = design?.layout ? body : "";
        if (body === saved.current && !busy.current) {
            setStatus("saved");
            return;
        }
        setStatus("saving");
        const timer = window.setTimeout(() => flushRef.current(), 800);
        return () => window.clearTimeout(timer);
    }, [body]);

    useEffect(() => {
        const warn = (e: BeforeUnloadEvent) => {
            if (saved.current !== null && latest.current !== saved.current) e.preventDefault();
        };
        window.addEventListener("beforeunload", warn);
        return () => {
            window.removeEventListener("beforeunload", warn);
            flushRef.current(); // leaving the page inside the 800 ms wait
        };
    }, []);

    return (
        <div role="status" className="mt-3 text-right text-xs text-[#66685F]">
            {status === "saving" && "Saving..."}
            {status === "saved" && "Saved"}
            {status === "failed" && (
                <span className="text-red-600">
                    Save failed: {error}{" "}
                    <button type="button" className="underline" onClick={() => flushRef.current()}>Retry</button>
                </span>
            )}
        </div>
    );
}