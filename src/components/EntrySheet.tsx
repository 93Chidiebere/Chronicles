import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Mic, MapPin, X } from "lucide-react";
import { CButton } from "@/components/ui-chronicles/Button";
import { createEntry, editEntry } from "@/services/chroniclesService";
import { type Signal, type Entry } from "@/store/chroniclesStore";
import { cn } from "@/lib/utils";

interface Props {
  mode: "create" | "edit";
  entry?: Entry;
  onClose: () => void;
  onSaved?: (entryId: string) => void;
}

export default function EntrySheet({ mode, entry, onClose, onSaved }: Props) {
  const [content, setContent] = useState(entry?.content ?? "");
  const [hasLocation, setHasLocation] = useState(
    entry?.signals.some((s) => s.type === "location") ?? false
  );
  const [recording, setRecording] = useState(false);
  const taRef = useRef<HTMLTextAreaElement>(null);

  // auto-grow textarea
  useEffect(() => {
    const ta = taRef.current;
    if (!ta) return;
    ta.style.height = "auto";
    ta.style.height = ta.scrollHeight + "px";
  }, [content]);

  const startRecording = () => {
    if (recording) return;
    setRecording(true);
    setTimeout(() => {
      setRecording(false);
      setContent((c) => (c ? `${c.trimEnd()} ` : "") + "[Voice note · 3s]");
    }, 3000);
  };

  const submit = async () => {
    const trimmed = content.trim();
    if (!trimmed) return;
    const signals: Signal[] = hasLocation
      ? [{ type: "location", value: "Lagos, Nigeria", attachedAt: new Date().toISOString() }]
      : [];

    if (mode === "create") {
      const e = await createEntry(trimmed, signals);
      onSaved?.(e.id);
    } else if (entry) {
      await editEntry(entry.id, trimmed, signals);
      onSaved?.(entry.id);
    }
    onClose();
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
        className="fixed bottom-0 inset-x-0 z-50 bg-[#111111] border-t border-[#2A2A2A] rounded-t-2xl p-5 pb-8 max-w-2xl mx-auto max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold">
            {mode === "create" ? "New entry" : "Edit entry"}
          </h3>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-xl border border-[#2A2A2A] flex items-center justify-center"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <textarea
          ref={taRef}
          rows={4}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="What happened? Write your record..."
          className="w-full bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl text-[#F0F0F0] placeholder-[#444444] p-4 outline-none focus:border-[#0F4C3A] resize-none transition-colors text-sm leading-relaxed"
        />

        {hasLocation && (
          <div className="mt-3">
            <span className="inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs bg-[#0F4C3A20] text-[#0F4C3A]">
              <MapPin className="w-3 h-3" /> Lagos, Nigeria
              <button
                onClick={() => setHasLocation(false)}
                aria-label="Remove location"
                className="ml-1"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          </div>
        )}

        <div className="mt-4 flex items-center gap-2">
          <button
            onClick={startRecording}
            disabled={recording}
            className={cn(
              "flex items-center gap-2 px-3 py-2 rounded-xl border border-[#2A2A2A] bg-[#1A1A1A] text-sm",
              recording ? "text-[#FF3D3D]" : "text-[#F0F0F0] hover:border-[#0F4C3A]"
            )}
          >
            {recording ? (
              <>
                <span className="relative flex h-3 w-3">
                  <span className="absolute inline-flex h-full w-full rounded-full bg-[#FF3D3D] opacity-60 animate-ping" />
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-[#FF3D3D]" />
                </span>
                <Waveform />
              </>
            ) : (
              <>
                <Mic className="w-4 h-4" />
                <span>Voice note</span>
              </>
            )}
          </button>
          <button
            onClick={() => setHasLocation((v) => !v)}
            className={cn(
              "flex items-center gap-2 px-3 py-2 rounded-xl border bg-[#1A1A1A] text-sm transition-colors",
              hasLocation
                ? "border-[#0F4C3A] text-[#0F4C3A]"
                : "border-[#2A2A2A] text-[#F0F0F0] hover:border-[#0F4C3A]"
            )}
          >
            <MapPin className="w-4 h-4" />
            <span>Attach location</span>
          </button>
        </div>

        <div className="mt-6">
          <CButton fullWidth onClick={submit} disabled={!content.trim()}>
            {mode === "create" ? "Lock this entry" : "Save changes"}
          </CButton>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}

function Waveform() {
  return (
    <span className="flex items-end gap-[2px] h-4">
      {[0, 1, 2, 3, 4].map((i) => (
        <span
          key={i}
          className="w-[3px] bg-[#FF3D3D] rounded-sm origin-bottom"
          style={{
            height: "60%",
            animation: `chronWave 0.9s ${i * 0.12}s ease-in-out infinite`,
          }}
        />
      ))}
      <style>{`
        @keyframes chronWave {
          0%, 100% { transform: scaleY(0.4); }
          50% { transform: scaleY(1.2); }
        }
      `}</style>
    </span>
  );
}
