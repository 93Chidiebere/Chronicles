import { useState } from "react";
import { motion } from "framer-motion";
import { X, ArrowDownLeft, ArrowUpRight } from "lucide-react";
import { toast } from "sonner";
import {
  TX_LABELS,
  TAXABLE_INFLOWS,
  DEDUCTIBLE_OUTFLOWS,
  type InflowType,
  type OutflowType,
} from "@/store/chroniclesStore";
import { createLedgerEntry } from "@/services/chroniclesService";

const INFLOW_TYPES: InflowType[] = [
  "sale",
  "service_fee",
  "rent_received",
  "commission",
  "ajo_received",
  "loan_received",
  "gift_received",
  "returned_loan",
  "other_inflow",
];
const OUTFLOW_TYPES: OutflowType[] = [
  "work_expense",
  "staff_payment",
  "rent_paid",
  "loan_given",
  "gift_given",
  "ajo_contribution",
  "personal_spend",
  "other_outflow",
];

export default function LedgerEntrySheet({ onClose }: { onClose: () => void }) {
  const [direction, setDirection] = useState<"inflow" | "outflow">("inflow");
  const [type, setType] = useState<InflowType | OutflowType>("sale");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [counterparty, setCounterparty] = useState("");
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [submitting, setSubmitting] = useState(false);

  const types = direction === "inflow" ? INFLOW_TYPES : OUTFLOW_TYPES;
  const isTaxable =
    direction === "inflow" && (TAXABLE_INFLOWS as string[]).includes(type);
  const isDeductible =
    direction === "outflow" && (DEDUCTIBLE_OUTFLOWS as string[]).includes(type);

  const setDir = (d: "inflow" | "outflow") => {
    setDirection(d);
    setType(d === "inflow" ? "sale" : "work_expense");
  };

  const submit = async () => {
    const amt = Number(amount);
    if (!amt || amt <= 0) {
      toast("Enter an amount");
      return;
    }
    if (!description.trim()) {
      toast("Add a short description");
      return;
    }
    setSubmitting(true);
    await createLedgerEntry({
      direction,
      transactionType: type,
      amount: amt,
      description: description.trim(),
      counterparty: counterparty.trim() || undefined,
      date: new Date(date).toISOString(),
    });
    toast("Transaction logged");
    setSubmitting(false);
    onClose();
  };

  return (
    <>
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
          <h3 className="text-lg font-semibold">Log transaction</h3>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-xl border border-[#2A2A2A] flex items-center justify-center"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Direction */}
        <div className="grid grid-cols-2 gap-3 mb-5">
          <button
            onClick={() => setDir("inflow")}
            className={
              "flex items-center justify-center gap-2 rounded-2xl py-4 border transition-colors " +
              (direction === "inflow"
                ? "bg-[#00C85320] border-[#00C853] text-[#00C853]"
                : "bg-[#1A1A1A] border-[#2A2A2A] text-[#888888]")
            }
          >
            <ArrowDownLeft className="w-5 h-5" />
            <span className="font-medium">Money in</span>
          </button>
          <button
            onClick={() => setDir("outflow")}
            className={
              "flex items-center justify-center gap-2 rounded-2xl py-4 border transition-colors " +
              (direction === "outflow"
                ? "bg-[#FF3D3D20] border-[#FF3D3D] text-[#FF3D3D]"
                : "bg-[#1A1A1A] border-[#2A2A2A] text-[#888888]")
            }
          >
            <ArrowUpRight className="w-5 h-5" />
            <span className="font-medium">Money out</span>
          </button>
        </div>

        {/* Type grid */}
        <p className="text-xs text-[#888888] mb-2">Transaction type</p>
        <div className="grid grid-cols-3 gap-2 mb-5">
          {types.map((t) => (
            <button
              key={t}
              onClick={() => setType(t)}
              className={
                "rounded-xl px-3 py-3 text-xs text-left border transition-colors " +
                (type === t
                  ? "bg-[#00C85320] border-[#00C853] text-[#00C853]"
                  : "bg-[#1A1A1A] border-[#2A2A2A] text-[#F0F0F0]")
              }
            >
              {TX_LABELS[t]}
            </button>
          ))}
        </div>

        <div className="space-y-3 mb-5">
          <label className="block">
            <span className="text-xs text-[#888888]">Amount</span>
            <div className="mt-1 relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[#888888]">₦</span>
              <input
                inputMode="numeric"
                value={amount}
                onChange={(e) => setAmount(e.target.value.replace(/[^\d]/g, ""))}
                placeholder="0"
                className="w-full bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl pl-8 pr-3 py-3 text-[#F0F0F0] outline-none focus:border-[#00C853]"
              />
            </div>
          </label>

          <label className="block">
            <span className="text-xs text-[#888888]">Description</span>
            <input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What was this for?"
              className="mt-1 w-full bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl px-3 py-3 text-[#F0F0F0] outline-none focus:border-[#00C853]"
            />
          </label>

          <label className="block">
            <span className="text-xs text-[#888888]">
              Who paid you / who did you pay (optional)
            </span>
            <input
              value={counterparty}
              onChange={(e) => setCounterparty(e.target.value)}
              placeholder="Name or business"
              className="mt-1 w-full bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl px-3 py-3 text-[#F0F0F0] outline-none focus:border-[#00C853]"
            />
          </label>

          <label className="block">
            <span className="text-xs text-[#888888]">Date</span>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="mt-1 w-full bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl px-3 py-3 text-[#F0F0F0] outline-none focus:border-[#00C853]"
            />
          </label>
        </div>

        <p className="text-xs text-[#888888] mb-4">
          {isTaxable
            ? "This will be included in your taxable income."
            : isDeductible
            ? "This will be counted as a deductible expense."
            : "This will not be filed."}
        </p>

        <button
          onClick={submit}
          disabled={submitting}
          className="w-full bg-[#00C853] text-black rounded-2xl py-4 font-semibold hover:bg-[#00b84a] transition-colors disabled:opacity-60"
        >
          Log transaction
        </button>
      </motion.div>
    </>
  );
}
