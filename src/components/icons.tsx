/** Lucide icons, ISC licence, 1.75 stroke. */
const PATHS = {
  build: "M15 12l-8.400 8.400a1 1 0 1 1-3-3L12 9M18 15l4-4M21.500 11.500l-1.900-1.900A2 2 0 0 1 19 8.200V7l-2.300-2.300a6 6 0 0 0-4.200-1.700H9l.9.800A6.200 6.200 0 0 1 12 8.400V10l2 2h1.200a2 2 0 0 1 1.400.600l1.900 1.900",
  projects: "M3 21h18M5 21V8l7-5 7 5v13M10 21v-5a2 2 0 0 1 4 0v5M12 9.500h.01",
  rules: "M12 7v14M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z",
  menu: "M4 6h16M4 12h16M4 18h10",
  out: "M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9",
  plus: "M5 12h14M12 5v14",
  picture: "M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM9 7a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM21 15l-3.100-3.100a2 2 0 0 0-2.800 0L6 21",
  close: "M18 6 6 18M6 6l12 12",
  tick: "M5 12.500 10 17.500 19.500 7",
  open: "M7 17 17 7M8 7h9v9",
};
export const Icon = ({ name, size = 20, className }: { name: keyof typeof PATHS; size?: number; className?: string }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={`shrink-0 ${className ?? ""}`}><path d={PATHS[name]} /></svg>
);
