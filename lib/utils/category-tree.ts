import { Category } from "@/types/category";

export interface FlattenedCategory {
  category: Category;
  depth: number;
  parentName: string | null;
  selectLabel: string;
  breadcrumbLabel: string;
}

export function flattenCategoryTree(
  categories: Category[],
): FlattenedCategory[] {
  const result: FlattenedCategory[] = [];
  const visited = new Set<string>();

  const walk = (
    nodes: Category[],
    depth: number,
    parentName: string | null,
  ) => {
    const sorted = [...nodes].sort((a, b) => a.name.localeCompare(b.name));

    for (const node of sorted) {
      if (visited.has(node.id)) continue;
      visited.add(node.id);

      const prefix = depth > 0 ? `${"— ".repeat(depth)}↳ ` : "";
      const breadcrumbLabel = parentName
        ? `${parentName} › ${node.name}`
        : node.name;

      result.push({
        category: node,
        depth,
        parentName,
        selectLabel: `${prefix}${node.name}`,
        breadcrumbLabel,
      });

      if (Array.isArray(node.children) && node.children.length > 0) {
        walk(node.children, depth + 1, node.name);
      }
    }
  };

  walk(categories, 0, null);
  return result;
}

export function getTopLevelCategories(categories: Category[]): Category[] {
  return flattenCategoryTree(categories)
    .filter((item) => item.depth === 0)
    .map((item) => item.category);
}

export function resolveCategoryLabel(
  categories: Category[],
  categoryId?: string | null,
  fallbackCategory?: { id?: string; name?: string } | null,
): string {
  const targetId = categoryId || fallbackCategory?.id;
  if (targetId) {
    const match = flattenCategoryTree(categories).find(
      (item) => item.category.id === targetId,
    );
    if (match) return match.breadcrumbLabel;
  }

  if (fallbackCategory?.name) return fallbackCategory.name;
  return "Uncategorized";
}
