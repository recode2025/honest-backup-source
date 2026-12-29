import type { MetadataRoute } from "next"
import { siteOrigin } from "@/lib/site-metadata"

export const dynamic = "force-dynamic"

export default async function robots(): Promise<MetadataRoute.Robots> {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/manager/", "/api/"] },
    sitemap: (await siteOrigin()) + "/sitemap.xml",
  }
}
