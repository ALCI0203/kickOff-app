import dayjs from "../../../config/dayjs";
import type { CalendarFullDetails } from "../interfaces/Calendar.interfaces";

export interface DaySection {
  key: string;
  title: string;
  isToday: boolean;
  data: CalendarFullDetails[];
}

const NO_DATE = "sin-fecha";

/** "2026-12-27T00:00:00" o "2026-12-27" → "2026-12-27". Sin fecha válida → null. */
export function toDateKey(value: string | null | undefined): string | null {
  const iso = /^(\d{4})-(\d{2})-(\d{2})/.exec(value ?? "");
  if (iso) return iso[0];
  const parsed = dayjs(value ?? "");
  return value && parsed.isValid() ? parsed.format("YYYY-MM-DD") : null;
}

/** "15:00:00" → "15:00". */
export function formatHour(value: string | null | undefined): string {
  const match = /(\d{1,2}):(\d{2})/.exec(value ?? "");
  return match ? `${match[1].padStart(2, "0")}:${match[2]}` : "";
}

export function formatLongDate(dateKey: string | null): string {
  if (!dateKey) return "Sin fecha";
  const text = dayjs(dateKey).format("dddd D [de] MMMM");
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function dayTitle(dateKey: string, todayKey: string) {
  const date = dayjs(dateKey);
  const short = date.format("ddd D MMM").replace(/\./g, "");
  if (dateKey === todayKey) return `Hoy · ${short}`;
  if (dateKey === dayjs(todayKey).add(1, "day").format("YYYY-MM-DD")) return `Mañana · ${short}`;
  return short;
}

const byHour = (a: CalendarFullDetails, b: CalendarFullDetails) =>
  formatHour(a.calendar_hour).localeCompare(formatHour(b.calendar_hour));

/** Agrupa por día: hoy primero, luego en orden de fecha y al final los que no tienen fecha. */
export function groupByDay(matches: CalendarFullDetails[], todayKey: string): DaySection[] {
  const byDay = new Map<string, CalendarFullDetails[]>();
  for (const match of matches) {
    const key = toDateKey(match.calendar_date) ?? NO_DATE;
    byDay.set(key, [...(byDay.get(key) ?? []), match]);
  }

  const rank = (key: string) => (key === todayKey ? 0 : key === NO_DATE ? 2 : 1);
  return [...byDay.keys()]
    .sort((a, b) => rank(a) - rank(b) || a.localeCompare(b))
    .map((key) => ({
      key,
      title: key === NO_DATE ? "Sin fecha" : dayTitle(key, todayKey),
      isToday: key === todayKey,
      data: [...(byDay.get(key) ?? [])].sort(byHour),
    }));
}
