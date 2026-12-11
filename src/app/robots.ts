import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/studio", "/terms", "/privacy", "/refund", "/contact"],
        disallow: ["/api/", "/auth/"],
      },
    ],
    sitemap: "https://thi-skills.com/sitemap.xml",
    host: "https://thi-skills.com",
  };
}
