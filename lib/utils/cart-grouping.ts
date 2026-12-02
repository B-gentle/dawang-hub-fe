import { CartItem } from "@/context/CartContext";
import { Product } from "@/types/product";

export interface VendorCartGroup {
  key: string;
  vendorId: string | null;
  storeName: string;
  storeHref: string;
  items: CartItem[];
  subtotal: number;
  itemCount: number;
}

export function getVendorStorefrontHref(product: Product): string {
  const slug = product.vendor?.slug;
  const vendorId = product.vendorId || product.vendor?.id;

  if (slug && typeof window !== "undefined") {
    const rootDomain = process.env.NEXT_PUBLIC_ROOT_DOMAIN || "globexmall.com";
    const host = window.location.hostname;
    if (host.endsWith("localhost")) {
      const port = window.location.port ? `:${window.location.port}` : "";
      return `http://${slug}.localhost${port}/shop`;
    }
    return `https://${slug}.${rootDomain}/shop`;
  }

  return vendorId ? `/shop?vendorId=${encodeURIComponent(vendorId)}` : "/shop";
}

export function groupCartItemsByVendor(cart: CartItem[]): VendorCartGroup[] {
  const groupsMap = new Map<string, VendorCartGroup>();

  for (const item of cart) {
    const product = item.product;
    const vendorId = product.vendorId || product.vendor?.id || null;
    const key = vendorId || "__PLATFORM__";

    let group = groupsMap.get(key);
    if (!group) {
      group = {
        key,
        vendorId,
        storeName:
          product.vendor?.storeName ||
          (vendorId ? "Partner Store" : "GlobexMall Official"),
        storeHref: getVendorStorefrontHref(product),
        items: [],
        subtotal: 0,
        itemCount: 0,
      };
      groupsMap.set(key, group);
    } else if (
      product.vendor?.storeName &&
      group.storeName === "Partner Store"
    ) {
      group.storeName = product.vendor.storeName;
      group.storeHref = getVendorStorefrontHref(product);
    }

    const unitPrice = Number(product.discountPrice || product.price) || 0;
    group.items.push(item);
    group.subtotal += unitPrice * item.quantity;
    group.itemCount += item.quantity;
  }

  return Array.from(groupsMap.values());
}
