const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

export function parseDate(input: FormDataEntryValue | null): string | null | "invalid" {
  if (input === null) return null;
  const s = String(input).trim();
  if (s === "") return null;
  const m = ISO_DATE.exec(s);
  if (!m) return "invalid";
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  const dt = new Date(Date.UTC(y, mo - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) {
    return "invalid";
  }
  return s;
}

export function formatDate(iso: string | null): string {
  if (!iso) return "";
  const m = ISO_DATE.exec(iso);
  if (!m) return iso;
  const dt = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(dt);
}

export function daysUntil(iso: string): number {
  const m = ISO_DATE.exec(iso);
  if (!m) return 0;
  const now = new Date();
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const target = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return Math.round((target - today) / 86_400_000);
}

export function relativeDateLabel(
  iso: string,
  pastWord: "overdue" | "ago" = "overdue",
): { label: string; urgency: "past" | "today" | "soon" | "upcoming" } {
  const days = daysUntil(iso);
  if (days < 0) {
    const abs = Math.abs(days);
    return { label: `${abs} day${abs === 1 ? "" : "s"} ${pastWord}`, urgency: "past" };
  }
  if (days === 0) return { label: "Today", urgency: "today" };
  if (days === 1) return { label: "Tomorrow", urgency: "soon" };
  if (days <= 7) return { label: `In ${days} days`, urgency: "soon" };
  return { label: `In ${days} days`, urgency: "upcoming" };
}
