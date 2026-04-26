import {
  MOCK_USERS,
  useChroniclesStore,
  type Agreement,
  type AgreementUpdate,
  type Contact,
  type Entry,
  type GoodsMessage,
  type GoodsMessageType,
  type GoodsThread,
  type Participant,
  type Signal,
  type UserProfile,
} from "@/store/chroniclesStore";

const nowISO = () => new Date().toISOString();

const randHex = (n = 8) =>
  Array.from({ length: n }, () =>
    Math.floor(Math.random() * 16).toString(16)
  ).join("");

// TODO: replace with FastAPI call
export async function signUp(
  phone: string,
  displayName: string,
  handle?: string
): Promise<UserProfile> {
  const user: UserProfile = {
    phone,
    displayName,
    handle,
    joinedAt: nowISO(),
  };
  const store = useChroniclesStore.getState();
  store.setCurrentUser(user);
  store.setAuthenticated(true);
  store.seedDemoData();
  return user;
}

// TODO: replace with FastAPI call
export async function login(phone: string): Promise<UserProfile> {
  const store = useChroniclesStore.getState();
  const existing = store.currentUser;
  if (existing && existing.phone === phone) {
    store.setAuthenticated(true);
    store.seedDemoData();
    return existing;
  }
  const mock = MOCK_USERS.find((u) => u.phone === phone);
  const user: UserProfile = {
    phone,
    displayName: mock?.displayName ?? "Chronicles User",
    handle: mock?.handle,
    joinedAt: nowISO(),
  };
  store.setCurrentUser(user);
  store.setAuthenticated(true);
  store.seedDemoData();
  return user;
}

// TODO: replace with FastAPI call
export async function syncContacts(phoneNumbers: string[]): Promise<Contact[]> {
  const matches: Contact[] = [];
  for (const phone of phoneNumbers) {
    const m = MOCK_USERS.find((u) => u.phone === phone);
    if (m) {
      matches.push({
        phone: m.phone,
        displayName: m.displayName,
        handle: m.handle,
        isChroniclesUser: true,
        addedAt: nowISO(),
      });
    }
  }
  return matches;
}

// TODO: replace with FastAPI call
export async function searchUser(phone: string): Promise<Contact | null> {
  const m = MOCK_USERS.find((u) => u.phone === phone);
  if (!m) return null;
  return {
    phone: m.phone,
    displayName: m.displayName,
    handle: m.handle,
    isChroniclesUser: true,
    addedAt: nowISO(),
  };
}

// TODO: replace with FastAPI call
export async function addContact(phone: string): Promise<Contact> {
  const found = await searchUser(phone);
  const contact: Contact =
    found ?? {
      phone,
      displayName: phone,
      isChroniclesUser: false,
      addedAt: nowISO(),
    };
  useChroniclesStore.getState().addContact(contact);
  return contact;
}

// TODO: replace with FastAPI call
export function getDisplayName(phone: string): string {
  const store = useChroniclesStore.getState();
  if (store.currentUser?.phone === phone) return store.currentUser.displayName;
  const c = store.contacts.find((x) => x.phone === phone);
  if (c) return c.displayName;
  const m = MOCK_USERS.find((u) => u.phone === phone);
  if (m) return m.displayName;
  return phone;
}

// ===== Entries =====

// TODO: replace with FastAPI call
export async function createEntry(
  content: string,
  signals: Signal[] = []
): Promise<Entry> {
  const store = useChroniclesStore.getState();
  const previous = store.entries[0];
  const entry: Entry = {
    id: `ent-${Date.now()}`,
    type: "entry",
    content,
    createdAt: nowISO(),
    hash: randHex(),
    previousHash: previous ? previous.hash : "GENESIS",
    isLocked: false,
    lockTime: null,
    signals,
  };
  store.addEntry(entry);
  return entry;
}

// TODO: replace with FastAPI call
export async function editEntry(id: string, content: string, signals: Signal[]) {
  useChroniclesStore.getState().updateEntry(id, { content, signals });
}

// TODO: replace with FastAPI call
export async function lockEntry(id: string) {
  useChroniclesStore.getState().lockEntry(id);
}

// ===== Agreements =====

