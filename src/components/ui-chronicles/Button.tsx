import { forwardRef, type ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

type Variant = "primary" | "ghost" | "danger";

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  fullWidth?: boolean;
}

export const CButton = forwardRef<HTMLButtonElement, Props>(
  ({ variant = "primary", fullWidth, className, ...rest }, ref) => {
    const base =
      "inline-flex items-center justify-center gap-2 h-12 px-5 rounded-xl text-sm font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed";
    const styles: Record<Variant, string> = {
      primary: "bg-[#0F4C3A] text-white hover:bg-[#0d3d2f]",
      ghost:
        "border border-[#2A2A2A] text-[#F0F0F0] hover:bg-[#1A1A1A]",
      danger: "bg-[#FF3D3D] text-black hover:bg-[#e83333]",
    };
    return (
      <button
        ref={ref}
        className={cn(base, styles[variant], fullWidth && "w-full", className)}
        {...rest}
      />
    );
  }
);
CButton.displayName = "CButton";
