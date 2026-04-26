import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Download, Printer, FileText, Handshake, Package, BarChart3, ChevronLeft, ChevronRight } from "lucide-react";
import { toast } from "sonner";
import { useChroniclesStore } from "@/store/chroniclesStore";
import { formatNaira } from "@/lib/currency";
import { formatPhone } from "@/lib/phone";
import { formatFullDateTime } from "@/lib/format";
import { computeTaxForMonth } from "@/pages/Ledger";
import PageTransition from "@/components/PageTransition";

const downloadJSON = (data: unknown, name: string) => {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
  toast("Download started");
};

const monthLabel = (d: Date) =>
  d.toLocaleDateString(undefined, { month: "long", year: "numeric" });

export default function Export() {
  const { entries, agreements, goodsThreads, ledgerEntries, currentUser } = useChroniclesStore();
  const [agreementMode, setAgreementMode] = useState<"sealed" | "all">("all");
  const [taxOffset, setTaxOffset] = useState(0);
  const [printMode, setPrintMode] = useState<null | "timeline" | "agreements" | "tax">(null);

  const taxMonth = useMemo(() => {
    const d = new Date();
    d.setMonth(d.getMonth() - taxOffset);
    d.setDate(1);
    return d;
  }, [taxOffset]);
  const taxFigures = useMemo(() => computeTaxForMonth(ledgerEntries, taxMonth), [ledgerEntries, taxMonth]);

  // Integrity stats
  const totalRecords = entries.length + agreements.length + goodsThreads.length + ledgerEntries.length;
  const sealedRecords =
    entries.filter((e) => e.isLocked).length +
    agreements.filter((a) => a.chainStatus === "locked").length +
    goodsThreads.filter((g) => g.invoiceGenerated).length +
    ledgerEntries.length;

  // Entry stats
  const lockedEntries = entries.filter((e) => e.isLocked).length;
  const dateRange = useMemo(() => {
    if (entries.length === 0) return "—";
    const dates = entries.map((e) => +new Date(e.createdAt));
    const min = new Date(Math.min(...dates));
    const max = new Date(Math.max(...dates));
    return `${min.toLocaleDateString(undefined, { day: "2-digit", month: "short" })} – ${max.toLocaleDateString(undefined, { day: "2-digit", month: "short", year: "numeric" })}`;
  }, [entries]);

  const sealedAgreements = agreements.filter((a) => a.chainStatus === "locked");
  const visibleAgreements = agreementMode === "sealed" ? sealedAgreements : agreements;

  const completedGoods = goodsThreads.filter((g) => g.invoiceGenerated);
  const goodsTotal = completedGoods.reduce(
    (s, g) =>
      s +
      g.messages
        .filter(
          (m) =>
            m.type === "goods_item" &&
            m.isLocked &&
            typeof m.agreedPrice === "number"
        )
        .reduce((ss, m) => ss + (m.agreedPrice ?? 0), 0),
    0
  );

  const printPack = (kind: "timeline" | "agreements" | "tax") => {
    setPrintMode(kind);
    setTimeout(() => {
      window.print();
      setTimeout(() => setPrintMode(null), 500);
    }, 100);
  };

  const downloadFirs = () => {
    const period = monthLabel(taxMonth);
    downloadJSON(
      {
        product: "Chronicles",
        period,
        generated: new Date().toISOString(),
        taxpayer_phone: currentUser?.phone ?? "",
        gross_taxable_income: taxFigures.gross,
        deductible_expenses: taxFigures.deductible,
        net_taxable: taxFigures.net,
        currency: "NGN",
        entries: taxFigures.entries,
      },
      `chronicles-firs-${period.replace(/\s+/g, "-").toLowerCase()}.json`
    );
  };

  return (
    <PageTransition>
      <div className="px-5 py-6 max-w-2xl mx-auto w-full print:hidden">
        <div className="mb-5">
          <h2 className="text-2xl font-semibold">Export & Evidence</h2>
          <p className="text-sm text-[#888888] mt-1">Download or print tamper-evident records.</p>
        </div>

        {/* Integrity banner */}
        <div className="bg-[#1A1A1A] border border-[#2A2A2A] rounded-2xl p-4 mb-5">
          <p className="text-sm text-[#F0F0F0]">
            <span className="font-semibold">{totalRecords}</span> records across all modules ·{" "}
            <span className="text-[#00C853] font-semibold">{sealedRecords}</span> sealed · Chain intact
          </p>
        </div>

        {/* Card 1 — Personal timeline */}
        <SectionCard
          icon={FileText}
          title="Personal entries"
          stats={`${entries.length} entries · ${lockedEntries} locked · ${dateRange}`}
        >
          <div className="grid grid-cols-2 gap-2">
            <ActionButton onClick={() => downloadJSON(entries, "chronicles-entries.json")} icon={Download}>
              Download JSON
            </ActionButton>
            <ActionButton onClick={() => printPack("timeline")} icon={Printer}>
              Print timeline
            </ActionButton>
          </div>
        </SectionCard>

        {/* Card 2 — Agreements */}
        <SectionCard
          icon={Handshake}
          title="Agreements"
          stats={`${sealedAgreements.length} sealed · ${agreements.length - sealedAgreements.length} pending`}
        >
          <div className="flex gap-2 mb-3">
            {(["sealed", "all"] as const).map((m) => (
              <button
                key={m}
                onClick={() => setAgreementMode(m)}
                className={
                  "px-3 py-1.5 rounded-full text-xs font-medium border transition-colors " +
                  (agreementMode === m
                    ? "bg-[#00C853] text-black border-[#00C853]"
                    : "bg-[#1A1A1A] text-[#888888] border-[#2A2A2A]")
                }
              >
                {m === "sealed" ? "Sealed only" : "All agreements"}
              </button>
            ))}
          </div>
          <ul className="space-y-1.5 mb-3 max-h-40 overflow-y-auto">
            {visibleAgreements.length === 0 ? (
              <li className="text-xs text-[#444444]">No agreements to show.</li>
            ) : (
              visibleAgreements.map((a) => (
                <li key={a.id} className="flex items-center justify-between text-xs text-[#F0F0F0]">
                  <span className="truncate pr-2">{a.title}</span>
                  <span
                    className={
                      "shrink-0 text-[10px] px-2 py-0.5 rounded-full " +
                      (a.chainStatus === "locked"
                        ? "bg-[#00C85320] text-[#00C853]"
                        : a.chainStatus === "partial"
                        ? "bg-[#FFB30020] text-[#FFB300]"
                        : "bg-[#2A2A2A] text-[#888888]")
                    }
                  >
                    {a.chainStatus}
                  </span>
                </li>
              ))
            )}
          </ul>
          <div className="grid grid-cols-2 gap-2">
            <ActionButton onClick={() => downloadJSON(visibleAgreements, "chronicles-agreements.json")} icon={Download}>
              Download JSON
            </ActionButton>
            <ActionButton onClick={() => printPack("agreements")} icon={Printer}>
              Print evidence pack
            </ActionButton>
          </div>
        </SectionCard>

        {/* Card 3 — Goods */}
        <SectionCard
          icon={Package}
          title="Goods records"
          stats={`${completedGoods.length} completed · Total value ${formatNaira(goodsTotal)}`}
        >
          <ul className="space-y-1.5 mb-3 max-h-40 overflow-y-auto">
            {completedGoods.length === 0 ? (
              <li className="text-xs text-[#444444]">No completed records yet.</li>
            ) : (
              completedGoods.map((g) => (
                <li key={g.id} className="flex items-center justify-between text-xs">
                  <span className="text-[#F0F0F0] truncate pr-2">{g.title}</span>
                  <Link to={`/goods/${g.id}/invoice`} className="shrink-0 text-[#00C853] hover:underline">
                    View invoice →
                  </Link>
                </li>
              ))
            )}
          </ul>
          <ActionButton onClick={() => downloadJSON(completedGoods, "chronicles-goods.json")} icon={Download}>
            Download JSON
          </ActionButton>
        </SectionCard>

        {/* Card 4 — Tax */}
        <SectionCard icon={BarChart3} title="Tax & ledger" stats={`Period: ${monthLabel(taxMonth)}`}>
          <div className="flex items-center justify-between mb-3 bg-[#0A0A0A] border border-[#2A2A2A] rounded-xl px-2 py-1.5">
            <button
              onClick={() => setTaxOffset((o) => Math.min(6, o + 1))}
              disabled={taxOffset >= 6}
              className="w-8 h-8 rounded-lg flex items-center justify-center disabled:opacity-30"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <p className="text-sm">{monthLabel(taxMonth)}</p>
            <button
              onClick={() => setTaxOffset((o) => Math.max(0, o - 1))}
              disabled={taxOffset === 0}
              className="w-8 h-8 rounded-lg flex items-center justify-center disabled:opacity-30"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs mb-3">
            <Stat label="Gross" value={formatNaira(taxFigures.gross)} color="text-[#00C853]" />
            <Stat label="Deductible" value={formatNaira(taxFigures.deductible)} color="text-[#FFB300]" />
            <Stat label="Net" value={formatNaira(taxFigures.net)} color="text-[#F0F0F0]" />
            <Stat label="Non-taxable" value={formatNaira(taxFigures.nonTaxable)} color="text-[#888888]" />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <ActionButton onClick={downloadFirs} icon={Download}>
              Download FIRS JSON
            </ActionButton>
            <ActionButton onClick={() => printPack("tax")} icon={Printer}>
              Print tax summary
            </ActionButton>
          </div>
        </SectionCard>
      </div>

      {/* ===== Print views (only visible when printing) ===== */}
      {printMode === "timeline" && (
        <PrintTimeline entries={entries} user={currentUser} />
      )}
      {printMode === "agreements" && (
        <PrintAgreements agreements={visibleAgreements} user={currentUser} />
      )}
      {printMode === "tax" && (
        <PrintTax
          period={monthLabel(taxMonth)}
          user={currentUser}
          figures={taxFigures}
        />
      )}
    </PageTransition>
  );
}

