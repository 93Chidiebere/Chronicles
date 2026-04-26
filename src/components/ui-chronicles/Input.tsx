import { forwardRef, type InputHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

interface Props extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
}

export const CInput = forwardRef<HTMLInputElement, Props>(
  ({ label, className, id, ...rest }, ref) => {
    const inputId = id || rest.name;
    return (
      <div className="w-full">
        {label && (
          <label htmlFor={inputId} className="block text-sm text-[#888888] mb-2">
            {label}
          </label>
        )}
        <input
          ref={ref}
          id={inputId}
          className={cn(
            "w-full h-12 px-4 bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl text-[#F0F0F0] placeholder-[#444444] outline-none focus:border-[#00C853] transition-colors",
            className
          )}
          {...rest}
        />
      </div>
    );
  }
);
CInput.displayName = "CInput";
