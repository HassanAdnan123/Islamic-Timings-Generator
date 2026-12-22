export interface PrayerTime {
  date: string; // "DD-MM-YYYY"
  day: string; // "Mon", "Tue", ...
  fajr: string;
  sunrise: string;
  dhuhr: string;
  asr: string; // Shafi'i, Maliki, Hanbali: shadow equals the object's length
  asrHanafi: string; // Hanafi: shadow is twice the object's length
  maghrib: string;
  isha: string;
}

export type AsrSchool = "shafii" | "hanafi" | "both";
export type Period = "week" | "fortnight" | "month";
export type FormatId = "phone" | "fhd" | "qhd" | "mac";
export type TablePosition = "left" | "center" | "right";

export interface DateRange {
  start: Date;
  end: Date;
}

export interface Timetable extends DateRange {
  city: string;
  days: PrayerTime[];
}
