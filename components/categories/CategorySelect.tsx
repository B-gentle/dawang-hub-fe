"use client";

import { useMemo } from "react";
import { Category } from "@/types/category";
import {
  flattenCategoryTree,
  getTopLevelCategories,
} from "@/lib/utils/category-tree";

interface CategorySelectProps {
  categories: Category[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  topLevelOnly?: boolean;
  excludeCategoryId?: string;
  showInactiveStatus?: boolean;
  optionPrefix?: string;
  className?: string;
  disabled?: boolean;
}

export default function CategorySelect({
  categories,
  value,
  onChange,
  placeholder = "Select a category",
  topLevelOnly = false,
  excludeCategoryId,
  showInactiveStatus = false,
  optionPrefix = "",
  className = "w-full p-2 bg-[#FAF9F6] border border-[#EAE8E4] rounded-md text-xs text-[#151413] focus:outline-hidden focus:border-[#C4956A]",
  disabled = false,
}: CategorySelectProps) {
  const options = useMemo(() => {
    if (topLevelOnly) {
      return getTopLevelCategories(categories)
        .filter((cat) => cat.id !== excludeCategoryId)
        .map((cat) => ({
          id: cat.id,
          label: `${optionPrefix}${cat.name}`,
          isActive: cat.isActive,
        }));
    }

    return flattenCategoryTree(categories)
      .filter((item) => item.category.id !== excludeCategoryId)
      .map((item) => ({
        id: item.category.id,
        label: `${optionPrefix}${item.selectLabel}`,
        isActive: item.category.isActive,
      }));
  }, [categories, topLevelOnly, excludeCategoryId, optionPrefix]);

  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      disabled={disabled}
      className={className}
    >
      <option value="">{placeholder}</option>
      {options.map((opt) => (
        <option key={opt.id} value={opt.id}>
          {opt.label}
          {showInactiveStatus && opt.isActive === false ? " (Inactive)" : ""}
        </option>
      ))}
    </select>
  );
}
