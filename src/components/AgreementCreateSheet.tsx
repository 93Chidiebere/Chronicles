import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Search, UserPlus } from "lucide-react";
import { CButton } from "@/components/ui-chronicles/Button";
import { CInput } from "@/components/ui-chronicles/Input";
import { useChroniclesStore, MOCK_USERS } from "@/store/chroniclesStore";
import { createAgreement } from "@/services/chroniclesService";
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

export default function AgreementCreateSheet({ onClose, onCreated }: Props) {
  const me = useChroniclesStore((s) => s.currentUser)!;
  const contacts = useChroniclesStore((s) => s.contacts);
  const [step, setStep] = useState<1 | 2>(1);
  const [title, setTitle] = useState("");
  const [terms, setTerms] = useState("");
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState<Candidate[]>([]);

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
      if (!map.has(u.phone)) map.set(u.phone, { phone: u.phone, displayName: u.displayName, handle: u.handle });
    });
    return Array.from(map.values());
  })();

  const filtered = !lower
    ? []
    : pool.filter((c) => {
        if (isPhone) return c.phone.includes(query.replace(/\s/g, ""));
        return (
          c.displayName.toLowerCase().includes(lower) ||
          c.handle?.toLowerCase().includes(lower)
        );
      });

  const isPicked = (p: string) => picked.some((x) => x.phone === p);
  const togglePick = (c: Candidate) =>
    setPicked((prev) =>
      isPicked(c.phone) ? prev.filter((x) => x.phone !== c.phone) : [...prev, c]
    );

  const submit = async () => {
    const a = await createAgreement(title.trim(), terms.trim(), picked.map((p) => p.phone));
    onCreated(a.id);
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
          <h3 className="text-lg font-semibold">
            {step === 1 ? "New agreement" : "Add participants"}
          </h3>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-xl border border-[#2A2A2A] flex items-center justify-center"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex gap-2 mb-5">
          {[1, 2].map((i) => (
            <div
              key={i}
              className={cn(
                "h-1.5 rounded-full flex-1",
                step >= i ? "bg-[#00C853]" : "bg-[#2A2A2A]"
              )}
            />
          ))}
        </div>

        {step === 1 ? (
          <div className="flex flex-col gap-4">
            <CInput
              label="Title"
              placeholder="e.g. Ajo rotation — May 2026"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
            <div>
              <label className="block text-sm text-[#888888] mb-2">Terms</label>
              <textarea
                rows={6}
                value={terms}
                onChange={(e) => setTerms(e.target.value)}
                placeholder="Write the agreement terms in plain language..."
                className="w-full bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl text-[#F0F0F0] placeholder-[#444444] p-4 outline-none focus:border-[#00C853] resize-y text-sm leading-relaxed"
              />
            </div>
            <CButton
              fullWidth
              onClick={() => setStep(2)}
              disabled={!title.trim() || !terms.trim()}
            >
              Continue
            </CButton>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            <p className="text-sm text-[#888888]">
              Who is part of this agreement?
            </p>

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
              <div className="flex flex-col gap-2">
                {filtered.length === 0 ? (
                  <p className="text-xs text-[#888888] py-2">No matches.</p>
                ) : (
                  filtered.slice(0, 6).map((c) => (
                    <button
                      key={c.phone}
                      onClick={() => togglePick(c)}
                      className={cn(
                        "flex items-center gap-3 p-3 rounded-xl border bg-[#1A1A1A] text-left transition-colors",
                        isPicked(c.phone)
                          ? "border-[#00C853]"
                          : "border-[#2A2A2A] hover:border-[#00C853]"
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
                      <span
                        className={cn(
                          "text-xs font-semibold",
                          isPicked(c.phone) ? "text-[#00C853]" : "text-[#888888]"
                        )}
                      >
                        {isPicked(c.phone) ? "Added" : "Add"}
                      </span>
                    </button>
                  ))
                )}
              </div>
            )}

            <div>
              <p className="text-xs uppercase tracking-wider text-[#888888] mb-2">
                Participants ({picked.length + 1})
              </p>
              <div className="flex flex-wrap gap-2">
                <Chip label={`${me.displayName} (You)`} fixed />
                {picked.map((p) => (
                  <Chip
                    key={p.phone}
                    label={p.displayName}
                    onRemove={() => togglePick(p)}
                  />
                ))}
              </div>
            </div>

            <CButton fullWidth onClick={submit}>
              <UserPlus className="w-4 h-4" /> Create agreement
            </CButton>
          </div>
        )}
      </motion.div>
    </AnimatePresence>
  );
}

function Chip({
  label,
  onRemove,
  fixed,
}: {
  label: string;
  onRemove?: () => void;
  fixed?: boolean;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs",
        fixed
          ? "bg-[#00C85320] text-[#00C853]"
          : "bg-[#1A1A1A] border border-[#2A2A2A] text-[#F0F0F0]"
      )}
    >
      <span className="w-5 h-5 rounded-full bg-[#00C85320] text-[#00C853] flex items-center justify-center text-[10px] font-semibold">
        {label.charAt(0)}
      </span>
      {label}
      {onRemove && (
        <button onClick={onRemove} aria-label="Remove" className="text-[#888888] hover:text-[#FF3D3D]">
          <X className="w-3 h-3" />
        </button>
      )}
    </span>
  );
}
