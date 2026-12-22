import type { DateRange, Period, PrayerTime } from "./types";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

function monday(date: Date): Date {
  return addDays(date, -((date.getDay() + 6) % 7));
}

export function getRange(date: Date, period: Period): DateRange {
  if (period === "month") {
    return {
      start: new Date(date.getFullYear(), date.getMonth(), 1),
      end: new Date(date.getFullYear(), date.getMonth() + 1, 0),
    };
  }
  const start = monday(date);
  return { start, end: addDays(start, period === "week" ? 6 : 13) };
}

export function shiftDate(date: Date, period: Period, step: 1 | -1): Date {
  if (period === "month") return new Date(date.getFullYear(), date.getMonth() + step, 1);
  return addDays(date, step * (period === "week" ? 7 : 14));
}

export function contains({ start, end }: DateRange, date: Date): boolean {
  return date >= start && date < addDays(end, 1);
}

// "DD-MM-YYYY", the key the API uses for each day
export function dateKey(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(date.getDate())}-${pad(date.getMonth() + 1)}-${date.getFullYear()}`;
}

export function parseDateKey(key: string): Date {
  const [day, month, year] = key.split("-").map(Number);
  return new Date(year, month - 1, day);
}

export function formatShortDate(date: Date): string {
  return `${date.getDate()} ${MONTHS[date.getMonth()]}`;
}

export function formatRange({ start, end }: DateRange): string {
  const year = end.getFullYear();
  if (start.getMonth() === end.getMonth()) {
    return `${start.getDate()} – ${formatShortDate(end)} ${year}`;
  }
  const startYear = start.getFullYear() === year ? "" : ` ${start.getFullYear()}`;
  return `${formatShortDate(start)}${startYear} – ${formatShortDate(end)} ${year}`;
}

// Every calendar month a range touches. A week can straddle two months or two years.
export function monthsIn({ start, end }: DateRange): { year: number; month: number }[] {
  const months = [];
  let cursor = new Date(start.getFullYear(), start.getMonth(), 1);
  while (cursor <= end) {
    months.push({ year: cursor.getFullYear(), month: cursor.getMonth() + 1 });
    cursor = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1);
  }
  return months;
}

export function daysIn(range: DateRange, all: PrayerTime[]): PrayerTime[] {
  const byDate = new Map(all.map((d) => [d.date, d]));
  const days: PrayerTime[] = [];
  for (let d = range.start; d <= range.end; d = addDays(d, 1)) {
    const found = byDate.get(dateKey(d));
    if (found) days.push(found);
  }
  return days;
}

export function minutesBetween(from: string, to: string): number {
  const minutes = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
  return minutes(to) - minutes(from);
}

export function formatTime(time: string, use24hr: boolean): string {
  if (use24hr) return time;
  return `${Number(time.slice(0, 2)) % 12 || 12}${time.slice(2)}`;
}