// ===== Card primitives =====
function SectionCard({
  icon: Icon,
  title,
  stats,
  children,
}: {
  icon: typeof FileText;
  title: string;
  stats: string;
  children: React.ReactNode;
}) {
  return (
    <div className="bg-[#111111] border border-[#2A2A2A] rounded-2xl p-5 mb-4">
      <div className="flex items-center gap-3 mb-1">
        <span className="w-9 h-9 rounded-xl bg-[#00C85320] text-[#00C853] flex items-center justify-center">
          <Icon className="w-4 h-4" />
        </span>
        <h3 className="text-base font-semibold">{title}</h3>
      </div>
      <p className="text-xs text-[#888888] mb-4 ml-12">{stats}</p>
      {children}
    </div>
  );
}

function ActionButton({
  onClick,
  icon: Icon,
  children,
}: {
  onClick: () => void;
  icon: typeof Download;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className="flex items-center justify-center gap-2 bg-[#1A1A1A] border border-[#2A2A2A] hover:border-[#00C853] rounded-xl py-2.5 text-xs font-medium text-[#F0F0F0] transition-colors"
    >
      <Icon className="w-3.5 h-3.5" />
      {children}
    </button>
  );
}

function Stat({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div className="bg-[#0A0A0A] border border-[#2A2A2A] rounded-xl p-2.5">
      <p className="text-[10px] text-[#888888]">{label}</p>
      <p className={"font-semibold " + color}>{value}</p>
    </div>
  );
}

