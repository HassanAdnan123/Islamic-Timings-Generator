import { useCallback, useEffect, useState } from "react";
import { loadMonth } from "../lib/db";
import { daysIn, monthsIn } from "../lib/dates";
import type { DateRange, Timetable } from "../lib/types";

interface Result {
  key: string;
  timetable: Timetable | null;
  error: string | null;
}

// Loads the months the range touches, then quietly saves the rest of that year for offline use.
export function usePrayerTimes(city: string, country: string, range: DateRange) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<Result | null>(null);
  const { start, end } = range;
  const key = [city, country, start.getTime(), end.getTime(), attempt].join("|");

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const months = await Promise.all(
          monthsIn({ start, end }).map((m) => loadMonth(city, country, m.year, m.month))
        );
        if (cancelled) return;
        const days = daysIn({ start, end }, months.flat());
        setResult({ key, timetable: { city, start, end, days }, error: null });
      } catch (err) {
        if (cancelled) return;
        const offline = err instanceof TypeError;
        const message = offline
          ? "Can't reach the prayer times service. Check your connection."
          : err instanceof Error
            ? err.message
            : "Couldn't load prayer times.";
        setResult({ key, timetable: null, error: message });
        return;
      }

      try {
        for (let month = 1; month <= 12 && !cancelled; month++) {
          await loadMonth(city, country, start.getFullYear(), month);
        }
      } catch {
        // Saving ahead is best effort: a missing month loads when it is opened.
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [city, country, start, end, key]);

  const current = result?.key === key ? result : null;
  return {
    timetable: current?.timetable ?? null,
    error: current?.error ?? null,
    loading: !current,
    retry: useCallback(() => setAttempt((n) => n + 1), []),
  };
}
