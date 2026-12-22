import type { Metadata } from "next";
import { Landing } from "@/components/landing/landing";
import { site } from "@/content/site";
import { APP_NAME, LISTED, SITE_URL } from "@/lib/config";
const title = `${APP_NAME}: ${site.title.toLowerCase()}`;
export const metadata: Metadata = { metadataBase: new URL(SITE_URL), title: { absolute: title }, description: site.description, alternates: { canonical: "/" }, robots: { index: LISTED, follow: LISTED }, openGraph: { title, description: site.description, url: "/", type: "website", locale: "en_IN", siteName: APP_NAME, images: [{ url: "/og.jpg", width: 1200, height: 630, alt: site.hero.title }] }, twitter: { card: "summary_large_image", title, description: site.description, images: ["/og.jpg"] } };
export default function Page() { return <Landing />; }
