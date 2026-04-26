// Format a phone number like +2348031111111 → "+234 803 111 1111"
export function formatPhone(phone: string): string {
  if (!phone) return phone;
  const p = phone.replace(/[^\d+]/g, "");
  if (p.startsWith("+234") && p.length === 14) {
    return `+234 ${p.slice(4, 7)} ${p.slice(7, 10)} ${p.slice(10)}`;
  }
  if (p.startsWith("+") && p.length > 7) {
    return `${p.slice(0, 4)} ${p.slice(4, 7)} ${p.slice(7, 10)} ${p.slice(10)}`;
  }
  return p;
}
