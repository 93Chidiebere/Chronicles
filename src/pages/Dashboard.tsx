import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Lock, Clock, MapPin } from "lucide-react";
import { useChroniclesStore } from "@/store/chroniclesStore";
import { lockEntry } from "@/services/chroniclesService";
import {
  ENTRY_LOCK_MS,
  formatChainTimestamp,
  formatCountdown,
} from "@/lib/format";
import FabMenu from "@/components/FabMenu";

export default function Dashboard() {
  const entries = useChroniclesStore((s) => s.entries);
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  // Auto-lock entries whose 2-minute window has expired
  useEffect(() => {
    entries.forEach((e) => {
      if (!e.isLocked) {
        const elapsed = now - new Date(e.createdAt).getTime();
        if (elapsed >= ENTRY_LOCK_MS) lockEntry(e.id);
      }
    });
  }, [now, entries]);

  const monthLabel = useMemo(
    () =>
      new Date().toLocaleDateString(undefined, {
        month: "long",
        year: "numeric",
      }),
    []
  );

  return (
    <div className="px-5 py-6 max-w-2xl mx-auto w-full relative">
      <div className="mb-6">
        <h2 className="text-2xl font-semibold">Timeline</h2>
        <p className="text-sm text-[#888888] mt-1">{monthLabel}</p>
      </div>

      {entries.length === 0 ? (
        <div className="rounded-2xl border border-[#2A2A2A] bg-[#111111] p-8 text-center">
          <p className="text-[#888888] text-sm">
            Your timeline is empty. Tap the + button to add your first record.
          </p>
        </div>
      ) : (
        <div className="relative pl-12">
          {/* Vertical chain line — 24px from left edge of page (px-5 + 4 = 24) */}
          <div className="absolute left-6 top-2 bottom-2 w-px bg-[#2A2A2A]" />

          <div className="flex flex-col gap-5">
            {entries.map((e, idx) => {
              const elapsed = now - new Date(e.createdAt).getTime();
              const msLeft = ENTRY_LOCK_MS - elapsed;
              const showCountdown = !e.isLocked && msLeft > 0;
              const isFirst = idx === entries.length - 1;
              return (
                <div key={e.id} className="relative">
                  {/* Dot */}
                  <span
                    className={
                      "absolute -left-[26px] top-5 w-2 h-2 rounded-full " +
                      (e.isLocked
                        ? "bg-[#00C853]"
                        : "border border-[#FFB300] bg-[#0A0A0A]")
                    }
                  />

                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.25 }}
                  >
                    <Link
                      to={`/entry/${e.id}`}
                      className="block bg-[#111111] border border-[#2A2A2A] rounded-2xl p-5 hover:border-[#00C85360] transition-colors"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-xs text-[#888888]">
                          {formatChainTimestamp(e.createdAt)}
                        </span>
                        {e.isLocked ? (
                          <span className="inline-flex items-center gap-1.5 bg-[#00C85320] text-[#00C853] rounded-full px-3 py-1 text-xs font-medium">
                            <Lock className="w-3 h-3" /> Locked
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 bg-[#FFB30020] text-[#FFB300] rounded-full px-3 py-1 text-xs font-medium">
                            <Clock className="w-3 h-3" /> Editable ·{" "}
                            {formatCountdown(msLeft)}
                          </span>
                        )}
                      </div>

                      <p className="mt-3 text-[#F0F0F0] text-sm leading-relaxed">
                        {e.content.length > 140
                          ? e.content.slice(0, 140) + "..."
                          : e.content}
                      </p>

                      <div className="mt-4 flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono text-xs text-[#444444] bg-[#1A1A1A] rounded-lg px-2 py-1">
                            #{e.hash}
                          </span>
                          {e.signals
                            .filter((s) => s.type === "location")
                            .map((s, i) => (
                              <span
                                key={i}
                                className="inline-flex items-center gap-1 text-xs text-[#00C853] bg-[#00C85320] rounded-lg px-2 py-1"
                              >
                                <MapPin className="w-3 h-3" /> {s.value}
                              </span>
                            ))}
                        </div>
                      </div>
                    </Link>
                  </motion.div>

                  <p className="mt-3 ml-1 text-[11px] text-[#444444]">
                    {isFirst ? "Genesis record" : "Linked to previous record"}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <FabMenu />
    </div>
  );
}
