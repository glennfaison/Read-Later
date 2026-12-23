import type { MetadataRoute } from "next";
import { SITE_CONTENT_LAST_MODIFIED, SITE_URL } from "@/lib/site-config";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: SITE_URL,
      lastModified: SITE_CONTENT_LAST_MODIFIED,
      changeFrequency: "monthly",
      priority: 1,
    },
    ...["about", "contact", "privacy"].map((path) => ({
      url: `${SITE_URL}/${path}`,
      lastModified: SITE_CONTENT_LAST_MODIFIED,
      changeFrequency: "yearly" as const,
      priority: 0.6,
    })),
  ];
}
