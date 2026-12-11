export interface ProductCategory {
  id: string;
  name: string;
  slug: string;
  description?: string;
  imageUrl?: string | null;
  isActive?: boolean;
}

export interface ProductVendorSummary {
  id: string;
  storeName: string;
  slug?: string;
  platformCommissionPercent?: number;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  description?: string;
  price: number;
  vendorBasePrice?: number | null;
  vendorBaseDiscountPrice?: number | null;
  vendorId?: string | null;
  vendor?: ProductVendorSummary | null;
  discountPrice?: number;
  stockQuantity: number;
  sku: string;
  images: string[];
  sizes?: string[];
  colors?: string[];
  isFeatured?: boolean;
  isPopular?: boolean;
  categoryId?: string;
  category?: ProductCategory;
  uploadedBy?: {
    id: string;
    email: string;
    firstName?: string;
    lastName?: string;
  };
  createdAt: string;
  updatedAt?: string;
}

export type CreateProductInput = Omit<
  Product,
  "id" | "createdAt" | "updatedAt" | "slug"
>;

export type UpdateProductInput = Partial<CreateProductInput>;

export interface ProductsApiResponse {
  products: Product[];
  total: number;
  page: number;
  totalPages: number;
}
