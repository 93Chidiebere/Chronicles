import { useEffect, useRef, useState } from "react";

interface Props {
  length?: number;
  onComplete: (code: string) => void;
}

export const OtpInput = ({ length = 6, onComplete }: Props) => {
  const [values, setValues] = useState<string[]>(Array(length).fill(""));
  const refs = useRef<Array<HTMLInputElement | null>>([]);

  useEffect(() => {
    refs.current[0]?.focus();
  }, []);

  const update = (i: number, v: string) => {
    const ch = v.replace(/\D/g, "").slice(-1);
    const next = [...values];
    next[i] = ch;
    setValues(next);
    if (ch && i < length - 1) refs.current[i + 1]?.focus();
    if (next.every((x) => x !== "")) onComplete(next.join(""));
  };

  const onKey = (i: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !values[i] && i > 0) refs.current[i - 1]?.focus();
  };

  const onPaste = (e: React.ClipboardEvent) => {
    const txt = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, length);
    if (!txt) return;
    e.preventDefault();
    const next = Array(length).fill("");
    txt.split("").forEach((c, idx) => (next[idx] = c));
    setValues(next);
    refs.current[Math.min(txt.length, length - 1)]?.focus();
    if (next.every((x) => x !== "")) onComplete(next.join(""));
  };

  return (
    <div className="flex gap-3 justify-between" onPaste={onPaste}>
      {values.map((v, i) => (
        <input
          key={i}
          ref={(el) => (refs.current[i] = el)}
          inputMode="numeric"
          maxLength={1}
          value={v}
          onChange={(e) => update(i, e.target.value)}
          onKeyDown={(e) => onKey(i, e)}
          className="w-12 h-14 text-center text-2xl font-semibold bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl text-[#F0F0F0] outline-none focus:border-[#0F4C3A] transition-colors"
        />
      ))}
    </div>
  );
};
