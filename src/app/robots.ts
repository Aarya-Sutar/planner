import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/config";
export const dynamic = "force-static";
/** Pages stay readable to crawlers so they can see the noindex tag. The planner itself is never worth crawling. */
export default function robots(): MetadataRoute.Robots { return { rules: { userAgent: "*", allow: "/", disallow: "/app/" }, sitemap: `${SITE_URL}/sitemap.xml` }; }
