import { MetadataRoute } from "next";
import { getBaseUrl } from "@/lib/seo/config";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = getBaseUrl();

  return {
    rules: [
      {
        userAgent: "*",
        allow: [
          "/",
          "/about",
          "/features",
          "/use-cases",
          "/demo",
          "/evidence",
          "/contact",
          "/blog",
          "/blog/*",
          "/privacy",
          "/terms",
        ],
        disallow: [
          "/dashboard",
          "/dashboard/*",
          "/cases",
          "/cases/*",
          "/crm",
          "/crm/*",
          "/leads",
          "/leads/*",
          "/sequence",
          "/sequence/*",
          "/templates",
          "/templates/*",
          "/profile",
          "/profile/*",
          "/onboarding",
          "/api/*",
          "/auth/*",
        ],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}

