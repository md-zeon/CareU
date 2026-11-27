import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/support/seo";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/api/",
        "/admin/",
        "/en/admin/",
        "/bn/admin/",
        "/en/account/",
        "/bn/account/",
        "/en/cart",
        "/bn/cart",
        "/en/checkout",
        "/bn/checkout",
        "/en/order/",
        "/bn/order/",
        "/en/support/contact",
        "/bn/support/contact",
        "/en/support/cases",
        "/bn/support/cases",
      ],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
