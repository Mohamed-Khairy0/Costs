import { categories, mergeCategories } from "@/data/categories";
import { budgetProfileLabel, buildModelBudgetDraft } from "@/services/budgetProfileModel";
import { effectiveCategoryLimit } from "@/services/financePlanning";
import type { BudgetSettings, Category, Expense, Language } from "@/types/finance";
import { isCurrentMonth } from "@/utils/date";
import { egp } from "@/utils/money";

export type AssistantIntent = "budget" | "threeMonthPlan" | "spendingAnalysis" | "purchaseCheck" | "general";

export type AssistantContext = {
  expenses: Expense[];
  budget: BudgetSettings;
  customCategories?: Category[];
  language: Language;
};

export type AssistantReply = {
  title: string;
  body: string;
  actions: string[];
  modelProfile?: string;
  modelConfidence?: number;
  budgetDraft?: {
    savingsGoal: number;
    categoryLimits: Partial<Record<Category, number>>;
  };
};

const flexibleCategories: Category[] = ["Food", "Transport", "Entertainment", "Shopping", "Subscriptions", "Other"];
const fixedCategories: Category[] = ["Rent", "Bills", "Health", "Education"];

export function buildAssistantReply(message: string, context: AssistantContext, forcedIntent?: AssistantIntent): AssistantReply {
  const intent = forcedIntent ?? detectIntent(message);
  if (intent === "budget") return buildBudgetReply(context);
  if (intent === "threeMonthPlan") return buildThreeMonthPlanReply(context);
  if (intent === "spendingAnalysis") return buildSpendingAnalysisReply(context);
  if (intent === "purchaseCheck") return buildPurchaseReply(message, context);
  return buildGeneralReply(context);
}

function buildBudgetReply(context: AssistantContext): AssistantReply {
  const { budget, expenses, customCategories, language } = context;
  const current = currentExpenses(expenses);
  const salary = Math.max(0, budget.monthlySalary);
  const spent = sum(current);
  const observed = categoryTotals(current);
  const allCategories = mergeCategories(customCategories, expenses.map((expense) => expense.category));
  const modelDraft = buildModelBudgetDraft(expenses, budget, allCategories);
  const profileLabel = budgetProfileLabel(modelDraft.profileKey);
  const goal = modelDraft.savingsGoal || (salary > 0 ? clamp(Math.round(salary * targetSavingsRatio(spent, salary)), 0, Math.round(salary * 0.45)) : budget.savingsGoal);
  const spendingRoom = Math.max(0, salary - goal);
  const draftLimits: Partial<Record<Category, number>> = {};
  const observedTotal = Math.max(1, Array.from(observed.values()).reduce((total, value) => total + value, 0));

  for (const category of allCategories) {
    const existing = effectiveCategoryLimit(budget, category);
    const modelLimit = modelDraft.categoryLimits[category] ?? 0;
    const observedShare = (observed.get(category) ?? 0) / observedTotal;
    const fallbackShare = defaultShare(category);
    const blendedShare = observed.has(category) ? observedShare * 0.65 + fallbackShare * 0.35 : fallbackShare;
    const ruleLimit = Math.round(spendingRoom * blendedShare);
    draftLimits[category] = Math.round(modelLimit * 0.7 + ruleLimit * 0.3);
    if (existing > 0 && fixedCategories.includes(category)) {
      draftLimits[category] = Math.max(draftLimits[category] ?? 0, existing);
    }
  }

  normalizeLimits(draftLimits, spendingRoom, goal);
  const top = topCategory(current);
  return {
    title: text(language, "Custom budget draft", "مسودة ميزانية مخصصة"),
    body: text(
      language,
      `I matched you to the trained ${profileLabel.en} with ${Math.round(modelDraft.confidence * 100)}% confidence, then blended it with your current spending. Planned saving is ${egp(goal)}. ${top ? `The category needing the most attention is ${top.category} at ${egp(top.amount)} this month.` : "Add more expenses to make the model sharper."}`,
      `طابقت بياناتك مع ${profileLabel.ar} من النموذج المدرب بثقة ${Math.round(modelDraft.confidence * 100)}%، ثم دمجته مع صرفك الحالي. هدف الادخار المقترح ${egp(goal)}. ${top ? `أكثر تصنيف محتاج متابعة هو ${labelArabic(top.category)} بإجمالي ${egp(top.amount)} هذا الشهر.` : "كلما أضفت مصروفات أكثر، الاقتراحات هتبقى أدق."}`,
    ),
    actions: [
      text(language, "Review the draft limits before applying them.", "راجع حدود التصنيفات قبل تطبيقها."),
      text(language, "Use it for one month, then ask me to rebalance it.", "استخدمها شهر واحد، وبعدها اطلب مني إعادة التوازن."),
    ],
    modelProfile: modelDraft.profileKey,
    modelConfidence: modelDraft.confidence,
    budgetDraft: { savingsGoal: goal, categoryLimits: draftLimits },
  };
}

