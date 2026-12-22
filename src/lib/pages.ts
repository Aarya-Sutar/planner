/* The nine built-in pages. They can be renamed, moved and hidden, never deleted. */
export const PAGES = [["today", "Today"], ["calendar", "Calendar"], ["habits", "Habits"], ["health", "Health"], ["focus", "Focus"], ["money", "Money"], ["reading", "Reading"], ["journal", "Journal"], ["insights", "Insights"]] as const;
/** What a page is called: the person's own name for it, or ours while they have not changed it. */
export const pageName = (pages: { slug: string; title: string; kind: string }[], slug: string) => pages.find(p => p.kind === "builtin" && p.slug === slug)?.title;
