import { categories, mergeCategories } from "@/data/categories";
import type { BudgetSettings, Category, EconomicSnapshot, Expense, Language } from "@/types/finance";
import { isCurrentMonth } from "@/utils/date";

export function buildSmartAlerts(expenses: Expense[], budget: BudgetSettings, economy: EconomicSnapshot | null, language: Language = "en") {
  const current = expenses.filter((expense) => isCurrentMonth(expense.date));
  const allCategories = mergeCategories([], [...expenses.map((expense) => expense.category), ...Object.keys(budget.categoryLimits)]);
  const alerts: Array<{ title: string; detail: string; tone: "positive" | "warning" | "critical" | "neutral" }> = [];

  for (const category of allCategories) {
    const spent = current.filter((expense) => expense.category === category).reduce((sum, expense) => sum + expense.amount, 0);
    const limit = budget.categoryLimits[category] ?? 0;
    if (limit > 0 && spent / limit >= 0.9) {
      alerts.push({
        title: text(language, `${category} limit`, `حد ${categoryLabel(category)}`),
        detail: spent > limit
          ? text(language, `Exceeded by ${Math.round(spent - limit).toLocaleString("en-EG")} EGP`, `تجاوزت الحد بمقدار ${Math.round(spent - limit).toLocaleString("en-EG")} جنيه`)
          : text(language, `Reached ${Math.round((spent / limit) * 100)}% of limit`, `وصلت إلى ${Math.round((spent / limit) * 100)}% من الحد`),
        tone: spent > limit ? "critical" : "warning",
      });
    }
  }

  const usd = economy?.currencyRates.find((rate) => rate.code === "USD");
  if (usd && Math.abs(usd.change) >= 0.75) {
    alerts.push({ title: text(language, "USD movement", "حركة الدولار"), detail: text(language, `USD/EGP moved ${usd.change.toFixed(2)}%. Review imported or USD-linked spending.`, `تحرك الدولار/الجنيه بنسبة ${usd.change.toFixed(2)}%. راجع المصروفات المرتبطة بالدولار.`), tone: "warning" });
  }

  const gold = economy?.goldRates.find((rate) => rate.label === "21K");
  if (gold) {
    alerts.push({ title: text(language, "Gold reference", "مرجع الذهب"), detail: text(language, `21K global reference is around ${Math.round(gold.value).toLocaleString("en-EG")} EGP/g before local premiums.`, `مرجع ذهب 21 عالميًا حوالي ${Math.round(gold.value).toLocaleString("en-EG")} جنيه/جرام قبل المصنعية.`), tone: "neutral" });
  }

  if (alerts.length === 0) {
    alerts.push({ title: text(language, "No urgent alerts", "لا توجد تنبيهات عاجلة"), detail: text(language, "Your limits and market signals look calm right now.", "الحدود وإشارات السوق تبدو مستقرة حاليا."), tone: "positive" });
  }

  return alerts.slice(0, 4);
}

export function recommendedLimits(salary: number): Record<Category, number> {
  const weights: Record<Category, number> = {
    Food: 0.16,
    Transport: 0.07,
    Bills: 0.09,
    Rent: 0.28,
    Health: 0.05,
    Education: 0.06,
    Entertainment: 0.05,
    Shopping: 0.07,
    Investments: 0.08,
    Subscriptions: 0.03,
    Other: 0.06,
  };
  return Object.fromEntries(categories.map((category) => [category, Math.round(salary * weights[category])])) as Record<Category, number>;
}

export function cashFlowDays(expenses: Expense[]) {
  const current = expenses.filter((expense) => isCurrentMonth(expense.date));
  const days = new Map<number, number>();
  for (const expense of current) {
    const day = new Date(expense.date).getDate();
    days.set(day, (days.get(day) ?? 0) + expense.amount);
  }
  return Array.from({ length: 31 }, (_, index) => ({ day: index + 1, total: days.get(index + 1) ?? 0 }));
}

export function simulateReduction(expenses: Expense[], category: Category, percent: number) {
  const current = expenses.filter((expense) => isCurrentMonth(expense.date) && expense.category === category);
  const spent = current.reduce((sum, expense) => sum + expense.amount, 0);
  return Math.round(spent * (percent / 100));
}

export function dailyBrief(expenses: Expense[], budget: BudgetSettings, language: Language = "en") {
  const current = expenses.filter((expense) => isCurrentMonth(expense.date));
  const today = new Date().getDate();
  const spent = current.reduce((sum, expense) => sum + expense.amount, 0);
  const dailyAverage = spent / Math.max(1, today);
  const remainingAfterGoal = budget.monthlySalary - spent - budget.savingsGoal;

  return {
    spent,
    dailyAverage: Math.round(dailyAverage),
    remainingAfterGoal,
    message: remainingAfterGoal >= 0
      ? text(language, `You have ${Math.round(remainingAfterGoal).toLocaleString("en-EG")} EGP after your savings goal.`, `لديك ${Math.round(remainingAfterGoal).toLocaleString("en-EG")} جنيه بعد هدف الادخار.`)
      : text(language, `You are ${Math.round(Math.abs(remainingAfterGoal)).toLocaleString("en-EG")} EGP over your comfort zone.`, `أنت متجاوز منطقة الراحة بمقدار ${Math.round(Math.abs(remainingAfterGoal)).toLocaleString("en-EG")} جنيه.`),
  };
}

export function noOverspendStreak(expenses: Expense[], budget: BudgetSettings) {
  const current = expenses.filter((expense) => isCurrentMonth(expense.date));
  const daysInMonth = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).getDate();
  const dailyLimit = Math.max(0, (budget.monthlySalary - budget.savingsGoal) / daysInMonth);
  const dailyTotals = new Map<number, number>();

  for (const expense of current) {
    const day = new Date(expense.date).getDate();
    dailyTotals.set(day, (dailyTotals.get(day) ?? 0) + expense.amount);
  }

  let streak = 0;
  for (let day = new Date().getDate(); day >= 1; day -= 1) {
    if (dailyLimit > 0 && (dailyTotals.get(day) ?? 0) > dailyLimit) break;
    streak += 1;
  }
  return streak;
}

export function goalContributionSuggestion(remainingAfterGoal: number) {
  if (remainingAfterGoal <= 0) return 0;
  return Math.round(remainingAfterGoal * 0.25);
}

function text(language: Language, en: string, ar: string) {
  return language === "ar" ? ar : en;
}

function categoryLabel(category: string) {
  const ar: Record<string, string> = {
    Food: "الطعام",
    Transport: "المواصلات",
    Bills: "الفواتير",
    Rent: "الإيجار",
    Health: "الصحة",
    Education: "التعليم",
    Entertainment: "الترفيه",
    Shopping: "التسوق",
    Investments: "الاستثمارات",
    Subscriptions: "الاشتراكات",
    Other: "أخرى",
  };
  return ar[category] ?? category;
}
