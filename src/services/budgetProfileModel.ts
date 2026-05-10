import model from "@/data/budget_profiles_model.json";
import type { BudgetSettings, Category, Expense } from "@/types/finance";
import { isCurrentMonth } from "@/utils/date";

type BudgetProfile = {
  sampleSize: number;
  recommendedSavingsRate: number;
  planSuccessRate: number;
  spentShareByCategory: Record<string, number>;
  limitShareOfIncome: Record<string, number>;
};

type ProfileMatch = {
  key: string;
  profile: BudgetProfile;
  confidence: number;
};

const profileIncomeAnchors: Record<string, number> = {
  student: 6000,
  single_low_income: 9000,
  single_middle_income: 21000,
  family_renting: 30500,
  family_owned_home: 39000,
  high_saver: 60000,
};

export function matchBudgetProfile(expenses: Expense[], budget: BudgetSettings): ProfileMatch {
  const profiles = model.profiles as Record<string, BudgetProfile>;
  const current = expenses.filter((expense) => isCurrentMonth(expense.date));
  const salary = Math.max(1, budget.monthlySalary);
  const rentShare = categorySpent(current, "Rent") / salary;
  const investmentShare = categorySpent(current, "Investments") / salary;
  const educationShare = categorySpent(current, "Education") / salary;
  const savingsRate = budget.savingsGoal / salary;

  const scored = Object.entries(profiles)
    .map(([key, profile]) => {
      const incomeDistance = Math.abs(Math.log(salary / profileIncomeAnchors[key]));
      const savingsDistance = Math.abs(savingsRate - profile.recommendedSavingsRate) * 2.6;
      const rentDistance = Math.abs(rentShare - (profile.limitShareOfIncome.Rent ?? 0));
      const investmentDistance = Math.abs(investmentShare - (profile.limitShareOfIncome.Investments ?? 0));
      const educationDistance = Math.abs(educationShare - (profile.limitShareOfIncome.Education ?? 0));
      const score = incomeDistance + savingsDistance + rentDistance + investmentDistance + educationDistance;
      return { key, profile, score };
    })
    .sort((a, b) => a.score - b.score);

  const best = scored[0];
  return {
    key: best.key,
    profile: best.profile,
    confidence: Math.max(0.45, Math.min(0.92, 1 - best.score / 4)),
  };
}

export function buildModelBudgetDraft(expenses: Expense[], budget: BudgetSettings, allCategories: Category[]) {
  const match = matchBudgetProfile(expenses, budget);
  const salary = Math.max(0, budget.monthlySalary);
  const savingsGoal = Math.round(salary * match.profile.recommendedSavingsRate);
  const categoryLimits: Partial<Record<Category, number>> = {};

  for (const category of allCategories) {
    const share = match.profile.limitShareOfIncome[category] ?? fallbackShare(category);
    categoryLimits[category] = Math.round(salary * share);
  }

  return {
    profileKey: match.key,
    confidence: match.confidence,
    savingsGoal,
    categoryLimits,
  };
}

export function budgetProfileLabel(key: string) {
  const labels: Record<string, { en: string; ar: string }> = {
    student: { en: "student profile", ar: "نمط طالب" },
    single_low_income: { en: "single low-income profile", ar: "نمط أعزب بدخل محدود" },
    single_middle_income: { en: "single middle-income profile", ar: "نمط أعزب بدخل متوسط" },
    family_renting: { en: "renting family profile", ar: "نمط أسرة بإيجار" },
    family_owned_home: { en: "owned-home family profile", ar: "نمط أسرة بدون إيجار" },
    high_saver: { en: "high saver profile", ar: "نمط مدخر قوي" },
  };
  return labels[key] ?? { en: key, ar: key };
}

function categorySpent(expenses: Expense[], category: Category) {
  return expenses.filter((expense) => expense.category === category).reduce((total, expense) => total + expense.amount, 0);
}

function fallbackShare(category: Category) {
  const profile = (model.profiles as Record<string, BudgetProfile>).single_middle_income;
  return profile.limitShareOfIncome[category] ?? 0.04;
}
