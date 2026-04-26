import { type HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export const CCard = ({ className, ...rest }: HTMLAttributes<HTMLDivElement>) => (
  <div
    className={cn(
      "bg-[#111111] border border-[#2A2A2A] rounded-2xl p-5",
      className
    )}
    {...rest}
  />
);

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: "neutral" | "success" | "amber" | "danger";
}
export const CBadge = ({ tone = "neutral", className, ...rest }: BadgeProps) => {
  const tones: Record<string, string> = {
    neutral: "bg-[#1A1A1A] text-[#888888] border border-[#2A2A2A]",
    success: "bg-[#0F4C3A20] text-[#0F4C3A] border border-[#0F4C3A20]",
    amber: "bg-[#FFB30020] text-[#FFB300] border border-[#FFB30020]",
    danger: "bg-[#FF3D3D20] text-[#FF3D3D] border border-[#FF3D3D20]",
  };
  return (
    <span
      className={cn(
        "rounded-full px-3 py-1 text-xs font-medium inline-flex items-center",
        tones[tone],
        className
      )}
      {...rest}
    />
  );
};