function buildThreeMonthPlanReply(context: AssistantContext): AssistantReply {
  const { budget, expenses, language } = context;
  const current = currentExpenses(expenses);
  const spent = sum(current);
  const remainingAfterGoal = budget.monthlySalary - budget.savingsGoal - spent;
  const monthlyProtection = Math.max(0, Math.round(remainingAfterGoal * 0.35));
  return {
    title: text(language, "Three-month plan", "خطة 3 شهور"),
    body: text(
      language,
      `Month 1: stabilize spending and protect ${egp(monthlyProtection)} from remaining cash. Month 2: cut the two highest flexible categories by 10%. Month 3: move any surplus directly to savings or goals.`,
      `الشهر الأول: ثبّت الصرف واحمِ ${egp(monthlyProtection)} من المتبقي. الشهر الثاني: قلل أعلى تصنيفين مرنين بنسبة 10%. الشهر الثالث: أي فائض يتحول مباشرة للادخار أو الأهداف.`,
    ),
    actions: [
      text(language, "Track every large expense the same day.", "سجل كل مصروف كبير في نفس اليوم."),
      text(language, "Keep subscriptions and shopping under review weekly.", "راجع الاشتراكات والتسوق أسبوعيا."),
      text(language, "Do not raise the savings goal until the plan is stable for two weeks.", "لا ترفع هدف الادخار إلا بعد ثبات الخطة أسبوعين."),
    ],
  };
}

function buildSpendingAnalysisReply(context: AssistantContext): AssistantReply {
  const { expenses, budget, language } = context;
  const current = currentExpenses(expenses);
  const spent = sum(current);
  const top = topCategory(current);
  const savingsRate = budget.monthlySalary > 0 ? Math.round((budget.savingsGoal / budget.monthlySalary) * 100) : 0;
  const pressure = budget.monthlySalary - budget.savingsGoal - spent;
  return {
    title: text(language, "Spending analysis", "تحليل المصروفات"),
    body: text(
      language,
      `You spent ${egp(spent)} this month. Planned savings rate is ${savingsRate}%. ${top ? `Top category: ${top.category} (${egp(top.amount)}).` : "No clear top category yet."} ${pressure < 0 ? "Your plan is under pressure." : `You still have ${egp(pressure)} after the savings goal.`}`,
      `صرفت ${egp(spent)} هذا الشهر. معدل الادخار المخطط ${savingsRate}%. ${top ? `أعلى تصنيف: ${labelArabic(top.category)} (${egp(top.amount)}).` : "لا يوجد تصنيف أعلى واضح بعد."} ${pressure < 0 ? "الخطة تحت ضغط حاليا." : `المتبقي بعد هدف الادخار ${egp(pressure)}.`}`,
    ),
    actions: recommendations(current, budget, language),
  };
}

function buildPurchaseReply(message: string, context: AssistantContext): AssistantReply {
  const amount = extractAmount(message);
  const { expenses, budget, language } = context;
  const spent = sum(currentExpenses(expenses));
  const remaining = budget.monthlySalary - budget.savingsGoal - spent - amount;
  const approved = amount > 0 && remaining >= 0;
  return {
    title: text(language, "Purchase check", "فحص الشراء"),
    body: amount > 0
      ? text(
        language,
        approved ? `The purchase can fit if you keep the rest of the month calm. Remaining after it: ${egp(remaining)}.` : `This purchase will break the current plan by ${egp(Math.abs(remaining))}. Delay it or lower the amount.`,
        approved ? `الشراء ممكن يدخل في الخطة لو باقي الشهر كان هادي. المتبقي بعده: ${egp(remaining)}.` : `الشراء هيكسر الخطة بمقدار ${egp(Math.abs(remaining))}. أجله أو قلل المبلغ.`,
      )
      : text(language, "Tell me the purchase amount and I will check it against your plan.", "اكتب مبلغ الشراء وأنا أفحصه مقابل خطتك."),
    actions: [
      text(language, "Check if the purchase belongs to a flexible category.", "تأكد إن الشراء من تصنيف مرن."),
      text(language, "If it is not urgent, wait 24 hours.", "لو مش ضروري، استنى 24 ساعة."),
    ],
  };
}

