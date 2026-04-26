import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CalendarClock, X } from "lucide-react";

/**
 * Shows a dismissible reminder banner from the 25th of every month onwards,
 * nudging the user to file their taxes. Dismissal is remembered for the
 * current month only — a fresh reminder appears next month.
 */
export default function TaxFilingReminder() {
  const [visible, setVisible] = useState(false);
  const [monthKey, setMonthKey] = useState("");

  useEffect(() => {
    const now = new Date();
    const key = `${now.getFullYear()}-${now.getMonth() + 1}`;
    setMonthKey(key);
    if (now.getDate() < 25) return;
    const dismissed = localStorage.getItem("chronicles:tax-reminder-dismissed");
    if (dismissed === key) return;
    setVisible(true);
  }, []);

  if (!visible) return null;

  const dismiss = () => {
    localStorage.setItem("chronicles:tax-reminder-dismissed", monthKey);
    setVisible(false);
  };

  const monthName = new Date().toLocaleDateString(undefined, { month: "long" });

  return (
    <div className="px-5 pt-3">
      <div className="max-w-2xl mx-auto bg-[#0F4C3A20] border border-[#0F4C3A] rounded-2xl p-3.5 flex items-start gap-3">
        <span className="w-9 h-9 rounded-xl bg-[#0F4C3A] text-white flex items-center justify-center shrink-0">
          <CalendarClock className="w-4 h-4" />
        </span>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-[#F0F0F0]">
            Time to file your {monthName} taxes
          </p>
          <p className="text-xs text-[#888888] mt-0.5">
            Review your tax summary and generate your FIRS report before month-end.
          </p>
          <Link
            to="/ledger"
            onClick={dismiss}
            className="inline-block mt-2 bg-[#0F4C3A] text-white rounded-lg px-3 py-1.5 text-xs font-semibold hover:bg-[#0d3d2f] transition-colors"
          >
            Open Ledger
          </Link>
        </div>
        <button
          onClick={dismiss}
          aria-label="Dismiss reminder"
          className="w-8 h-8 rounded-lg flex items-center justify-center text-[#888888] hover:text-[#F0F0F0] hover:bg-[#1A1A1A] shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
