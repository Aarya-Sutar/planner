/* Our own line icons, drawn on a 24 grid with one stroke width. */
const P: Record<string, React.ReactNode> = {
  today: <><circle cx="12" cy="12" r="8.500" /><circle cx="12" cy="12" r="4.500" /><path d="M12 12h.01" /></>,
  calendar: <><path d="M4 6.500h16V20H4zM4 10.500h16M8.500 3.500v5M15.500 3.500v5" /></>,
  habits: <path d="M5 20V9M12 20V4M19 20v-7" />,
  health: <path d="M3 13h4l2.500-7 4.500 12 2.500-5H21" />,
  focus: <><circle cx="12" cy="13" r="7.500" /><path d="M12 13V8.500M9.500 2.500h5" /></>,
  money: <><path d="M4 7h16v11H4zM4 11h16" /><path d="M15 15h2" /></>,
  reading: <path d="M12 6.500C9.500 4.700 6.500 4.500 3.500 5v13c3-.5 6-.3 8.500 1.500 2.500-1.800 5.500-2 8.500-1.500V5c-3-.5-6-.3-8.500 1.500zM12 6.500v13" />,
  journal: <path d="M5 20l1-4.500L16.500 5l3 3L9 18.500zM14 7.500l3 3" />,
  insights: <path d="M4 18l5-6 4 3 7-9M4 21h16" />,
  plus: <path d="M12 5v14M5 12h14" />,
  left: <path d="M14.500 5.500L8 12l6.500 6.500" />,
  right: <path d="M9.500 5.500L16 12l-6.500 6.500" />,
  up: <path d="M5.500 14.500L12 8l6.500 6.500" />,
  down: <path d="M5.500 9.500L12 16l6.500-6.500" />,
  star: <path d="M12 4l2.400 5 5.600.700-4.100 3.800 1.100 5.500-5-2.800-5 2.800 1.100-5.500L4 9.700 9.600 9z" />,
  bin: <path d="M5 7h14M10 7V4.500h4V7M7 7l1 13h8l1-13" />,
  page: <path d="M6 3.500h8l4 4v13H6zM14 3.500v4h4" />,
  more: <path d="M4 7h16M4 12h16M4 17h10" />,
  settings: <><path d="M4 7h9M17 7h3M4 17h3M11 17h9" /><circle cx="15" cy="7" r="2" /><circle cx="9" cy="17" r="2" /></>,
};
export const Icon = ({ name, size = 22 }: { name: string; size?: number }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{P[name] ?? P.page}</svg>;
export const Check = () => <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.400" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 8.500l3.300 3.200L13 4.800" /></svg>;
