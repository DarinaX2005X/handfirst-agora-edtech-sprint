import type { MetadataRoute } from "next";
import { SITE } from "@/data/site";

export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/practice-lab", "/vi/practice-lab"] }, sitemap: `${SITE}/sitemap.xml` };
}
