import type { BudgetSettings, EconomicSnapshot, Expense, Language, PersonalGoal } from "@/types/finance";
import { egp } from "@/utils/money";

type ReportInput = {
  expenses: Expense[];
  budget: BudgetSettings;
  goals: PersonalGoal[];
  economy: EconomicSnapshot | null;
  language: Language;
};

export function openPrintableReport({ expenses, budget, goals, economy, language }: ReportInput) {
  const monthExpenses = expenses.filter((expense) => {
    const date = new Date(expense.date);
    const now = new Date();
    return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear();
  });
  const total = monthExpenses.reduce((sum, expense) => sum + expense.amount, 0);
  const remaining = budget.monthlySalary - budget.savingsGoal - total;
  const byCategory = Object.entries(
    monthExpenses.reduce<Record<string, number>>((totals, expense) => {
      totals[expense.category] = (totals[expense.category] ?? 0) + expense.amount;
      return totals;
    }, {}),
  ).sort((a, b) => b[1] - a[1]);
  const overspent = byCategory
    .map(([category, spent]) => ({ category, spent, limit: budget.categoryLimits[category] ?? 0 }))
    .filter((item) => item.limit > 0 && item.spent > item.limit)
    .sort((a, b) => (b.spent - b.limit) - (a.spent - a.limit));
  const savingsRate = budget.monthlySalary > 0 ? Math.max(0, ((budget.monthlySalary - total) / budget.monthlySalary) * 100) : 0;
  const dir = language === "ar" ? "rtl" : "ltr";
  const title = language === "ar" ? "تقرير MoneyPilot AI" : "MoneyPilot AI Report";
  const locale = language === "ar" ? "ar-EG" : "en-EG";
  const labels = language === "ar" ? arabicLabels : englishLabels;

  const html = `<!doctype html>
<html lang="${language}" dir="${dir}">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(title)}</title>
  <style>
    body { font-family: Arial, Tahoma, sans-serif; margin: 32px; color: #111827; line-height: 1.55; }
    h1 { margin: 0 0 8px; color: #047857; }
    h2 { margin-top: 28px; border-bottom: 2px solid #d1fae5; padding-bottom: 8px; }
    .muted { color: #64748b; font-size: 13px; }
    .grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-top: 20px; }
    .card { border: 1px solid #d1d5db; border-radius: 12px; padding: 12px; }
    .label { color: #64748b; font-size: 12px; }
    .value { font-size: 18px; font-weight: 700; margin-top: 6px; }
    table { width: 100%; border-collapse: collapse; margin-top: 12px; }
    th, td { border-bottom: 1px solid #e5e7eb; padding: 9px; text-align: start; vertical-align: top; }
    th { background: #ecfdf5; }
    .advice { border: 1px solid #bbf7d0; border-radius: 14px; background: #f0fdf4; padding: 14px; }
    @media print { body { margin: 18mm; } }
  </style>
</head>
<body>
  <h1>${escapeHtml(title)}</h1>
  <p class="muted">${new Date().toLocaleString(locale)}</p>
  <section class="grid">
    ${metric(labels.salary, egp(budget.monthlySalary))}
    ${metric(labels.savings, egp(budget.savingsGoal))}
    ${metric(labels.spent, egp(total))}
    ${metric(labels.remaining, egp(remaining))}
    ${metric(labels.savingsRate, `${savingsRate.toFixed(0)}%`)}
  </section>
  <h2>${escapeHtml(labels.summary)}</h2>
  <p class="advice">${escapeHtml(buildAdvice({ remaining, overspentCount: overspent.length, goalsCount: goals.length, language }))}</p>
  <h2>${escapeHtml(labels.topCategories)}</h2>
  ${byCategory.length ? categoryTable(byCategory, labels) : `<p>${escapeHtml(labels.noExpenses)}</p>`}
  <h2>${escapeHtml(labels.overspending)}</h2>
  ${overspent.length ? overspendTable(overspent, labels) : `<p>${escapeHtml(labels.noOverspend)}</p>`}
  <h2>${escapeHtml(labels.goals)}</h2>
  ${goals.length ? goalsTable(goals, labels) : `<p>${escapeHtml(labels.noGoals)}</p>`}
  <h2>${escapeHtml(labels.expenses)}</h2>
  ${monthExpenses.length ? expensesTable(monthExpenses, labels) : `<p>${escapeHtml(labels.noExpenses)}</p>`}
  <h2>${escapeHtml(labels.markets)}</h2>
  <p>${escapeHtml(economy?.source ?? "offline")}</p>
</body>
</html>`;

  if (window.AndroidPrint?.printHtml) {
    window.AndroidPrint.printHtml(title, html);
    return true;
  }

  const reportWindow = window.open("", "_blank");
  if (!reportWindow) return false;
  reportWindow.document.write(html);
  reportWindow.document.close();
  window.setTimeout(() => reportWindow.print(), 450);
  return true;
}

