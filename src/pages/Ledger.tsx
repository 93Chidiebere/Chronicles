import { useMemo, useState } from "react";
import { AnimatePresence } from "framer-motion";
import { Plus, ArrowDownLeft, ArrowUpRight, ChevronLeft, ChevronRight, BarChart3 } from "lucide-react";
import { toast } from "sonner";
import { useChroniclesStore, TX_LABELS, TAXABLE_INFLOWS, DEDUCTIBLE_OUTFLOWS, type LedgerEntry } from "@/store/chroniclesStore";
import { formatNaira } from "@/lib/currency";
import LedgerEntrySheet from "@/components/LedgerEntrySheet";
import EmptyState from "@/components/EmptyState";
import PageTransition from "@/components/PageTransition";

type Tab = "transactions" | "tax";
type Filter = "all" | "in" | "out" | "taxable";

const monthLabel = (d: Date) =>
  d.toLocaleDateString(undefined, { month: "long", year: "numeric" });

export default function Ledger() {
  const ledger = useChroniclesStore((s) => s.ledgerEntries);
  const user = useChroniclesStore((s) => s.currentUser);
  const [tab, setTab] = useState<Tab>("transactions");
  const [filter, setFilter] = useState<Filter>("all");
  const [sheetOpen, setSheetOpen] = useState(false);
  const [monthOffset, setMonthOffset] = useState(0); // 0 = current

  // ===== Summary strip (this month) =====
  const thisMonth = useMemo(() => {
    const now = new Date();
    const y = now.getFullYear();
    const m = now.getMonth();
    const inMonth = ledger.filter((e) => {
      const d = new Date(e.date);
      return d.getFullYear() === y && d.getMonth() === m;
    });
    const inflow = inMonth.filter((e) => e.direction === "inflow").reduce((s, e) => s + e.amount, 0);
    const outflow = inMonth.filter((e) => e.direction === "outflow").reduce((s, e) => s + e.amount, 0);
    return { inflow, outflow, net: inflow - outflow };
  }, [ledger]);

  // ===== Filtered transactions list =====
  const filtered = useMemo(() => {
    const sorted = [...ledger].sort((a, b) => +new Date(b.date) - +new Date(a.date));
    if (filter === "in") return sorted.filter((e) => e.direction === "inflow");
    if (filter === "out") return sorted.filter((e) => e.direction === "outflow");
    if (filter === "taxable") return sorted.filter((e) => e.isTaxable || e.isDeductible);
    return sorted;
  }, [ledger, filter]);

  // ===== Tax summary (selected month) =====
  const taxMonthDate = useMemo(() => {
    const d = new Date();
    d.setMonth(d.getMonth() - monthOffset);
    d.setDate(1);
    return d;
  }, [monthOffset]);

  const taxFigures = useMemo(() => computeTaxForMonth(ledger, taxMonthDate), [ledger, taxMonthDate]);

  const downloadFirsReport = () => {
    const period = monthLabel(taxMonthDate);
    const payload = {
      product: "Chronicles",
      period,
      generated: new Date().toISOString(),
      taxpayer_phone: user?.phone ?? "",
      gross_taxable_income: taxFigures.gross,
      deductible_expenses: taxFigures.deductible,
      net_taxable: taxFigures.net,
      currency: "NGN",
      entries: taxFigures.entries,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `chronicles-firs-${period.replace(/\s+/g, "-").toLowerCase()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast("FIRS report downloaded");
  };

  return (
    <PageTransition>
      <div className="px-5 py-6 max-w-2xl mx-auto w-full relative">
        <div className="mb-5">
          <h2 className="text-2xl font-semibold">Ledger</h2>
        </div>

        {/* Summary strip */}
        <div className="flex gap-3 overflow-x-auto pb-1 -mx-1 px-1 mb-5">
          <StatCard label="This month in" value={`+${formatNaira(thisMonth.inflow)}`} tone="green" />
          <StatCard label="This month out" value={`-${formatNaira(thisMonth.outflow)}`} tone="red" />
          <StatCard
            label="Net"
            value={`${thisMonth.net >= 0 ? "+" : "-"}${formatNaira(Math.abs(thisMonth.net))}`}
            tone={thisMonth.net >= 0 ? "green" : "red"}
          />
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-5 border-b border-[#2A2A2A]">
          {(["transactions", "tax"] as Tab[]).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
                className={
                  "px-3 py-2.5 text-sm font-medium -mb-px border-b-2 transition-colors " +
                  (tab === t ? "border-[#0F4C3A] text-[#0F4C3A]" : "border-transparent text-[#888888]")
                }
            >
              {t === "transactions" ? "Transactions" : "Tax summary"}
            </button>
          ))}
        </div>

        {tab === "transactions" ? (
          <>
            {/* Filter pills */}
            <div className="flex gap-2 overflow-x-auto pb-2 mb-4">
              {([
                ["all", "All"],
                ["in", "Inflows"],
                ["out", "Outflows"],
                ["taxable", "Taxable"],
              ] as [Filter, string][]).map(([k, label]) => (
                <button
                  key={k}
                  onClick={() => setFilter(k)}
                  className={
                    "shrink-0 px-3.5 py-1.5 rounded-full text-xs font-medium border transition-colors " +
                    (filter === k
                      ? "bg-[#0F4C3A] text-white border-[#0F4C3A]"
                      : "bg-[#1A1A1A] text-[#888888] border-[#2A2A2A]")
                  }
                >
                  {label}
                </button>
              ))}
            </div>

            {filtered.length === 0 ? (
              <EmptyState
                icon={BarChart3}
                title="No transactions yet"
                description="Log your first inflow or outflow to start your ledger."
                action={
                  <button
                    onClick={() => setSheetOpen(true)}
                    className="bg-[#0F4C3A] text-white rounded-xl px-4 py-2.5 text-sm font-semibold"
                  >
                    Log transaction
                  </button>
                }
              />
            ) : (
              <div className="flex flex-col gap-3">
                {filtered.map((e) => (
                  <LedgerRow key={e.id} entry={e} />
                ))}
              </div>
            )}
          </>
        ) : (
          <TaxSummary
            monthDate={taxMonthDate}
            monthOffset={monthOffset}
            onPrev={() => setMonthOffset((o) => Math.min(6, o + 1))}
            onNext={() => setMonthOffset((o) => Math.max(0, o - 1))}
            figures={taxFigures}
            onDownload={downloadFirsReport}
          />
        )}

        {/* FAB */}
        <button
          aria-label="Log transaction"
          onClick={() => setSheetOpen(true)}
          className="fixed z-30 bottom-24 md:bottom-8 right-5 md:right-8 w-14 h-14 rounded-full bg-[#0F4C3A] text-white flex items-center justify-center hover:bg-[#0d3d2f] transition-colors active:scale-95"
        >
          <Plus className="w-6 h-6" strokeWidth={2.5} />
        </button>

        <AnimatePresence>
          {sheetOpen && <LedgerEntrySheet onClose={() => setSheetOpen(false)} />}
        </AnimatePresence>
      </div>
    </PageTransition>
  );
}

function StatCard({ label, value, tone }: { label: string; value: string; tone: "green" | "red" }) {
  const color = tone === "green" ? "text-[#0F4C3A]" : "text-[#FF3D3D]";
  return (
    <div className="shrink-0 min-w-[160px] bg-[#111111] border border-[#2A2A2A] rounded-2xl p-4">
      <p className="text-xs text-[#888888]">{label}</p>
      <p className={"mt-1 text-lg font-semibold " + color}>{value}</p>
    </div>
  );
}

function LedgerRow({ entry }: { entry: LedgerEntry }) {
  const isIn = entry.direction === "inflow";
  const dotColor = entry.isTaxable || entry.isDeductible ? "bg-[#0F4C3A]" : "bg-[#444444]";
  return (
    <div className="bg-[#111111] border border-[#2A2A2A] rounded-2xl p-4">
      <div className="flex items-start gap-3">
        <span
          className={
            "w-9 h-9 rounded-xl flex items-center justify-center shrink-0 " +
            (isIn ? "bg-[#0F4C3A20] text-[#0F4C3A]" : "bg-[#FF3D3D20] text-[#FF3D3D]")
          }
        >
          {isIn ? <ArrowDownLeft className="w-4 h-4" /> : <ArrowUpRight className="w-4 h-4" />}
        </span>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-[#F0F0F0] truncate">{entry.description}</p>
          <div className="flex items-center gap-2 mt-1 flex-wrap">
            <span className="text-[10px] uppercase tracking-wide text-[#888888] bg-[#1A1A1A] border border-[#2A2A2A] rounded-md px-2 py-0.5">
              {TX_LABELS[entry.transactionType]}
            </span>
            {entry.counterparty && (
              <span className="text-xs text-[#444444]">· {entry.counterparty}</span>
            )}
          </div>
        </div>
        <p className={"text-sm font-semibold shrink-0 " + (isIn ? "text-[#0F4C3A]" : "text-[#FF3D3D]")}>
          {isIn ? "+" : "-"}
          {formatNaira(entry.amount)}
        </p>
      </div>
      <div className="flex items-center justify-between mt-3 text-xs text-[#888888]">
        <span>{new Date(entry.date).toLocaleDateString(undefined, { day: "2-digit", month: "short", year: "numeric" })}</span>
        <span className="flex items-center gap-1.5">
          <span className={"w-2 h-2 rounded-full " + dotColor} />
          {entry.isTaxable ? "Taxable" : entry.isDeductible ? "Deductible" : "Non-taxable"}
        </span>
      </div>
    </div>
  );
}

function TaxSummary({
  monthDate,
  monthOffset,
  onPrev,
  onNext,
  figures,
  onDownload,
}: {
  monthDate: Date;
  monthOffset: number;
  onPrev: () => void;
  onNext: () => void;
  figures: ReturnType<typeof computeTaxForMonth>;
  onDownload: () => void;
}) {
  return (
    <div>
      <div className="flex items-center justify-between mb-5 bg-[#111111] border border-[#2A2A2A] rounded-2xl px-3 py-2">
        <button
          onClick={onPrev}
          disabled={monthOffset >= 6}
          className="w-9 h-9 rounded-xl flex items-center justify-center text-[#F0F0F0] hover:bg-[#1A1A1A] disabled:opacity-30"
          aria-label="Previous month"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <p className="text-sm font-medium">{monthLabel(monthDate)}</p>
        <button
          onClick={onNext}
          disabled={monthOffset === 0}
          className="w-9 h-9 rounded-xl flex items-center justify-center text-[#F0F0F0] hover:bg-[#1A1A1A] disabled:opacity-30"
          aria-label="Next month"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3 mb-5">
        <TaxCard label="Gross taxable income" value={formatNaira(figures.gross)} color="text-[#0F4C3A]" />
        <TaxCard label="Deductible expenses" value={formatNaira(figures.deductible)} color="text-[#FFB300]" />
        <TaxCard label="Net taxable" value={formatNaira(figures.net)} color="text-[#F0F0F0]" />
        <TaxCard label="Non-taxable inflows" value={formatNaira(figures.nonTaxable)} color="text-[#888888]" />
      </div>

      <p className="text-xs text-[#888888] mb-5 leading-relaxed">
        This summary helps you prepare for filing. Always verify with a qualified tax professional before submitting to FIRS.
      </p>

      <button
        onClick={onDownload}
        className="w-full bg-[#0F4C3A] text-white rounded-2xl py-3.5 font-semibold hover:bg-[#0d3d2f] transition-colors"
      >
        Generate FIRS report
      </button>
    </div>
  );
}

function TaxCard({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div className="bg-[#111111] border border-[#2A2A2A] rounded-2xl p-4">
      <p className="text-xs text-[#888888]">{label}</p>
      <p className={"mt-1 text-lg font-semibold " + color}>{value}</p>
    </div>
  );
}

export function computeTaxForMonth(ledger: LedgerEntry[], monthDate: Date) {
  const y = monthDate.getFullYear();
  const m = monthDate.getMonth();
  const entries = ledger.filter((e) => {
    const d = new Date(e.date);
    return d.getFullYear() === y && d.getMonth() === m;
  });
  const taxableEntries = entries.filter((e) => e.isTaxable);
  const deductibleEntries = entries.filter((e) => e.isDeductible);
  const gross = taxableEntries.reduce((s, e) => s + e.amount, 0);
  const deductible = deductibleEntries.reduce((s, e) => s + e.amount, 0);
  const nonTaxable = entries
    .filter((e) => e.direction === "inflow" && !e.isTaxable)
    .reduce((s, e) => s + e.amount, 0);
  return { gross, deductible, net: Math.max(0, gross - deductible), nonTaxable, entries };
}
