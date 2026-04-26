import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronRight, LogOut, Pencil, Users, ShieldCheck, AlertTriangle, FileBadge, BookOpen } from "lucide-react";
import { CCard, CBadge } from "@/components/ui-chronicles/Card";
import { CButton } from "@/components/ui-chronicles/Button";
import { useChroniclesStore } from "@/store/chroniclesStore";
import { formatPhone } from "@/lib/phone";
import ProfileCompletionSheet from "@/components/ProfileCompletionSheet";
import { isInvoiceProfileComplete } from "@/services/chroniclesService";

export default function Profile() {
  const nav = useNavigate();
  const user = useChroniclesStore((s) => s.currentUser);
  const signOut = useChroniclesStore((s) => s.signOut);
  const [sheetOpen, setSheetOpen] = useState(false);

  if (!user) return null;

  const joined = new Date(user.joinedAt).toLocaleDateString(undefined, {
    month: "long",
    year: "numeric",
  });

  const complete = isInvoiceProfileComplete(user);

  return (
    <div className="px-5 py-6 max-w-2xl mx-auto w-full">
      <CCard className="flex flex-col items-center text-center">
        <div className="w-20 h-20 rounded-full bg-[#0F4C3A20] text-[#0F4C3A] flex items-center justify-center text-3xl font-semibold">
          {user.displayName.charAt(0).toUpperCase()}
        </div>
        <h2 className="mt-4 text-xl font-semibold">{user.displayName}</h2>
        {user.handle && (
          <p className="text-sm text-[#888888] mt-1">@{user.handle}</p>
        )}
        <p className="text-sm text-[#888888] mt-1 font-mono">{formatPhone(user.phone)}</p>
        <div className="mt-4 flex items-center gap-2 flex-wrap justify-center">
          <CBadge>Joined {joined}</CBadge>
          {complete ? (
            <span className="inline-flex items-center gap-1 text-[11px] px-2 py-1 rounded-lg bg-[#0F4C3A20] text-[#0F4C3A] border border-[#0F4C3A]">
              <ShieldCheck className="w-3 h-3" /> Invoice-ready
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-[11px] px-2 py-1 rounded-lg bg-[#FFB30020] text-[#FFB300] border border-[#FFB300]">
              <AlertTriangle className="w-3 h-3" /> Invoice profile incomplete
            </span>
          )}
        </div>
      </CCard>

      {/* Invoice profile callout */}
      <div className="mt-5">
        <button
          onClick={() => setSheetOpen(true)}
          className="w-full text-left bg-[#111111] border border-[#2A2A2A] rounded-2xl p-4 hover:bg-[#1A1A1A] transition-colors"
        >
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#0F4C3A20] text-[#0F4C3A] flex items-center justify-center shrink-0">
              <FileBadge className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold">
                {complete ? "Invoice profile" : "Complete invoice profile"}
              </p>
              <p className="text-xs text-[#888888] mt-1 leading-relaxed">
                {complete
                  ? `${user.businessName} · ${user.fullName} · ID on file`
                  : "Add your full name, business name, and a gov't-approved ID. Required before generating any invoice."}
              </p>
              {!complete && (
                <span className="inline-block mt-2 text-[11px] px-2 py-1 rounded-lg bg-[#0F4C3A] text-white font-medium">
                  Complete now
                </span>
              )}
            </div>
            <ChevronRight className="w-4 h-4 text-[#444444] mt-1" />
          </div>
        </button>
      </div>

      <div className="mt-5 flex flex-col gap-3">
        <Row icon={<Pencil className="w-4 h-4" />} label="Edit profile" onClick={() => {}} />
        <Row
          icon={<BookOpen className="w-4 h-4" />}
          label="My diary"
          onClick={() => nav("/diary")}
        />
        <Row
          icon={<Users className="w-4 h-4" />}
          label="My contacts"
          onClick={() => nav("/contacts")}
        />
      </div>

      <div className="mt-10">
        <CButton
          fullWidth
          variant="ghost"
          onClick={() => {
            signOut();
            nav("/");
          }}
        >
          <LogOut className="w-4 h-4" /> Sign out
        </CButton>
      </div>

      <ProfileCompletionSheet open={sheetOpen} onClose={() => setSheetOpen(false)} />
    </div>
  );
}

function Row({
  icon,
  label,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="w-full bg-[#111111] border border-[#2A2A2A] rounded-2xl p-4 flex items-center justify-between hover:bg-[#1A1A1A] transition-colors"
    >
      <span className="flex items-center gap-3 text-[#F0F0F0]">
        <span className="w-8 h-8 rounded-xl bg-[#1A1A1A] flex items-center justify-center text-[#0F4C3A]">
          {icon}
        </span>
        <span className="text-sm font-medium">{label}</span>
      </span>
      <ChevronRight className="w-4 h-4 text-[#444444]" />
    </button>
  );
}
