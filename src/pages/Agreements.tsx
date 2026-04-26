import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useChroniclesStore, type Agreement, type Participant } from "@/store/chroniclesStore";
import { formatRelative } from "@/lib/format";
import FabMenu from "@/components/FabMenu";
import { cn } from "@/lib/utils";

type Filter = "all" | "active" | "sealed" | "pending";

const FILTERS: { id: Filter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "active", label: "Active" },
  { id: "sealed", label: "Sealed" },
  { id: "pending", label: "Pending" },
];

export default function Agreements() {
  const agreements = useChroniclesStore((s) => s.agreements);
  const [filter, setFilter] = useState<Filter>("all");

  const filtered = useMemo(() => {
    return agreements.filter((a) => {
      if (filter === "all") return true;
      if (filter === "sealed") return a.chainStatus === "locked";
      if (filter === "pending") return a.chainStatus === "pending";
      if (filter === "active") return a.chainStatus !== "locked";
      return true;
    });
  }, [agreements, filter]);

  return (
    <div className="px-5 py-6 max-w-2xl mx-auto w-full relative">
      <h2 className="text-2xl font-semibold mb-4">Agreements</h2>

      <div className="-mx-1 mb-5 overflow-x-auto">
        <div className="flex gap-2 px-1 min-w-max">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              onClick={() => setFilter(f.id)}
              className={cn(
                "rounded-full px-4 py-1.5 text-xs font-medium transition-colors whitespace-nowrap",
                filter === f.id
                  ? "bg-[#00C853] text-black"
                  : "bg-[#1A1A1A] border border-[#2A2A2A] text-[#888888] hover:text-[#F0F0F0]"
              )}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-[#2A2A2A] bg-[#111111] p-8 text-center">
          <p className="text-[#888888] text-sm">
            No agreements here yet. Tap the + button to start one.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {filtered.map((a) => (
            <AgreementCard key={a.id} a={a} />
          ))}
        </div>
      )}

      <FabMenu />
    </div>
  );
}

function AgreementCard({ a }: { a: Agreement }) {
  const accepted = a.participants.filter((p) => p.status === "accepted").length;
  const total = a.participants.length;

  let badgeText = "";
  let badgeClass = "";
  if (a.chainStatus === "locked") {
    badgeText = "All sealed";
    badgeClass = "bg-[#00C85320] text-[#00C853]";
  } else if (accepted > 0) {
    badgeText = `${accepted} of ${total} accepted`;
    badgeClass = "bg-[#FFB30020] text-[#FFB300]";
  } else {
    badgeText = "Awaiting responses";
    badgeClass = "bg-[#2A2A2A] text-[#888888]";
  }

  return (
    <Link
      to={`/agreements/${a.id}`}
      className="block bg-[#111111] border border-[#2A2A2A] rounded-2xl p-5 hover:border-[#00C85360] transition-colors"
    >
      <div className="flex items-start justify-between gap-3">
        <h3 className="font-semibold text-[#F0F0F0] leading-snug">{a.title}</h3>
        <span
          className={cn(
            "shrink-0 rounded-full px-3 py-1 text-xs font-medium",
            badgeClass
          )}
        >
          {badgeText}
        </span>
      </div>

      <div className="mt-3 flex items-center gap-1.5">
        {a.participants.slice(0, 4).map((p, i) => (
          <Avatar key={p.phone} p={p} index={i} />
        ))}
        {a.participants.length > 4 && (
          <span className="ml-1 text-xs text-[#888888]">
            +{a.participants.length - 4}
          </span>
        )}
      </div>

      <div className="mt-4 flex items-center justify-between gap-2 flex-wrap">
        <span className="font-mono text-xs text-[#444444] bg-[#1A1A1A] rounded-lg px-2 py-1">
          #{a.hash}
        </span>
        <span className="text-xs text-[#888888]">{formatRelative(a.createdAt)}</span>
      </div>
    </Link>
  );
}

function Avatar({ p, index }: { p: Participant; index: number }) {
  const colors: Record<Participant["status"], string> = {
    accepted: "bg-[#00C85320] text-[#00C853] border-[#00C853]",
    pending: "bg-[#FFB30020] text-[#FFB300] border-[#FFB300]",
    declined: "bg-[#FF3D3D20] text-[#FF3D3D] border-[#FF3D3D]",
  };
  return (
    <span
      className={cn(
        "w-7 h-7 rounded-full border flex items-center justify-center text-[11px] font-semibold",
        colors[p.status]
      )}
      style={{ marginLeft: index === 0 ? 0 : -6, zIndex: 10 - index }}
      title={`${p.displayName} · ${p.status}`}
    >
      {p.displayName.charAt(0).toUpperCase()}
    </span>
  );
}
