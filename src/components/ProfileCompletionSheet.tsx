import { useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Upload, X, ShieldCheck, FileCheck } from "lucide-react";
import { toast } from "sonner";
import { CButton } from "@/components/ui-chronicles/Button";
import { useChroniclesStore, type UserProfile } from "@/store/chroniclesStore";

const ID_OPTIONS: { value: NonNullable<UserProfile["govIdType"]>; label: string }[] = [
  { value: "nin", label: "NIN slip" },
  { value: "drivers_license", label: "Driver's license" },
  { value: "voters_card", label: "Voter's card" },
  { value: "passport", label: "International passport" },
];

export default function ProfileCompletionSheet({
  open,
  onClose,
  onCompleted,
}: {
  open: boolean;
  onClose: () => void;
  onCompleted?: () => void;
}) {
  const user = useChroniclesStore((s) => s.currentUser);
  const updateCurrentUser = useChroniclesStore((s) => s.updateCurrentUser);

  const [fullName, setFullName] = useState(user?.fullName ?? "");
  const [businessName, setBusinessName] = useState(user?.businessName ?? "");
  const [govIdType, setGovIdType] = useState<UserProfile["govIdType"]>(
    user?.govIdType ?? "nin"
  );
  const [govIdFileName, setGovIdFileName] = useState(user?.govIdFileName ?? "");
  const fileRef = useRef<HTMLInputElement>(null);

  const canSubmit =
    fullName.trim().length > 1 &&
    businessName.trim().length > 1 &&
    govIdType &&
    govIdFileName;

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (f.size > 5 * 1024 * 1024) {
      toast.error("File must be under 5MB");
      return;
    }
    setGovIdFileName(f.name);
  };

  const handleSubmit = () => {
    if (!canSubmit) return;
    updateCurrentUser({
      fullName: fullName.trim(),
      businessName: businessName.trim(),
      govIdType,
      govIdFileName,
      govIdUploadedAt: new Date().toISOString(),
      profileCompletedAt: new Date().toISOString(),
    });
    toast("Invoice profile completed");
    onCompleted?.();
    onClose();
  };

  if (!open) return null;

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
          <div>
            <h3 className="text-lg font-semibold">Complete invoice profile</h3>
            <p className="text-xs text-[#888888] mt-1">
              Required before you can generate any invoice — as buyer or seller.
            </p>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-xl border border-[#2A2A2A] flex items-center justify-center"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-[#0F4C3A20] border border-[#0F4C3A] text-[#0F4C3A] text-xs mb-4">
          <ShieldCheck className="w-4 h-4 shrink-0" />
          <span>
            Your full name and ID are used to verify identity on invoices. Business name appears as the seller / buyer name.
          </span>
        </div>

        <div className="flex flex-col gap-4">
          <Field label="Full legal name (as on gov't ID)">
            <input
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g. Adaeze Chinyere Okafor"
              maxLength={100}
              className="w-full h-11 px-4 bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl text-[#F0F0F0] placeholder-[#444444] outline-none focus:border-[#0F4C3A] text-sm"
            />
          </Field>

          <Field label="Business name (used on invoices)">
            <input
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              placeholder="e.g. Ada Stores Ltd"
              maxLength={100}
              className="w-full h-11 px-4 bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl text-[#F0F0F0] placeholder-[#444444] outline-none focus:border-[#0F4C3A] text-sm"
            />
          </Field>

          <Field label="Government-approved ID type">
            <div className="grid grid-cols-2 gap-2">
              {ID_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => setGovIdType(opt.value)}
                  className={`text-xs px-3 py-2.5 rounded-xl border text-left ${
                    govIdType === opt.value
                      ? "border-[#0F4C3A] bg-[#0F4C3A20] text-[#F0F0F0]"
                      : "border-[#2A2A2A] bg-[#1A1A1A] text-[#888888]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </Field>

          <Field label="Upload ID document">
            <input
              ref={fileRef}
              type="file"
              accept="image/*,application/pdf"
              onChange={handleFile}
              className="hidden"
            />
            <button
              onClick={() => fileRef.current?.click()}
              className="w-full flex items-center gap-3 p-4 rounded-xl border border-dashed border-[#2A2A2A] bg-[#1A1A1A] hover:border-[#0F4C3A] transition-colors text-left"
            >
              <div className="w-10 h-10 rounded-lg bg-[#0F4C3A20] text-[#0F4C3A] flex items-center justify-center">
                {govIdFileName ? <FileCheck className="w-5 h-5" /> : <Upload className="w-5 h-5" />}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium truncate">
                  {govIdFileName || "Tap to upload (image or PDF)"}
                </p>
                <p className="text-[11px] text-[#888888]">
                  Max 5MB · stored privately
                </p>
              </div>
            </button>
          </Field>

          <CButton fullWidth disabled={!canSubmit} onClick={handleSubmit}>
            Save and verify
          </CButton>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-sm text-[#888888] mb-2">{label}</label>
      {children}
    </div>
  );
}
