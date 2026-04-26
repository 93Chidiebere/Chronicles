import { Construction } from "lucide-react";
import { CCard } from "@/components/ui-chronicles/Card";

export default function ComingSoon({ title }: { title: string }) {
  return (
    <div className="px-5 py-6 max-w-2xl mx-auto w-full">
      <CCard className="flex flex-col items-center text-center py-16">
        <div className="w-14 h-14 rounded-2xl bg-[#1A1A1A] flex items-center justify-center text-[#00C853] mb-4">
          <Construction className="w-6 h-6" />
        </div>
        <h2 className="text-xl font-semibold">{title}</h2>
        <p className="text-sm text-[#888888] mt-2 max-w-xs">
          Coming soon. We're building this part of Chronicles next.
        </p>
      </CCard>
    </div>
  );
}
