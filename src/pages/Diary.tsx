import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowLeft, BookOpen, Plus, Lock, X, Cloud } from "lucide-react";
import { useChroniclesStore } from "@/store/chroniclesStore";
import { createDiaryStory } from "@/services/chroniclesService";
import { CButton } from "@/components/ui-chronicles/Button";
import { formatRelative } from "@/lib/format";

export default function Diary() {
  const nav = useNavigate();
  const stories = useChroniclesStore((s) => s.diaryStories);
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const sorted = useMemo(
    () => [...stories].sort((a, b) => +new Date(b.updatedAt) - +new Date(a.updatedAt)),
    [stories]
  );

  const submit = async () => {
    if (!title.trim() || !content.trim()) return;
    setSubmitting(true);
    const story = await createDiaryStory(title, content);
    setSubmitting(false);
    setOpen(false);
    setTitle("");
    setContent("");
    nav(`/diary/${story.id}`);
  };

  return (
    <div className="px-5 py-6 max-w-2xl mx-auto w-full relative pb-32">
      <div className="flex items-center gap-3 mb-6">
        <button
          onClick={() => nav("/profile")}
          className="w-9 h-9 rounded-xl border border-[#2A2A2A] flex items-center justify-center"
          aria-label="Back"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div className="flex-1">
          <h2 className="text-2xl font-semibold">Diary</h2>
          <p className="text-sm text-[#888888] mt-1">
            Tamper-proof personal stories. Append anytime, never edit.
          </p>
        </div>
      </div>

      {sorted.length === 0 ? (
        <div className="rounded-2xl border border-[#2A2A2A] bg-[#111111] p-8 text-center">
          <div className="w-12 h-12 rounded-2xl bg-[#0F4C3A20] text-[#0F4C3A] flex items-center justify-center mx-auto mb-3">
            <BookOpen className="w-6 h-6" />
          </div>
          <p className="text-sm text-[#F0F0F0] font-medium">No stories yet</p>
          <p className="text-xs text-[#888888] mt-1 leading-relaxed max-w-sm mx-auto">
            Start a story for anything you want a permanent record of — a project, a relationship, a year. Add new pages whenever something happens.
          </p>
          <div className="mt-5">
            <CButton onClick={() => setOpen(true)}>
              <Plus className="w-4 h-4" /> Start a story
            </CButton>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {sorted.map((s) => (
            <Link
              key={s.id}
              to={`/diary/${s.id}`}
              className="block bg-[#111111] border border-[#2A2A2A] rounded-2xl p-4 hover:border-[#0F4C3A] transition-colors"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-[#F0F0F0] truncate">
                    {s.title}
                  </p>
                  <p className="text-xs text-[#888888] mt-1">
                    {s.appends.length} {s.appends.length === 1 ? "page" : "pages"} ·
                    updated {formatRelative(s.updatedAt)}
                  </p>
                </div>
                {s.driveProvider && (
                  <span className="inline-flex items-center gap-1 text-[10px] px-2 py-1 rounded-lg bg-[#0F4C3A20] text-[#0F4C3A] shrink-0">
                    <Cloud className="w-3 h-3" /> Synced
                  </span>
                )}
              </div>
              <p className="mt-3 text-xs text-[#888888] line-clamp-2 leading-relaxed">
                {s.appends[s.appends.length - 1]?.content}
              </p>
              <div className="mt-3 flex items-center gap-2">
                <span className="font-mono text-[10px] text-[#444444] bg-[#1A1A1A] rounded-lg px-2 py-1">
                  #{s.hash}
                </span>
                <span className="inline-flex items-center gap-1 text-[10px] text-[#444444]">
                  <Lock className="w-3 h-3" />
                  {s.appends.filter((a) => a.isLocked).length}/{s.appends.length} locked
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}

      <button
        onClick={() => setOpen(true)}
        aria-label="Start new story"
        className="fixed z-30 bottom-24 md:bottom-8 right-5 md:right-8 w-14 h-14 rounded-full bg-[#0F4C3A] text-white flex items-center justify-center hover:bg-[#0d3d2f] transition-colors active:scale-95"
      >
        <Plus className="w-6 h-6" strokeWidth={2.5} />
      </button>

      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="fixed inset-0 bg-black/60 z-40"
            onClick={() => setOpen(false)}
          />
          <motion.div
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            transition={{ type: "spring", damping: 30, stiffness: 280 }}
            className="fixed bottom-0 inset-x-0 z-50 bg-[#111111] border-t border-[#2A2A2A] rounded-t-2xl p-5 pb-8 max-w-2xl mx-auto max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">Start a new story</h3>
              <button
                onClick={() => setOpen(false)}
                className="w-9 h-9 rounded-xl border border-[#2A2A2A] flex items-center justify-center"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <label className="block text-xs text-[#888888] mb-2">Story title</label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. My year in Lagos"
              className="w-full h-12 px-4 bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl text-[#F0F0F0] placeholder-[#444444] outline-none focus:border-[#0F4C3A] transition-colors text-sm"
            />

            <label className="block text-xs text-[#888888] mb-2 mt-4">First page</label>
            <textarea
              rows={6}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Write the first page of this story..."
              className="w-full bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl text-[#F0F0F0] placeholder-[#444444] p-4 outline-none focus:border-[#0F4C3A] resize-none text-sm leading-relaxed"
            />

            <div className="mt-6">
              <CButton fullWidth onClick={submit} disabled={!title.trim() || !content.trim() || submitting}>
                {submitting ? "Creating..." : "Create story"}
              </CButton>
            </div>
            <p className="text-[11px] text-[#444444] text-center mt-3">
              Pages auto-lock 2 minutes after writing. Once locked, no edits — only new pages.
            </p>
          </motion.div>
        </>
      )}
    </div>
  );
}