const englishLabels = {
  salary: "Monthly salary",
  savings: "Savings goal",
  spent: "Month expenses",
  remaining: "Remaining after savings",
  goals: "Personal goals",
  expenses: "Recent expenses",
  markets: "Market status",
  summary: "Summary and advice",
  savingsRate: "Savings rate",
  topCategories: "Top categories",
  overspending: "Overspending",
  limit: "Limit",
  overBy: "Over by",
  current: "Saved so far",
  target: "Target",
  category: "Category",
  amount: "Amount",
  date: "Date",
  note: "Note",
  noGoals: "No goals yet",
  noExpenses: "No expenses yet",
  noOverspend: "No category exceeded its limit",
};

const arabicLabels = {
  ...englishLabels,
  salary: "الراتب الشهري",
  savings: "هدف الادخار",
  spent: "مصروفات الشهر",
  remaining: "المتبقي بعد الادخار",
  goals: "الأهداف الشخصية",
  expenses: "آخر المصروفات",
  markets: "حالة السوق",
  current: "المدخر حاليا",
  target: "المستهدف",
  category: "التصنيف",
  amount: "المبلغ",
  date: "التاريخ",
  note: "ملاحظة",
  noGoals: "لا توجد أهداف بعد",
  noExpenses: "لا توجد مصروفات بعد",
};

function goalsTable(goals: PersonalGoal[], labels: typeof englishLabels) {
  return `<table><thead><tr><th>${escapeHtml(labels.goals)}</th><th>${escapeHtml(labels.current)}</th><th>${escapeHtml(labels.target)}</th><th>%</th></tr></thead><tbody>${goals.map((goal) => `<tr><td>${escapeHtml(goal.name)}</td><td>${egp(goal.currentAmount)}</td><td>${egp(goal.targetAmount)}</td><td>${Math.round((goal.currentAmount / Math.max(1, goal.targetAmount)) * 100)}%</td></tr>`).join("")}</tbody></table>`;
}

function expensesTable(expenses: Expense[], labels: typeof englishLabels) {
  return `<table><thead><tr><th>${escapeHtml(labels.date)}</th><th>${escapeHtml(labels.category)}</th><th>${escapeHtml(labels.amount)}</th><th>${escapeHtml(labels.note)}</th></tr></thead><tbody>${expenses.slice(0, 30).map((expense) => `<tr><td>${new Date(expense.date).toLocaleDateString("en-EG")}</td><td>${escapeHtml(expense.category)}</td><td>${egp(expense.amount)}</td><td>${escapeHtml(expense.note ?? "")}</td></tr>`).join("")}</tbody></table>`;
}

function categoryTable(items: Array<[string, number]>, labels: typeof englishLabels) {
  return `<table><thead><tr><th>${escapeHtml(labels.category)}</th><th>${escapeHtml(labels.amount)}</th></tr></thead><tbody>${items.slice(0, 8).map(([category, amount]) => `<tr><td>${escapeHtml(category)}</td><td>${egp(amount)}</td></tr>`).join("")}</tbody></table>`;
}

function overspendTable(items: Array<{ category: string; spent: number; limit: number }>, labels: typeof englishLabels) {
  return `<table><thead><tr><th>${escapeHtml(labels.category)}</th><th>${escapeHtml(labels.amount)}</th><th>${escapeHtml(labels.limit)}</th><th>${escapeHtml(labels.overBy)}</th></tr></thead><tbody>${items.map((item) => `<tr><td>${escapeHtml(item.category)}</td><td>${egp(item.spent)}</td><td>${egp(item.limit)}</td><td>${egp(item.spent - item.limit)}</td></tr>`).join("")}</tbody></table>`;
}

function buildAdvice({ remaining, overspentCount, goalsCount, language }: { remaining: number; overspentCount: number; goalsCount: number; language: Language }) {
  if (language === "ar") {
    if (remaining < 0) return "ميزانيتك تحت ضغط هذا الشهر. راجع أعلى تصنيفين في الإنفاق وقلل المصروفات غير الضرورية قبل إضافة التزامات جديدة.";
    if (overspentCount > 0) return "هناك بعض التصنيفات تجاوزت حدودها. ركز على ضبط هذه الحدود في الأسبوع القادم للحفاظ على هدف الادخار.";
    if (goalsCount === 0) return "أضف هدفا شخصيا حتى يربط التطبيق المتبقي من الميزانية بخطة واضحة.";
    return "الوضع مستقر. استمر في تسجيل المصروفات يوميا وحول جزءا آمنا من المتبقي إلى أهدافك.";
  }
  if (remaining < 0) return "Your budget is under pressure this month. Review the top two spending categories and reduce non-essential spending before adding new commitments.";
  if (overspentCount > 0) return "Some categories exceeded their limits. Focus on those limits next week to protect your savings goal.";
  if (goalsCount === 0) return "Add a personal goal so the app can connect your remaining budget to a clear plan.";
  return "You are in a stable position. Keep tracking daily spending and move a safe part of the remainder toward your goals.";
}

function metric(label: string, value: string) {
  return `<div class="card"><div class="label">${escapeHtml(label)}</div><div class="value">${escapeHtml(value)}</div></div>`;
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char] ?? char);
}

declare global {
  interface Window {
    AndroidPrint?: {
      printHtml: (title: string, html: string) => void;
    };
  }
}
