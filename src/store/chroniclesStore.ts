import { create } from "zustand";
import { persist } from "zustand/middleware";

// ===== Types =====
export interface UserProfile {
  phone: string;
  displayName: string;
  handle?: string;
  joinedAt: string;
  // Invoice profile (required before generating any invoice)
  fullName?: string;
  businessName?: string;
  govIdType?: "nin" | "drivers_license" | "voters_card" | "passport";
  govIdFileName?: string;
  govIdUploadedAt?: string;
  profileCompletedAt?: string;
}

export interface Contact {
  phone: string;
  displayName: string;
  handle?: string;
  isChroniclesUser: boolean;
  addedAt: string;
}

export interface Signal {
  type: "location";
  value: string;
  attachedAt: string;
}

export interface Entry {
  id: string;
  type: "entry";
  content: string;
  createdAt: string;
  hash: string;
  previousHash: string;
  isLocked: boolean;
  lockTime: string | null;
  signals: Signal[];
}

export interface Participant {
  phone: string;
  displayName: string;
  status: "pending" | "accepted" | "declined";
  respondedAt?: string;
}

export interface AgreementUpdate {
  id: string;
  content: string;
  loggedBy: string;
  createdAt: string;
  hash: string;
  participants: Participant[];
  chainStatus: "pending" | "partial" | "locked";
}

export interface Agreement {
  id: string;
  type: "agreement";
  title: string;
  content: string;
  createdBy: string;
  participants: Participant[];
  createdAt: string;
  hash: string;
  previousHash: string;
  chainStatus: "pending" | "partial" | "locked";
  updates: AgreementUpdate[];
}

export type GoodsMessageType =
  | "goods_item"
  | "text"
  | "counter_offer"
  | "price_accepted"
  | "lock_checkpoint";

export interface GoodsMessage {
  id: string;
  threadId: string;
  senderId: string;
  senderName: string;
  type: GoodsMessageType;
  content?: string;
  photoUrl?: string;
  itemDescription?: string;
  itemPrice?: number;
  counterPrice?: number;
  agreedPrice?: number;
  // For counter_offer / price_accepted, references the goods_item it acts on
  refMessageId?: string;
  // For lock_checkpoint, a short description of what was locked
  lockedDescription?: string;
  isLocked: boolean;
  lockedAt?: string;
  createdAt: string;
  hash: string;
  previousHash: string;
}

export interface GoodsThread {
  id: string;
  type: "goods";
  title: string;
  initiator: string;
  participant: string;
  messages: GoodsMessage[];
  status: "open" | "completed" | "disputed";
  invoiceGenerated: boolean;
  invoiceContent?: string;
  createdAt: string;
  hash: string;
  previousHash: string;
}

export type InflowType =
  | "sale" | "service_fee" | "rent_received" | "commission" | "ajo_received"
  | "loan_received" | "gift_received" | "returned_loan" | "other_inflow";
export type OutflowType =
  | "work_expense" | "staff_payment" | "rent_paid" | "loan_given"
  | "gift_given" | "ajo_contribution" | "personal_spend" | "other_outflow";

export interface LedgerEntry {
  id: string;
  type: "ledger";
  direction: "inflow" | "outflow";
  transactionType: InflowType | OutflowType;
  amount: number;
  description: string;
  counterparty?: string;
  date: string;
  hash: string;
  previousHash: string;
  isLocked: boolean;
  isTaxable: boolean;
  isDeductible: boolean;
}

export type DiaryDriveProvider = "google_drive" | "onedrive" | "dropbox";

export interface DiaryAppend {
  id: string;
  content: string;
  createdAt: string;
  hash: string;
  previousHash: string;
  isLocked: boolean;
  lockTime: string | null;
}

export interface DiaryStory {
  id: string;
  type: "diary_story";
  title: string;
  createdAt: string;
  updatedAt: string;
  appends: DiaryAppend[];
  hash: string;
  previousHash: string;
  // Mock drive sync state — view-only access on the destination drive
  driveProvider?: DiaryDriveProvider;
  driveLinkedAt?: string;
  driveLastSyncedAt?: string;
}

export interface ChroniclesStore {
  currentUser: UserProfile | null;
  contacts: Contact[];
  entries: Entry[];
  agreements: Agreement[];
  goodsThreads: GoodsThread[];
  ledgerEntries: LedgerEntry[];
  diaryStories: DiaryStory[];
  isAuthenticated: boolean;
  hasSyncedContacts: boolean;
  seededDemo: boolean;

