import { ReactNode } from "react";
import { LucideIcon } from "lucide-react";

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: ReactNode;
}

export default function EmptyState({ icon: Icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="rounded-2xl border border-[#2A2A2A] bg-[#111111] p-10 text-center flex flex-col items-center">
      <div className="w-14 h-14 rounded-2xl bg-[#1A1A1A] flex items-center justify-center text-[#00C853] mb-4">
        <Icon className="w-6 h-6" />
      </div>
      <h3 className="text-base font-semibold text-[#F0F0F0]">{title}</h3>
      <p className="text-sm text-[#888888] mt-2 max-w-xs">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
