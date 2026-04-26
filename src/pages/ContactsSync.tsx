import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { CButton } from "@/components/ui-chronicles/Button";
import { CCard } from "@/components/ui-chronicles/Card";
import { syncContacts } from "@/services/chroniclesService";
import { MOCK_USERS, useChroniclesStore, type Contact } from "@/store/chroniclesStore";
import { CheckCircle2 } from "lucide-react";

export default function ContactsSync() {
  const nav = useNavigate();
  const [found, setFound] = useState<Contact[] | null>(null);
  const [added, setAdded] = useState(false);
  const addContacts = useChroniclesStore((s) => s.addContacts);
  const setHasSyncedContacts = useChroniclesStore((s) => s.setHasSyncedContacts);

  const onSync = async () => {
    const ok = window.confirm("Allow Chronicles to access your contacts?");
    if (!ok) return;
    const result = await syncContacts(MOCK_USERS.map((u) => u.phone));
    setFound(result);
  };

  const onAddAll = () => {
    if (!found) return;
    addContacts(found);
    setHasSyncedContacts(true);
    setAdded(true);
  };

  const onSkip = () => {
    setHasSyncedContacts(true);
    nav("/dashboard");
  };

  return (
    <div className="min-h-screen flex flex-col bg-background px-5 py-8 max-w-md mx-auto w-full">
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
        <h2 className="text-2xl font-semibold">Find people you know</h2>
        <p className="text-[#888888] mt-3 leading-relaxed">
          Chronicles uses your phone contacts to show you which of your contacts
          are already on Chronicles. Your contact list is never stored on our
          servers.
        </p>
      </motion.div>

      {!found && (
        <div className="mt-auto pt-10 flex flex-col gap-3">
          <CButton fullWidth onClick={onSync}>Sync contacts</CButton>
          <button
            onClick={onSkip}
            className="text-sm text-[#888888] hover:text-[#F0F0F0] py-2"
          >
            Skip for now
          </button>
        </div>
      )}

      {found && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-8 flex-1 flex flex-col"
        >
          <CCard>
            <div className="flex items-center gap-2 text-[#00C853] mb-4">
              <CheckCircle2 className="w-5 h-5" />
              <span className="font-semibold">
                {found.length} contacts found on Chronicles
              </span>
            </div>
            <ul className="flex flex-col gap-3">
              {found.map((c) => (
                <li key={c.phone} className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-[#00C85320] text-[#00C853] flex items-center justify-center font-semibold">
                    {c.displayName.charAt(0)}
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm text-[#F0F0F0] truncate">
                      {c.displayName}
                    </div>
                    {c.handle && (
                      <div className="text-xs text-[#888888]">@{c.handle}</div>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </CCard>

          <div className="mt-auto pt-8 flex flex-col gap-3">
            {!added ? (
              <CButton fullWidth onClick={onAddAll}>Add all</CButton>
            ) : (
              <CButton fullWidth onClick={() => nav("/dashboard")}>
                Continue to Chronicles
              </CButton>
            )}
          </div>
        </motion.div>
      )}
    </div>
  );
}