  setCurrentUser: (user: UserProfile | null) => void;
  updateCurrentUser: (patch: Partial<UserProfile>) => void;
  setAuthenticated: (v: boolean) => void;
  addContact: (c: Contact) => void;
  addContacts: (cs: Contact[]) => void;
  setHasSyncedContacts: (v: boolean) => void;
  signOut: () => void;

  addEntry: (e: Entry) => void;
  updateEntry: (id: string, patch: Partial<Entry>) => void;
  lockEntry: (id: string) => void;

  addAgreement: (a: Agreement) => void;
  updateAgreement: (id: string, patch: Partial<Agreement>) => void;
  setAgreementParticipantStatus: (
    id: string,
    phone: string,
    status: "accepted" | "declined"
  ) => void;
  addAgreementUpdate: (id: string, update: AgreementUpdate) => void;

  addGoodsThread: (t: GoodsThread) => void;
  appendGoodsMessage: (threadId: string, msg: GoodsMessage) => void;
  lockGoodsMessage: (threadId: string, messageId: string, agreedPrice?: number) => void;
  setGoodsInvoice: (threadId: string, invoiceContent: string) => void;
  setGoodsThreadStatus: (threadId: string, status: GoodsThread["status"]) => void;

  addLedgerEntry: (e: LedgerEntry) => void;

  addDiaryStory: (s: DiaryStory) => void;
  appendDiaryEntry: (storyId: string, append: DiaryAppend) => void;
  lockDiaryAppend: (storyId: string, appendId: string) => void;
  setDiaryDrive: (storyId: string, provider: DiaryDriveProvider | undefined) => void;
  setDiaryLastSynced: (storyId: string, iso: string) => void;

  seedDemoData: () => void;
}

// ===== Tax helpers =====
export const TAXABLE_INFLOWS: InflowType[] = ["sale", "service_fee", "rent_received", "commission"];
export const DEDUCTIBLE_OUTFLOWS: OutflowType[] = ["work_expense", "staff_payment", "rent_paid"];

export const TX_LABELS: Record<InflowType | OutflowType, string> = {
  sale: "Sale",
  service_fee: "Service fee",
  rent_received: "Rent received",
  commission: "Commission",
  ajo_received: "Ajo received",
  loan_received: "Loan received",
  gift_received: "Gift received",
  returned_loan: "Returned loan",
  other_inflow: "Other",
  work_expense: "Work expense",
  staff_payment: "Staff payment",
  rent_paid: "Rent paid",
  loan_given: "Loan given",
  gift_given: "Gift given",
  ajo_contribution: "Ajo contribution",
  personal_spend: "Personal spend",
  other_outflow: "Other",
};

// ===== Mock seed users =====
export const MOCK_USERS = [
  { phone: "+2348031111111", displayName: "Amaka Eze", handle: "amaka" },
  { phone: "+2348032222222", displayName: "Emeka Obi", handle: "emeka" },
  { phone: "+2348033333333", displayName: "Fatima Bello", handle: "fatima" },
  { phone: "+2348034444444", displayName: "Tunde Adeyemi", handle: "tunde" },
  { phone: "+2348035555555", displayName: "Ngozi Nwachukwu", handle: "ngozi" },
  { phone: "+2348036666666", displayName: "Yusuf Garba", handle: "yusuf" },
  { phone: "+2348037777777", displayName: "Chisom Onyeka", handle: "chisom" },
];

const randHex = (n = 8) =>
  Array.from({ length: n }, () =>
    Math.floor(Math.random() * 16).toString(16)
  ).join("");

const minutesAgo = (m: number) =>
  new Date(Date.now() - m * 60 * 1000).toISOString();
const daysAgo = (d: number) =>
  new Date(Date.now() - d * 24 * 60 * 60 * 1000).toISOString();

