const stroke = {
  width: 20,
  height: 20,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.75,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
} as const;

export const ChevronLeft = () => <svg {...stroke}><path d="m14.5 6-6 6 6 6" /></svg>;
export const ChevronRight = () => <svg {...stroke}><path d="m9.5 6 6 6-6 6" /></svg>;
export const ChevronDown = () => <svg {...stroke} className="chevron"><path d="m6 9.5 6 6 6-6" /></svg>;
export const Download = () => <svg {...stroke}><path d="M12 4v11m-4.5-4.5L12 15l4.5-4.5M5 19.5h14" /></svg>;
export const Refresh = () => <svg {...stroke}><path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3L19.5 9M19.5 4.500V9H15" /></svg>;

// The eight-pointed star the wallpaper's lattice is made of
export const Star = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
    <path d="M12 1.500 15.080 4.570H19.420V8.920L22.500 12 19.420 15.080V19.420H15.080L12 22.500 8.920 19.420H4.580V15.080L1.500 12 4.580 8.920V4.570H8.920Z" />
  </svg>
);
