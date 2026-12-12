"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  LuPlus,
  LuPencil,
  LuTrash2,
  LuImage,
  LuTriangle,
  LuRefreshCw,
  LuChevronLeft,
  LuChevronRight,
  LuSearch,
  LuX,
  LuFilter,
  LuArrowUp,
  LuArrowDown,
  LuStar,
  LuFlame,
  LuFolderPlus,
} from "react-icons/lu";
import { toast } from "sonner";
import { apiClient } from "@/lib/api-client";
import { categoryApi } from "@/lib/api/category-api";
import { Product, CreateProductInput } from "@/types/product";
import { Category } from "@/types/category";
import {
  flattenCategoryTree,
  resolveCategoryLabel,
} from "@/lib/utils/category-tree";
import CategorySelect from "@/components/categories/CategorySelect";
import ProductFormModal, {
  MAX_PRODUCT_IMAGES,
} from "@/components/products/ProductFormModal";
import ConfirmModal from "@/components/ui/ConfirmModal";
import { VendorOption } from "../orders/OrdersManager";
import { quotaPromiseError } from "@/lib/utils/plan-quota";

interface PaginatedResponse<T> {
  items?: T[];
  data?: T[];
  products?: T[];
  meta?: {
    totalItems: number;
    itemCount: number;
    itemsPerPage: number;
    totalPages: number;
    currentPage: number;
  };
}

interface ProductsManagerProps {
  mode: "admin" | "vendor";
  vendorId?: string;
  storeName?: string;
  vendors?: VendorOption[];
  initialVendorId?: string;
}

