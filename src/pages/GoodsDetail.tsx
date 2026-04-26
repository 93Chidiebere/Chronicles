import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  Camera,
  FileCheck,
  Lock,
  Send,
  X,
  RefreshCw,
} from "lucide-react";
import { toast } from "sonner";
import { useChroniclesStore, type GoodsMessage } from "@/store/chroniclesStore";
import {
  acceptPrice,
  generateInvoice,
  getDisplayName,
  isInvoiceProfileComplete,
  sendCounterOffer,
  sendGoodsItem,
  sendTextMessage,
} from "@/services/chroniclesService";
import { CButton } from "@/components/ui-chronicles/Button";
import ProfileCompletionSheet from "@/components/ProfileCompletionSheet";
import { formatRelative, formatFullDateTime } from "@/lib/format";
import { formatNaira } from "@/lib/currency";
import { cn } from "@/lib/utils";

export default function GoodsDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const thread = useChroniclesStore((s) =>
    s.goodsThreads.find((t) => t.id === id)
  );
  const realMe = useChroniclesStore((s) => s.currentUser);

  // "View as" toggle for testing
  const [viewAsOther, setViewAsOther] = useState(false);
  const [photoSheet, setPhotoSheet] = useState(false);
  const [textInput, setTextInput] = useState("");
  const [counterFor, setCounterFor] = useState<string | null>(null);
  const [counterPrice, setCounterPrice] = useState("");
  const [generating, setGenerating] = useState(false);
  const [profileSheetOpen, setProfileSheetOpen] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Active "current user phone" — either real me or the other party
  const activePhone = useMemo(() => {
    if (!thread || !realMe) return realMe?.phone ?? "";
    if (!viewAsOther) return realMe.phone;
    return realMe.phone === thread.initiator
      ? thread.participant
      : thread.initiator;
  }, [thread, realMe, viewAsOther]);

  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [thread?.messages.length]);

  if (!thread || !realMe) {
    return (
      <div className="px-5 py-10 max-w-2xl mx-auto w-full text-center">
        <p className="text-[#888888]">Thread not found.</p>
        <div className="mt-6">
          <Link to="/goods">
            <CButton variant="ghost">Back to goods</CButton>
          </Link>
        </div>
      </div>
    );
  }

  const otherPhone =
    activePhone === thread.initiator ? thread.participant : thread.initiator;
  const otherName = getDisplayName(otherPhone);

  const hasLockedItem = thread.messages.some(
    (m) => m.type === "goods_item" && m.isLocked && typeof m.agreedPrice === "number"
  );

  const handleSendText = async () => {
    if (!textInput.trim()) return;
    await sendTextMessage(thread.id, activePhone, textInput.trim());
    setTextInput("");
  };

  const handleAccept = async (msgId: string) => {
    await acceptPrice(thread.id, activePhone, msgId);
    toast("Price accepted · locked");
  };

  const handleSubmitCounter = async (msgId: string) => {
    const n = Number(counterPrice);
    if (!n || n <= 0) return;
    await sendCounterOffer(thread.id, activePhone, msgId, n);
    setCounterFor(null);
    setCounterPrice("");
    toast("Counter offer sent");
  };

  const handleGenerateInvoice = async () => {
    if (!isInvoiceProfileComplete(realMe)) {
      toast.error("Complete your invoice profile first");
      setProfileSheetOpen(true);
      return;
    }
    setGenerating(true);
    try {
      await generateInvoice(thread.id);
      toast("Invoice generated");
      nav(`/goods/${thread.id}/invoice`);
    } catch (e: any) {
      if (e?.message === "PROFILE_INCOMPLETE") {
        toast.error("Complete your invoice profile first");
        setProfileSheetOpen(true);
      } else {
        toast.error("Could not generate invoice");
      }
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-4rem)] md:h-[calc(100vh-4rem)] max-w-2xl mx-auto w-full">
      {/* Top bar */}
      <div className="px-5 py-3 border-b border-[#2A2A2A] flex items-center gap-3 bg-[#0A0A0A] sticky top-0 z-10">
        <button
          onClick={() => nav("/goods")}
          className="text-[#888888] hover:text-[#F0F0F0]"
          aria-label="Back"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold truncate">{thread.title}</p>
          <p className="text-xs text-[#888888] truncate">
            with {otherName}
            {viewAsOther && (
              <span className="text-[#FFB300]"> · viewing as them</span>
            )}
          </p>
        </div>
        <button
          onClick={() => setViewAsOther((v) => !v)}
          className="text-[10px] inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-[#2A2A2A] text-[#888888] hover:text-[#F0F0F0]"
          title="Switch perspective for testing"
        >
          <RefreshCw className="w-3 h-3" /> View as other
        </button>
        {thread.invoiceGenerated ? (
          <Link
            to={`/goods/${thread.id}/invoice`}
            className="text-xs px-3 py-1.5 rounded-lg bg-[#0F4C3A] text-white font-medium"
          >
            View invoice
          </Link>
        ) : (
          <button
            disabled={!hasLockedItem || generating}
            onClick={handleGenerateInvoice}
            className={cn(
              "text-xs px-3 py-1.5 rounded-lg font-medium",
              hasLockedItem && !generating
                ? "bg-[#0F4C3A] text-white"
                : "bg-[#1A1A1A] text-[#444444] border border-[#2A2A2A] cursor-not-allowed"
            )}
          >
            {generating ? "Writing…" : "Generate invoice"}
          </button>
        )}
      </div>

      {/* Generating overlay */}
      {generating && (
        <div className="px-5 py-2 text-center text-xs text-[#FFB300] bg-[#FFB30010] border-b border-[#2A2A2A]">
          Chronicles is writing your invoice…
        </div>
      )}

      {/* Messages */}
      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto px-4 py-4 flex flex-col gap-3"
      >
        {thread.messages.length === 0 && (
          <p className="text-center text-xs text-[#444444] mt-12">
            No messages yet. Send the first item or message below.
          </p>
        )}
        {thread.messages.map((m) => (
          <MessageBubble
            key={m.id}
            msg={m}
            isMine={m.senderId === activePhone}
            counterForId={counterFor}
            counterPrice={counterPrice}
            setCounterPrice={setCounterPrice}
            onOpenCounter={() => setCounterFor(m.id)}
            onCancelCounter={() => {
              setCounterFor(null);
              setCounterPrice("");
            }}
            onSubmitCounter={() => handleSubmitCounter(m.id)}
            onAccept={() => handleAccept(m.id)}
          />
        ))}
      </div>

      {/* Input area */}
      <div className="border-t border-[#2A2A2A] p-3 bg-[#0A0A0A] flex items-center gap-2">
        <button
          onClick={() => setPhotoSheet(true)}
          className="w-10 h-10 rounded-full bg-[#1A1A1A] border border-[#2A2A2A] flex items-center justify-center text-[#888888] hover:text-[#0F4C3A]"
          aria-label="Attach item"
        >
          <Camera className="w-4 h-4" />
        </button>
        <input
          value={textInput}
          onChange={(e) => setTextInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              handleSendText();
            }
          }}
          placeholder="Say something..."
          className="flex-1 h-10 px-4 bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl text-[#F0F0F0] placeholder-[#444444] outline-none focus:border-[#0F4C3A] text-sm"
        />
        <button
          onClick={handleSendText}
          disabled={!textInput.trim()}
          className="w-10 h-10 rounded-full bg-[#0F4C3A] text-white flex items-center justify-center disabled:opacity-40"
          aria-label="Send"
        >
          <Send className="w-4 h-4" />
        </button>
      </div>

      {photoSheet && (
        <PhotoSheet
          onClose={() => setPhotoSheet(false)}
          onSubmit={async (description, price) => {
            await sendGoodsItem(
              thread.id,
              activePhone,
              description,
              "placeholder",
              price
            );
            setPhotoSheet(false);
            toast("Item sent");
          }}
        />
      )}

      <ProfileCompletionSheet
        open={profileSheetOpen}
        onClose={() => setProfileSheetOpen(false)}
        onCompleted={() => {
          handleGenerateInvoice();
        }}
      />
    </div>
  );
}

