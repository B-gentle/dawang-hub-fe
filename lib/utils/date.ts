export function getTimeGreeting(date: Date = new Date()): string {
  const hours = date.getHours();
  if (hours < 12) return "Good morning";
  if (hours < 17) return "Good afternoon";
  return "Good evening";
}

export function formatFormattedDate(date: Date = new Date()): string {
  return date.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

const SHORT_DATE_NG_OPTIONS: Intl.DateTimeFormatOptions = {
  day: "numeric",
  month: "short",
  year: "numeric",
};

/** Short calendar date for Nigeria locale (e.g. admin tables, promo expiry). */
export function formatShortDateNg(
  dateInput?: string | Date | null,
  options?: { emptyLabel?: string },
): string {
  const emptyLabel = options?.emptyLabel ?? "N/A";
  if (dateInput === null || dateInput === undefined || dateInput === "") {
    return emptyLabel;
  }
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(d.getTime())) return "Invalid date";
  return d.toLocaleDateString("en-NG", SHORT_DATE_NG_OPTIONS);
}

/** `datetime-local` input value → ISO string for API payloads (empty → null). */
export function isoFromDatetimeLocalInput(value: string): string | null {
  if (!value.trim()) return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString();
}

/** ISO timestamp → value for `<input type="datetime-local" />`. */
export function datetimeLocalInputFromIso(iso?: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