export default function ProductsManager({
  mode,
  vendorId,
  storeName,
  vendors = [],
  initialVendorId = "",
}: ProductsManagerProps) {
  const router = useRouter();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Vendor inline category drawer
  const [showCategoryDrawer, setShowCategoryDrawer] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [newCategoryParentId, setNewCategoryParentId] = useState("");
  const [creatingCategory, setCreatingCategory] = useState(false);

  // Pagination States
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  // Filter & Sorting States
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategoryId, setSelectedCategoryId] = useState("");
  const [selectedVendorFilter, setSelectedVendorFilter] =
    useState(initialVendorId);
  const [filterFeatured, setFilterFeatured] = useState<boolean | undefined>(
    undefined,
  );
  const [filterPopular, setFilterPopular] = useState<boolean | undefined>(
    undefined,
  );
  const [sortBy, setSortBy] = useState<
    "createdAt" | "name" | "price" | "stockQuantity"
  >("createdAt");
  const [sortOrder, setSortOrder] = useState<"ASC" | "DESC">("DESC");

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [pendingFiles, setPendingFiles] = useState<File[]>([]);

  // Confirm Modal State
  const [confirmAction, setConfirmAction] = useState<
    | { type: "product"; id: string; name: string }
    | { type: "category"; id: string; name: string }
    | null
  >(null);
  const [confirmLoading, setConfirmLoading] = useState(false);

  const [formData, setFormData] = useState<CreateProductInput>({
    name: "",
    description: "",
    price: 0,
    discountPrice: 0,
    stockQuantity: 0,
    sku: "",
    images: [],
    sizes: [],
    colors: [],
    isFeatured: false,
    isPopular: false,
    categoryId: "",
  });

  const [submitting, setSubmitting] = useState(false);

  const effectiveVendorId =
    mode === "vendor" ? vendorId : selectedVendorFilter || undefined;

  const flattenedCategories = useMemo(
    () => flattenCategoryTree(categories),
    [categories],
  );

  const loadCatalogData = async () => {
    try {
      setLoading(true);
      setError(null);

      const catQuery = effectiveVendorId
        ? `vendorId=${encodeURIComponent(effectiveVendorId)}`
        : undefined;

      const [productsRes, categoriesRes] = await Promise.all([
        apiClient.getProducts({
          vendorId: effectiveVendorId,
          page: currentPage,
          limit: pageSize,
          search: searchQuery.trim() || undefined,
          categoryId: selectedCategoryId || undefined,
          isFeatured: filterFeatured,
          isPopular: filterPopular,
          sortBy,
          sortOrder,
        }) as Promise<PaginatedResponse<Product> | Product[]>,
        categoryApi.getCategories(catQuery).catch(() => []) as Promise<
          Category[] | PaginatedResponse<Category>
        >,
      ]);

      let extractedProducts: Product[] = [];
      if (Array.isArray(productsRes)) {
        extractedProducts = productsRes;
        setTotalItems(productsRes.length);
        setTotalPages(1);
      } else if (productsRes && typeof productsRes === "object") {
        if (Array.isArray(productsRes.items)) {
          extractedProducts = productsRes.items;
        } else if (Array.isArray(productsRes.data)) {
          extractedProducts = productsRes.data;
        }

        if (productsRes.meta) {
          setTotalItems(productsRes.meta.totalItems);
          setTotalPages(productsRes.meta.totalPages || 1);
        } else {
          setTotalItems(extractedProducts.length);
          setTotalPages(1);
        }
      }

      let extractedCategories: Category[] = [];
      if (Array.isArray(categoriesRes)) {
        extractedCategories = categoriesRes;
      } else if (categoriesRes && Array.isArray(categoriesRes.data)) {
        extractedCategories = categoriesRes.data;
      }

      setProducts(extractedProducts);
      setCategories(extractedCategories);
    } catch (err: unknown) {
      const errorMessage =
        err instanceof Error
          ? err.message
          : "Could not fetch catalog data from the server.";
      console.error("Failed to load products:", err);
      setError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (mode === "vendor" && !vendorId) return;

    let isMounted = true;
    queueMicrotask(() => {
      if (isMounted) loadCatalogData();
    });
    return () => {
      isMounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    mode,
    vendorId,
    selectedVendorFilter,
    currentPage,
    searchQuery,
    selectedCategoryId,
    filterFeatured,
    filterPopular,
    sortBy,
    sortOrder,
  ]);

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCategoryName.trim()) return;

    try {
      setCreatingCategory(true);
      await categoryApi.createCategory({
        name: newCategoryName.trim(),
        ...(newCategoryParentId ? { parentId: newCategoryParentId } : {}),
      });
      toast.success(
        newCategoryParentId
          ? `Subcategory "${newCategoryName.trim()}" created`
          : `Category "${newCategoryName.trim()}" created`,
      );
      setNewCategoryName("");
      setNewCategoryParentId("");
      await loadCatalogData();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to create category",
      );
    } finally {
      setCreatingCategory(false);
    }
  };

  const handleDeleteCategory = (catId: string, catName: string) => {
    setConfirmAction({ type: "category", id: catId, name: catName });
  };

  const openAddModal = () => {
    setEditingProduct(null);
    setPendingFiles([]);
    const defaultCategory =
      flattenedCategories[0]?.category.id || categories[0]?.id || "";
    setFormData({
      name: "",
      description: "",
      price: 0,
      discountPrice: 0,
      stockQuantity: 0,
      sku: "",
      images: [],
      sizes: [],
      colors: [],
      isFeatured: false,
      isPopular: false,
      categoryId: defaultCategory,
    });
    setIsModalOpen(true);
  };

  const openEditModal = (product: Product) => {
    setEditingProduct(product);
    setPendingFiles([]);
    setFormData({
      name: product.name,
      description: product.description || "",
      price: product.price,
      discountPrice: product.discountPrice || 0,
      stockQuantity: product.stockQuantity || 0,
      sku: product.sku || "",
      images: (product.images || []).slice(0, MAX_PRODUCT_IMAGES),
      sizes: product.sizes || [],
      colors: product.colors || [],
      isFeatured: product.isFeatured || false,
      isPopular: product.isPopular || false,
      categoryId: product.categoryId || product.category?.id || "",
    });
    setIsModalOpen(true);
  };

  const handleDelete = (product: Product) => {
    setConfirmAction({ type: "product", id: product.id, name: product.name });
  };

  const handleExecuteConfirm = async () => {
    if (!confirmAction) return;

    try {
      setConfirmLoading(true);
      if (confirmAction.type === "product") {
        await apiClient.deleteProduct(confirmAction.id);
        toast.success("Product deleted successfully");
      } else {
        await categoryApi.deleteCategory(confirmAction.id);
        toast.success("Category deleted");
      }
      setConfirmAction(null);
      await loadCatalogData();
    } catch (err: unknown) {
      toast.error(
        err instanceof Error
          ? err.message
          : `Failed to delete ${confirmAction.type}`,
      );
    } finally {
      setConfirmLoading(false);
    }
  };

  const getCategoryName = (product: Product) =>
    resolveCategoryLabel(categories, product.categoryId, product.category);

  const getVendorName = (pVendorId?: string | null) => {
    if (!pVendorId) return "Platform Direct";
    const found = vendors.find((v) => v.id === pVendorId);
    return found ? found.storeName : `#${pVendorId.slice(0, 6)}`;
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(e.target.files || []);
    if (selectedFiles.length === 0) return;

    const remainingSlots = MAX_PRODUCT_IMAGES - formData.images.length;
    if (remainingSlots <= 0) {
      toast.error(
        `Maximum of ${MAX_PRODUCT_IMAGES} photos allowed per product.`,
      );
      e.target.value = "";
      return;
    }

    const filesToAttach = selectedFiles.slice(0, remainingSlots);
    if (selectedFiles.length > remainingSlots) {
      toast.warning(
        `Only ${remainingSlots} photo${remainingSlots === 1 ? "" : "s"} attached (limit is ${MAX_PRODUCT_IMAGES} per product).`,
      );
    } else {
      toast.info(
        `${filesToAttach.length} image${filesToAttach.length === 1 ? "" : "s"} attached.`,
      );
    }

    const newPreviewUrls = filesToAttach.map((file) =>
      URL.createObjectURL(file),
    );
    setPendingFiles((prev) => [...prev, ...filesToAttach]);
    setFormData((prev) => ({
      ...prev,
      images: [...prev.images, ...newPreviewUrls],
    }));
    e.target.value = "";
  };

  const handleRemoveImage = (index: number) => {
    const existingRemoteCount = formData.images.filter(
      (img) => !img.startsWith("blob:"),
    ).length;

    if (index >= existingRemoteCount) {
      const pendingIndex = index - existingRemoteCount;
      setPendingFiles((prev) => prev.filter((_, i) => i !== pendingIndex));
    }

    setFormData((prev) => ({
      ...prev,
      images: prev.images.filter((_, i) => i !== index),
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (formData.images.length > MAX_PRODUCT_IMAGES) {
      toast.error(
        `A product cannot have more than ${MAX_PRODUCT_IMAGES} photos.`,
      );
      return;
    }

    setSubmitting(true);

    const submissionPromise = (async (): Promise<string> => {
      const normalizedDiscount = Number(formData.discountPrice || 0);

      if (editingProduct) {
        const existingUrls = formData.images
          .filter((img) => !img.startsWith("blob:"))
          .slice(0, MAX_PRODUCT_IMAGES);
        const remainingUploadSlots = Math.max(
          0,
          MAX_PRODUCT_IMAGES - existingUrls.length,
        );
        const filesToUpload = pendingFiles.slice(0, remainingUploadSlots);

        const updatePayload: Partial<CreateProductInput> = {
          name: formData.name,
          description: formData.description,
          price: formData.price,
          discountPrice: normalizedDiscount > 0 ? normalizedDiscount : 0,
          stockQuantity: formData.stockQuantity,
          sku: formData.sku,
          isFeatured: formData.isFeatured,
          isPopular: formData.isPopular,
          images: existingUrls,
          sizes: formData.sizes || [],
          colors: formData.colors || [],
        };

        if (formData.categoryId) updatePayload.categoryId = formData.categoryId;

        await apiClient.updateProduct(editingProduct.id, updatePayload);

        for (const file of filesToUpload) {
          await apiClient.uploadToCloudflare(editingProduct.id, file);
        }

        await loadCatalogData();
        return "Product updated successfully!";
      } else {
        const filesToUpload = pendingFiles.slice(0, MAX_PRODUCT_IMAGES);

        const creationPayload: CreateProductInput = {
          name: formData.name,
          description: formData.description,
          price: formData.price,
          stockQuantity: formData.stockQuantity,
          sku: formData.sku,
          isFeatured: formData.isFeatured,
          isPopular: formData.isPopular,
          images: [],
          sizes: formData.sizes || [],
          colors: formData.colors || [],
        };

        if (normalizedDiscount > 0)
          creationPayload.discountPrice = normalizedDiscount;
        if (formData.categoryId)
          creationPayload.categoryId = formData.categoryId;

        const createdProduct = await apiClient.createProduct(creationPayload);

        for (const file of filesToUpload) {
          await apiClient.uploadToCloudflare(createdProduct.id, file);
        }

        await loadCatalogData();
        return "Product created and images uploaded successfully!";
      }
    })();

    toast.promise(submissionPromise, {
      loading: editingProduct ? "Updating product..." : "Publishing product...",
      success: (msg: string) => {
        setPendingFiles([]);
        setIsModalOpen(false);
        setSubmitting(false);
        return msg;
      },
      error: (err: unknown) => {
        setSubmitting(false);
        return quotaPromiseError(err, "Failed to save product", () =>
          router.push("/pricing"),
        );
      },
    });
  };

  return (
    <div className="flex flex-col gap-6 font-sans pb-12 text-[#1A1A1A]">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-bold text-[#1A1A1A]">
            {mode === "vendor"
              ? `My Products (${totalItems})`
              : `Products (${totalItems})`}
          </h1>
          <p className="text-xs text-[#76726E]">
            {mode === "vendor"
              ? `Manage inventory and categories for ${storeName || "your storefront"}`
              : "Manage store inventory and catalog across all storefronts"}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {mode === "vendor" && (
            <button
              type="button"
              onClick={() => setShowCategoryDrawer((prev) => !prev)}
              className="px-4 py-2.5 bg-white border border-[#EAE8E4] text-[#151413] text-xs font-bold uppercase tracking-wider rounded-md hover:border-[#C4956A] flex items-center justify-center gap-2 cursor-pointer"
            >
              <LuFolderPlus className="w-4 h-4 text-[#C4956A]" /> Manage
              Categories
            </button>
          )}

          <button
            onClick={openAddModal}
            className="px-4 py-2.5 bg-[#171514] text-white text-xs font-bold uppercase tracking-wider rounded-md hover:bg-[#2A2725] flex items-center justify-center gap-2 cursor-pointer w-full sm:w-auto"
          >
            <LuPlus className="w-4 h-4" /> Add Product
          </button>
        </div>
      </div>

      {/* Vendor Inline Categories Manager */}
      {mode === "vendor" && showCategoryDrawer && (
        <div className="bg-white p-5 rounded-lg border border-[#EAE8E4] shadow-xs flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xs font-bold uppercase tracking-wider text-[#151413]">
                Store Categories &amp; Subcategories
              </h2>
              <p className="text-[11px] text-[#76726E]">
                Create custom categories or nest subcategories under an existing
                department.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowCategoryDrawer(false)}
              className="text-[#76726E] hover:text-[#151413]"
            >
              <LuX className="w-4 h-4" />
            </button>
          </div>

          <form
            onSubmit={handleCreateCategory}
            className="flex flex-col sm:flex-row gap-2 max-w-2xl"
          >
            <input
              type="text"
              placeholder="Category or subcategory name (e.g. Sneakers)"
              value={newCategoryName}
              onChange={(e) => setNewCategoryName(e.target.value)}
              className="flex-1 px-3 py-2 bg-[#FAF9F6] border border-[#EAE8E4] rounded-md text-xs focus:outline-hidden focus:border-[#C4956A]"
            />
            <CategorySelect
              categories={categories}
              value={newCategoryParentId}
              onChange={setNewCategoryParentId}
              placeholder="Top-Level Category"
              topLevelOnly
              optionPrefix="Under: "
              className="px-3 py-2 bg-[#FAF9F6] border border-[#EAE8E4] rounded-md text-xs text-[#151413] focus:outline-hidden focus:border-[#C4956A]"
            />
            <button
              type="submit"
              disabled={creatingCategory || !newCategoryName.trim()}
              className="px-4 py-2 bg-[#151413] text-white text-xs font-bold uppercase tracking-wider rounded-md hover:bg-[#2A2725] disabled:opacity-50 cursor-pointer shrink-0"
            >
              {creatingCategory ? "Adding..." : "Create"}
            </button>
          </form>

          <div className="flex flex-wrap gap-2">
            {flattenedCategories.map(
              ({ category: cat, breadcrumbLabel, depth }) => {
                const isOwnedByVendor =
                  Boolean(vendorId) && cat.vendorId === vendorId;
                return (
                  <span
                    key={cat.id}
                    className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold border ${
                      depth > 0
                        ? "bg-[#FAF5EF] border-[#C4956A]/40 text-[#151413]"
                        : "bg-[#FAF9F6] border-[#EAE8E4] text-[#151413]"
                    }`}
                  >
                    <span>{breadcrumbLabel}</span>
                    {isOwnedByVendor && (
                      <button
                        type="button"
                        onClick={() => handleDeleteCategory(cat.id, cat.name)}
                        className="text-rose-500 hover:text-rose-700 cursor-pointer"
                        title="Delete category"
                      >
                        <LuX className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </span>
                );
              },
            )}
          </div>
        </div>
      )}

      {/* Controls Bar */}
      <div className="bg-white p-4 rounded-lg border border-[#EAE8E4] flex flex-col gap-4 shadow-xs">
        <div className="flex flex-col lg:flex-row justify-between items-stretch lg:items-center gap-3">
          <div className="relative flex-1">
            <LuSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#A39E98]" />
            <input
              type="text"
              placeholder="Search by product name, description or SKU..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full pl-9 pr-8 py-2 bg-[#FAF9F6] border border-[#EAE8E4] rounded-md text-xs text-[#1A1A1A] focus:outline-hidden focus:border-[#C4956A] placeholder-[#A39E98]"
            />
            {searchQuery && (
              <button
                onClick={() => {
                  setSearchQuery("");
                  setCurrentPage(1);
                }}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#76726E] hover:text-[#1A1A1A]"
              >
                <LuX className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {mode === "admin" && vendors.length > 0 && (
              <div className="flex items-center gap-1.5 bg-[#FAF9F6] px-2.5 py-1.5 border border-[#EAE8E4] rounded-md">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#76726E]">
                  Vendor:
                </span>
                <select
                  value={selectedVendorFilter}
                  onChange={(e) => {
                    setSelectedVendorFilter(e.target.value);
                    setSelectedCategoryId("");
                    setCurrentPage(1);
                  }}
                  className="bg-transparent text-xs font-semibold text-[#1A1A1A] focus:outline-hidden cursor-pointer"
                >
                  <option value="">All Storefronts</option>
                  {vendors.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.storeName}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="flex items-center gap-1.5 bg-[#FAF9F6] px-2.5 py-1.5 border border-[#EAE8E4] rounded-md">
              <LuFilter className="w-3.5 h-3.5 text-[#C4956A] shrink-0" />
              <CategorySelect
                categories={categories}
                value={selectedCategoryId}
                onChange={(val) => {
                  setSelectedCategoryId(val);
                  setCurrentPage(1);
                }}
                placeholder="All Categories"
                className="bg-transparent text-xs font-semibold text-[#1A1A1A] focus:outline-hidden cursor-pointer"
              />
            </div>

            <div className="flex items-center gap-1.5 bg-[#FAF9F6] px-2.5 py-1.5 border border-[#EAE8E4] rounded-md">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#76726E]">
                Sort:
              </span>
              <select
                value={sortBy}
                onChange={(e) => {
                  setSortBy(
                    e.target.value as
                      "createdAt" | "name" | "price" | "stockQuantity",
                  );
                  setCurrentPage(1);
                }}
                className="bg-transparent text-xs font-semibold text-[#1A1A1A] focus:outline-hidden cursor-pointer"
              >
                <option value="createdAt">Date Created</option>
                <option value="name">Name</option>
                <option value="price">Price</option>
                <option value="stockQuantity">Stock Quantity</option>
              </select>
            </div>

            <button
              onClick={() => {
                setSortOrder((prev) => (prev === "ASC" ? "DESC" : "ASC"));
                setCurrentPage(1);
              }}
              title={`Switch to ${sortOrder === "ASC" ? "Descending" : "Ascending"}`}
              className="p-2 bg-[#FAF9F6] border border-[#EAE8E4] rounded-md text-[#1A1A1A] hover:border-[#C4956A] transition-colors cursor-pointer flex items-center justify-center"
            >
              {sortOrder === "ASC" ? (
                <LuArrowUp className="w-3.5 h-3.5 text-[#C4956A]" />
              ) : (
                <LuArrowDown className="w-3.5 h-3.5 text-[#C4956A]" />
              )}
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2 pt-2 border-t border-[#EAE8E4]">
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#76726E]">
            Tags:
          </span>
          <button
            onClick={() => {
              setFilterFeatured((prev) => (prev === true ? undefined : true));
              setCurrentPage(1);
            }}
            className={`px-3 py-1 rounded-full text-[11px] font-bold transition-colors cursor-pointer flex items-center gap-1.5 ${
              filterFeatured === true
                ? "bg-[#171514] text-white"
                : "bg-[#FAF9F6] border border-[#EAE8E4] text-[#76726E] hover:text-[#1A1A1A]"
            }`}
          >
            <LuStar className="w-3 h-3 text-[#C4956A]" /> Featured Only
          </button>

          <button
            onClick={() => {
              setFilterPopular((prev) => (prev === true ? undefined : true));
              setCurrentPage(1);
            }}
            className={`px-3 py-1 rounded-full text-[11px] font-bold transition-colors cursor-pointer flex items-center gap-1.5 ${
              filterPopular === true
                ? "bg-[#171514] text-white"
                : "bg-[#FAF9F6] border border-[#EAE8E4] text-[#76726E] hover:text-[#1A1A1A]"
            }`}
          >
            <LuFlame className="w-3 h-3 text-amber-500" /> Popular Only
          </button>

          {(filterFeatured !== undefined ||
            filterPopular !== undefined ||
            searchQuery ||
            selectedCategoryId ||
            selectedVendorFilter) && (
            <button
              onClick={() => {
                setSearchQuery("");
                setSelectedCategoryId("");
                setSelectedVendorFilter("");
                setFilterFeatured(undefined);
                setFilterPopular(undefined);
                setSortBy("createdAt");
                setSortOrder("DESC");
                setCurrentPage(1);
              }}
              className="ml-auto text-[10px] font-bold text-rose-600 hover:underline uppercase tracking-wider cursor-pointer"
            >
              Reset All Filters
            </button>
          )}
        </div>
      </div>

      {/* Product Table Container */}
      <div className="bg-white rounded-lg border border-[#EAE8E4] overflow-hidden shadow-xs">
        {loading ? (
          <div className="p-12 text-center text-xs text-[#76726E] flex flex-col items-center gap-2">
            <LuRefreshCw className="w-5 h-5 animate-spin text-[#C4956A]" />
            Fetching catalog...
          </div>
        ) : error ? (
          <div className="p-12 text-center flex flex-col items-center gap-3">
            <LuTriangle className="w-8 h-8 text-rose-500" />
            <p className="text-xs font-medium text-rose-600">{error}</p>
            <button
              onClick={loadCatalogData}
              className="text-xs font-bold text-[#1A1A1A] underline uppercase tracking-wider hover:text-[#C4956A]"
            >
              Try Again
            </button>
          </div>
        ) : !Array.isArray(products) || products.length === 0 ? (
          <div className="p-12 text-center flex flex-col items-center gap-3">
            <LuImage className="w-8 h-8 text-[#A39E98]" />
            <p className="text-xs text-[#76726E]">
              No products found for this filter combination.
            </p>
            <button
              onClick={openAddModal}
              className="text-xs font-bold text-[#C4956A] underline uppercase tracking-wider cursor-pointer"
            >
              Add Product
            </button>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-150">
                <thead>
                  <tr className="bg-[#FAF9F6] border-b border-[#EAE8E4] text-[10px] font-bold uppercase tracking-wider text-[#76726E]">
                    <th className="py-3 px-4">Product</th>
                    {mode === "admin" && <th className="py-3 px-4">Vendor</th>}
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4">SKU</th>
                    <th className="py-3 px-4">
                      {mode === "vendor" ? "Your Price / Storefront" : "Price"}
                    </th>
                    <th className="py-3 px-4">Tags</th>
                    <th className="py-3 px-4">Stock</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAE8E4] text-xs">
                  {products.map((product) => (
                    <tr
                      key={product.id}
                      className="hover:bg-[#FAF9F6] transition-colors"
                    >
                      <td className="py-3 px-4 flex items-center gap-3">
                        <div className="w-10 h-10 rounded bg-[#FAF9F6] border border-[#EAE8E4] overflow-hidden shrink-0">
                          {product.images?.[0] ? (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img
                              src={product.images[0]}
                              alt=""
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <LuImage className="w-full h-full p-2 text-[#A39E98]" />
                          )}
                        </div>
                        <span className="font-medium text-[#1A1A1A] line-clamp-1">
                          {product.name}
                        </span>
                      </td>
                      {mode === "admin" && (
                        <td className="py-3 px-4 font-semibold text-[#76726E]">
                          {getVendorName(product.vendorId)}
                        </td>
                      )}
                      <td className="py-3 px-4 font-medium text-[#76726E]">
                        {getCategoryName(product)}
                      </td>
                      <td className="py-3 px-4 font-mono text-[#76726E]">
                        {product.sku}
                      </td>
                      <td className="py-3 px-4 font-semibold text-[#1A1A1A]">
                        {mode === "vendor" ? (
                          <>
                            <div>
                              ₦{Number(product.price ?? 0).toLocaleString()}
                            </div>
                            <div className="text-[10px] text-[#76726E] font-normal">
                              Listed: ₦
                              {Number(product.price || 0).toLocaleString()}
                            </div>
                          </>
                        ) : (
                          <>
                            ₦{Number(product.price || 0).toLocaleString()}
                            {product.discountPrice ? (
                              <span className="ml-1 text-[10px] text-[#76726E] line-through font-normal">
                                ₦
                                {Number(product.discountPrice).toLocaleString()}
                              </span>
                            ) : null}
                          </>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex gap-1">
                          {product.isFeatured && (
                            <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-[#FAF5EF] text-[#C4956A] border border-[#EAE8E4]">
                              Featured
                            </span>
                          )}
                          {product.isPopular && (
                            <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                              Popular
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            product.stockQuantity > 0
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-rose-50 text-rose-700"
                          }`}
                        >
                          {product.stockQuantity > 0
                            ? `${product.stockQuantity} in Stock`
                            : "Out of Stock"}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex justify-end gap-2">
                          <button
                            onClick={() => openEditModal(product)}
                            className="p-1.5 text-[#76726E] hover:text-[#1A1A1A] cursor-pointer"
                            aria-label="Edit product"
                          >
                            <LuPencil className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(product)}
                            className="p-1.5 text-rose-500 hover:text-rose-700 cursor-pointer"
                            aria-label="Delete product"
                          >
                            <LuTrash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination Controls */}
            <div className="p-4 border-t border-[#EAE8E4] bg-[#FAF9F6] flex items-center justify-between text-xs text-[#76726E]">
              <span>
                Page <strong className="text-[#1A1A1A]">{currentPage}</strong>{" "}
                of <strong className="text-[#1A1A1A]">{totalPages}</strong>
              </span>
              <div className="flex items-center gap-2">
                <button
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  className="p-2 border border-[#EAE8E4] bg-white rounded-md disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
                >
                  <LuChevronLeft className="w-4 h-4" />
                </button>
                <button
                  disabled={currentPage >= totalPages}
                  onClick={() => setCurrentPage((p) => p + 1)}
                  className="p-2 border border-[#EAE8E4] bg-white rounded-md disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
                >
                  <LuChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      <ProductFormModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        editingProduct={editingProduct}
        formData={formData}
        setFormData={setFormData}
        categories={categories}
        submitting={submitting}
        onSubmit={handleSubmit}
        onFileSelect={handleFileSelect}
        onRemoveImage={handleRemoveImage}
      />

      <ConfirmModal
        isOpen={Boolean(confirmAction)}
        variant="danger"
        title={
          confirmAction?.type === "category"
            ? "Delete Category"
            : "Delete Product"
        }
        description={
          confirmAction ? (
            <>
              Are you sure you want to permanently delete{" "}
              <strong className="text-[#151413]">{confirmAction.name}</strong>?
              This action cannot be undone.
            </>
          ) : null
        }
        confirmLabel={
          confirmAction?.type === "category"
            ? "Delete Category"
            : "Delete Product"
        }
        loading={confirmLoading}
        onConfirm={handleExecuteConfirm}
        onCancel={() => {
          if (!confirmLoading) setConfirmAction(null);
        }}
      />
    </div>
  );
}
