import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Copy, Lock, Clock, Pencil, MapPin } from "lucide-react";
import { toast } from "sonner";
import { useChroniclesStore } from "@/store/chroniclesStore";
import { lockEntry } from "@/services/chroniclesService";
import {
  ENTRY_LOCK_MS,
  formatCountdown,
  formatFullDateTime,
} from "@/lib/format";
import EntrySheet from "@/components/EntrySheet";
import { CButton } from "@/components/ui-chronicles/Button";

export default function EntryDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const entry = useChroniclesStore((s) => s.entries.find((e) => e.id === id));
  const [editing, setEditing] = useState(false);
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (!entry || entry.isLocked) return;
    const elapsed = now - new Date(entry.createdAt).getTime();
    if (elapsed >= ENTRY_LOCK_MS) lockEntry(entry.id);
  }, [now, entry]);

  if (!entry) {
    return (
      <div className="px-5 py-10 max-w-2xl mx-auto w-full text-center">
        <p className="text-[#888888]">Entry not found.</p>
        <div className="mt-6">
          <Link to="/dashboard">
            <CButton variant="ghost">Back to timeline</CButton>
          </Link>
        </div>
      </div>
    );
  }

  const msLeft = ENTRY_LOCK_MS - (now - new Date(entry.createdAt).getTime());

  const copy = async (txt: string) => {
    try {
      await navigator.clipboard.writeText(txt);
      toast("Copied");
    } catch {
      toast.error("Could not copy");
    }
  };

  const locationSignal = entry.signals.find((s) => s.type === "location");

  return (
    <div className="px-5 py-6 max-w-2xl mx-auto w-full">
      <button
        onClick={() => nav(-1)}
        className="inline-flex items-center gap-2 text-sm text-[#888888] hover:text-[#F0F0F0] mb-5"
      >
        <ArrowLeft className="w-4 h-4" /> Back
      </button>

      <div className="flex items-center justify-between gap-3 mb-4">
        <h2 className="text-xl font-semibold">Entry</h2>
        {entry.isLocked ? (
          <span className="inline-flex items-center gap-1.5 bg-[#00C85320] text-[#00C853] rounded-full px-3 py-1 text-xs font-medium">
            <Lock className="w-3 h-3" /> Locked
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 bg-[#FFB30020] text-[#FFB300] rounded-full px-3 py-1 text-xs font-medium">
            <Clock className="w-3 h-3" /> Editable · {formatCountdown(msLeft)}
          </span>
        )}
      </div>

      <div className="bg-[#1A1A1A] rounded-2xl p-5 text-[#F0F0F0] text-[15px] leading-relaxed whitespace-pre-wrap">
        {entry.content}
      </div>

      <div className="mt-6">
        <h3 className="text-xs uppercase tracking-wider text-[#888888] mb-3">
          Record metadata
        </h3>
        <div className="bg-[#111111] border border-[#2A2A2A] rounded-2xl divide-y divide-[#2A2A2A]">
          <Row label="Created" value={formatFullDateTime(entry.createdAt)} />
          <Row
            label="Hash"
            valueMono={entry.hash}
            onCopy={() => copy(entry.hash)}
          />
          <Row
            label="Previous hash"
            valueMono={entry.previousHash}
            onCopy={
              entry.previousHash !== "GENESIS"
                ? () => copy(entry.previousHash)
                : undefined
            }
          />
          <Row
            label="Status"
            valueNode={
              entry.isLocked ? (
                <span className="bg-[#00C85320] text-[#00C853] rounded-full px-3 py-1 text-xs font-medium">
                  Sealed
                </span>
              ) : (
                <span className="bg-[#FFB30020] text-[#FFB300] rounded-full px-3 py-1 text-xs font-medium">
                  Editable
                </span>
              )
            }
          />
          <Row
            label="Signals"
            valueNode={
              locationSignal ? (
                <span className="inline-flex items-center gap-1 text-sm text-[#00C853]">
                  <MapPin className="w-4 h-4" /> {locationSignal.value}
                </span>
              ) : (
                <span className="text-sm text-[#888888]">None attached</span>
              )
            }
          />
        </div>
      </div>

      {entry.isLocked ? (
        <div className="mt-6 bg-[#00C85320] border border-[#00C853] rounded-2xl p-4 text-[#00C853] text-sm text-center">
          This record is sealed and cannot be altered.
        </div>
      ) : (
        <div className="mt-6">
          <CButton fullWidth onClick={() => setEditing(true)}>
            <Pencil className="w-4 h-4" /> Edit entry
          </CButton>
        </div>
      )}

      {editing && (
        <EntrySheet
          mode="edit"
          entry={entry}
          onClose={() => setEditing(false)}
        />
      )}
    </div>
  );
}

function Row({
  label,
  value,
  valueMono,
  valueNode,
  onCopy,
}: {
  label: string;
  value?: string;
  valueMono?: string;
  valueNode?: React.ReactNode;
  onCopy?: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4 px-5 py-3.5">
      <span className="text-sm text-[#888888]">{label}</span>
      <div className="flex items-center gap-2 min-w-0">
        {valueNode ? (
          valueNode
        ) : valueMono ? (
          <span className="font-mono text-xs text-[#F0F0F0] truncate max-w-[180px] sm:max-w-[300px]">
            {valueMono}
          </span>
        ) : (
          <span className="text-sm text-[#F0F0F0]">{value}</span>
        )}
        {onCopy && (
          <button
            onClick={onCopy}
            aria-label={`Copy ${label}`}
            className="w-7 h-7 rounded-lg border border-[#2A2A2A] flex items-center justify-center text-[#888888] hover:text-[#F0F0F0]"
          >
            <Copy className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}
