import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  Plus,
  Lock,
  Clock,
  X,
  Cloud,
  CloudOff,
  Download,
  FileText,
  RefreshCw,
  Check,
} from "lucide-react";
import { useChroniclesStore, type DiaryDriveProvider } from "@/store/chroniclesStore";
import {
  appendToDiaryStory,
  lockDiaryAppend,
  linkDiaryDrive,
  syncDiaryToDrive,
  unlinkDiaryDrive,
  DIARY_LOCK_MS,
  DRIVE_LABELS,
} from "@/services/chroniclesService";
import { CButton } from "@/components/ui-chronicles/Button";
import { formatChainTimestamp, formatCountdown, formatRelative } from "@/lib/format";
import { exportDiaryStoryAsPdf, exportDiaryStoryAsDocx } from "@/lib/diaryExport";
import { toast } from "@/hooks/use-toast";

export default function DiaryStory() {
  const { id } = useParams<{ id: string }>();
  const nav = useNavigate();
  const story = useChroniclesStore((s) => s.diaryStories.find((x) => x.id === id));
  const [now, setNow] = useState(Date.now());
  const [appendOpen, setAppendOpen] = useState(false);
  const [driveOpen, setDriveOpen] = useState(false);
  const [content, setContent] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  // Auto-lock appends past their 2-min window
  useEffect(() => {
    if (!story) return;
    story.appends.forEach((a) => {
      if (!a.isLocked) {
        const elapsed = now - new Date(a.createdAt).getTime();
        if (elapsed >= DIARY_LOCK_MS) lockDiaryAppend(story.id, a.id);
      }
    });
  }, [now, story]);

  const stats = useMemo(() => {
    if (!story) return { words: 0, lockedPct: 0 };
    const words = story.appends.reduce(
      (n, a) => n + a.content.trim().split(/\s+/).filter(Boolean).length,
      0
    );
    const locked = story.appends.filter((a) => a.isLocked).length;
    return { words, lockedPct: Math.round((locked / story.appends.length) * 100) };
  }, [story]);

  if (!story) {
    return (
      <div className="px-5 py-12 max-w-2xl mx-auto text-center">
        <p className="text-sm text-[#888888]">Story not found.</p>
        <button onClick={() => nav("/diary")} className="mt-3 text-sm text-[#0F4C3A] underline">
          Back to Diary
        </button>
      </div>
    );
  }

  const submitAppend = async () => {
    if (!content.trim()) return;
    setSubmitting(true);
    await appendToDiaryStory(story.id, content);
    setSubmitting(false);
    setAppendOpen(false);
    setContent("");
    toast({ title: "Page added", description: "It will lock automatically in 2 minutes." });
  };

  const handleConnect = async (provider: DiaryDriveProvider) => {
    await linkDiaryDrive(story.id, provider);
    setDriveOpen(false);
    toast({
      title: `Synced to ${DRIVE_LABELS[provider]}`,
      description: "View-only on the drive. Updates only via Chronicles.",
    });
  };

  const handleSync = async () => {
    setSyncing(true);
    await syncDiaryToDrive(story.id);
    setSyncing(false);
    toast({ title: "Synced", description: "Latest pages are now on your drive." });
  };

  const handleUnlink = async () => {
    await unlinkDiaryDrive(story.id);
    toast({ title: "Drive unlinked" });
  };

  return (
    <div className="px-5 py-6 max-w-2xl mx-auto w-full pb-32">
      <div className="flex items-center gap-3 mb-4">
        <button
          onClick={() => nav("/diary")}
          className="w-9 h-9 rounded-xl border border-[#2A2A2A] flex items-center justify-center"
          aria-label="Back"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div className="flex-1 min-w-0">
          <h2 className="text-xl font-semibold truncate">{story.title}</h2>
          <p className="text-xs text-[#888888] mt-1">
            {story.appends.length} {story.appends.length === 1 ? "page" : "pages"} ·{" "}
            {stats.words.toLocaleString()} words · {stats.lockedPct}% locked
          </p>
        </div>
      </div>

      {/* Drive + export bar */}
      <div className="rounded-2xl border border-[#2A2A2A] bg-[#111111] p-4 mb-5">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#0F4C3A20] text-[#0F4C3A] flex items-center justify-center shrink-0">
            {story.driveProvider ? <Cloud className="w-5 h-5" /> : <CloudOff className="w-5 h-5" />}
          </div>
          <div className="flex-1 min-w-0">
            {story.driveProvider ? (
              <>
                <p className="text-sm font-medium text-[#F0F0F0]">
                  Synced to {DRIVE_LABELS[story.driveProvider]}
                </p>
                <p className="text-[11px] text-[#888888] mt-0.5">
                  View-only on drive ·{" "}
                  {story.driveLastSyncedAt
                    ? `last synced ${formatRelative(story.driveLastSyncedAt)}`
                    : "syncing..."}
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    onClick={handleSync}
                    disabled={syncing}
                    className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg bg-[#1A1A1A] border border-[#2A2A2A] text-[#F0F0F0] hover:border-[#0F4C3A] disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3 h-3 ${syncing ? "animate-spin" : ""}`} />
                    {syncing ? "Syncing..." : "Sync now"}
                  </button>
                  <button
                    onClick={handleUnlink}
                    className="text-xs px-3 py-1.5 rounded-lg bg-[#1A1A1A] border border-[#2A2A2A] text-[#888888] hover:text-[#FF3D3D] hover:border-[#FF3D3D]"
                  >
                    Unlink
                  </button>
                </div>
              </>
            ) : (
              <>
                <p className="text-sm font-medium text-[#F0F0F0]">No drive linked</p>
                <p className="text-[11px] text-[#888888] mt-0.5 leading-relaxed">
                  Send a view-only copy to your drive. The drive document refreshes whenever you
                  add a page here. It can never be edited from the drive — only from Chronicles.
                </p>
                <button
                  onClick={() => setDriveOpen(true)}
                  className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg bg-[#0F4C3A] text-white mt-3 hover:bg-[#0d3d2f]"
                >
                  <Cloud className="w-3 h-3" /> Link a drive
                </button>
              </>
            )}
          </div>
        </div>

        <div className="mt-4 pt-4 border-t border-[#2A2A2A] flex flex-wrap gap-2">
          <button
            onClick={() => exportDiaryStoryAsPdf(story)}
            className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg bg-[#1A1A1A] border border-[#2A2A2A] text-[#F0F0F0] hover:border-[#0F4C3A]"
          >
            <Download className="w-3 h-3" /> Download PDF
          </button>
          <button
            onClick={() => exportDiaryStoryAsDocx(story)}
            className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg bg-[#1A1A1A] border border-[#2A2A2A] text-[#F0F0F0] hover:border-[#0F4C3A]"
          >
            <FileText className="w-3 h-3" /> Download Word
          </button>
        </div>
      </div>

      {/* Pages */}
      <div className="flex flex-col gap-4">
        {story.appends.map((a, idx) => {
          const elapsed = now - new Date(a.createdAt).getTime();
          const msLeft = DIARY_LOCK_MS - elapsed;
          const showCountdown = !a.isLocked && msLeft > 0;
          return (
            <motion.div
              key={a.id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-[#111111] border border-[#2A2A2A] rounded-2xl p-5"
            >
              <div className="flex items-center justify-between gap-3">
                <span className="text-[11px] text-[#888888]">
                  Page {idx + 1} · {formatChainTimestamp(a.createdAt)}
                </span>
                {a.isLocked ? (
                  <span className="inline-flex items-center gap-1 bg-[#0F4C3A20] text-[#0F4C3A] rounded-full px-2.5 py-1 text-[11px] font-medium">
                    <Lock className="w-3 h-3" /> Locked
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 bg-[#FFB30020] text-[#FFB300] rounded-full px-2.5 py-1 text-[11px] font-medium">
                    <Clock className="w-3 h-3" /> {showCountdown ? formatCountdown(msLeft) : "Locking..."}
                  </span>
                )}
              </div>
              <p className="mt-3 text-[#F0F0F0] text-sm leading-relaxed whitespace-pre-wrap">
                {a.content}
              </p>
              <div className="mt-3">
                <span className="font-mono text-xs text-[#444444] bg-[#1A1A1A] rounded-lg px-2 py-1">
                  #{a.hash}
                </span>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* FAB to append */}
      <button
        onClick={() => setAppendOpen(true)}
        aria-label="Add page"
        className="fixed z-30 bottom-24 md:bottom-8 right-5 md:right-8 w-14 h-14 rounded-full bg-[#0F4C3A] text-white flex items-center justify-center hover:bg-[#0d3d2f] transition-colors active:scale-95"
      >
        <Plus className="w-6 h-6" strokeWidth={2.5} />
      </button>

      {appendOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="fixed inset-0 bg-black/60 z-40"
            onClick={() => setAppendOpen(false)}
          />
          <motion.div
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            transition={{ type: "spring", damping: 30, stiffness: 280 }}
            className="fixed bottom-0 inset-x-0 z-50 bg-[#111111] border-t border-[#2A2A2A] rounded-t-2xl p-5 pb-8 max-w-2xl mx-auto max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">Add a page</h3>
              <button
                onClick={() => setAppendOpen(false)}
                className="w-9 h-9 rounded-xl border border-[#2A2A2A] flex items-center justify-center"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-[#888888] mb-3">
              Continuing <span className="text-[#F0F0F0]">{story.title}</span>
            </p>
            <textarea
              rows={8}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Add to this story..."
              className="w-full bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl text-[#F0F0F0] placeholder-[#444444] p-4 outline-none focus:border-[#0F4C3A] resize-none text-sm leading-relaxed"
            />
            <div className="mt-6">
              <CButton fullWidth onClick={submitAppend} disabled={!content.trim() || submitting}>
                {submitting ? "Saving..." : "Append page"}
              </CButton>
            </div>
            <p className="text-[11px] text-[#444444] text-center mt-3">
              Auto-locks in 2 minutes. Locked pages cannot be edited or deleted.
            </p>
          </motion.div>
        </>
      )}

      {driveOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="fixed inset-0 bg-black/60 z-40"
            onClick={() => setDriveOpen(false)}
          />
          <motion.div
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            transition={{ type: "spring", damping: 30, stiffness: 280 }}
            className="fixed bottom-0 inset-x-0 z-50 bg-[#111111] border-t border-[#2A2A2A] rounded-t-2xl p-5 pb-8 max-w-2xl mx-auto"
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">Link a drive</h3>
              <button
                onClick={() => setDriveOpen(false)}
                className="w-9 h-9 rounded-xl border border-[#2A2A2A] flex items-center justify-center"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-[#888888] mb-3 leading-relaxed">
              Chronicles will keep a view-only document on your drive. Reads as one paragraphed
              document. Edits stay disabled on the drive — append new pages here only.
            </p>
            <div className="flex flex-col gap-2">
              {(["google_drive", "onedrive", "dropbox"] as DiaryDriveProvider[]).map((p) => (
                <button
                  key={p}
                  onClick={() => handleConnect(p)}
                  className="flex items-center justify-between gap-3 p-4 rounded-xl bg-[#1A1A1A] border border-[#2A2A2A] hover:border-[#0F4C3A] text-left"
                >
                  <span className="flex items-center gap-3">
                    <span className="w-9 h-9 rounded-lg bg-[#0F4C3A20] text-[#0F4C3A] flex items-center justify-center">
                      <Cloud className="w-4 h-4" />
                    </span>
                    <span className="text-sm text-[#F0F0F0]">{DRIVE_LABELS[p]}</span>
                  </span>
                  <Check className="w-4 h-4 text-[#444444]" />
                </button>
              ))}
            </div>
          </motion.div>
        </>
      )}
    </div>
  );
}
