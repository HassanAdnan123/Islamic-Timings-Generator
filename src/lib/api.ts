import type { PrayerTime } from "./types";

const BASE_URL = "https://api.aladhan.com/v1";
const SCHOOL = { shafii: 0, hanafi: 1 } as const;

interface AladhanDay {
  timings: Record<"Fajr" | "Sunrise" | "Dhuhr" | "Asr" | "Maghrib" | "Isha", string>;
  date: { gregorian: { date: string; weekday: { en: string } } };
}

// Aladhan returns "HH:MM (TZ)"
const clock = (time: string) => time.replace(/\s*\(.*\)/, "");

async function fetchCalendar(
  city: string,
  country: string,
  year: number,
  month: number,
  school: number
): Promise<AladhanDay[]> {
  const query = new URLSearchParams({ city, country, method: "1", school: String(school) });
  const response = await fetch(`${BASE_URL}/calendarByCity/${year}/${month}?${query}`);
  // The service answers an unknown city with the same 5xx it uses when it is down
  if (!response.ok) {
    throw new Error(`Couldn't get times for ${city}, ${country}. Check the spelling, or try again in a moment.`);
  }
  const json = await response.json();
  if (json.code !== 200 || !Array.isArray(json.data)) {
    throw new Error("The prayer times service sent an unexpected reply. Try again in a moment.");
  }
  return json.data;
}

// The two schools differ only in Asr, so both are fetched and stored together.
// Switching school is then instant and works offline.
export async function fetchMonthPrayerTimes(
  city: string,
  country: string,
  year: number,
  month: number
): Promise<PrayerTime[]> {
  const [standard, hanafi] = await Promise.all([
    fetchCalendar(city, country, year, month, SCHOOL.shafii),
    fetchCalendar(city, country, year, month, SCHOOL.hanafi),
  ]);
  const hanafiAsr = new Map(hanafi.map((d) => [d.date.gregorian.date, clock(d.timings.Asr)]));

  return standard.map(({ timings, date }) => {
    const asrHanafi = hanafiAsr.get(date.gregorian.date);
    if (!asrHanafi) throw new Error("Hanafi Asr times are missing for this month. Try again.");
    return {
      date: date.gregorian.date,
      day: date.gregorian.weekday.en.slice(0, 3),
      fajr: clock(timings.Fajr),
      sunrise: clock(timings.Sunrise),
      dhuhr: clock(timings.Dhuhr),
      asr: clock(timings.Asr),
      asrHanafi,
      maghrib: clock(timings.Maghrib),
      isha: clock(timings.Isha),
    };
  });
}
