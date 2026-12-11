import type { MetadataRoute } from "next";

const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://globexmall.com"
).replace(/\/$/, "");
const ROOT_DOMAIN = (process.env.NEXT_PUBLIC_ROOT_DOMAIN || "globexmall.com")
  .split(":")[0]
  .trim();
const API_URL = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "");

interface SitemapProduct {
  id: string;
  updatedAt?: string;
  createdAt?: string;
}

interface SitemapVendor {
  slug: string;
  status?: string;
  updatedAt?: string;
  createdAt?: string;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: SITE_URL,
      lastModified: now,
      changeFrequency: "daily",
      priority: 1,
    },
    {
      url: `${SITE_URL}/shop`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${SITE_URL}/pricing`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${SITE_URL}/help`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.6,
    },
    {
      url: `${SITE_URL}/privacy`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.3,
    },
    {
      url: `${SITE_URL}/terms`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.3,
    },
  ];

  if (!API_URL) {
    return staticRoutes;
  }

  try {
    const [productsRes, vendorsRes] = await Promise.allSettled([
      fetch(`${API_URL}/products?limit=500&sortBy=createdAt&sortOrder=DESC`, {
        next: { revalidate: 3600 },
      }),
      fetch(`${API_URL}/vendors/public`, {
        next: { revalidate: 3600 },
      }),
    ]);

    const productEntries: MetadataRoute.Sitemap = [];
    if (productsRes.status === "fulfilled" && productsRes.value.ok) {
      const payload = await productsRes.value.json();
      const products: SitemapProduct[] = Array.isArray(payload)
        ? payload
        : Array.isArray(payload?.items)
          ? payload.items
          : [];

      for (const product of products) {
        if (!product?.id) continue;
        const lastMod = product.updatedAt || product.createdAt;
        productEntries.push({
          url: `${SITE_URL}/product/${product.id}`,
          lastModified: lastMod ? new Date(lastMod) : now,
          changeFrequency: "weekly",
          priority: 0.8,
        });
      }
    }

    const vendorEntries: MetadataRoute.Sitemap = [];
    if (vendorsRes.status === "fulfilled" && vendorsRes.value.ok) {
      const payload = await vendorsRes.value.json();
      const vendors: SitemapVendor[] = Array.isArray(payload)
        ? payload
        : Array.isArray(payload?.items)
          ? payload.items
          : [];

      for (const vendor of vendors) {
        if (!vendor?.slug) continue;
        if (vendor.status && vendor.status !== "APPROVED") continue;
        const lastMod = vendor.updatedAt || vendor.createdAt;
        vendorEntries.push({
          url: `https://${vendor.slug}.${ROOT_DOMAIN}`,
          lastModified: lastMod ? new Date(lastMod) : now,
          changeFrequency: "daily",
          priority: 0.85,
        });
      }
    }

    return [...staticRoutes, ...vendorEntries, ...productEntries];
  } catch {
    return staticRoutes;
  }
}
