import Dexie, { type Table } from "dexie";
import type { AppNotification, BudgetSettings, EconomicSnapshot, Expense, PersonalGoal, UserSettings } from "@/types/finance";
import { defaultBudget } from "@/data/seed";

class MoneyPilotDatabase extends Dexie {
  expenses!: Table<Expense, string>;
  budgets!: Table<BudgetSettings, string>;
  settings!: Table<UserSettings, string>;
  marketCache!: Table<EconomicSnapshot & { id: "latest" }, string>;
  goals!: Table<PersonalGoal, string>;
  notifications!: Table<AppNotification, string>;

  constructor() {
    super("MoneyPilotAI");
    this.version(1).stores({
      expenses: "id, date, category, paymentMethod, recurring",
      budgets: "id",
      settings: "id",
    });
    this.version(2).stores({
      expenses: "id, date, category, paymentMethod, recurring",
      budgets: "id",
      settings: "id",
      marketCache: "id, fetchedAt, source",
    });
    this.version(3).stores({
      expenses: "id, date, category, paymentMethod, recurring",
      budgets: "id",
      settings: "id",
      marketCache: "id, fetchedAt, source",
      goals: "id, targetDate, createdAt",
    });
    this.version(4).stores({
      expenses: "id, date, category, paymentMethod, recurring",
      budgets: "id",
      settings: "id",
      marketCache: "id, fetchedAt, source",
      goals: "id, targetDate, createdAt",
      notifications: "id, createdAt, readAt, kind, source",
    });
  }
}

export const db = new MoneyPilotDatabase();

export async function ensureSeedData() {
  const [budget, settings] = await Promise.all([
    db.budgets.get("default"),
    db.settings.get("default"),
  ]);

  await removeLegacyDemoData();

  if (!budget || isLegacyDemoBudget(budget)) {
    await db.budgets.put(defaultBudget);
  }
  if (!settings) {
    await db.settings.put({
      id: "default",
      displayName: "",
      language: "en",
      theme: "dark",
      pinEnabled: false,
      biometricEnabled: false,
      customCategories: [],
      onboarded: false,
      tourCompleted: false,
      screenReaderMode: false,
      alertsEnabled: true,
    });
  }
}

async function removeLegacyDemoData() {
  const demoIds = Array.from({ length: 13 }, (_, index) => `exp_${index + 1}`);
  await db.expenses.bulkDelete(demoIds);
}

function isLegacyDemoBudget(budget: BudgetSettings) {
  return budget.monthlySalary === 32000 && budget.savingsGoal === 7000 && budget.categoryLimits.Rent === 8500;
}
