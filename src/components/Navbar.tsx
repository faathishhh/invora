
import { Bell, Search, CalendarDays } from "lucide-react";
import { useLocation } from "react-router-dom";

import { useAuth } from "../context/AuthContext";

interface PageMeta {
  title: string;
  subtitle: string;
}

const pageMeta: Record<string, PageMeta> = {
  "/dashboard": {
    title: "Overview",
    subtitle: "A clear view of your business performance.",
  },
  "/clients": {
    title: "Clients",
    subtitle: "Relationships, details, and billing history.",
  },
  "/invoices": {
    title: "Invoices",
    subtitle: "Create, track, and manage every invoice.",
  },
  "/invoices/create": {
    title: "Create Invoice",
    subtitle: "Build a polished invoice in minutes.",
  },
  "/invoices/designer": {
    title: "Invoice Designer",
    subtitle: "Shape a document that reflects your brand.",
  },
  "/payments": {
    title: "Payments",
    subtitle: "Monitor collections and outstanding balances.",
  },
  "/reports": {
    title: "Reports",
    subtitle: "Insightful analytics for confident decisions.",
  },
  "/settings": {
    title: "Settings",
    subtitle: "Configure your business profile and preferences.",
  },
};

function Navbar() {
  const { user } = useAuth();
  const location = useLocation();

  const meta: PageMeta =
    pageMeta[location.pathname] ??
    (location.pathname.startsWith("/invoices/")
      ? {
          title: "Invoice Details",
          subtitle: "Review, record payments, and share with confidence.",
        }
      : {
          title: "Workspace",
          subtitle: "Welcome back to INVORA.",
        });

  const today = new Date().toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <header className="sticky top-0 z-20 border-b border-[#E9E7E0]/80 bg-[#F7F6F2]/85 backdrop-blur-xl">
      <div className="flex min-h-[84px] items-center justify-between gap-4 px-4 py-4 pl-16 sm:px-6 lg:px-10 lg:pl-10">
        <div className="min-w-0">
          <p className="hidden items-center gap-2 text-[10px] font-medium uppercase tracking-[0.24em] text-[#A79F8D] sm:flex">
            <span className="h-px w-5 bg-[#B49A72]/60" />
            INVORA Workspace
          </p>

          <h1 className="mt-1 truncate font-display text-[28px] leading-none tracking-[-0.02em] text-[#171916] sm:text-[32px]">
            {meta.title}
          </h1>

          <p className="mt-2 hidden text-[13px] text-[#77786F] md:block">
            {meta.subtitle}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <div className="hidden items-center gap-2 rounded-full border border-[#E9E7E0] bg-white/70 px-4 py-2 text-[11px] text-[#77786F] xl:flex">
            <CalendarDays size={14} className="text-[#B49A72]" />
            <span>{today}</span>
          </div>

          <button
            type="button"
            aria-label="Search"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-[#E9E7E0] bg-white/70 text-[#77786F] transition hover:border-[#D8D1C2] hover:text-[#B49A72]"
          >
            <Search size={17} strokeWidth={1.8} />
          </button>

          <button
            type="button"
            aria-label="Notifications"
            className="relative flex h-10 w-10 items-center justify-center rounded-full border border-[#E9E7E0] bg-white/70 text-[#77786F] transition hover:border-[#D8D1C2] hover:text-[#B49A72]"
          >
            <Bell size={17} strokeWidth={1.8} />
            <span className="absolute right-2.5 top-2.5 h-1.5 w-1.5 rounded-full bg-[#B49A72]" />
          </button>

          <div className="ml-1 flex items-center gap-3 rounded-full border border-[#E9E7E0] bg-white/80 py-1.5 pl-1.5 pr-2 sm:pr-4">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#20231F] font-display text-base text-[#D8C7A4]">
              {user?.name?.charAt(0)?.toUpperCase() || "A"}
            </div>

            <div className="hidden min-w-0 sm:block">
              <p className="max-w-[140px] truncate text-[13px] font-medium text-[#171916]">
                {user?.name || "Admin"}
              </p>

              <p className="text-[10px] uppercase tracking-[0.16em] text-[#8A8A82]">
                Administrator
              </p>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}

export default Navbar;
