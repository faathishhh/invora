import toast from "react-hot-toast";

const TOAST_ID = "pdf-payment-history";
let busy = false;

const nextPaint = () =>
  new Promise<void>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done())));

async function run(download: () => unknown, includeHistory: boolean) {
  if (busy) return;
  busy = true;

  // Hidden only while the PDF is captured, then restored
  const sections = includeHistory
    ? []
    : Array.from(document.querySelectorAll<HTMLElement>("[data-payment-history]"));
  const previous = sections.map((el) => el.style.display);

  try {
    sections.forEach((el) => (el.style.display = "none"));
    await nextPaint();
    await download();
  } catch (error) {
    console.error("PDF download failed:", error);
    toast.error("Could not download the PDF.");
  } finally {
    sections.forEach((el, i) => (el.style.display = previous[i]));
    busy = false;
  }
}

export function downloadWithHistoryPrompt(download: () => unknown) {
  // No recorded payments: nothing to ask about
  if (!document.querySelector("[data-payment-history]")) {
    void run(download, true);
    return;
  }

  const choose = (includeHistory: boolean) => {
    toast.dismiss(TOAST_ID);
    void run(download, includeHistory);
  };

  toast(
    () => (
      <div className="space-y-3 text-sm">
        <p>Do you want to include the payment history in this invoice PDF?</p>
        <div className="flex flex-col gap-2">
          <button type="button" className="rounded-lg bg-[#171916] px-3 py-2 text-white" onClick={() => choose(true)}>
            Yes, Include Payment History
          </button>
          <button type="button" className="rounded-lg border border-[#B49A72] px-3 py-2" onClick={() => choose(false)}>
            No, Download Without Payment History
          </button>
          <button type="button" className="text-xs text-gray-500" onClick={() => toast.dismiss(TOAST_ID)}>
            Cancel
          </button>
        </div>
      </div>
    ),
    { id: TOAST_ID, duration: Infinity },
  );
}