// TODO: replace with FastAPI call
export async function createAgreement(
  title: string,
  content: string,
  participantPhones: string[]
): Promise<Agreement> {
  const store = useChroniclesStore.getState();
  const me = store.currentUser!;
  const allPhones = Array.from(new Set([me.phone, ...participantPhones]));
  const participants: Participant[] = allPhones.map((p) => ({
    phone: p,
    displayName: getDisplayName(p),
    status: "pending",
  }));
  const previous = store.agreements[0];
  const agreement: Agreement = {
    id: `agr-${Date.now()}`,
    type: "agreement",
    title,
    content,
    createdBy: me.phone,
    participants,
    createdAt: nowISO(),
    hash: randHex(),
    previousHash: previous ? previous.hash : "GENESIS",
    chainStatus: "pending",
    updates: [],
  };
  store.addAgreement(agreement);
  return agreement;
}

// TODO: replace with FastAPI call
export async function respondToAgreement(
  id: string,
  phone: string,
  status: "accepted" | "declined"
) {
  useChroniclesStore.getState().setAgreementParticipantStatus(id, phone, status);
}

// TODO: replace with FastAPI call
export async function logAgreementUpdate(
  agreementId: string,
  content: string
): Promise<AgreementUpdate> {
  const store = useChroniclesStore.getState();
  const me = store.currentUser!;
  const agreement = store.agreements.find((a) => a.id === agreementId);
  if (!agreement) throw new Error("Agreement not found");
  const participants: Participant[] = agreement.participants.map((p) => ({
    phone: p.phone,
    displayName: p.displayName,
    status: "pending",
  }));
  const update: AgreementUpdate = {
    id: `upd-${Date.now()}`,
    content,
    loggedBy: me.phone,
    createdAt: nowISO(),
    hash: randHex(),
    participants,
    chainStatus: "pending",
  };
  store.addAgreementUpdate(agreementId, update);
  return update;
}

// ===== Goods (chat threads) =====

const _hex = (n = 8) =>
  Array.from({ length: n }, () =>
    Math.floor(Math.random() * 16).toString(16)
  ).join("");

function previousMessageHash(thread: GoodsThread | undefined): string {
  if (!thread || thread.messages.length === 0) return thread?.hash ?? "GENESIS";
  return thread.messages[thread.messages.length - 1].hash;
}