function MessageBubble({
  msg,
  isMine,
  counterForId,
  counterPrice,
  setCounterPrice,
  onOpenCounter,
  onCancelCounter,
  onSubmitCounter,
  onAccept,
}: {
  msg: GoodsMessage;
  isMine: boolean;
  counterForId: string | null;
  counterPrice: string;
  setCounterPrice: (v: string) => void;
  onOpenCounter: () => void;
  onCancelCounter: () => void;
  onSubmitCounter: () => void;
  onAccept: () => void;
}) {
  // System checkpoint — centered
  if (msg.type === "lock_checkpoint") {
    return (
      <div className="flex justify-center my-1">
        <p className="inline-flex items-center gap-1.5 text-[11px] text-[#444444]">
          <Lock className="w-3 h-3" />
          {msg.lockedDescription ?? "Locked"} ·{" "}
          {formatRelative(msg.lockedAt ?? msg.createdAt)}
        </p>
      </div>
    );
  }

  const align = isMine ? "items-end" : "items-start";
  const bubbleBg = isMine
    ? "bg-[#0F4C3A] text-white"
    : "bg-[#1A1A1A] text-[#F0F0F0] border border-[#2A2A2A]";
  const showActions =
    !isMine &&
    !msg.isLocked &&
    (msg.type === "goods_item" || msg.type === "counter_offer");

  return (
    <div className={cn("flex flex-col gap-1 max-w-[85%]", isMine ? "self-end" : "self-start", align)}>
      <p className="text-[10px] text-[#444444] px-1">
        {isMine ? "You" : msg.senderName}
      </p>
      <div className={cn("rounded-2xl px-3 py-2.5", bubbleBg)}>
        {msg.type === "goods_item" && (
          <div>
            <div className="w-full sm:w-[200px] h-[140px] bg-black/30 rounded-xl flex items-center justify-center mb-2">
              <Camera className="w-6 h-6 opacity-40" />
            </div>
            <p className="text-sm font-semibold leading-snug">
              {msg.itemDescription}
            </p>
            <p
              className={cn(
                "text-sm font-semibold mt-1",
                isMine ? "text-white" : "text-[#0F4C3A]"
              )}
            >
              {formatNaira(msg.itemPrice ?? 0)}
            </p>
            {typeof msg.agreedPrice === "number" && (
              <p
                className={cn(
                  "text-xs mt-1",
                  isMine ? "text-white/80" : "text-[#888888]"
                )}
              >
                Agreed: {formatNaira(msg.agreedPrice)}
              </p>
            )}
          </div>
        )}
        {msg.type === "counter_offer" && (
          <p className="text-sm">
            Offered{" "}
            <span className="font-semibold">
              {formatNaira(msg.counterPrice ?? 0)}
            </span>
          </p>
        )}
        {msg.type === "price_accepted" && (
          <p className="text-sm">
            ✓ Accepted {formatNaira(msg.agreedPrice ?? 0)}
          </p>
        )}
        {msg.type === "text" && (
          <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
        )}
      </div>

      <p className="text-[10px] text-[#444444] px-1">
        {formatFullDateTime(msg.createdAt).replace(/^.+,\s/, "")}
        {msg.isLocked && (
          <span className="inline-flex items-center gap-1 ml-2 text-[#0F4C3A]">
            <Lock className="w-2.5 h-2.5" /> Locked
          </span>
        )}
      </p>

      {showActions && counterForId !== msg.id && (
        <div className="flex gap-2 mt-1">
          <button
            onClick={onAccept}
            className="text-xs px-3 py-1.5 rounded-lg bg-[#0F4C3A] text-white font-medium"
          >
            {msg.type === "goods_item" ? "Accept price" : "Accept"}
          </button>
          <button
            onClick={onOpenCounter}
            className="text-xs px-3 py-1.5 rounded-lg border border-[#2A2A2A] text-[#F0F0F0] font-medium"
          >
            {msg.type === "goods_item" ? "Make offer" : "Counter again"}
          </button>
        </div>
      )}

      {showActions && counterForId === msg.id && (
        <div className="flex gap-2 mt-1 items-center">
          <input
            type="number"
            min={0}
            value={counterPrice}
            onChange={(e) => setCounterPrice(e.target.value)}
            placeholder="₦ amount"
            className="flex-1 h-9 px-3 bg-[#1A1A1A] border border-[#2A2A2A] rounded-lg text-[#F0F0F0] text-sm outline-none focus:border-[#0F4C3A]"
          />
          <button
            onClick={onSubmitCounter}
            className="text-xs px-3 py-1.5 rounded-lg bg-[#0F4C3A] text-white font-medium"
          >
            Send offer
          </button>
          <button
            onClick={onCancelCounter}
            className="text-xs px-2 py-1.5 rounded-lg text-[#888888]"
          >
            <X className="w-3 h-3" />
          </button>
        </div>
      )}
    </div>
  );
}

