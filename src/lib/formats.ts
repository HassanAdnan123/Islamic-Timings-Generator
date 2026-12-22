import type { FormatId, TablePosition } from "./types";

export interface Format {
  id: FormatId;
  label: string;
  width: number;
  height: number;
  desktop: boolean;
  position: TablePosition; // default side, clear of where each system puts its icons
}

export const FORMATS: Format[] = [
  { id: "phone", label: "Phone", width: 1080, height: 2400, desktop: false, position: "center" },
  { id: "fhd", label: "Full HD", width: 1920, height: 1080, desktop: true, position: "right" },
  { id: "qhd", label: "2K", width: 2560, height: 1440, desktop: true, position: "right" },
  { id: "mac", label: "MacBook", width: 2880, height: 1800, desktop: true, position: "left" },
];
