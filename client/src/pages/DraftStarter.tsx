import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { invoiceService } from "../features/invoices/services/invoice.service";
import { INVOICES_QUERY_KEY } from "../features/invoices/hooks/useInvoices";

const KEY = "invora_open_draft";
let pending: Promise<any> | null = null; // shared, so rerenders cannot create two drafts

const isoDate = (daysAhead: number) => {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, "0")).join("-");
};

const openDraft = async (company: Record<string, any>) => {
  const all = await invoiceService.getAll();
  const old = all.find((i: any) => String(i.backendId) === localStorage.getItem(KEY) && i.status === "Draft");
  if (old) return old;
  const made = await invoiceService.create({
    company, invoiceDate: isoDate(0), dueDate: isoDate(7), status: "Draft", design: { version: 5 },
  } as any);
  localStorage.setItem(KEY, String(made.backendId));
  return made;
};

export function DraftStarter({ company }: { company: Record<string, any> }) {
  const queryClient = useQueryClient();
  const [, setSearchParams] = useSearchParams();
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    setFailed(false);
    pending ??= openDraft(company).finally(() => { pending = null; });
    pending
      .then(async (invoice) => {
        await queryClient.refetchQueries({ queryKey: INVOICES_QUERY_KEY });
        if (active) setSearchParams({ edit: String(invoice.id) }, { replace: true });
      })
      .catch((e) => { console.error(e); if (active) setFailed(true); });
    return () => { active = false; };
  }, [attempt]);

  return (
    <div className="py-24 text-center text-sm text-[#85877D]">
      {failed ? (
        <button type="button" className="underline" onClick={() => setAttempt((n) => n + 1)}>
          Could not create the draft. Try again
        </button>
      ) : "Creating your draft..."}
    </div>
  );
}