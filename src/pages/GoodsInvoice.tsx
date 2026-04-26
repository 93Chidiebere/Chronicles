import { useEffect, useMemo } from "react";
import { Link, useParams } from "react-router-dom";
import { Printer, Download } from "lucide-react";
import { useChroniclesStore } from "@/store/chroniclesStore";
import { getDisplayName } from "@/services/chroniclesService";
import { formatNaira } from "@/lib/currency";
import { formatFullDateTime } from "@/lib/format";
import { formatPhone } from "@/lib/phone";

interface InvoiceJSON {
  invoice_title: string;
  date: string;
  items: { description: string; quantity: number; unit_price: number; total: number }[];
  subtotal: number;
  grand_total: number;
  currency: string;
  notes: string;
}

export default function GoodsInvoice() {
  const { id } = useParams();
  const thread = useChroniclesStore((s) =>
    s.goodsThreads.find((t) => t.id === id)
  );

  useEffect(() => {
    const style = document.createElement("style");
    style.textContent = `
      @media print {
        body { background: white !important; }
        .chronicles-print-hide { display: none !important; }
        .chronicles-invoice-page { box-shadow: none !important; padding: 0 !important; max-width: none !important; }
      }
    `;
    document.head.appendChild(style);
    return () => {
      document.head.removeChild(style);
    };
  }, []);

  const invoice = useMemo<InvoiceJSON | null>(() => {
    if (!thread?.invoiceContent) return null;
    try {
      return JSON.parse(thread.invoiceContent);
    } catch {
      return null;
    }
  }, [thread?.invoiceContent]);

  if (!thread) {
    return (
      <div className="px-5 py-10 max-w-2xl mx-auto w-full text-center text-[#888888]">
        Invoice not found.{" "}
        <Link to="/goods" className="text-[#0F4C3A] underline">
          Back to goods
        </Link>
      </div>
    );
  }

  if (!invoice) {
    return (
      <div className="px-5 py-10 max-w-2xl mx-auto w-full text-center text-[#888888]">
        No invoice generated yet.{" "}
        <Link to={`/goods/${thread.id}`} className="text-[#0F4C3A] underline">
          Back to thread
        </Link>
      </div>
    );
  }

  const sellerPhone = thread.initiator;
  const buyerPhone = thread.participant;

  const downloadJson = () => {
    const blob = new Blob([thread.invoiceContent ?? "{}"], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `chronicles-invoice-${thread.id}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-white text-black">
      <div className="chronicles-invoice-page max-w-3xl mx-auto p-8 sm:p-12">
        {/* Action bar */}
        <div className="chronicles-print-hide mb-8 flex items-center justify-between gap-3">
          <Link
            to={`/goods/${thread.id}`}
            className="text-sm text-gray-500 hover:text-black"
          >
            ← Back to thread
          </Link>
          <div className="flex items-center gap-2">
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 h-10 px-4 rounded-xl border border-gray-300 text-sm hover:bg-gray-50"
            >
              <Printer className="w-4 h-4" /> Download as PDF
            </button>
            <button
              onClick={downloadJson}
              className="inline-flex items-center gap-2 h-10 px-4 rounded-xl border border-gray-300 text-sm hover:bg-gray-50"
            >
              <Download className="w-4 h-4" /> Download as JSON
            </button>
          </div>
        </div>

        {/* Header */}
        <div className="flex items-start justify-between mb-6">
          <h1 className="text-2xl font-semibold tracking-tight">Chronicles</h1>
          <h2 className="text-3xl font-bold tracking-tight">INVOICE</h2>
        </div>
        <div className="border-t border-black" />

        {/* From / To / Date */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mt-8">
          <div>
            <p className="text-xs uppercase tracking-wider text-gray-500 mb-1">
              From
            </p>
            <p className="font-semibold text-sm">{getDisplayName(sellerPhone)}</p>
            <p className="text-sm text-gray-600">{formatPhone(sellerPhone)}</p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wider text-gray-500 mb-1">
              To
            </p>
            <p className="font-semibold text-sm">{getDisplayName(buyerPhone)}</p>
            <p className="text-sm text-gray-600">{formatPhone(buyerPhone)}</p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wider text-gray-500 mb-1">
              Date
            </p>
            <p className="text-sm">{invoice.date}</p>
            <p className="text-xs text-gray-500 mt-1">{thread.title}</p>
          </div>
        </div>

        {/* Items table */}
        <div className="mt-10">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="border-b border-black text-left">
                <th className="py-3 font-semibold">Description</th>
                <th className="py-3 font-semibold text-right w-16">Qty</th>
                <th className="py-3 font-semibold text-right w-32">Unit price</th>
                <th className="py-3 font-semibold text-right w-32">Total</th>
              </tr>
            </thead>
            <tbody>
              {invoice.items.map((item, i) => (
                <tr
                  key={i}
                  className={i % 2 === 1 ? "bg-[#f9f9f9]" : "bg-white"}
                >
                  <td className="py-3 px-2">{item.description}</td>
                  <td className="py-3 px-2 text-right">{item.quantity}</td>
                  <td className="py-3 px-2 text-right">
                    {formatNaira(item.unit_price)}
                  </td>
                  <td className="py-3 px-2 text-right">
                    {formatNaira(item.total)}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td colSpan={3} className="pt-4 text-right text-sm text-gray-600">
                  Subtotal
                </td>
                <td className="pt-4 text-right text-sm">
                  {formatNaira(invoice.subtotal)}
                </td>
              </tr>
              <tr className="border-t border-black">
                <td colSpan={3} className="pt-2 text-right text-base font-bold">
                  Grand total
                </td>
                <td className="pt-2 text-right text-base font-bold">
                  {formatNaira(invoice.grand_total)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>

        {/* Footer */}
        <div className="mt-16 pt-6 border-t border-gray-300 text-xs text-gray-500">
          <p className="font-mono mb-1">Thread hash: {thread.hash}</p>
          <p>{invoice.notes}</p>
          <p className="mt-1">
            Generated by Chronicles — tamper-evident trade record
          </p>
          <p className="text-[10px] text-gray-400 mt-2">
            Generated {formatFullDateTime(new Date().toISOString())}
          </p>
        </div>
      </div>
    </div>
  );
}