export const useChroniclesStore = create<ChroniclesStore>()(
  persist(
    (set, get) => ({
      currentUser: null,
      contacts: [],
      entries: [],
      agreements: [],
      goodsThreads: [],
      ledgerEntries: [],
      diaryStories: [],
      isAuthenticated: false,
      hasSyncedContacts: false,
      seededDemo: false,

      setCurrentUser: (user) => set({ currentUser: user }),
      updateCurrentUser: (patch) =>
        set((s) => ({
          currentUser: s.currentUser ? { ...s.currentUser, ...patch } : s.currentUser,
        })),
      setAuthenticated: (v) => set({ isAuthenticated: v }),
      addContact: (c) =>
        set((s) =>
          s.contacts.find((x) => x.phone === c.phone)
            ? s
            : { contacts: [...s.contacts, c] }
        ),
      addContacts: (cs) =>
        set((s) => {
          const existing = new Set(s.contacts.map((c) => c.phone));
          const fresh = cs.filter((c) => !existing.has(c.phone));
          return { contacts: [...s.contacts, ...fresh] };
        }),
      setHasSyncedContacts: (v) => set({ hasSyncedContacts: v }),
      signOut: () => set({ currentUser: null, isAuthenticated: false }),

      addEntry: (e) => set((s) => ({ entries: [e, ...s.entries] })),
      updateEntry: (id, patch) =>
        set((s) => ({
          entries: s.entries.map((e) => (e.id === id ? { ...e, ...patch } : e)),
        })),
      lockEntry: (id) =>
        set((s) => ({
          entries: s.entries.map((e) =>
            e.id === id ? { ...e, isLocked: true, lockTime: new Date().toISOString() } : e
          ),
        })),

      addAgreement: (a) => set((s) => ({ agreements: [a, ...s.agreements] })),
      updateAgreement: (id, patch) =>
        set((s) => ({
          agreements: s.agreements.map((a) =>
            a.id === id ? { ...a, ...patch } : a
          ),
        })),
      setAgreementParticipantStatus: (id, phone, status) =>
        set((s) => ({
          agreements: s.agreements.map((a) => {
            if (a.id !== id) return a;
            const participants = a.participants.map((p) =>
              p.phone === phone
                ? { ...p, status, respondedAt: new Date().toISOString() }
                : p
            );
            const accepted = participants.filter((p) => p.status === "accepted").length;
            const total = participants.length;
            const chainStatus: Agreement["chainStatus"] =
              accepted === total
                ? "locked"
                : accepted > 0
                ? "partial"
                : "pending";
            return { ...a, participants, chainStatus };
          }),
        })),
      addAgreementUpdate: (id, update) =>
        set((s) => ({
          agreements: s.agreements.map((a) =>
            a.id === id
              ? { ...a, updates: [...a.updates, update], chainStatus: "pending" }
              : a
          ),
        })),

      addGoodsThread: (t) =>
        set((s) => ({ goodsThreads: [t, ...s.goodsThreads] })),
      appendGoodsMessage: (threadId, msg) =>
        set((s) => ({
          goodsThreads: s.goodsThreads.map((t) =>
            t.id === threadId ? { ...t, messages: [...t.messages, msg] } : t
          ),
        })),
      lockGoodsMessage: (threadId, messageId, agreedPrice) =>
        set((s) => ({
          goodsThreads: s.goodsThreads.map((t) => {
            if (t.id !== threadId) return t;
            return {
              ...t,
              messages: t.messages.map((m) =>
                m.id === messageId
                  ? {
                      ...m,
                      isLocked: true,
                      lockedAt: new Date().toISOString(),
                      ...(typeof agreedPrice === "number" ? { agreedPrice } : {}),
                    }
                  : m
              ),
            };
          }),
        })),
      setGoodsInvoice: (threadId, invoiceContent) =>
        set((s) => ({
          goodsThreads: s.goodsThreads.map((t) =>
            t.id === threadId
              ? { ...t, invoiceContent, invoiceGenerated: true }
              : t
          ),
        })),
      setGoodsThreadStatus: (threadId, status) =>
        set((s) => ({
          goodsThreads: s.goodsThreads.map((t) =>
            t.id === threadId ? { ...t, status } : t
          ),
        })),

      addLedgerEntry: (e) =>
        set((s) => ({ ledgerEntries: [e, ...s.ledgerEntries] })),

      addDiaryStory: (story) =>
        set((s) => ({ diaryStories: [story, ...s.diaryStories] })),
      appendDiaryEntry: (storyId, append) =>
        set((s) => ({
          diaryStories: s.diaryStories.map((st) =>
            st.id === storyId
              ? { ...st, appends: [...st.appends, append], updatedAt: append.createdAt }
              : st
          ),
        })),
      lockDiaryAppend: (storyId, appendId) =>
        set((s) => ({
          diaryStories: s.diaryStories.map((st) =>
            st.id === storyId
              ? {
                  ...st,
                  appends: st.appends.map((a) =>
                    a.id === appendId
                      ? { ...a, isLocked: true, lockTime: new Date().toISOString() }
                      : a
                  ),
                }
              : st
          ),
        })),
      setDiaryDrive: (storyId, provider) =>
        set((s) => ({
          diaryStories: s.diaryStories.map((st) =>
            st.id === storyId
              ? {
                  ...st,
                  driveProvider: provider,
                  driveLinkedAt: provider ? new Date().toISOString() : undefined,
                }
              : st
          ),
        })),
      setDiaryLastSynced: (storyId, iso) =>
        set((s) => ({
          diaryStories: s.diaryStories.map((st) =>
            st.id === storyId ? { ...st, driveLastSyncedAt: iso } : st
          ),
        })),

      seedDemoData: () => {
        const state = get();
        if (state.seededDemo) return;
        const me = state.currentUser;
        if (!me) return;

        // ===== Seed entries =====
        const e1Hash = randHex();
        const e2Hash = randHex();
        const e3Hash = randHex();
        const e4Hash = randHex();

        const entries: Entry[] = [
          {
            id: "ent-4",
            type: "entry",
            content:
              "Spoke with the landlord about renewing the shop lease. He agreed to keep the rent at the same amount for another year. Will follow up with a written agreement next week.",
            createdAt: minutesAgo(1),
            hash: e4Hash,
            previousHash: e3Hash,
            isLocked: false,
            lockTime: null,
            signals: [
              { type: "location", value: "Lagos, Nigeria", attachedAt: minutesAgo(1) },
            ],
          },
          {
            id: "ent-3",
            type: "entry",
            content:
              "Received a delivery of 50 bags of rice from the supplier in Kano. All bags counted and stored in the back room. Payment of ₦1,250,000 already made via transfer last Friday.",
            createdAt: daysAgo(1),
            hash: e3Hash,
            previousHash: e2Hash,
            isLocked: true,
            lockTime: daysAgo(1),
            signals: [],
          },
          {
            id: "ent-2",
            type: "entry",
            content:
              "Lent ₦80,000 to my cousin Tunde for his transport business. He promised to repay in two installments by the end of next month.",
            createdAt: daysAgo(4),
            hash: e2Hash,
            previousHash: e1Hash,
            isLocked: true,
            lockTime: daysAgo(4),
            signals: [
              { type: "location", value: "Ikeja, Lagos", attachedAt: daysAgo(4) },
            ],
          },
          {
            id: "ent-1",
            type: "entry",
            content:
              "Started keeping records on Chronicles today. From now on every important conversation, transaction, and agreement will be logged here.",
            createdAt: daysAgo(7),
            hash: e1Hash,
            previousHash: "GENESIS",
            isLocked: true,
            lockTime: daysAgo(7),
            signals: [],
          },
        ];

        // ===== Seed agreements =====
        const meParticipant = (status: Participant["status"] = "pending"): Participant => ({
          phone: me.phone,
          displayName: me.displayName,
          status,
          respondedAt:
            status !== "pending" ? new Date().toISOString() : undefined,
        });
        const mock = (i: number, status: Participant["status"] = "pending"): Participant => ({
          phone: MOCK_USERS[i].phone,
          displayName: MOCK_USERS[i].displayName,
          status,
          respondedAt:
            status !== "pending" ? daysAgo(2) : undefined,
        });

        const agreements: Agreement[] = [
          {
            id: "agr-1",
            type: "agreement",
            title: "Ajo rotation — May 2026",
            content:
              "We agree to contribute ₦50,000 each at the start of every month for six months. The collected sum will be paid to one member each month, in the order: Amaka, Emeka, then me. Late contributions attract a ₦2,000 penalty.",
            createdBy: me.phone,
            participants: [
              meParticipant("accepted"),
              mock(0, "accepted"),
              mock(1, "accepted"),
            ],
            createdAt: daysAgo(10),
            hash: randHex(),
            previousHash: "GENESIS",
            chainStatus: "locked",
            updates: [],
          },
          {
            id: "agr-2",
            type: "agreement",
            title: "Shared apartment rent — Yaba",
            content:
              "The four of us will share the ₦2,400,000 yearly rent for the Yaba apartment equally. Each person pays ₦600,000 by the 25th of every quarter. Utilities are split evenly each month.",
            createdBy: me.phone,
            participants: [
              meParticipant("accepted"),
              mock(2, "accepted"),
              mock(3, "pending"),
              mock(4, "pending"),
            ],
            createdAt: daysAgo(3),
            hash: randHex(),
            previousHash: "GENESIS",
            chainStatus: "partial",
            updates: [],
          },
          {
            id: "agr-3",
            type: "agreement",
            title: "Freelance project — Mobile redesign",
            content:
              "I will redesign the mobile app screens for Yusuf's logistics business. Total fee: ₦450,000. 50% upfront, 50% on delivery within 4 weeks. Two rounds of revisions included.",
            createdBy: me.phone,
            participants: [meParticipant("pending"), mock(5, "pending")],
            createdAt: minutesAgo(30),
            hash: randHex(),
            previousHash: "GENESIS",
            chainStatus: "pending",
            updates: [],
          },
        ];

        // ===== Seed goods threads =====
        const emeka = MOCK_USERS[1]; // Emeka Obi
        const tHash = randHex();
        const meName = me.displayName;
        const lockedAt = (offsetMin: number) =>
          new Date(Date.now() - offsetMin * 60 * 1000).toISOString();

        // Hash chain helper for messages
        let gph = "GENESIS";
        const mkMsg = (
          partial: Omit<GoodsMessage, "hash" | "previousHash" | "threadId">
        ): GoodsMessage => {
          const hash = randHex();
          const m: GoodsMessage = {
            ...partial,
            threadId: "gds-1",
            hash,
            previousHash: gph,
          };
          gph = hash;
          return m;
        };

        const m1 = mkMsg({
          id: "gmsg-1",
          senderId: emeka.phone,
          senderName: emeka.displayName,
          type: "goods_item",
          itemDescription: "55 inches Samsung Smart TV",
          itemPrice: 2200000,
          agreedPrice: 2000000,
          isLocked: true,
          lockedAt: lockedAt(180),
          createdAt: lockedAt(240),
        });
        const m2 = mkMsg({
          id: "gmsg-2",
          senderId: me.phone,
          senderName: meName,
          type: "counter_offer",
          refMessageId: "gmsg-1",
          counterPrice: 2000000,
          agreedPrice: 2000000,
          isLocked: true,
          lockedAt: lockedAt(170),
          createdAt: lockedAt(220),
        });
        const m3 = mkMsg({
          id: "gmsg-3",
          senderId: emeka.phone,
          senderName: emeka.displayName,
          type: "price_accepted",
          refMessageId: "gmsg-1",
          agreedPrice: 2000000,
          isLocked: true,
          lockedAt: lockedAt(165),
          createdAt: lockedAt(165),
        });
        const m3b = mkMsg({
          id: "gmsg-3b",
          senderId: me.phone,
          senderName: meName,
          type: "lock_checkpoint",
          lockedDescription: "55\" Samsung Smart TV — agreed at ₦2,000,000",
          isLocked: true,
          lockedAt: lockedAt(164),
          createdAt: lockedAt(164),
        });
        const m4 = mkMsg({
          id: "gmsg-4",
          senderId: me.phone,
          senderName: meName,
          type: "text",
          content: "Do you have a smaller size?",
          isLocked: true,
          lockedAt: lockedAt(150),
          createdAt: lockedAt(160),
        });
        const m5 = mkMsg({
          id: "gmsg-5",
          senderId: emeka.phone,
          senderName: emeka.displayName,
          type: "goods_item",
          itemDescription: "43 inches LG Television",
          itemPrice: 1400000,
          agreedPrice: 1400000,
          isLocked: true,
          lockedAt: lockedAt(120),
          createdAt: lockedAt(140),
        });
        const m6 = mkMsg({
          id: "gmsg-6",
          senderId: me.phone,
          senderName: meName,
          type: "price_accepted",
          refMessageId: "gmsg-5",
          agreedPrice: 1400000,
          isLocked: true,
          lockedAt: lockedAt(120),
          createdAt: lockedAt(120),
        });
        const m6b = mkMsg({
          id: "gmsg-6b",
          senderId: me.phone,
          senderName: meName,
          type: "lock_checkpoint",
          lockedDescription: "43\" LG Television — agreed at ₦1,400,000",
          isLocked: true,
          lockedAt: lockedAt(119),
          createdAt: lockedAt(119),
        });
        const m7 = mkMsg({
          id: "gmsg-7",
          senderId: emeka.phone,
          senderName: emeka.displayName,
          type: "goods_item",
          itemDescription: "Home Theatre System",
          itemPrice: 380000,
          isLocked: false,
          createdAt: lockedAt(60),
        });

        const seedInvoice = JSON.stringify(
          {
            invoice_title: "Trade Invoice",
            date: new Date().toISOString().slice(0, 10),
            items: [
              {
                description: "55 inches Samsung Smart TV",
                quantity: 1,
                unit_price: 2000000,
                total: 2000000,
              },
              {
                description: "43 inches LG Television",
                quantity: 1,
                unit_price: 1400000,
                total: 1400000,
              },
            ],
            subtotal: 3400000,
            grand_total: 3400000,
            currency: "NGN",
            notes:
              "All items confirmed and locked by both parties on Chronicles.",
          },
          null,
          2
        );

        const goodsThreads: GoodsThread[] = [
          {
            id: "gds-1",
            type: "goods",
            title: "Electronics order · Emeka Obi · April 2026",
            initiator: me.phone,
            participant: emeka.phone,
            messages: [m1, m2, m3, m3b, m4, m5, m6, m6b, m7],
            status: "open",
            invoiceGenerated: true,
            invoiceContent: seedInvoice,
            createdAt: lockedAt(260),
            hash: tHash,
            previousHash: "GENESIS",
          },
        ];

        // ===== Seed ledger entries (April 2026 mix) =====
        const mkLedger = (
          id: string,
          direction: "inflow" | "outflow",
          transactionType: InflowType | OutflowType,
          amount: number,
          description: string,
          counterparty: string | undefined,
          dayOffset: number,
          prevHash: string
        ): LedgerEntry => ({
          id,
          type: "ledger",
          direction,
          transactionType,
          amount,
          description,
          counterparty,
          date: daysAgo(dayOffset),
          hash: randHex(),
          previousHash: prevHash,
          isLocked: true,
          isTaxable:
            direction === "inflow" &&
            (["sale", "service_fee", "rent_received", "commission"] as string[]).includes(
              transactionType
            ),
          isDeductible:
            direction === "outflow" &&
            (["work_expense", "staff_payment", "rent_paid"] as string[]).includes(
              transactionType
            ),
        });

        let ph = "GENESIS";
        const ledgerSeed: LedgerEntry[] = [];
        const push = (e: LedgerEntry) => {
          ledgerSeed.push(e);
          ph = e.hash;
        };
        push(mkLedger("led-1", "inflow", "sale", 145000, "Sold 12 bales of ankara", "Tunde Adeyemi", 28, ph));
        push(mkLedger("led-2", "outflow", "work_expense", 35000, "Restocked thread and lining", "Onitsha supplier", 26, ph));
        push(mkLedger("led-3", "inflow", "service_fee", 90000, "Tailoring fee — wedding outfit", "Amaka Eze", 22, ph));
        push(mkLedger("led-4", "outflow", "ajo_contribution", 50000, "May ajo contribution", "Ajo group", 18, ph));
        push(mkLedger("led-5", "inflow", "gift_received", 20000, "Birthday gift from sister", "Ngozi", 15, ph));
        push(mkLedger("led-6", "outflow", "loan_given", 80000, "Lent to cousin for transport", "Tunde", 12, ph));
        push(mkLedger("led-7", "inflow", "sale", 230000, "Bulk fabric order", "Fatima Bello", 9, ph));
        push(mkLedger("led-8", "outflow", "work_expense", 18500, "Fuel and transport for delivery", undefined, 6, ph));
        push(mkLedger("led-9", "outflow", "personal_spend", 12000, "Groceries for the week", undefined, 3, ph));
        push(mkLedger("led-10", "inflow", "sale", 65000, "Walk-in customer — 4 yards", undefined, 1, ph));

        // Newest first to match addLedgerEntry pattern
        const ledgerEntries = [...ledgerSeed].reverse();

        set({ entries, agreements, goodsThreads, ledgerEntries, seededDemo: true });
      },
    }),
    { name: "chronicles-store" }
  )
);
