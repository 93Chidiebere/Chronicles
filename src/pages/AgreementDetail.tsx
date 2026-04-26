import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, X, Plus, FileDown } from "lucide-react";
import { toast } from "sonner";
import { useChroniclesStore, type Participant } from "@/store/chroniclesStore";
import {
  getDisplayName,
  logAgreementUpdate,
  respondToAgreement,
} from "@/services/chroniclesService";
import { formatFullDateTime, formatRelative } from "@/lib/format";
import { CButton } from "@/components/ui-chronicles/Button";
import { cn } from "@/lib/utils";

export default function AgreementDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const agreement = useChroniclesStore((s) =>
    s.agreements.find((a) => a.id === id)
  );
  const me = useChroniclesStore((s) => s.currentUser)!;
  const [updateOpen, setUpdateOpen] = useState(false);
  const [updateText, setUpdateText] = useState("");

  if (!agreement) {
    return (
      <div className="px-5 py-10 max-w-2xl mx-auto w-full text-center">
        <p className="text-[#888888]">Agreement not found.</p>
        <div className="mt-6">
          <Link to="/agreements">
            <CButton variant="ghost">Back to agreements</CButton>
          </Link>
        </div>
      </div>
    );
  }

  // The user spec: current user = first participant in the agreement
  const currentParticipant: Participant | undefined = agreement.participants[0];
  const myStatus = currentParticipant?.status ?? "pending";
  const acceptedCount = agreement.participants.filter((p) => p.status === "accepted").length;
  const totalCount = agreement.participants.length;
  const remaining = totalCount - acceptedCount;
  const isSealed = agreement.chainStatus === "locked";

  let statusBadge = { text: "Awaiting responses", cls: "bg-[#2A2A2A] text-[#888888]" };
  if (isSealed) statusBadge = { text: "All sealed", cls: "bg-[#00C85320] text-[#00C853]" };
  else if (acceptedCount > 0)
    statusBadge = {
      text: `${acceptedCount} of ${totalCount} accepted`,
      cls: "bg-[#FFB30020] text-[#FFB300]",
    };

  const onAccept = async () => {
    if (!currentParticipant) return;
    await respondToAgreement(agreement.id, currentParticipant.phone, "accepted");
    toast.success("You accepted this agreement");
  };
  const onDecline = async () => {
    if (!currentParticipant) return;
    await respondToAgreement(agreement.id, currentParticipant.phone, "declined");
    toast("You declined this agreement");
  };

  const submitUpdate = async () => {
    const t = updateText.trim();
    if (!t) return;
    await logAgreementUpdate(agreement.id, t);
    setUpdateText("");
    setUpdateOpen(false);
    toast.success("Update logged");
  };

  return (
    <div className="px-5 py-6 max-w-2xl mx-auto w-full">
      <button
        onClick={() => nav(-1)}
        className="inline-flex items-center gap-2 text-sm text-[#888888] hover:text-[#F0F0F0] mb-5"
      >
        <ArrowLeft className="w-4 h-4" /> Back
      </button>

      {/* Header */}
      <div className="mb-6">
        <h2 className="text-2xl font-semibold leading-tight">{agreement.title}</h2>
        <p className="text-sm text-[#888888] mt-2">
          Created by {getDisplayName(agreement.createdBy)} ·{" "}
          {formatRelative(agreement.createdAt)}
        </p>
        <div className="mt-3">
          <span
            className={cn(
              "inline-block rounded-full px-3 py-1 text-xs font-medium",
              statusBadge.cls
            )}
          >
            {statusBadge.text}
          </span>
        </div>
      </div>

      {/* Content */}
      <div className="bg-[#1A1A1A] rounded-2xl p-5 text-[#F0F0F0] text-[15px] leading-relaxed whitespace-pre-wrap">
        {agreement.content}
      </div>

      {/* Participants */}
      <div className="mt-6">
        <h3 className="text-xs uppercase tracking-wider text-[#888888] mb-3">
          Participants
        </h3>
        <div className="bg-[#111111] border border-[#2A2A2A] rounded-2xl divide-y divide-[#2A2A2A]">
          {agreement.participants.map((p) => (
            <ParticipantRow key={p.phone} p={p} isMe={p.phone === me.phone} />
          ))}
        </div>
      </div>

      {/* Accept / decline */}
      {currentParticipant && myStatus === "pending" && (
        <div className="mt-6 flex flex-col gap-2">
          <CButton fullWidth onClick={onAccept}>
            Accept this agreement
          </CButton>
          <button
            onClick={onDecline}
            className="text-sm text-[#888888] hover:text-[#FF3D3D] py-2"
          >
            Decline
          </button>
        </div>
      )}

      {/* Sealed banner */}
      {isSealed && (
        <div className="mt-6 bg-[#00C85320] border border-[#00C853] rounded-2xl p-4 text-[#00C853] text-sm text-center">
          All {totalCount} parties have confirmed. This agreement is permanently sealed.
        </div>
      )}

      {/* Partial waiting notice */}
      {!isSealed && acceptedCount > 0 && remaining > 0 && (
        <div className="mt-6 bg-[#FFB30020] border border-[#FFB300]/30 rounded-2xl p-4 text-[#FFB300] text-sm text-center">
          Waiting for {remaining} more {remaining === 1 ? "person" : "people"}
        </div>
      )}

      {/* Updates */}
      <div className="mt-8">
        <h3 className="text-xs uppercase tracking-wider text-[#888888] mb-3">
          Agreement history
        </h3>
        {agreement.updates.length === 0 ? (
          <div className="bg-[#111111] border border-[#2A2A2A] rounded-2xl p-5 text-sm text-[#888888]">
            No updates yet. This is the original agreement.
          </div>
        ) : (
          <div className="border-l-2 border-dashed border-[#2A2A2A] pl-4 flex flex-col gap-4">
            {agreement.updates.map((u, i) => {
              const acc = u.participants.filter((p) => p.status === "accepted").length;
              const tot = u.participants.length;
              return (
                <div
                  key={u.id}
                  className="border-l-2 border-[#2A2A2A] pl-4 bg-[#111111] rounded-r-2xl py-3 pr-3"
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <p className="text-xs text-[#888888]">
                      Update {i + 1} · {formatFullDateTime(u.createdAt)}
                    </p>
                    <span className="font-mono text-[10px] text-[#444444] bg-[#1A1A1A] rounded-md px-1.5 py-0.5">
                      #{u.hash}
                    </span>
                  </div>
                  <p className="text-sm text-[#F0F0F0] whitespace-pre-wrap">
                    {u.content}
                  </p>
                  <p className="mt-2 text-xs text-[#888888]">
                    {acc} of {tot} have accepted this update
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="mt-8 flex flex-col gap-2">
        {isSealed && (
          <CButton variant="ghost" fullWidth onClick={() => setUpdateOpen(true)}>
            <Plus className="w-4 h-4" /> Log an update
          </CButton>
        )}
        <CButton
          variant="ghost"
          fullWidth
          onClick={() =>
            toast("Coming in Export module", {
              description: "You'll be able to export agreements as evidence.",
            })
          }
        >
          <FileDown className="w-4 h-4" /> Export this agreement
        </CButton>
      </div>

      <AnimatePresence>
        {updateOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/60 z-40"
              onClick={() => setUpdateOpen(false)}
            />
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 30, stiffness: 280 }}
              className="fixed bottom-0 inset-x-0 z-50 bg-[#111111] border-t border-[#2A2A2A] rounded-t-2xl p-5 pb-8 max-w-2xl mx-auto"
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold">Log an update</h3>
                <button
                  onClick={() => setUpdateOpen(false)}
                  className="w-9 h-9 rounded-xl border border-[#2A2A2A] flex items-center justify-center"
                  aria-label="Close"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <textarea
                rows={5}
                value={updateText}
                onChange={(e) => setUpdateText(e.target.value)}
                placeholder="What has changed or been agreed?"
                className="w-full bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl text-[#F0F0F0] placeholder-[#444444] p-4 outline-none focus:border-[#00C853] resize-y text-sm leading-relaxed"
              />
              <div className="mt-4">
                <CButton fullWidth onClick={submitUpdate} disabled={!updateText.trim()}>
                  Log update
                </CButton>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}

function ParticipantRow({ p, isMe }: { p: Participant; isMe: boolean }) {
  const tone =
    p.status === "accepted"
      ? "bg-[#00C85320] text-[#00C853] border-[#00C853]"
      : p.status === "declined"
      ? "bg-[#FF3D3D20] text-[#FF3D3D] border-[#FF3D3D]"
      : "bg-[#FFB30020] text-[#FFB300] border-[#FFB300]";

  const statusBadge =
    p.status === "accepted"
      ? "bg-[#00C85320] text-[#00C853]"
      : p.status === "declined"
      ? "bg-[#FF3D3D20] text-[#FF3D3D]"
      : "bg-[#FFB30020] text-[#FFB300]";

  return (
    <div className="flex items-center gap-3 px-5 py-4">
      <div
        className={cn(
          "w-10 h-10 rounded-full border flex items-center justify-center font-semibold",
          tone
        )}
      >
        {p.displayName.charAt(0).toUpperCase()}
      </div>
      <div className="flex-1 min-w-0">
        <div className="text-sm font-medium text-[#F0F0F0] truncate">
          {p.displayName} {isMe && <span className="text-[#888888]">(You)</span>}
        </div>
        <div className="text-xs text-[#888888] font-mono">{p.phone}</div>
        {p.respondedAt && p.status !== "pending" && (
          <div className="text-[11px] text-[#444444] mt-0.5">
            {p.status === "accepted" ? "Accepted" : "Declined"} {formatRelative(p.respondedAt)}
          </div>
        )}
      </div>
      <span
        className={cn(
          "shrink-0 rounded-full px-3 py-1 text-xs font-medium capitalize",
          statusBadge
        )}
      >
        {p.status}
      </span>
    </div>
  );
}
