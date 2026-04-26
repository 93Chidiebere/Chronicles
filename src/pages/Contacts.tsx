import { useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, Search, X } from "lucide-react";
import { CButton } from "@/components/ui-chronicles/Button";
import { CCard, CBadge } from "@/components/ui-chronicles/Card";
import { CInput } from "@/components/ui-chronicles/Input";
import { useChroniclesStore, type Contact } from "@/store/chroniclesStore";
import { searchUser, addContact } from "@/services/chroniclesService";

export default function Contacts() {
  const contacts = useChroniclesStore((s) => s.contacts);
  const [query, setQuery] = useState("");
  const [searchResult, setSearchResult] = useState<Contact | null | undefined>(undefined);
  const [sheetContact, setSheetContact] = useState<Contact | null>(null);

  const isPhoneSearch = /^[+\d\s]+$/.test(query) && query.length >= 4;

  const filtered = useMemo(() => {
    if (!query || isPhoneSearch) return contacts;
    const q = query.toLowerCase();
    return contacts.filter(
      (c) =>
        c.displayName.toLowerCase().includes(q) ||
        c.handle?.toLowerCase().includes(q)
    );
  }, [query, contacts, isPhoneSearch]);

  const onSearch = async () => {
    if (!isPhoneSearch) return;
    const normalized = query.replace(/\s/g, "");
    const r = await searchUser(normalized);
    setSearchResult(r);
  };

  const onAdd = async (phone: string) => {
    await addContact(phone);
    setSearchResult(null);
    setQuery("");
  };

  const onChroniclesContacts = filtered.filter((c) => c.isChroniclesUser);
  const otherContacts = filtered.filter((c) => !c.isChroniclesUser);

  return (
    <div className="px-5 py-6 max-w-2xl mx-auto w-full">
      <div className="flex items-center justify-between mb-5">
        <h2 className="text-2xl font-semibold">Contacts</h2>
        <CButton variant="ghost" className="h-10 px-4">
          <Plus className="w-4 h-4" /> Add
        </CButton>
      </div>

      <div className="relative mb-4">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#444444]" />
        <CInput
          placeholder="Search by phone number or name"
          className="pl-10"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setSearchResult(undefined);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") onSearch();
          }}
          onBlur={onSearch}
        />
      </div>

      {/* Phone search result */}
      {isPhoneSearch && searchResult !== undefined && (
        <div className="mb-6">
          {searchResult ? (
            <CCard className="flex items-center justify-between">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-full bg-[#00C85320] text-[#00C853] flex items-center justify-center font-semibold">
                  {searchResult.displayName.charAt(0)}
                </div>
                <div className="min-w-0">
                  <div className="font-medium text-[#F0F0F0] truncate">
                    {searchResult.displayName}
                  </div>
                  <div className="text-xs text-[#888888]">
                    {searchResult.handle ? `@${searchResult.handle} · ` : ""}
                    {searchResult.phone}
                  </div>
                </div>
              </div>
              {contacts.find((c) => c.phone === searchResult.phone) ? (
                <CBadge tone="success">Added</CBadge>
              ) : (
                <CButton
                  className="h-10 px-4"
                  onClick={() => onAdd(searchResult.phone)}
                >
                  Add
                </CButton>
              )}
            </CCard>
          ) : (
            <CCard>
              <p className="text-sm text-[#888888]">
                No Chronicles user found with this number
              </p>
            </CCard>
          )}
        </div>
      )}

      {contacts.length === 0 ? (
        <CCard>
          <p className="text-sm text-[#888888] text-center py-8">
            No contacts yet. Sync your phone contacts or search by number.
          </p>
        </CCard>
      ) : (
        <>
          {onChroniclesContacts.length > 0 && (
            <Section
              title="On Chronicles"
              items={onChroniclesContacts}
              showDot
              onSelect={setSheetContact}
            />
          )}
          {otherContacts.length > 0 && (
            <Section
              title="Other contacts"
              items={otherContacts}
              onSelect={setSheetContact}
            />
          )}
        </>
      )}

      {/* Bottom sheet */}
      <AnimatePresence>
        {sheetContact && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/60 z-40"
              onClick={() => setSheetContact(null)}
            />
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 30, stiffness: 280 }}
              className="fixed bottom-0 inset-x-0 z-50 bg-[#111111] border-t border-[#2A2A2A] rounded-t-2xl p-5 pb-8 max-w-2xl mx-auto"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-[#00C85320] text-[#00C853] flex items-center justify-center font-semibold">
                    {sheetContact.displayName.charAt(0)}
                  </div>
                  <div>
                    <div className="font-medium">{sheetContact.displayName}</div>
                    <div className="text-xs text-[#888888]">{sheetContact.phone}</div>
                  </div>
                </div>
                <button
                  onClick={() => setSheetContact(null)}
                  className="w-9 h-9 rounded-xl border border-[#2A2A2A] flex items-center justify-center"
                  aria-label="Close"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="flex flex-col gap-2">
                <CButton variant="ghost" fullWidth>Start agreement</CButton>
                <CButton variant="ghost" fullWidth>New goods record</CButton>
                <CButton variant="ghost" fullWidth>View profile</CButton>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}

function Section({
  title,
  items,
  showDot,
  onSelect,
}: {
  title: string;
  items: Contact[];
  showDot?: boolean;
  onSelect: (c: Contact) => void;
}) {
  return (
    <div className="mb-6">
      <h3 className="text-xs uppercase tracking-wider text-[#888888] mb-3 px-1">
        {title}
      </h3>
      <div className="flex flex-col gap-3">
        {items.map((c) => (
          <button
            key={c.phone}
            onClick={() => onSelect(c)}
            className="bg-[#111111] border border-[#2A2A2A] rounded-2xl p-4 flex items-center gap-3 text-left hover:bg-[#1A1A1A] transition-colors"
          >
            <div className="relative">
              <div className="w-10 h-10 rounded-full bg-[#00C85320] text-[#00C853] flex items-center justify-center font-semibold">
                {c.displayName.charAt(0)}
              </div>
              {showDot && (
                <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-[#00C853] border-2 border-[#111111]" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-medium text-[#F0F0F0] truncate">
                {c.displayName}
              </div>
              <div className="text-xs text-[#888888] truncate">
                {c.handle ? `@${c.handle} · ` : ""}
                {c.phone}
              </div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
