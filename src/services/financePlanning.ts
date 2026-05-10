import { categories } from "@/data/categories";
import type { BudgetSettings, Category, Expense, Language } from "@/types/finance";
import { getMonthKey, isCurrentMonth } from "@/utils/date";

const categoryKeywords: Array<{ category: Category; words: string[] }> = [
  { category: "Transport", words: ["uber", "careem", "metro", "fuel", "بنزين", "اوبر", "كريم", "مترو", "مواصلات"] },
  { category: "Health", words: ["pharmacy", "doctor", "clinic", "medicine", "صيدلية", "دكتور", "عيادة", "دواء"] },
  { category: "Food", words: ["market", "grocery", "restaurant", "cafe", "food", "سوبر", "مطعم", "قهوة", "اكل", "طعام"] },
  { category: "Bills", words: ["electricity", "water", "gas", "internet", "فاتورة", "كهرباء", "مياه", "غاز", "نت"] },
  { category: "Rent", words: ["rent", "apartment", "ايجار", "إيجار", "شقة"] },
  { category: "Education", words: ["course", "book", "school", "university", "كورس", "كتاب", "مدرسة", "جامعة"] },
  { category: "Entertainment", words: ["cinema", "game", "netflix", "movie", "سينما", "لعبة", "ترفيه"] },
  { category: "Shopping", words: ["clothes", "shoes", "mall", "amazon", "noon", "لبس", "جزمة", "مول", "نون"] },
  { category: "Subscriptions", words: ["subscription", "spotify", "icloud", "اشتراك"] },
  { category: "Investments", words: ["gold", "stock", "saving", "دهب", "ذهب", "استثمار", "ادخار"] },
];

export function suggestCategory(note: string): Category | null {
  const normalized = note.trim().toLowerCase();
  if (!normalized) return null;
  return categoryKeywords.find((item) => item.words.some((word) => normalized.includes(word.toLowerCase())))?.category ?? null;
}

export function effectiveCategoryLimit(budget: BudgetSettings, category: Category, monthKey = getMonthKey(new Date().toISOString())) {
  const monthly = budget.monthlyPlans?.[monthKey]?.[category];
  return monthly && monthly > 0 ? monthly : budget.categoryLimits[category] ?? 0;
}

export function buildMonthlyPlanSummary(expenses: Expense[], budget: BudgetSettings, language: Language) {
  const current = expenses.filter((expense) => isCurrentMonth(expense.date));
  const today = new Date().getDate();
  const days = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).getDate();
  const monthKey = getMonthKey(new Date().toISOString());

  return categories.map((category) => {
    const spent = current.filter((expense) => expense.category === category).reduce((sum, expense) => sum + expense.amount, 0);
    const limit = effectiveCategoryLimit(budget, category, monthKey);
    const projected = Math.round((spent / Math.max(1, today)) * days);
    const tone = limit > 0 && projected > limit ? "critical" : limit > 0 && projected > limit * 0.85 ? "warning" : "positive";
    return {
      category,
      spent,
      limit,
      projected,
      tone,
      message: text(
        language,
        limit > 0 ? `Projected close: ${projected.toLocaleString("en-EG")} / ${limit.toLocaleString("en-EG")} EGP` : "No limit set for this month",
        limit > 0 ? `المتوقع لنهاية الشهر: ${projected.toLocaleString("en-EG")} / ${limit.toLocaleString("en-EG")} جنيه` : "لا يوجد حد محدد لهذا الشهر",
      ),
    };
  });
}

export function buildMonthlyReport(expenses: Expense[], budget: BudgetSettings, language: Language, reportCategories: Category[] = categories) {
  const current = expenses.filter((expense) => isCurrentMonth(expense.date));
  const total = current.reduce((sum, expense) => sum + expense.amount, 0);
  const byCategory = Array.from(new Set([...reportCategories, ...current.map((expense) => expense.category)]))
    .map((category) => ({ category, spent: current.filter((expense) => expense.category === category).reduce((sum, expense) => sum + expense.amount, 0), limit: effectiveCategoryLimit(budget, category) }))
    .sort((a, b) => b.spent - a.spent);
  const top = byCategory.find((item) => item.spent > 0);
  const over = byCategory.filter((item) => item.limit > 0 && item.spent > item.limit).sort((a, b) => (b.spent - b.limit) - (a.spent - a.limit))[0];
  const savingsRate = budget.monthlySalary > 0 ? Math.max(0, (budget.savingsGoal / budget.monthlySalary) * 100) : 0;
  const advice = savingsRate >= 20
    ? text(language, "Good pace. Keep limits stable and move extra cash to goals.", "إيقاع جيد. حافظ على الحدود وانقل الفائض للأهداف.")
    : text(language, "Reduce flexible categories first, especially shopping and entertainment.", "ابدأ بتقليل البنود المرنة خصوصا التسوق والترفيه.");

  return {
    total,
    savingsRate,
    topCategory: top?.category ?? null,
    topSpent: top?.spent ?? 0,
    overCategory: over?.category ?? null,
    overAmount: over ? over.spent - over.limit : 0,
    advice,
  };
}

export function evaluatePurchase(amount: number, category: Category, expenses: Expense[], budget: BudgetSettings, language: Language) {
  const current = expenses.filter((expense) => isCurrentMonth(expense.date));
  const total = current.reduce((sum, expense) => sum + expense.amount, 0);
  const categorySpent = current.filter((expense) => expense.category === category).reduce((sum, expense) => sum + expense.amount, 0);
  const limit = effectiveCategoryLimit(budget, category);
  const remainingAfterGoal = budget.monthlySalary - total - budget.savingsGoal - amount;
  const categoryAfter = categorySpent + amount;
  const categoryOver = limit > 0 && categoryAfter > limit;
  const approved = remainingAfterGoal >= 0 && !categoryOver;

  return {
    approved,
    remainingAfterGoal,
    categoryAfter,
    limit,
    message: approved
      ? text(language, "This purchase fits your current plan.", "الشراء مناسب للخطة الحالية.")
      : text(language, "This purchase will pressure your plan.", "الشراء سيضغط على خطتك الحالية."),
  };
}

function text(language: Language, en: string, ar: string) {
  return language === "ar" ? ar : en;
}
