
import { useState, type ReactNode } from "react";
import { Menu } from "lucide-react";

import Sidebar from "../components/Sidebar";
import Navbar from "../components/Navbar";

interface DashboardLayoutProps {
  children: ReactNode;
}

function DashboardLayout({ children }: DashboardLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(false);

  const closeSidebar = (): void => setSidebarOpen(false);

  return (
    <div className="min-h-screen bg-[#F7F6F2] text-[#171916]">
      <Sidebar isOpen={sidebarOpen} onClose={closeSidebar} />

      <div className="min-h-screen lg:ml-[280px]">
        <div className="fixed left-4 top-4 z-30 lg:hidden">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open navigation menu"
            aria-expanded={sidebarOpen}
            className="flex h-11 w-11 items-center justify-center rounded-full border border-[#E9E7E0] bg-white/95 text-[#171916] shadow-sm backdrop-blur transition hover:border-[#B49A72] hover:text-[#B49A72]"
          >
            <Menu size={20} />
          </button>
        </div>

        <Navbar />

        <main className="w-full min-w-0 px-4 pb-8 pt-20 sm:px-6 lg:px-10 lg:pt-8">
          <div className="mx-auto w-full max-w-[1600px]">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}

export default DashboardLayout;
