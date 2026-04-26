// Currency helpers
export const formatNaira = (amount: number) =>
  "₦" + amount.toLocaleString("en-NG", { maximumFractionDigits: 0 });

export const formatNairaPlain = (amount: number) =>
  amount.toLocaleString("en-NG", { maximumFractionDigits: 0 });
