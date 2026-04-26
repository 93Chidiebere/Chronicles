import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useChroniclesStore, type GoodsThread } from "@/store/chroniclesStore";
import { getDisplayName } from "@/services/chroniclesService";
import { formatRelative } from "@/lib/format";
import { formatNaira } from "@/lib/currency";
import FabMenu from "@/components/FabMenu";
import EmptyState from "@/components/EmptyState";
import PageTransition from "@/components/PageTransition";
import { cn } from "@/lib/utils";
import { Package } from "lucide-react";

type Filter = "all" | "open" | "completed";

const FILTERS: { id: Filter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "open", label: "Open" },
  { id: "completed", label: "Completed" },
];

export default function Goods() {
  const threads = useChroniclesStore((s) => s.goodsThreads);
  const [filter, setFilter] = useState<Filter>("all");

  const filtered = useMemo(
    () =>
      threads.filter((t) => {
        if (filter === "all") return true;
        if (filter === "completed") return t.status === "completed";
        return t.status === "open";
      }),
    [threads, filter]
  );

  return (
    <PageTransition>
      <div className="px-5 py-6 max-w-2xl mx-auto w-full relative">
        <h2 className="text-2xl font-semibold mb-4">Goods</h2>

        <div className="-mx-1 mb-5 overflow-x-auto">
          <div className="flex gap-2 px-1 min-w-max">
            {FILTERS.map((f) => (
              <button
                key={f.id}
                onClick={() => setFilter(f.id)}
                className={cn(
                  "rounded-full px-4 py-1.5 text-xs font-medium transition-colors whitespace-nowrap",
                  filter === f.id
                    ? "bg-[#0F4C3A] text-white"
                    : "bg-[#1A1A1A] border border-[#2A2A2A] text-[#888888] hover:text-[#F0F0F0]"
                )}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            icon={Package}
            title="No goods threads yet"
            description="Start one to record a trade with photos and agreed prices."
          />
        ) : (
          <div className="flex flex-col gap-4">
            {filtered.map((t) => (
              <ThreadCard key={t.id} t={t} />
            ))}
          </div>
        )}

        <FabMenu />
      </div>
    </PageTransition>
  );
}

function ThreadCard({ t }: { t: GoodsThread }) {
  const me = useChroniclesStore((s) => s.currentUser);
  const itemMessages = t.messages.filter((m) => m.type === "goods_item");
  const agreedItems = itemMessages.filter(
    (m) => typeof m.agreedPrice === "number" && m.isLocked
  );
  const totalAgreed = agreedItems.reduce(
    (s, m) => s + (m.agreedPrice ?? 0),
    0
  );

  const otherPhone = me?.phone === t.initiator ? t.participant : t.initiator;
  const myName = me ? me.displayName : "You";
  const otherName = getDisplayName(otherPhone);

  // Last non-checkpoint message preview
  const lastMsg = [...t.messages]
    .reverse()
    .find((m) => m.type !== "lock_checkpoint");
  const preview = lastMsg
    ? lastMsg.type === "goods_item"
      ? `📦 ${lastMsg.itemDescription}`
      : lastMsg.type === "counter_offer"
      ? `Offered ₦${(lastMsg.counterPrice ?? 0).toLocaleString()}`
      : lastMsg.type === "price_accepted"
      ? `✓ Accepted ₦${(lastMsg.agreedPrice ?? 0).toLocaleString()}`
      : lastMsg.content ?? ""
    : "No messages yet";

  const statusBadge =
    t.status === "completed"
      ? { text: "Completed", cls: "bg-[rgba(15,76,58,0.2)] text-[#0F4C3A]" }
      : t.status === "disputed"
      ? { text: "Disputed", cls: "bg-[#FF3D3D20] text-[#FF3D3D]" }
      : { text: "Open", cls: "bg-[#FFB30020] text-[#FFB300]" };

  return (
    <Link
      to={`/goods/${t.id}`}
      className="block bg-[#111111] border border-[#2A2A2A] rounded-2xl p-5 hover:border-[#0F4C3A] transition-colors"
    >
      <div className="flex items-start justify-between gap-3">
        <h3 className="font-semibold text-[#F0F0F0] leading-snug">{t.title}</h3>
        <span
          className={cn(
            "shrink-0 rounded-full px-3 py-1 text-xs font-medium",
            statusBadge.cls
          )}
        >
          {statusBadge.text}
        </span>
      </div>

      <p className="mt-2 text-xs text-[#888888]">
        {myName} ↔ {otherName}
      </p>
      <p className="mt-1 text-xs text-[#888888]">
        {itemMessages.length} {itemMessages.length === 1 ? "item" : "items"} ·{" "}
        {agreedItems.length} agreed
      </p>

      <p className="mt-3 text-sm text-[#888888] line-clamp-1">{preview}</p>

      <div className="mt-4 flex items-center justify-between gap-2 flex-wrap">
        <span className="font-mono text-xs text-[#444444] bg-[#1A1A1A] rounded-lg px-2 py-1">
          #{t.hash}
        </span>
        {t.invoiceGenerated && totalAgreed > 0 ? (
          <span className="text-sm font-semibold text-[#0F4C3A]">
            {formatNaira(totalAgreed)}
          </span>
        ) : (
          <span className="text-xs text-[#888888]">
            {formatRelative(t.createdAt)}
          </span>
        )}
      </div>
    </Link>
  );
}