function PhotoSheet({
  onClose,
  onSubmit,
}: {
  onClose: () => void;
  onSubmit: (description: string, price: number) => Promise<void>;
}) {
  const [hasPhoto, setHasPhoto] = useState(false);
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");

  const canSubmit = hasPhoto && description.trim() && Number(price) > 0;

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
        className="fixed bottom-0 inset-x-0 z-50 bg-[#111111] border-t border-[#2A2A2A] rounded-t-2xl p-5 pb-8 max-w-2xl mx-auto max-h-[92vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold">Send goods item</h3>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-xl border border-[#2A2A2A] flex items-center justify-center"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex flex-col gap-3 mb-4">
          {!hasPhoto ? (
            <>
              <button
                onClick={() => setHasPhoto(true)}
                className="flex items-center gap-3 p-4 rounded-xl border border-[#2A2A2A] bg-[#1A1A1A] hover:border-[#0F4C3A] transition-colors text-left"
              >
                <div className="w-10 h-10 rounded-lg bg-[rgba(15,76,58,0.2)] text-[#0F4C3A] flex items-center justify-center">
                  <Camera className="w-5 h-5" />
                </div>
                <span className="text-sm font-medium">Take photo</span>
              </button>
              <button
                onClick={() => setHasPhoto(true)}
                className="flex items-center gap-3 p-4 rounded-xl border border-[#2A2A2A] bg-[#1A1A1A] hover:border-[#0F4C3A] transition-colors text-left"
              >
                <div className="w-10 h-10 rounded-lg bg-[rgba(15,76,58,0.2)] text-[#0F4C3A] flex items-center justify-center">
                  <Camera className="w-5 h-5" />
                </div>
                <span className="text-sm font-medium">Upload photo</span>
              </button>
            </>
          ) : (
            <div className="w-full h-[120px] rounded-xl bg-[#1A1A1A] flex items-center justify-center text-[#444444] text-xs">
              Photo attached (placeholder)
            </div>
          )}
        </div>

        {hasPhoto && (
          <div className="flex flex-col gap-3">
            <div>
              <label className="block text-sm text-[#888888] mb-2">
                Item description
              </label>
              <input
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="e.g. 53 inches LG Television"
                className="w-full h-11 px-4 bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl text-[#F0F0F0] placeholder-[#444444] outline-none focus:border-[#0F4C3A] text-sm"
              />
            </div>
            <div>
              <label className="block text-sm text-[#888888] mb-2">
                Price (₦)
              </label>
              <input
                type="number"
                inputMode="numeric"
                min={0}
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="0"
                className="w-full h-11 px-4 bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl text-[#F0F0F0] placeholder-[#444444] outline-none focus:border-[#0F4C3A] text-sm"
              />
            </div>
            <CButton
              fullWidth
              disabled={!canSubmit}
              onClick={() => {
                if (!canSubmit) return;
                onSubmit(description.trim(), Number(price));
              }}
            >
              <FileCheck className="w-4 h-4" /> Send item
            </CButton>
          </div>
        )}
      </motion.div>
    </AnimatePresence>
  );
}
