
import { useMemo } from "react";
import { Link } from "react-router-dom";
import {
    FileEdit,
    Search,
    ArrowUpRight,
    Trash2,
    FileText,
} from "lucide-react";
import toast from "react-hot-toast";


import DashboardLayout from "../layouts/DashboardLayout";
import { useInvoices, useDeleteInvoice } from "../features/invoices/hooks/useInvoices";

function Drafts() {
    const { data: invoices = [], isLoading, isError } = useInvoices();
    const deleteMutation = useDeleteInvoice();

    const drafts = useMemo(
        () => invoices.filter((invoice) => invoice.status === "Draft"),
        [invoices],
    );

    const handleDelete = async (backendId?: number) => {
        if (!backendId) {
            toast.error("Invoice database ID is missing.");
            return;
        }

        if (!window.confirm("Are you sure you want to delete this draft?")) {
            return;
        }

        try {
            await deleteMutation.mutateAsync(backendId);
            toast.success("Draft deleted successfully.");
        } catch {
            toast.error("Could not delete draft.");
        }
    };

    return (
        <DashboardLayout>
            <div className="space-y-7">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <p className="text-[10px] uppercase tracking-[0.25em] text-[#B49A72]">
                            INVORA / WORKSPACE
                        </p>
                        <h1 className="mt-2 font-serif text-3xl text-[#171916]">
                            Draft invoices
                        </h1>
                        <p className="mt-2 text-sm text-[#77766F]">
                            Continue working on invoices you've saved for later.
                        </p>
                    </div>

                    <Link
                        to="/invoices/designer"
                        className="flex items-center gap-2 rounded-xl bg-[#171916] px-5 py-3 text-sm text-white hover:bg-[#34362F]"
                    >
                        <FileEdit size={16} />
                        New invoice
                    </Link>
                </div>

                <div className="rounded-2xl border border-[#171916]/10 bg-white p-5">
                    <p className="text-xs text-[#77766F]">Total drafts</p>
                    <p className="mt-2 font-serif text-3xl text-[#171916]">
                        {drafts.length}
                    </p>
                </div>

                {isLoading ? (
                    <div className="rounded-2xl bg-white p-10 text-center text-sm text-[#77766F]">
                        Loading drafts...
                    </div>
                ) : isError ? (
                    <div className="rounded-2xl bg-white p-10 text-center text-sm text-red-500">
                        Could not load drafts. Please try again.
                    </div>
                ) : drafts.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-[#171916]/15 bg-white px-6 py-16 text-center">
                        <FileText size={35} className="mx-auto text-[#B49A72]" />
                        <h2 className="mt-4 font-serif text-xl text-[#171916]">
                            No drafts yet
                        </h2>
                        <p className="mt-2 text-sm text-[#77766F]">
                            Your saved invoice drafts will appear here.
                        </p>
                    </div>
                ) : (
                    <div className="overflow-hidden rounded-2xl border border-[#171916]/10 bg-white">
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[700px] text-left">
                                <thead className="border-b border-[#171916]/10 bg-[#F7F6F2]">
                                    <tr className="text-[10px] uppercase tracking-wider text-[#77766F]">
                                        <th className="px-6 py-4">Invoice</th>
                                        <th className="px-6 py-4">Client</th>
                                        <th className="px-6 py-4">Date</th>
                                        <th className="px-6 py-4">Amount</th>
                                        <th className="px-6 py-4">Actions</th>
                                    </tr>
                                </thead>

                                <tbody className="divide-y divide-[#171916]/[0.07]">
                                    {drafts.map((invoice) => {
                                        const clientName =
                                            invoice.selectedClient?.name ||
                                            invoice.client?.name ||
                                            "No client selected";

                                        return (
                                            <tr key={invoice.backendId} className="text-sm">
                                                <td className="px-6 py-4 font-medium text-[#171916]">
                                                    {invoice.invoiceNumber || invoice.id}
                                                    <span className="mt-1 block text-xs text-[#B49A72]">
                                                        Draft
                                                    </span>
                                                </td>

                                                <td className="px-6 py-4 text-[#77766F]">
                                                    {clientName}
                                                </td>

                                                <td className="px-6 py-4 text-[#77766F]">
                                                    {invoice.invoiceDate || "—"}
                                                </td>

                                                <td className="px-6 py-4 font-medium text-[#171916]">
                                                    ₹{Number(invoice.grandTotal || 0).toLocaleString("en-IN")}
                                                </td>

                                                <td className="px-6 py-4">
                                                    <div className="flex items-center gap-2">
                                                        <Link
                                                            to={`/invoices/create?edit=${encodeURIComponent(invoice.id)}`}
                                                            className="inline-flex items-center gap-1 rounded-lg bg-[#171916] px-3 py-2 text-xs text-white hover:bg-[#34362F]"
                                                        >
                                                            Continue
                                                            <ArrowUpRight size={13} />
                                                        </Link>

                                                        <button
                                                            type="button"
                                                            onClick={() => handleDelete(invoice.backendId)}
                                                            disabled={deleteMutation.isPending}
                                                            title="Delete draft"
                                                            className="rounded-lg border border-red-200 p-2 text-red-500 hover:bg-red-50 disabled:opacity-50"
                                                        >
                                                            <Trash2 size={15} />
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}
            </div>
        </DashboardLayout>
    );
}

export default Drafts;
