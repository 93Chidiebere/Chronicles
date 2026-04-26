import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, X, Feather, Handshake, Package, BarChart3 } from "lucide-react";
import { useNavigate, useLocation } from "react-router-dom";
import EntrySheet from "./EntrySheet";
import AgreementCreateSheet from "./AgreementCreateSheet";
import GoodsCreateSheet from "./GoodsCreateSheet";
import LedgerEntrySheet from "./LedgerEntrySheet";

type SheetKind = null | "entry" | "agreement" | "goods" | "ledger";

export default function FabMenu() {
  const [open, setOpen] = useState(false);
  const [sheet, setSheet] = useState<SheetKind>(null);
  const nav = useNavigate();
  const { pathname } = useLocation();

  // Determine context based on the current route.
  // Timeline (/dashboard) gets the multi-option menu; other tabs get a
  // single-purpose FAB that directly opens the relevant create sheet.
  const context: "timeline" | "agreement" | "goods" | "ledger" =
    pathname.startsWith("/agreements")
      ? "agreement"
      : pathname.startsWith("/goods")
      ? "goods"
      : pathname.startsWith("/ledger")
      ? "ledger"
      : "timeline";

  const options = [
    {
      id: "entry",
      title: "Personal entry",
      desc: "A private record only you can see",
      icon: Feather,
      onClick: () => {
        setOpen(false);
        setSheet("entry");
      },
    },
    {
      id: "agreement",
      title: "New agreement",
      desc: "A shared record with other people",
      icon: Handshake,
      onClick: () => {
        setOpen(false);
        setSheet("agreement");
      },
    },
    {
      id: "goods",
      title: "Goods record",
      desc: "Track items handed over",
      icon: Package,
      onClick: () => {
        setOpen(false);
        setSheet("goods");
      },
    },
    {
      id: "ledger",
      title: "Log transaction",
      desc: "Record an inflow or outflow",
      icon: BarChart3,
      onClick: () => {
        setOpen(false);
        setSheet("ledger");
      },
    },
  ];

  const fabAriaLabel =
    context === "agreement"
      ? "New agreement"
      : context === "goods"
      ? "New goods thread"
      : context === "ledger"
      ? "Log transaction"
      : "New record";

  const handleFabClick = () => {
    if (context === "timeline") {
      setOpen(true);
    } else if (context === "agreement") {
      setSheet("agreement");
    } else if (context === "goods") {
      setSheet("goods");
    } else if (context === "ledger") {
      setSheet("ledger");
    }
  };

  return (
    <>
      <button
        aria-label={fabAriaLabel}
        onClick={handleFabClick}
        className="fixed z-30 bottom-24 md:bottom-8 right-5 md:right-8 w-14 h-14 rounded-full bg-[#0F4C3A] text-white flex items-center justify-center hover:bg-[#0d3d2f] transition-colors active:scale-95"
      >
        <Plus className="w-6 h-6" strokeWidth={2.5} />
      </button>

      <AnimatePresence>
        {open && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/60 z-40"
              onClick={() => setOpen(false)}
            />
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 30, stiffness: 280 }}
              className="fixed bottom-0 inset-x-0 z-50 bg-[#111111] border-t border-[#2A2A2A] rounded-t-2xl p-5 pb-8 max-w-2xl mx-auto"
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold">New record</h3>
                <button
                  onClick={() => setOpen(false)}
                  className="w-9 h-9 rounded-xl border border-[#2A2A2A] flex items-center justify-center"
                  aria-label="Close"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="flex flex-col gap-3">
                {options.map((opt) => (
                  <button
                    key={opt.id}
                    onClick={opt.onClick}
                    className="flex items-center gap-4 p-4 rounded-2xl bg-[#1A1A1A] border border-[#2A2A2A] hover:border-[#0F4C3A] transition-colors text-left"
                  >
                    <span className="w-10 h-10 rounded-xl bg-[rgba(15,76,58,0.2)] text-[#0F4C3A] flex items-center justify-center">
                      <opt.icon className="w-5 h-5" />
                    </span>
                    <span className="flex-1 min-w-0">
                      <span className="block text-[#F0F0F0] font-medium text-sm">
                        {opt.title}
                      </span>
                      <span className="block text-xs text-[#888888]">{opt.desc}</span>
                    </span>
                  </button>
                ))}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {sheet === "entry" && (
        <EntrySheet mode="create" onClose={() => setSheet(null)} />
      )}
      {sheet === "agreement" && (
        <AgreementCreateSheet
          onClose={() => setSheet(null)}
          onCreated={(id) => {
            setSheet(null);
            nav(`/agreements/${id}`);
          }}
        />
      )}
      {sheet === "goods" && (
        <GoodsCreateSheet
          onClose={() => setSheet(null)}
          onCreated={(id) => {
            setSheet(null);
            nav(`/goods/${id}`);
          }}
        />
      )}
      {sheet === "ledger" && (
        <LedgerEntrySheet onClose={() => setSheet(null)} />
      )}
    </>
  );
}