function buildGeneralReply(context: AssistantContext): AssistantReply {
  const { language } = context;
  return {
    title: text(language, "I am ready", "أنا جاهز"),
    body: text(
      language,
      "Ask me to build a budget, analyze spending, check a purchase, or create a three-month plan. I use your local app data only.",
      "اطلب مني أجهز ميزانية، أحلل المصروفات، أفحص شراء، أو أعمل خطة 3 شهور. أنا أستخدم بيانات التطبيق المحلية فقط.",
    ),
    actions: [
      text(language, "Try: build a custom budget.", "جرب: اعمل ميزانية مخصصة."),
      text(language, "Try: analyze this month.", "جرب: حلل الشهر الحالي."),
    ],
  };
}

function detectIntent(message: string): AssistantIntent {
  const normalized = message.toLowerCase();
  if (includesAny(normalized, ["budget", "ميزانية", "موازنة", "خطة صرف"])) return "budget";
  if (includesAny(normalized, ["3", "three", "ثلاث", "شهور"])) return "threeMonthPlan";
  if (includesAny(normalized, ["analy", "حلل", "تحليل", "صرفي", "مصروفاتي"])) return "spendingAnalysis";
  if (includesAny(normalized, ["buy", "purchase", "اشتري", "شراء", "ينفع"])) return "purchaseCheck";
  return "general";
}

function targetSavingsRatio(spent: number, salary: number) {
  const currentSpendRatio = spent / Math.max(1, salary);
  if (currentSpendRatio > 0.8) return 0.08;
  if (currentSpendRatio > 0.65) return 0.12;
  if (currentSpendRatio > 0.45) return 0.18;
  return 0.25;
}

function defaultShare(category: Category) {
  const shares: Partial<Record<Category, number>> = {
    Rent: 0.28,
    Food: 0.18,
    Transport: 0.09,
    Bills: 0.09,
    Health: 0.06,
    Education: 0.05,
    Entertainment: 0.05,
    Shopping: 0.07,
    Subscriptions: 0.03,
    Investments: 0.04,
    Other: 0.06,
  };
  return shares[category] ?? 0.04;
}

function normalizeLimits(limits: Partial<Record<Category, number>>, room: number, goal: number) {
  const total = Object.entries(limits).reduce((amount, [, value]) => amount + (typeof value === "number" ? value : 0), 0);
  if (total <= 0 || total <= room) return;
  const scale = room / total;
  for (const category of Object.keys(limits) as Category[]) {
    if (category === "Rent" && goal > 0) continue;
    limits[category] = Math.max(0, Math.round((limits[category] ?? 0) * scale));
  }
}

function recommendations(expenses: Expense[], budget: BudgetSettings, language: Language) {
  const totals = categoryTotals(expenses);
  return flexibleCategories
    .map((category) => ({ category, amount: totals.get(category) ?? 0, limit: effectiveCategoryLimit(budget, category) }))
    .filter((item) => item.amount > 0)
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 3)
    .map((item) => text(
      language,
      `${item.category}: try a 10% cut next week. Potential saving: ${egp(Math.round(item.amount * 0.1))}.`,
      `${labelArabic(item.category)}: جرّب تقليل 10% الأسبوع القادم. التوفير المحتمل ${egp(Math.round(item.amount * 0.1))}.`,
    ));
}

function currentExpenses(expenses: Expense[]) {
  return expenses.filter((expense) => isCurrentMonth(expense.date));
}

function categoryTotals(expenses: Expense[]) {
  const totals = new Map<Category, number>();
  for (const expense of expenses) {
    totals.set(expense.category, (totals.get(expense.category) ?? 0) + expense.amount);
  }
  return totals;
}

function topCategory(expenses: Expense[]) {
  return Array.from(categoryTotals(expenses).entries())
    .map(([category, amount]) => ({ category, amount }))
    .sort((a, b) => b.amount - a.amount)[0];
}

function sum(expenses: Expense[]) {
  return expenses.reduce((total, expense) => total + expense.amount, 0);
}

function extractAmount(message: string) {
  const match = message.replace(/,/g, "").match(/\d+(\.\d+)?/);
  return match ? Number(match[0]) : 0;
}

function includesAny(value: string, needles: string[]) {
  return needles.some((needle) => value.includes(needle));
}

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

function text(language: Language, en: string, ar: string) {
  return language === "ar" ? ar : en;
}

function labelArabic(category: Category) {
  const labels: Partial<Record<Category, string>> = {
    Food: "الطعام",
    Transport: "المواصلات",
    Bills: "الفواتير",
    Rent: "الإيجار",
    Health: "الصحة",
    Education: "التعليم",
    Entertainment: "الترفيه",
    Shopping: "التسوق",
    Investments: "الاستثمار",
    Subscriptions: "الاشتراكات",
    Other: "أخرى",
  };
  return labels[category] ?? category;
}
