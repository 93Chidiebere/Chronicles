import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Search, X } from "lucide-react";
import { CButton } from "@/components/ui-chronicles/Button";
import { CInput } from "@/components/ui-chronicles/Input";
import { useChroniclesStore, MOCK_USERS } from "@/store/chroniclesStore";
import { createGoodsThread } from "@/services/chroniclesService";
import { cn } from "@/lib/utils";

interface Props {
  onClose: () => void;
  onCreated: (id: string) => void;
}

interface Candidate {
  phone: string;
  displayName: string;
  handle?: string;
}

export default function GoodsCreateSheet({ onClose, onCreated }: Props) {
  const me = useChroniclesStore((s) => s.currentUser)!;
  const contacts = useChroniclesStore((s) => s.contacts);
  const [title, setTitle] = useState("");
  const [query, setQuery] = useState("");
  const [buyer, setBuyer] = useState<Candidate | null>(null);

  const lower = query.trim().toLowerCase();
  const isPhone = /^[+\d\s]+$/.test(query) && query.replace(/\D/g, "").length >= 4;

  const pool: Candidate[] = (() => {
    const map = new Map<string, Candidate>();
    contacts.forEach((c) => {
      if (c.phone === me.phone) return;
      map.set(c.phone, { phone: c.phone, displayName: c.displayName, handle: c.handle });
    });
    MOCK_USERS.forEach((u) => {
      if (u.phone === me.phone) return;
      if (!map.has(u.phone))
        map.set(u.phone, { phone: u.phone, displayName: u.displayName, handle: u.handle });
    });
    return Array.from(map.values());
  })();

  const filtered = !lower
    ? []
    : pool.filter((c) =>
        isPhone
          ? c.phone.includes(query.replace(/\s/g, ""))
          : c.displayName.toLowerCase().includes(lower) ||
            c.handle?.toLowerCase().includes(lower)
      );

  const submit = async () => {
    if (!title.trim() || !buyer) return;
    const r = await createGoodsThread(buyer.phone, title.trim());
    onCreated(r.id);
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/60 z-40"
        onClick={onClose}
      />
      <motion.div
        initial={{ y: "100%" }}
        animate={{ y: 0 }}
        exit={{ y: "100%" }}
        transition={{ type: "spring", damping: 30, stiffness: 280 }}
        className="fixed bottom-0 inset-x-0 z-50 bg-[#111111] border-t border-[#2A2A2A] rounded-t-2xl p-5 pb-8 max-w-2xl mx-auto max-h-[92vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold">New goods record</h3>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-xl border border-[#2A2A2A] flex items-center justify-center"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex flex-col gap-4">
          <CInput
            label="Title"
            placeholder="e.g. Order from Onitsha · Apr 2026"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />

          <div>
            <label className="block text-sm text-[#888888] mb-2">Buyer</label>
            {buyer ? (
              <div className="flex items-center gap-3 p-3 rounded-xl border border-[#00C853] bg-[#1A1A1A]">
                <div className="w-9 h-9 rounded-full bg-[#00C85320] text-[#00C853] flex items-center justify-center font-semibold">
                  {buyer.displayName.charAt(0)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium truncate">{buyer.displayName}</div>
                  <div className="text-xs text-[#888888] truncate">{buyer.phone}</div>
                </div>
                <button
                  onClick={() => setBuyer(null)}
                  className="text-xs text-[#888888] hover:text-[#FF3D3D]"
                >
                  Change
                </button>
              </div>
            ) : (
              <>
                <div className="relative">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#444444]" />
                  <CInput
                    placeholder="Search by phone number or name"
                    className="pl-10"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                  />
                </div>
                {lower && (
                  <div className="mt-3 flex flex-col gap-2">
                    {filtered.length === 0 ? (
                      <p className="text-xs text-[#888888]">No matches.</p>
                    ) : (
                      filtered.slice(0, 6).map((c) => (
                        <button
                          key={c.phone}
                          onClick={() => {
                            setBuyer(c);
                            setQuery("");
                          }}
                          className={cn(
                            "flex items-center gap-3 p-3 rounded-xl border border-[#2A2A2A] bg-[#1A1A1A] text-left hover:border-[#00C853] transition-colors"
                          )}
                        >
                          <div className="w-9 h-9 rounded-full bg-[#00C85320] text-[#00C853] flex items-center justify-center font-semibold">
                            {c.displayName.charAt(0)}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="text-sm font-medium truncate">
                              {c.displayName}
                            </div>
                            <div className="text-xs text-[#888888] truncate">
                              {c.handle ? `@${c.handle} · ` : ""}
                              {c.phone}
                            </div>
                          </div>
                          <span className="text-xs font-semibold text-[#00C853]">Add</span>
                        </button>
                      ))
                    )}
                  </div>
                )}
              </>
            )}
          </div>

          <CButton fullWidth onClick={submit} disabled={!title.trim() || !buyer}>
            Start record
          </CButton>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
