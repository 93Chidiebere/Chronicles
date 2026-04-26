import { Bell, Home, Handshake, Package, BarChart3, User, Download } from "lucide-react";
import { NavLink, useLocation, Outlet, Navigate, Link } from "react-router-dom";
import { useChroniclesStore } from "@/store/chroniclesStore";
import { cn } from "@/lib/utils";
import TaxFilingReminder from "@/components/TaxFilingReminder";

const tabs = [
  { to: "/dashboard", label: "Timeline", icon: Home },
  { to: "/agreements", label: "Agreements", icon: Handshake },
  { to: "/goods", label: "Goods", icon: Package },
  { to: "/ledger", label: "Ledger", icon: BarChart3 },
  { to: "/profile", label: "Me", icon: User },
];

const titleFor = (path: string) => {
  if (path.startsWith("/dashboard")) return "Timeline";
  if (path.startsWith("/agreements")) return "Agreements";
  if (path.startsWith("/goods")) return "Goods";
  if (path.startsWith("/ledger")) return "Ledger";
  if (path.startsWith("/profile")) return "Profile";
  if (path.startsWith("/contacts")) return "Contacts";
  return "";
};

export default function AppShell() {
  const isAuthed = useChroniclesStore((s) => s.isAuthenticated);
  const location = useLocation();
  if (!isAuthed) return <Navigate to="/" replace />;

  const title = titleFor(location.pathname);

  return (
    <div className="min-h-screen bg-background flex md:flex-row flex-col">
      {/* Desktop sidebar */}
      <aside className="hidden md:flex w-60 shrink-0 flex-col border-r border-[#2A2A2A] bg-[#0A0A0A] sticky top-0 h-screen">
        <div className="px-5 py-6">
          <h1 className="text-xl font-semibold text-[#00C853]">Chronicles</h1>
        </div>
        <nav className="px-3 flex-1 flex flex-col gap-1">
          {tabs.map((t) => (
            <NavLink
              key={t.to}
              to={t.to}
              className={({ isActive }) =>
                cn(
                  "flex items-center gap-3 px-3 py-3 rounded-xl text-sm transition-colors",
                  isActive
                    ? "bg-[#00C85320] text-[#00C853]"
                    : "text-[#F0F0F0] hover:bg-[#1A1A1A]"
                )
              }
            >
              <t.icon className="w-5 h-5" />
              {t.label}
            </NavLink>
          ))}
        </nav>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        {/* Top bar */}
        <header className="sticky top-0 z-20 bg-[#0A0A0A]/95 backdrop-blur border-b border-[#2A2A2A]">
          <div className="flex items-center justify-between px-5 h-14">
            <h1 className="text-lg font-semibold text-[#00C853]">Chronicles</h1>
            <div className="flex items-center gap-3">
              {title && (
                <span className="text-sm text-[#888888] font-medium">{title}</span>
              )}
              <Link
                to="/export"
                aria-label="Export & evidence"
                className="w-9 h-9 rounded-xl border border-[#2A2A2A] flex items-center justify-center text-[#F0F0F0] hover:bg-[#1A1A1A]"
              >
                <Download className="w-4 h-4" />
              </Link>
              <button
                aria-label="Notifications"
                className="w-9 h-9 rounded-xl border border-[#2A2A2A] flex items-center justify-center text-[#F0F0F0] hover:bg-[#1A1A1A]"
              >
                <Bell className="w-4 h-4" />
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 pb-24 md:pb-8">
          <TaxFilingReminder />
          <Outlet />
        </main>

        {/* Mobile bottom nav */}
        <nav className="md:hidden fixed bottom-0 inset-x-0 z-20 bg-[#0A0A0A] border-t border-[#2A2A2A]">
          <div className="grid grid-cols-5">
            {tabs.map((t) => (
              <NavLink
                key={t.to}
                to={t.to}
                className={({ isActive }) =>
                  cn(
                    "flex flex-col items-center justify-center gap-1 py-3 text-[11px]",
                    isActive ? "text-[#00C853]" : "text-[#888888]"
                  )
                }
              >
                <t.icon className="w-5 h-5" />
                {t.label}
              </NavLink>
            ))}
          </div>
        </nav>
      </div>
    </div>
  );
}
