import type { Metadata, Viewport } from "next";
import { APP_NAME } from "@/lib/config";
import "./globals.css";
export const metadata: Metadata = { title: { default: APP_NAME, template: `%s | ${APP_NAME}` }, description: "Plan the day, do the next thing, and watch the days add up.", manifest: "/manifest.webmanifest", icons: { icon: [{ url: "/icon.svg", type: "image/svg+xml" }, { url: "/icon-192.png", sizes: "192x192" }], apple: "/icon-180.png" }, robots: { index: false, follow: false } };
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#2438c8" };
// the chosen theme is set before the first paint, so the page never flashes
const early = `try{var d=document.documentElement;d.classList.add('js');var t=localStorage.getItem("planner:theme"),m=localStorage.getItem("planner:motion");if(t==="light"||t==="dark")d.dataset.theme=t;if(m==="calm"||m==="off")d.classList.add("still");d.dataset.motion=m||"full";["accent","density"].forEach(function(k){var v=localStorage.getItem("planner:"+k);if(v)d.dataset[k]=v})}catch(e){}`;
export default function Root({ children }: { children: React.ReactNode }) { return <html lang="en-IN" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{ __html: early }} /></head><body>{children}</body></html>; }
