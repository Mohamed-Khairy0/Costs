import {
  BookOpen,
  Bus,
  CircleEllipsis,
  Clapperboard,
  GraduationCap,
  HeartPulse,
  Home,
  Landmark,
  ReceiptText,
  ShoppingBag,
  Utensils,
} from "lucide-react";
import type { Category, KnownCategory, PaymentMethod } from "@/types/finance";

export const categories: KnownCategory[] = [
  "Food",
  "Transport",
  "Bills",
  "Rent",
  "Health",
  "Education",
  "Entertainment",
  "Shopping",
  "Investments",
  "Subscriptions",
  "Other",
];

export const paymentMethods: PaymentMethod[] = ["Cash", "Card", "Wallet", "Bank Transfer"];

export const categoryMeta = {
  Food: { color: "#10b981", icon: Utensils },
  Transport: { color: "#38bdf8", icon: Bus },
  Bills: { color: "#f59e0b", icon: ReceiptText },
  Rent: { color: "#6366f1", icon: Home },
  Health: { color: "#ef4444", icon: HeartPulse },
  Education: { color: "#14b8a6", icon: GraduationCap },
  Entertainment: { color: "#ec4899", icon: Clapperboard },
  Shopping: { color: "#a855f7", icon: ShoppingBag },
  Investments: { color: "#f2c94c", icon: Landmark },
  Subscriptions: { color: "#64748b", icon: BookOpen },
  Other: { color: "#94a3b8", icon: CircleEllipsis },
} satisfies Record<KnownCategory, { color: string; icon: React.ComponentType<{ className?: string }> }>;

export function mergeCategories(customCategories: Category[] = [], expenseCategories: Category[] = []) {
  return Array.from(new Set<Category>([...categories, ...customCategories, ...expenseCategories].filter(Boolean)));
}

export function getCategoryMeta(category: Category) {
  return category in categoryMeta ? categoryMeta[category as KnownCategory] : categoryMeta.Other;
}
