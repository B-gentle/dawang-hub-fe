"use client";

import { useState, useEffect, useMemo } from "react";
import {
  FiFolder,
  FiPlus,
  FiSearch,
  FiRefreshCw,
  FiEdit2,
  FiTrash2,
  FiX,
  FiCheck,
  FiCornerDownRight,
} from "react-icons/fi";
import { toast } from "sonner";
import { apiClient } from "@/lib/api-client";
import {
  Category,
  CreateCategoryInput,
  UpdateCategoryInput,
} from "@/types/category";
import { flattenCategoryTree } from "@/lib/utils/category-tree";
import CategorySelect from "@/components/categories/CategorySelect";
import { VendorOption } from "../orders/OrdersManager";
import ConfirmModal from "@/components/ui/ConfirmModal";

interface CategoryFormData {
  name: string;
  description: string;
  parentId: string;
  isActive: boolean;
}

interface CategoriesManagerProps {
  mode: "admin" | "vendor";
  vendorId?: string;
  vendors?: VendorOption[];
}

export default function CategoriesManager({
  mode,
  vendorId,
  vendors = [],
}: CategoriesManagerProps) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedVendorFilter, setSelectedVendorFilter] = useState("");

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [saving, setSaving] = useState(false);

  // Confirm Modal State
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [formData, setFormData] = useState<CategoryFormData>({
    name: "",
    description: "",
    parentId: "",
    isActive: true,
  });

  const effectiveVendorId =
    mode === "vendor" ? vendorId : selectedVendorFilter || undefined;

  const loadCategories = async () => {
    try {
      setLoading(true);
      const query = effectiveVendorId
        ? `vendorId=${encodeURIComponent(effectiveVendorId)}`
        : undefined;
      const res = await apiClient.getCategories(query);
      let list: Category[] = [];
      if (Array.isArray(res)) {
        list = res;
      } else if (
        res &&
        "data" in res &&
        Array.isArray((res as { data: Category[] }).data)
      ) {
        list = (res as { data: Category[] }).data;
      }
      setCategories(list);
    } catch (err) {
      console.error("Failed to load categories:", err);
      toast.error("Failed to fetch store categories");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (mode === "vendor" && !vendorId) return;

    let active = true;
    queueMicrotask(() => {
      if (active) loadCategories();
    });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, vendorId, selectedVendorFilter]);

  const flattenedRows = useMemo(
    () => flattenCategoryTree(categories),
    [categories],
  );

  const handleOpenModal = (category?: Category) => {
    if (category) {
      setEditingCategory(category);
      setFormData({
        name: category.name || "",
        description: category.description || "",
        parentId: category.parentId || "",
        isActive: category.isActive ?? true,
      });
    } else {
      setEditingCategory(null);
      setFormData({
        name: "",
        description: "",
        parentId: "",
        isActive: true,
      });
    }
    setIsModalOpen(true);
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      toast.error("Category name is required");
      return;
    }

    try {
      setSaving(true);

      if (editingCategory) {
        const updatePayload: UpdateCategoryInput = {
          name: formData.name.trim(),
          description: formData.description.trim() || undefined,
          parentId: formData.parentId ? formData.parentId : null,
          isActive: formData.isActive,
        };

        await apiClient.updateCategory(editingCategory.id, updatePayload);
        toast.success(`Category "${formData.name}" updated successfully`);
      } else {
        const createPayload: CreateCategoryInput = {
          name: formData.name.trim(),
          description: formData.description.trim() || undefined,
          parentId: formData.parentId || undefined,
        };

        await apiClient.createCategory(createPayload);
        toast.success(
          formData.parentId
            ? `Subcategory "${formData.name}" created successfully`
            : `Category "${formData.name}" created successfully`,
        );
      }

      setIsModalOpen(false);
      await loadCategories();
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Failed to save category";
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      setDeleting(true);
      await apiClient.deleteCategory(deleteTarget.id);
      toast.success(`Category "${deleteTarget.name}" removed`);
      setDeleteTarget(null);
      await loadCategories();
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Failed to delete category";
      toast.error(msg);
    } finally {
      setDeleting(false);
    }
  };

  const filteredRows = useMemo(() => {
    if (!searchQuery.trim()) return flattenedRows;
    const q = searchQuery.toLowerCase();
    return flattenedRows.filter(({ category, parentName }) => {
      const nameMatches = category.name.toLowerCase().includes(q);
      const descMatches = category.description?.toLowerCase().includes(q);
      const parentMatches = parentName?.toLowerCase().includes(q);
      return nameMatches || descMatches || parentMatches;
    });
  }, [flattenedRows, searchQuery]);

  const getVendorName = (catVendorId?: string | null) => {
    if (!catVendorId) return "Global / Platform";
    const found = vendors.find((v) => v.id === catVendorId);
    return found ? found.storeName : `#${catVendorId.slice(0, 6)}`;
  };

  return (
    <div className="flex flex-col gap-8 font-sans pb-12 text-[#151413]">
      {/* Header & Main Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold tracking-[0.15em] uppercase text-[#C4956A]">
            {mode === "admin" ? "MANAGEMENT" : "STORE TAXONOMY"}
          </span>
          <h1 className="font-heading text-3xl font-bold text-[#151413] mt-1">
            Categories ({flattenedRows.length})
          </h1>
          <p className="text-sm text-[#76726E] mt-1">
            Organize catalog departments, collections, and subcategories.
          </p>
        </div>

        <button
          onClick={() => handleOpenModal()}
          className="px-4 py-2.5 bg-[#171514] text-white text-xs font-bold tracking-wider uppercase rounded-md hover:bg-[#2A2725] transition-colors flex items-center justify-center gap-2 cursor-pointer self-start sm:self-auto"
        >
          <FiPlus className="w-4 h-4" /> Add Category
        </button>
      </div>

      {/* Search & Vendor Filter Controls */}
      <div className="bg-white p-4 rounded-lg border border-[#EAE8E4] flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-4 shadow-xs">
        <div className="relative w-full max-w-md">
          <FiSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#A39E98]" />
          <input
            type="text"
            placeholder="Search category, subcategory, or description..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-8 py-2 bg-[#FAF9F6] border border-[#EAE8E4] rounded-md text-xs text-[#151413] focus:outline-hidden focus:border-[#C4956A] placeholder-[#A39E98]"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#76726E] hover:text-[#151413]"
            >
              <FiX className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {mode === "admin" && vendors.length > 0 && (
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#76726E]">
              Vendor:
            </span>
            <select
              value={selectedVendorFilter}
              onChange={(e) => setSelectedVendorFilter(e.target.value)}
              className="px-3 py-2 bg-[#FAF9F6] border border-[#EAE8E4] rounded-md text-xs font-semibold text-[#151413] focus:outline-hidden focus:border-[#C4956A] cursor-pointer"
            >
              <option value="">All Categories</option>
              {vendors.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.storeName}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Table Section */}
      <div className="bg-white rounded-lg border border-[#EAE8E4] shadow-xs overflow-hidden">
        {loading ? (
          <div className="py-20 flex flex-col items-center justify-center gap-2 text-xs text-[#76726E]">
            <FiRefreshCw className="w-6 h-6 animate-spin text-[#C4956A]" />
            Loading category list...
          </div>
        ) : filteredRows.length === 0 ? (
          <div className="py-20 bg-[#FAF9F6] flex flex-col items-center justify-center gap-3 text-center p-6">
            <FiFolder className="w-8 h-8 text-[#A39E98]" />
            <p className="text-xs font-semibold text-[#151413]">
              No categories found
            </p>
            <p className="text-[11px] text-[#76726E]">
              Create your first store category to organize product catalog.
            </p>
            <button
              onClick={() => handleOpenModal()}
              className="mt-2 px-4 py-2 bg-[#151413] text-white text-[10px] font-bold uppercase tracking-wider rounded-md cursor-pointer"
            >
              + Create Category
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-162.5">
              <thead>
                <tr className="bg-[#FAF9F6] border-b border-[#EAE8E4] text-[10px] font-bold uppercase tracking-[0.15em] text-[#76726E]">
                  <th className="py-3.5 px-4 font-bold">CATEGORY</th>
                  {mode === "admin" && (
                    <th className="py-3.5 px-4 font-bold">SCOPE / VENDOR</th>
                  )}
                  <th className="py-3.5 px-4 font-bold">DESCRIPTION</th>
                  <th className="py-3.5 px-4 font-bold">TYPE / PARENT</th>
                  <th className="py-3.5 px-4 font-bold">STATUS</th>
                  <th className="py-3.5 px-4 font-bold text-right">ACTIONS</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#FAF9F6] text-xs">
                {filteredRows.map(({ category: cat, parentName, depth }) => {
                  const isSubcategory = depth > 0 || Boolean(parentName);
                  const canModify =
                    mode === "admin" ||
                    (Boolean(vendorId) && cat.vendorId === vendorId);

                  return (
                    <tr
                      key={cat.id}
                      className={`transition-colors ${
                        isSubcategory
                          ? "bg-[#FAF9F6]/40 hover:bg-[#FAF9F6]"
                          : "hover:bg-[#FAF9F6]/60"
                      }`}
                    >
                      <td className="py-3.5 px-4 font-medium">
                        <div
                          className="flex items-center gap-2.5"
                          style={{ paddingLeft: `${depth * 20}px` }}
                        >
                          {isSubcategory ? (
                            <FiCornerDownRight className="w-3.5 h-3.5 text-[#C4956A] shrink-0" />
                          ) : (
                            <FiFolder className="w-4 h-4 text-[#151413] shrink-0" />
                          )}
                          <div className="flex flex-col">
                            <div className="flex items-center gap-2">
                              <span
                                className={
                                  isSubcategory
                                    ? "font-semibold text-[#151413]"
                                    : "font-bold text-[#151413]"
                                }
                              >
                                {cat.name}
                              </span>
                              {isSubcategory && (
                                <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-[#C4956A]/15 text-[#8A623B]">
                                  Subcategory
                                </span>
                              )}
                            </div>
                            {cat.slug && (
                              <span className="text-[10px] font-mono text-[#76726E]">
                                /{cat.slug}
                              </span>
                            )}
                          </div>
                        </div>
                      </td>

                      {mode === "admin" && (
                        <td className="py-3.5 px-4 font-semibold text-[#76726E]">
                          {getVendorName(cat.vendorId)}
                        </td>
                      )}

                      <td className="py-3.5 px-4 text-[#76726E] max-w-60 truncate">
                        {cat.description || "No description provided."}
                      </td>

                      <td className="py-3.5 px-4 text-[#76726E]">
                        {parentName ? (
                          <span className="font-semibold text-[#151413] bg-white px-2 py-1 rounded-md border border-[#EAE8E4] text-[11px]">
                            Under: {parentName}
                          </span>
                        ) : (
                          <span className="text-[11px] font-medium text-[#76726E]">
                            Top-level Category
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-4">
                        {cat.isActive !== false ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                            <FiCheck className="w-3 h-3" /> Active
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-rose-800 bg-rose-50 px-2.5 py-0.5 rounded-full border border-rose-200">
                            Hidden
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        {canModify ? (
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() => handleOpenModal(cat)}
                              className="p-1.5 text-[#76726E] hover:text-[#151413] hover:bg-[#FAF9F6] rounded-md transition-colors cursor-pointer"
                              title="Edit Category"
                            >
                              <FiEdit2 className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => setDeleteTarget(cat)}
                              className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-md transition-colors cursor-pointer"
                              title="Delete Category"
                            >
                              <FiTrash2 className="w-4 h-4" />
                            </button>
                          </div>
                        ) : (
                          <span className="text-[10px] italic text-[#A39E98]">
                            Platform Shared
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal for Create / Edit Category */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs font-sans">
          <div className="bg-white rounded-lg max-w-lg w-full p-6 flex flex-col gap-4 shadow-xl">
            <div className="flex justify-between items-center pb-3 border-b border-[#EAE8E4]">
              <h3 className="font-heading text-sm font-bold uppercase tracking-wider text-[#151413]">
                {editingCategory ? "Edit Category" : "Create New Category"}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-[#76726E] hover:text-[#151413] p-1 cursor-pointer"
              >
                <FiX className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={handleSaveCategory}
              className="flex flex-col gap-4 text-xs text-[#151413]"
            >
              <div className="flex flex-col gap-1.5">
                <label className="text-[11px] font-bold uppercase tracking-wider text-[#76726E]">
                  Category Name <span className="text-rose-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Footwear, Sneakers, Luxury Bags"
                  value={formData.name}
                  onChange={(e) =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 bg-[#FAF9F6] border border-[#EAE8E4] rounded-md text-xs text-[#151413] focus:outline-hidden focus:border-[#C4956A]"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[11px] font-bold uppercase tracking-wider text-[#76726E]">
                  Parent Category{" "}
                  <span className="text-[10px] font-normal normal-case text-[#A39E98]">
                    (Leave empty for top-level category)
                  </span>
                </label>
                <CategorySelect
                  categories={categories}
                  value={formData.parentId}
                  onChange={(val) =>
                    setFormData({ ...formData, parentId: val })
                  }
                  placeholder="None (Top-Level Category)"
                  topLevelOnly
                  excludeCategoryId={editingCategory?.id}
                  className="w-full px-3.5 py-2.5 bg-[#FAF9F6] border border-[#EAE8E4] rounded-md text-xs text-[#151413] focus:outline-hidden focus:border-[#C4956A]"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[11px] font-bold uppercase tracking-wider text-[#76726E]">
                  Description{" "}
                  <span className="text-[10px] font-normal normal-case text-[#A39E98]">
                    (Optional)
                  </span>
                </label>
                <textarea
                  rows={2}
                  placeholder="Short department overview..."
                  value={formData.description}
                  onChange={(e) =>
                    setFormData({ ...formData, description: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 bg-[#FAF9F6] border border-[#EAE8E4] rounded-md text-xs text-[#151413] focus:outline-hidden focus:border-[#C4956A]"
                />
              </div>

              {editingCategory && (
                <label className="flex items-center gap-2 cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={formData.isActive}
                    onChange={(e) =>
                      setFormData({ ...formData, isActive: e.target.checked })
                    }
                    className="accent-[#C4956A] w-4 h-4 rounded-xs cursor-pointer"
                  />
                  <span className="text-xs text-[#76726E]">
                    Category is active and visible to shoppers
                  </span>
                </label>
              )}

              <div className="flex gap-3 mt-4 pt-3 border-t border-[#EAE8E4]">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  disabled={saving}
                  className="flex-1 py-3 border border-[#EAE8E4] rounded-md text-xs font-bold uppercase tracking-wider text-[#151413] hover:bg-[#FAF9F6] transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 py-3 bg-[#151413] text-white rounded-md text-xs font-bold uppercase tracking-widest hover:bg-[#2A2725] transition-colors cursor-pointer disabled:bg-[#A39E98]"
                >
                  {saving
                    ? "Saving..."
                    : editingCategory
                      ? "Update Category"
                      : "Create Category"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        variant="danger"
        title="Delete Category"
        description={
          deleteTarget ? (
            <>
              Are you sure you want to delete{" "}
              <strong className="text-[#151413]">{deleteTarget.name}</strong>?
              Products linked to this category or its subcategories may become
              uncategorized.
            </>
          ) : null
        }
        confirmLabel="Delete Category"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => {
          if (!deleting) setDeleteTarget(null);
        }}
      />
    </div>
  );
}
