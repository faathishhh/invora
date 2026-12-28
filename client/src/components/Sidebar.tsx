
import { NavLink, useNavigate, type NavLinkRenderProps } from "react-router-dom";
import type { LucideIcon } from "lucide-react";

import {
  LayoutDashboard,
  Users,
  FileText,
  FileEdit,
  CreditCard,
  ChartNoAxesCombined,
  Settings,
  LogOut,
  X,
  Sparkles,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

interface NavigationItem {
  name: string;
  path: string;
  icon: LucideIcon;
}

const navigation: NavigationItem[] = [
  { name: "Dashboard", path: "/dashboard", icon: LayoutDashboard },
  { name: "Clients", path: "/clients", icon: Users },
  { name: "Invoices", path: "/invoices", icon: FileText },
  { name: "Drafts", path: "/invoices/drafts", icon: FileEdit },
  { name: "Payments", path: "/payments", icon: CreditCard },
  { name: "Reports", path: "/reports", icon: ChartNoAxesCombined },
];

function Sidebar({ isOpen, onClose }: SidebarProps) {
  const { logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = (): void => {
    logout();
    onClose();
    navigate("/login", { replace: true });
  };

  const linkStyle = ({ isActive }: NavLinkRenderProps): string =>
    `group flex items-center gap-3 rounded-xl px-4 py-3 text-[13px] tracking-[0.01em] transition-all duration-200 ${isActive
      ? "bg-white/[0.07] text-[#E8DCC7] shadow-[inset_0_0_0_1px_rgba(180,154,114,0.28)]"
      : "text-[#CFCBC2]/70 hover:bg-white/[0.04] hover:text-[#F7F6F2]"
    }`;

  return (
    <>
      {isOpen && (
        <button
          type="button"
          aria-label="Close navigation menu"
          onClick={onClose}
          className="fixed inset-0 z-40 bg-[#171916]/35 backdrop-blur-[2px] lg:hidden"
        />
      )}

      <aside
        className={`fixed left-0 top-0 z-50 flex h-dvh w-[min(300px,86vw)] flex-col overflow-y-auto border-r border-white/[0.06] bg-[#20231F] px-5 py-6 text-[#F7F6F2] shadow-2xl transition-transform duration-300 ease-in-out lg:w-[280px] lg:translate-x-0 lg:shadow-none ${isOpen ? "translate-x-0" : "-translate-x-full"
          }`}
      >
        <div className="mb-10 flex items-start justify-between px-1">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-full border border-[#B49A72]/70 bg-[#B49A72]/[0.08]">
              <span className="font-display text-2xl leading-none text-[#C9B48E]">
                I
              </span>
            </div>

            <div>
              <p className="text-[15px] font-semibold tracking-[0.32em] text-[#F7F6F2]">
                INVORA
              </p>
              <p className="mt-1 text-[9px] uppercase tracking-[0.28em] text-[#A8A69D]">
                Financial Workspace
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            className="rounded-lg p-2 text-white/45 hover:bg-white/5 hover:text-white lg:hidden"
          >
            <X size={20} />
          </button>
        </div>

        <div className="mb-8 rounded-2xl border border-white/[0.06] bg-white/[0.03] p-4">
          <p className="text-[10px] uppercase tracking-[0.22em] text-[#B49A72]">
            Workspace
          </p>
          <p className="mt-2 font-display text-[22px] leading-tight text-[#F4F1EA]">
            Business, beautifully managed.
          </p>
        </div>

        <p className="mb-3 px-2 text-[10px] uppercase tracking-[0.24em] text-white/35">
          Navigation
        </p>

        <nav className="flex-1 space-y-1.5">
          {navigation.map((item) => {
            const Icon = item.icon;

            return (
              <NavLink
                key={item.name}
                to={item.path}
                onClick={onClose}
                className={linkStyle}
              >
                {({ isActive }) => (
                  <>
                    <span
                      className={`flex h-8 w-8 items-center justify-center rounded-lg transition ${isActive
                        ? "bg-[#B49A72]/15 text-[#D8C7A4]"
                        : "text-[#B7B4AA] group-hover:text-[#F7F6F2]"
                        }`}
                    >
                      <Icon size={17} strokeWidth={1.8} />
                    </span>

                    <span className="font-medium">{item.name}</span>

                    {isActive && (
                      <span className="ml-auto h-1.5 w-1.5 rounded-full bg-[#B49A72]" />
                    )}
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>

        <div className="mt-8 space-y-1.5 border-t border-white/[0.08] pt-5">
          <p className="mb-3 px-2 text-[10px] uppercase tracking-[0.24em] text-white/35">
            System
          </p>

          <NavLink
            to="/settings"
            onClick={onClose}
            className={linkStyle}
          >
            {({ isActive }) => (
              <>
                <span
                  className={`flex h-8 w-8 items-center justify-center rounded-lg transition ${isActive
                    ? "bg-[#B49A72]/15 text-[#D8C7A4]"
                    : "text-[#B7B4AA] group-hover:text-[#F7F6F2]"
                    }`}
                >
                  <Settings size={17} strokeWidth={1.8} />
                </span>

                <span className="font-medium">Settings</span>
              </>
            )}
          </NavLink>

          <button
            type="button"
            onClick={handleLogout}
            className="group flex w-full items-center gap-3 rounded-xl px-4 py-3 text-[13px] text-[#CFCBC2]/70 transition hover:bg-[#A45D52]/10 hover:text-[#E8B9B1]"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg text-[#B7B4AA] transition group-hover:text-[#E8B9B1]">
              <LogOut size={17} strokeWidth={1.8} />
            </span>

            <span className="font-medium">Sign out</span>
          </button>
        </div>

        <div className="mt-6 rounded-2xl border border-[#B49A72]/15 bg-gradient-to-br from-[#B49A72]/10 to-transparent p-4">
          <div className="flex items-center gap-2 text-[11px] font-medium tracking-[0.08em] text-[#D8C7A4]">
            <Sparkles size={14} />
            Premium workspace
          </div>

          <p className="mt-2 text-[11px] leading-5 text-[#CFCBC2]/65">
            Keep clients, invoices, and payments in one calm, considered place.
          </p>
        </div>
      </aside>
    </>
  );
}

export default Sidebar;