function lockUnlockedFromOther(threadId: string, currentSenderPhone: string) {
  const store = useChroniclesStore.getState();
  const thread = store.goodsThreads.find((t) => t.id === threadId);
  if (!thread) return;
  // Lock any unlocked NON-checkpoint message from the OTHER party
  thread.messages.forEach((m) => {
    if (
      !m.isLocked &&
      m.type !== "lock_checkpoint" &&
      m.senderId !== currentSenderPhone
    ) {
      store.lockGoodsMessage(threadId, m.id);
      // Insert a system checkpoint after the lock
      const desc =
        m.type === "goods_item"
          ? `${m.itemDescription} — locked at ₦${(m.agreedPrice ?? m.itemPrice ?? 0).toLocaleString()}`
          : m.type === "counter_offer"
          ? `Counter offer ₦${(m.agreedPrice ?? m.counterPrice ?? 0).toLocaleString()} — locked`
          : "Message locked";
      const checkpoint: GoodsMessage = {
        id: `gmsg-cp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        threadId,
        senderId: "system",
        senderName: "Chronicles",
        type: "lock_checkpoint",
        lockedDescription: desc,
        isLocked: true,
        lockedAt: new Date().toISOString(),
        createdAt: new Date().toISOString(),
        hash: _hex(),
        previousHash: m.hash,
      };
      store.appendGoodsMessage(threadId, checkpoint);
    }
  });
}

// TODO: replace with FastAPI call
export async function createGoodsThread(
  participantPhone: string,
  title: string
): Promise<GoodsThread> {
  const store = useChroniclesStore.getState();
  const me = store.currentUser!;
  const previous = store.goodsThreads[0];
  const thread: GoodsThread = {
    id: `gds-${Date.now()}`,
    type: "goods",
    title,
    initiator: me.phone,
    participant: participantPhone,
    messages: [],
    status: "open",
    invoiceGenerated: false,
    createdAt: nowISO(),
    hash: _hex(),
    previousHash: previous ? previous.hash : "GENESIS",
  };
  store.addGoodsThread(thread);
  return thread;
}

function appendMessage(
  threadId: string,
  senderPhone: string,
  type: GoodsMessageType,
  patch: Partial<GoodsMessage>
): GoodsMessage {
  const store = useChroniclesStore.getState();
  const thread = store.goodsThreads.find((t) => t.id === threadId);
  const sender =
    store.currentUser?.phone === senderPhone
      ? store.currentUser
      : MOCK_USERS.find((u) => u.phone === senderPhone);
  const msg: GoodsMessage = {
    id: `gmsg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    threadId,
    senderId: senderPhone,
    senderName: sender?.displayName ?? senderPhone,
    type,
    isLocked: false,
    createdAt: nowISO(),
    hash: _hex(),
    previousHash: previousMessageHash(thread),
    ...patch,
  };
  // First, lock any pending messages from the OTHER party (this counts as "responding")
  lockUnlockedFromOther(threadId, senderPhone);
  store.appendGoodsMessage(threadId, msg);
  return msg;
}

// TODO: replace with FastAPI call
export async function sendGoodsItem(
  threadId: string,
  senderPhone: string,
  description: string,
  photoUrl: string,
  price: number
): Promise<GoodsMessage> {
  return appendMessage(threadId, senderPhone, "goods_item", {
    itemDescription: description,
    photoUrl,
    itemPrice: price,
  });
}

// TODO: replace with FastAPI call
export async function sendTextMessage(
  threadId: string,
  senderPhone: string,
  content: string
): Promise<GoodsMessage> {
  return appendMessage(threadId, senderPhone, "text", { content });
}

// TODO: replace with FastAPI call
export async function sendCounterOffer(
  threadId: string,
  senderPhone: string,
  refMessageId: string,
  counterPrice: number
): Promise<GoodsMessage> {
  return appendMessage(threadId, senderPhone, "counter_offer", {
    refMessageId,
    counterPrice,
  });
}

// TODO: replace with FastAPI call
export async function acceptPrice(
  threadId: string,
  senderPhone: string,
  refMessageId: string
): Promise<GoodsMessage> {
  const store = useChroniclesStore.getState();
  const thread = store.goodsThreads.find((t) => t.id === threadId);
  const ref = thread?.messages.find((m) => m.id === refMessageId);
  const agreedPrice =
    ref?.type === "counter_offer"
      ? ref.counterPrice
      : ref?.itemPrice;

  // Lock the referenced message with agreed price
  if (ref) {
    store.lockGoodsMessage(threadId, ref.id, agreedPrice);
  }
  // Append the price_accepted message (which itself locks the other party's pending stuff)
  const msg = appendMessage(threadId, senderPhone, "price_accepted", {
    refMessageId,
    agreedPrice,
    isLocked: true,
    lockedAt: nowISO(),
  });
  // Insert a system checkpoint
  const checkpoint: GoodsMessage = {
    id: `gmsg-cp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    threadId,
    senderId: "system",
    senderName: "Chronicles",
    type: "lock_checkpoint",
    lockedDescription: `${ref?.itemDescription ?? "Item"} — agreed at ₦${(agreedPrice ?? 0).toLocaleString()}`,
    isLocked: true,
    lockedAt: nowISO(),
    createdAt: nowISO(),
    hash: _hex(),
    previousHash: msg.hash,
  };
  store.appendGoodsMessage(threadId, checkpoint);
  return msg;
}

export function isInvoiceProfileComplete(user?: UserProfile | null): boolean {
  if (!user) return false;
  return Boolean(
    user.fullName?.trim() &&
      user.businessName?.trim() &&
      user.govIdFileName &&
      user.govIdType
  );
}

// TODO: replace with FastAPI call (mocked locally)
export async function generateInvoice(threadId: string): Promise<string> {
  const store = useChroniclesStore.getState();
  const thread = store.goodsThreads.find((t) => t.id === threadId);
  if (!thread) throw new Error("Thread not found");

  if (!isInvoiceProfileComplete(store.currentUser)) {
    throw new Error("PROFILE_INCOMPLETE");
  }

  // Build invoice from goods_item messages that have an agreedPrice (locked + accepted)
  const items = thread.messages
    .filter(
      (m) =>
        m.type === "goods_item" &&
        typeof m.agreedPrice === "number" &&
        m.isLocked
    )
    .map((m) => ({
      description: m.itemDescription ?? "Item",
      quantity: 1,
      unit_price: m.agreedPrice ?? 0,
      total: m.agreedPrice ?? 0,
    }));

  const subtotal = items.reduce((s, it) => s + it.total, 0);

  // Simulate a small AI delay
  await new Promise((r) => setTimeout(r, 900));

  const invoice = {
    invoice_title: "Trade Invoice",
    date: new Date().toISOString().slice(0, 10),
    items,
    subtotal,
    grand_total: subtotal,
    currency: "NGN",
    notes: "All items confirmed and locked by both parties on Chronicles.",
  };
  const json = JSON.stringify(invoice, null, 2);
  store.setGoodsInvoice(threadId, json);
  return json;
}

// ===== Ledger =====
import type { InflowType, LedgerEntry, OutflowType } from "@/store/chroniclesStore";
import { TAXABLE_INFLOWS, DEDUCTIBLE_OUTFLOWS } from "@/store/chroniclesStore";

// TODO: replace with FastAPI call
export async function createLedgerEntry(input: {
  direction: "inflow" | "outflow";
  transactionType: InflowType | OutflowType;
  amount: number;
  description: string;
  counterparty?: string;
  date?: string;
}): Promise<LedgerEntry> {
  const store = useChroniclesStore.getState();
  const previous = store.ledgerEntries[0];
  const entry: LedgerEntry = {
    id: `led-${Date.now()}`,
    type: "ledger",
    direction: input.direction,
    transactionType: input.transactionType,
    amount: input.amount,
    description: input.description,
    counterparty: input.counterparty,
    date: input.date ?? nowISO(),
    hash: randHex(),
    previousHash: previous ? previous.hash : "GENESIS",
    isLocked: true,
    isTaxable:
      input.direction === "inflow" &&
      (TAXABLE_INFLOWS as string[]).includes(input.transactionType),
    isDeductible:
      input.direction === "outflow" &&
      (DEDUCTIBLE_OUTFLOWS as string[]).includes(input.transactionType),
  };
  store.addLedgerEntry(entry);
  return entry;
}

// ===== Diary =====
import type { DiaryAppend, DiaryStory, DiaryDriveProvider } from "@/store/chroniclesStore";

export const DIARY_LOCK_MS = 2 * 60 * 1000; // 2 minutes, mirrors timeline entries

// TODO: replace with FastAPI call
export async function createDiaryStory(title: string, firstEntry: string): Promise<DiaryStory> {
  const store = useChroniclesStore.getState();
  const previous = store.diaryStories[0];
  const now = nowISO();
  const firstAppend: DiaryAppend = {
    id: `dap-${Date.now()}`,
    content: firstEntry.trim(),
    createdAt: now,
    hash: randHex(),
    previousHash: previous ? previous.hash : "GENESIS",
    isLocked: false,
    lockTime: null,
  };
  const story: DiaryStory = {
    id: `dst-${Date.now()}`,
    type: "diary_story",
    title: title.trim(),
    createdAt: now,
    updatedAt: now,
    appends: [firstAppend],
    hash: randHex(),
    previousHash: previous ? previous.hash : "GENESIS",
  };
  store.addDiaryStory(story);
  return story;
}

// TODO: replace with FastAPI call
export async function appendToDiaryStory(storyId: string, content: string): Promise<DiaryAppend> {
  const store = useChroniclesStore.getState();
  const story = store.diaryStories.find((s) => s.id === storyId);
  if (!story) throw new Error("Story not found");
  const last = story.appends[story.appends.length - 1];
  const append: DiaryAppend = {
    id: `dap-${Date.now()}`,
    content: content.trim(),
    createdAt: nowISO(),
    hash: randHex(),
    previousHash: last ? last.hash : story.hash,
    isLocked: false,
    lockTime: null,
  };
  store.appendDiaryEntry(storyId, append);
  return append;
}

export async function lockDiaryAppend(storyId: string, appendId: string) {
  useChroniclesStore.getState().lockDiaryAppend(storyId, appendId);
}

export async function linkDiaryDrive(storyId: string, provider: DiaryDriveProvider) {
  const store = useChroniclesStore.getState();
  store.setDiaryDrive(storyId, provider);
  // Simulate initial sync delay
  await new Promise((r) => setTimeout(r, 700));
  store.setDiaryLastSynced(storyId, nowISO());
}

export async function unlinkDiaryDrive(storyId: string) {
  useChroniclesStore.getState().setDiaryDrive(storyId, undefined);
}

export async function syncDiaryToDrive(storyId: string) {
  // Mock — would push the latest compiled document to the connected drive
  await new Promise((r) => setTimeout(r, 800));
  useChroniclesStore.getState().setDiaryLastSynced(storyId, nowISO());
}

export const DRIVE_LABELS: Record<DiaryDriveProvider, string> = {
  google_drive: "Google Drive",
  onedrive: "OneDrive",
  dropbox: "Dropbox",
};
