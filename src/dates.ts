/** Calendar date (YYYY-MM-DD) in the device's local time zone. toISOString() is UTC, which gives yesterday before 05:30 in India. */
export function localIso(d: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