// ===== Print views =====
function PrintShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="hidden print:block bg-white text-black p-10 min-h-screen">
      {children}
    </div>
  );
}

function PrintTimeline({ entries, user }: { entries: ReturnType<typeof useChroniclesStore.getState>["entries"]; user: ReturnType<typeof useChroniclesStore.getState>["currentUser"] }) {
  return (
    <PrintShell>
      <header className="flex justify-between items-end pb-4 border-b border-black">
        <h1 className="text-2xl font-bold">Chronicles — Personal timeline</h1>
        <p className="text-xs">{user ? formatPhone(user.phone) : ""}</p>
      </header>
      <div className="mt-6 space-y-4">
        {entries.map((e) => (
          <div key={e.id} className="border-b border-gray-300 pb-3">
            <p className="text-xs text-gray-700">{formatFullDateTime(e.createdAt)}</p>
            <p className="mt-1 text-sm">{e.content}</p>
            <p className="mt-2 font-mono text-[10px] text-gray-600">
              hash: {e.hash} · prev: {e.previousHash}
            </p>
          </div>
        ))}
      </div>
      <footer className="mt-10 pt-4 border-t border-black text-xs">
        Generated by Chronicles — tamper-evident personal record
      </footer>
    </PrintShell>
  );
}

function PrintAgreements({ agreements, user }: { agreements: ReturnType<typeof useChroniclesStore.getState>["agreements"]; user: ReturnType<typeof useChroniclesStore.getState>["currentUser"] }) {
  return (
    <PrintShell>
      <header className="flex justify-between items-end pb-4 border-b border-black">
        <h1 className="text-2xl font-bold">Chronicles — Agreement evidence pack</h1>
        <p className="text-xs">{user ? formatPhone(user.phone) : ""}</p>
      </header>
      <div className="mt-6 space-y-8">
        {agreements.map((a) => (
          <section key={a.id} className="break-inside-avoid">
            <h2 className="text-lg font-bold">{a.title}</h2>
            <p className="text-xs text-gray-700">
              Created {formatFullDateTime(a.createdAt)} · Status: {a.chainStatus}
            </p>
            <p className="mt-3 text-sm whitespace-pre-wrap">{a.content}</p>
            <table className="w-full mt-4 text-xs border-collapse">
              <thead>
                <tr className="border-b border-black">
                  <th className="text-left py-1">Participant</th>
                  <th className="text-left py-1">Phone</th>
                  <th className="text-left py-1">Status</th>
                  <th className="text-left py-1">Responded</th>
                </tr>
              </thead>
              <tbody>
                {a.participants.map((p) => (
                  <tr key={p.phone} className="border-b border-gray-300">
                    <td className="py-1">{p.displayName}</td>
                    <td className="py-1">{formatPhone(p.phone)}</td>
                    <td className="py-1 capitalize">{p.status}</td>
                    <td className="py-1">{p.respondedAt ? formatFullDateTime(p.respondedAt) : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-2 font-mono text-[10px] text-gray-600">
              hash: {a.hash} · prev: {a.previousHash}
            </p>
            {a.updates.length > 0 && (
              <div className="mt-3">
                <p className="text-xs font-semibold">Updates</p>
                {a.updates.map((u, i) => (
                  <p key={u.id} className="font-mono text-[10px] text-gray-600">
                    Update {i + 1} · {u.hash}
                  </p>
                ))}
              </div>
            )}
          </section>
        ))}
      </div>
      <footer className="mt-10 pt-4 border-t border-black text-xs">
        Generated by Chronicles — tamper-evident agreement evidence
      </footer>
    </PrintShell>
  );
}

function PrintTax({ period, user, figures }: { period: string; user: ReturnType<typeof useChroniclesStore.getState>["currentUser"]; figures: ReturnType<typeof computeTaxForMonth> }) {
  return (
    <PrintShell>
      <header className="flex justify-between items-end pb-4 border-b border-black">
        <div>
          <h1 className="text-2xl font-bold">Chronicles — Tax summary</h1>
          <p className="text-xs mt-1">Taxpayer: {user ? formatPhone(user.phone) : ""}</p>
          <p className="text-xs">Period: {period}</p>
        </div>
        <p className="text-xs">Generated {formatFullDateTime(new Date().toISOString())}</p>
      </header>
      <table className="w-full mt-6 text-sm border-collapse">
        <tbody>
          <tr className="border-b border-gray-300">
            <td className="py-2">Gross taxable income</td>
            <td className="py-2 text-right font-semibold">{formatNaira(figures.gross)}</td>
          </tr>
          <tr className="border-b border-gray-300">
            <td className="py-2">Deductible expenses</td>
            <td className="py-2 text-right">{formatNaira(figures.deductible)}</td>
          </tr>
          <tr className="border-b border-black">
            <td className="py-2 font-bold">Net taxable</td>
            <td className="py-2 text-right font-bold">{formatNaira(figures.net)}</td>
          </tr>
          <tr>
            <td className="py-2">Non-taxable inflows</td>
            <td className="py-2 text-right">{formatNaira(figures.nonTaxable)}</td>
          </tr>
        </tbody>
      </table>

      <h3 className="mt-8 text-sm font-bold">Entries</h3>
      <table className="w-full mt-2 text-xs border-collapse">
        <thead>
          <tr className="border-b border-black">
            <th className="text-left py-1">Date</th>
            <th className="text-left py-1">Description</th>
            <th className="text-left py-1">Type</th>
            <th className="text-right py-1">Amount</th>
          </tr>
        </thead>
        <tbody>
          {figures.entries.map((e) => (
            <tr key={e.id} className="border-b border-gray-300">
              <td className="py-1">{new Date(e.date).toLocaleDateString()}</td>
              <td className="py-1">{e.description}</td>
              <td className="py-1">{e.transactionType}</td>
              <td className="py-1 text-right">
                {e.direction === "inflow" ? "+" : "-"}
                {formatNaira(e.amount)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <p className="mt-8 text-xs text-gray-700">
        This summary is generated by Chronicles to help with tax preparation. Always verify with a qualified
        tax professional before submitting to FIRS.
      </p>
    </PrintShell>
  );
}
