import { mergeCategories } from "@/data/categories";
import type { AiInsight, BudgetSettings, EconomicSnapshot, Expense, Language } from "@/types/finance";
import { getMonthKey } from "@/utils/date";

export function generateAiInsights(
  expenses: Expense[],
  budget: BudgetSettings,
  economy: EconomicSnapshot | null,
  language: Language = "en",
): AiInsight[] {
  const currentMonth = getMonthKey(new Date().toISOString());
  const previousMonth = getMonthKey(new Date(new Date().setMonth(new Date().getMonth() - 1)).toISOString());
  const current = expenses.filter((expense) => getMonthKey(expense.date) === currentMonth);
  const previous = expenses.filter((expense) => getMonthKey(expense.date) === previousMonth);
  const total = sum(current);
  const previousTotal = sum(previous);
  const insights: AiInsight[] = [];

  if (current.length === 0) {
    insights.push({
      id: "getting-started",
      tone: "neutral",
      title: text(language, "Start tracking", "ابدأ تسجيل المصروفات"),
      detail: text(
        language,
        "Add your first expenses to unlock category analysis, savings signals, and monthly forecasts.",
        "أضف أول مصروفاتك لتفعيل تحليل التصنيفات وإشارات الادخار والتوقعات الشهرية.",
      ),
    });
    return insights;
  }

  const allCategories = mergeCategories([], [...expenses.map((expense) => expense.category), ...Object.keys(budget.categoryLimits)]);
  const categoryStats = allCategories
    .map((category) => ({
      category,
      spent: current.filter((expense) => expense.category === category).reduce((value, expense) => value + expense.amount, 0),
      limit: budget.categoryLimits[category] ?? 0,
    }))
    .sort((a, b) => b.spent - a.spent);
  const topCategory = categoryStats[0];

  if (topCategory && topCategory.spent > 0) {
    insights.push({
      id: "top-category",
      tone: "neutral",
      title: text(language, "Top spending category", "أعلى تصنيف في المصروفات"),
      detail: text(
        language,
        `${topCategory.category} is your largest category this month at ${format(topCategory.spent)}.`,
        `${categoryLabel(topCategory.category, language)} هو أكبر تصنيف هذا الشهر بإجمالي ${format(topCategory.spent)}.`,
      ),
      impactEgp: topCategory.spent,
    });
  }

  if (topCategory && topCategory.limit > 0 && topCategory.spent > topCategory.limit) {
    insights.push({
      id: "category-limit",
      tone: "warning",
      title: text(language, `${topCategory.category} is above plan`, `${categoryLabel(topCategory.category, language)} أعلى من الخطة`),
      detail: text(
        language,
        `${topCategory.category} spending is ${format(topCategory.spent - topCategory.limit)} over its monthly limit.`,
        `مصروفات ${categoryLabel(topCategory.category, language)} تجاوزت الحد الشهري بمقدار ${format(topCategory.spent - topCategory.limit)}.`,
      ),
      impactEgp: topCategory.spent - topCategory.limit,
    });
  }

  if (previousTotal > 0) {
    const change = ((total - previousTotal) / previousTotal) * 100;
    insights.push({
      id: "monthly-change",
      tone: change > 10 ? "warning" : "positive",
      title: text(language, change >= 0 ? "Spending is trending up" : "Spending improved", change >= 0 ? "المصروفات في ارتفاع" : "المصروفات تحسنت"),
      detail: text(
        language,
        `This month is ${Math.abs(change).toFixed(0)}% ${change >= 0 ? "higher" : "lower"} than last month so far.`,
        `مصروفات هذا الشهر ${change >= 0 ? "أعلى" : "أقل"} من الشهر السابق بنسبة ${Math.abs(change).toFixed(0)}% حتى الآن.`,
      ),
    });
  }

  const dailyAverage = total / Math.max(1, new Date().getDate());
  insights.push({
    id: "daily-average",
    tone: "neutral",
    title: text(language, "Daily spending pace", "معدل الصرف اليومي"),
    detail: text(
      language,
      `Your current daily average is ${format(dailyAverage)}. At this pace, the month may close near ${format(dailyAverage * daysInMonth())}.`,
      `متوسطك اليومي الحالي ${format(dailyAverage)}. بهذا المعدل قد ينتهي الشهر قرب ${format(dailyAverage * daysInMonth())}.`,
    ),
  });

  const entertainment = current.filter((expense) => expense.category === "Entertainment").reduce((value, expense) => value + expense.amount, 0);
  if (entertainment > 0) {
    insights.push({
      id: "entertainment-saving",
      tone: "positive",
      title: text(language, "Simple saving opportunity", "فرصة توفير بسيطة"),
      detail: text(
        language,
        `Reducing entertainment by 20% could save about ${format(entertainment * 0.2)} monthly.`,
        `تقليل الترفيه بنسبة 20% قد يوفر حوالي ${format(entertainment * 0.2)} شهريا.`,
      ),
      impactEgp: entertainment * 0.2,
    });
  }

  if (budget.monthlySalary > 0) {
    const remainingAfterGoal = budget.monthlySalary - total - budget.savingsGoal;
    insights.push({
      id: "budget-room",
      tone: remainingAfterGoal >= 0 ? "positive" : "critical",
      title: text(language, remainingAfterGoal >= 0 ? "Budget room available" : "Budget pressure", remainingAfterGoal >= 0 ? "يوجد مساحة في الميزانية" : "ضغط على الميزانية"),
      detail: text(
        language,
        remainingAfterGoal >= 0
          ? `You still have ${format(remainingAfterGoal)} after your savings goal.`
          : `You are ${format(Math.abs(remainingAfterGoal))} beyond salary after the savings goal.`,
        remainingAfterGoal >= 0
          ? `ما زال لديك ${format(remainingAfterGoal)} بعد هدف الادخار.`
          : `أنت متجاوز الراتب بعد هدف الادخار بمقدار ${format(Math.abs(remainingAfterGoal))}.`,
      ),
    });
  }

  if (economy?.currencyRates.length) {
    const usd = economy.currencyRates.find((rate) => rate.code === "USD");
    if (usd) {
      insights.push({
        id: "usd-watch",
        tone: Math.abs(usd.change) > 1 ? "warning" : "neutral",
        title: text(language, "USD/EGP watch", "متابعة الدولار"),
        detail: text(
          language,
          `USD/EGP is ${usd.value.toFixed(2)} with a ${usd.change >= 0 ? "positive" : "negative"} move of ${Math.abs(usd.change).toFixed(2)}%.`,
          `سعر الدولار ${usd.value.toFixed(2)} جنيه مع حركة ${usd.change >= 0 ? "صاعدة" : "هابطة"} بنسبة ${Math.abs(usd.change).toFixed(2)}%.`,
        ),
      });
    }
  }

  if (economy?.goldRates.length) {
    const gold21 = economy.goldRates.find((rate) => rate.label === "21K");
    if (gold21) {
      insights.push({
        id: "gold-watch",
        tone: "neutral",
        title: text(language, "Gold 21K reference", "مرجع ذهب 21"),
        detail: text(
          language,
          `Estimated global 21K reference is ${format(gold21.value)} per gram before local premiums.`,
          `السعر العالمي التقريبي لذهب 21 هو ${format(gold21.value)} للجرام قبل المصنعية وفروق السوق المحلي.`,
        ),
      });
    }
  }

  const savingsRate = budget.monthlySalary > 0 ? ((budget.monthlySalary - total) / budget.monthlySalary) * 100 : 0;
  insights.push({
    id: "savings-rate",
    tone: savingsRate >= 20 ? "positive" : "critical",
    title: text(language, savingsRate >= 20 ? "Healthy savings rate" : "Savings rate needs attention", savingsRate >= 20 ? "معدل ادخار صحي" : "معدل الادخار يحتاج انتباه"),
    detail: text(
      language,
      `Your current projected savings rate is ${Math.max(savingsRate, 0).toFixed(0)}%. Target at least ${budget.monthlySalary > 0 ? ((budget.savingsGoal / budget.monthlySalary) * 100).toFixed(0) : 0}%.`,
      `معدل الادخار المتوقع حاليا ${Math.max(savingsRate, 0).toFixed(0)}%. الهدف ${budget.monthlySalary > 0 ? ((budget.savingsGoal / budget.monthlySalary) * 100).toFixed(0) : 0}% على الأقل.`,
    ),
  });

  return insights.slice(0, 8);
}

function sum(expenses: Expense[]) {
  return expenses.reduce((total, expense) => total + expense.amount, 0);
}

function format(amount: number) {
  return `${Math.round(amount).toLocaleString("en-EG")} EGP`;
}

function daysInMonth() {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
}

function text(language: Language, en: string, ar: string) {
  return language === "ar" ? ar : en;
}

function categoryLabel(category: string, language: Language) {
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
  return language === "ar" ? ar[category] ?? category : category;
}
