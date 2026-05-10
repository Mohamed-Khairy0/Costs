import { create } from "zustand";
import { db, ensureSeedData } from "@/services/db";
import { getEconomicSnapshot } from "@/services/economicDataService";
import { generateAiInsights } from "@/services/aiInsightEngine";
import { actionNotificationDraft, randomNotificationDraft } from "@/services/notificationEngine";
import { cancelDailyNativeReminders, scheduleDailyNativeReminders, scheduleNativeNotification } from "@/services/nativeNotifications";
import { playAppFeedback } from "@/services/interactionFeedback";
import type { AiInsight, AppNotification, BudgetSettings, Category, EconomicSnapshot, Expense, Language, PersonalGoal, ThemeMode, UserSettings } from "@/types/finance";
import { defaultBudget } from "@/data/seed";
import { getMonthKey } from "@/utils/date";

type AppState = {
  ready: boolean;
  expenses: Expense[];
  budget: BudgetSettings;
  goals: PersonalGoal[];
  settings: UserSettings;
  economy: EconomicSnapshot | null;
  insights: AiInsight[];
  notifications: AppNotification[];
  latestToast: AppNotification | null;
  initialize: () => Promise<void>;
  addExpense: (expense: Omit<Expense, "id" | "createdAt" | "updatedAt">) => Promise<void>;
  updateExpense: (id: string, expense: Partial<Omit<Expense, "id" | "createdAt">>) => Promise<void>;
  deleteExpense: (id: string) => Promise<void>;
  addGoal: (goal: Omit<PersonalGoal, "id" | "createdAt" | "updatedAt">) => Promise<void>;
  updateGoal: (id: string, goal: Partial<Omit<PersonalGoal, "id" | "createdAt">>) => Promise<void>;
  deleteGoal: (id: string) => Promise<void>;
  updateBudget: (budget: Partial<BudgetSettings>) => Promise<void>;
  setTheme: (theme: ThemeMode) => Promise<void>;
  setLanguage: (language: Language) => Promise<void>;
  updateSettings: (settings: Partial<UserSettings>) => Promise<void>;
  addCustomCategory: (category: Category) => Promise<void>;
  addNotification: (notification: Omit<AppNotification, "id" | "createdAt" | "readAt">) => Promise<void>;
  maybeAddPeriodicNotification: () => Promise<void>;
  markNotificationRead: (id: string) => Promise<void>;
  clearNotifications: () => Promise<void>;
  dismissToast: () => void;
  completeOnboarding: (budget: Partial<BudgetSettings>, settings?: Partial<UserSettings>) => Promise<void>;
  setPin: (pin: string) => Promise<void>;
  unlockWithPin: (pin: string) => Promise<boolean>;
  exportData: () => Promise<string>;
  importData: (payload: string) => Promise<void>;
  clearAllData: () => Promise<void>;
};

const defaultSettings: UserSettings = {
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
};

export const useAppStore = create<AppState>((set, get) => ({
  ready: false,
  expenses: [],
  budget: defaultBudget,
  goals: [],
  settings: defaultSettings,
  economy: null,
  insights: [],
  notifications: [],
  latestToast: null,

  initialize: async () => {
    await ensureSeedData();
    await generateRecurringExpenses();
    const [expenses, budget, settings, goals, economy, notifications] = await Promise.all([
      db.expenses.orderBy("date").reverse().toArray(),
      db.budgets.get("default"),
      db.settings.get("default"),
      db.goals.orderBy("createdAt").reverse().toArray(),
      getEconomicSnapshot(),
      db.notifications.orderBy("createdAt").reverse().limit(50).toArray(),
    ]);
    const sanitizedNotifications = notifications.map(sanitizeNotification);
    if (sanitizedNotifications.some((notification, index) => notification !== notifications[index])) {
      await db.notifications.bulkPut(sanitizedNotifications);
    }
    const resolvedBudget = budget ?? defaultBudget;
    const resolvedSettings = { ...defaultSettings, ...(settings ?? {}) };
    set({
      ready: true,
      expenses,
      budget: resolvedBudget,
      goals,
      settings: resolvedSettings,
      economy,
      insights: generateAiInsights(expenses, resolvedBudget, economy, resolvedSettings.language),
      notifications: sanitizedNotifications,
    });
    if (resolvedSettings.alertsEnabled) {
      await scheduleDailyNativeReminders(resolvedSettings.language);
    }
    await maybeAddStartupNotification(resolvedSettings.language, sanitizedNotifications, get().addNotification);
  },

  addExpense: async (expense) => {
    const now = new Date().toISOString();
    const record: Expense = { ...expense, id: crypto.randomUUID(), createdAt: now, updatedAt: now };
    await db.expenses.add(record);
    await refreshFinance(set, get);
    await maybeAddActionNotification("expense", get);
  },

  updateExpense: async (id, expense) => {
    await db.expenses.update(id, { ...expense, updatedAt: new Date().toISOString() });
    await refreshFinance(set, get);
  },

  deleteExpense: async (id) => {
    await db.expenses.delete(id);
    await refreshFinance(set, get);
  },

  addGoal: async (goal) => {
    const now = new Date().toISOString();
    await db.goals.add({ ...goal, id: crypto.randomUUID(), createdAt: now, updatedAt: now });
    set({ goals: await db.goals.orderBy("createdAt").reverse().toArray() });
    await maybeAddActionNotification("goal", get);
  },

  updateGoal: async (id, goal) => {
    await db.goals.update(id, { ...goal, updatedAt: new Date().toISOString() });
    set({ goals: await db.goals.orderBy("createdAt").reverse().toArray() });
  },

  deleteGoal: async (id) => {
    await db.goals.delete(id);
    set({ goals: await db.goals.orderBy("createdAt").reverse().toArray() });
  },

  updateBudget: async (budgetPatch) => {
    const next = { ...get().budget, ...budgetPatch, id: "default" as const, updatedAt: new Date().toISOString() };
    await db.budgets.put(next);
    const { expenses, economy } = get();
    set({ budget: next, insights: generateAiInsights(expenses, next, economy, get().settings.language) });
    await maybeAddActionNotification("budget", get);
  },

  setTheme: async (theme) => {
    const next = { ...get().settings, theme };
    await db.settings.put(next);
    set({ settings: next });
  },

  setLanguage: async (language) => {
    const next = { ...get().settings, language };
    await db.settings.put(next);
    set({ settings: next, insights: generateAiInsights(get().expenses, get().budget, get().economy, language) });
    if (next.alertsEnabled) {
      await scheduleDailyNativeReminders(language);
    }
  },

  updateSettings: async (settingsPatch) => {
    const next = { ...get().settings, ...settingsPatch };
    await db.settings.put(next);
    set({ settings: next });
    if ("alertsEnabled" in settingsPatch || "language" in settingsPatch) {
      if (next.alertsEnabled) {
        await scheduleDailyNativeReminders(next.language);
      } else {
        await cancelDailyNativeReminders();
      }
    }
  },

  addCustomCategory: async (category) => {
    const trimmed = category.trim();
    if (!trimmed) return;
    const settings = get().settings;
    const customCategories = Array.from(new Set([...(settings.customCategories ?? []), trimmed]));
    const next = { ...settings, customCategories };
    await db.settings.put(next);
    set({ settings: next });
  },

  addNotification: async (notification) => {
    if (!get().settings.alertsEnabled && notification.source !== "system") return;
    const record: AppNotification = { ...notification, id: crypto.randomUUID(), createdAt: new Date().toISOString() };
    await db.notifications.add(record);
    set({ notifications: [record, ...get().notifications].slice(0, 50), latestToast: record });
    if (notification.source !== "system" && typeof document !== "undefined" && document.visibilityState !== "visible") {
      void scheduleNativeNotification(record);
    }
    playAppFeedback(notification.tone === "warning" || notification.tone === "critical" ? "warning" : "notify");
  },

  maybeAddPeriodicNotification: async () => {
    const state = get();
    if (!state.settings.alertsEnabled) return;

    const lastRandom = latestNotification(state.notifications, (item) => item.source === "random");
    if (minutesSince(lastRandom?.createdAt) < 10) return;

    const draft = randomNotificationDraft({ language: state.settings.language });
    await state.addNotification(draft);
  },

  markNotificationRead: async (id) => {
    const readAt = new Date().toISOString();
    await db.notifications.update(id, { readAt });
    set({ notifications: get().notifications.map((item) => item.id === id ? { ...item, readAt } : item) });
  },

  clearNotifications: async () => {
    await db.notifications.clear();
    set({ notifications: [], latestToast: null });
  },

  dismissToast: () => set({ latestToast: null }),

  completeOnboarding: async (budgetPatch, settingsPatch = {}) => {
    const budget = { ...get().budget, ...budgetPatch, id: "default" as const, updatedAt: new Date().toISOString() };
    const settings = { ...get().settings, ...settingsPatch, onboarded: true };
    await Promise.all([db.budgets.put(budget), db.settings.put(settings)]);
    set({ budget, settings, insights: generateAiInsights(get().expenses, budget, get().economy, settings.language) });
  },

  setPin: async (pin) => {
    const next = { ...get().settings, pinHash: await hashPin(pin), pinEnabled: true, pinLastUnlockedAt: new Date().toISOString() };
    await db.settings.put(next);
    set({ settings: next });
  },

  unlockWithPin: async (pin) => {
    const matches = get().settings.pinHash === await hashPin(pin);
    if (matches) {
      const next = { ...get().settings, pinLastUnlockedAt: new Date().toISOString() };
      await db.settings.put(next);
      set({ settings: next });
    }
    return matches;
  },

  exportData: async () => {
    const [expenses, budgets, settings, goals, notifications] = await Promise.all([
      db.expenses.toArray(),
      db.budgets.toArray(),
      db.settings.toArray(),
      db.goals.toArray(),
      db.notifications.toArray(),
    ]);
    return JSON.stringify({ version: 2, exportedAt: new Date().toISOString(), expenses, budgets, settings, goals, notifications }, null, 2);
  },

  importData: async (payload) => {
    const parsed = JSON.parse(payload) as { expenses?: Expense[]; budgets?: BudgetSettings[]; settings?: UserSettings[]; goals?: PersonalGoal[]; notifications?: AppNotification[] };
    await db.transaction("rw", [db.expenses, db.budgets, db.settings, db.goals, db.notifications], async () => {
      if (parsed.expenses) await db.expenses.bulkPut(parsed.expenses);
      if (parsed.budgets) await db.budgets.bulkPut(parsed.budgets);
      if (parsed.settings) await db.settings.bulkPut(parsed.settings);
      if (parsed.goals) await db.goals.bulkPut(parsed.goals);
      if (parsed.notifications) await db.notifications.bulkPut(parsed.notifications);
    });
    await get().initialize();
  },

  clearAllData: async () => {
    await db.transaction("rw", [db.expenses, db.budgets, db.settings, db.marketCache, db.goals, db.notifications], async () => {
      await Promise.all([db.expenses.clear(), db.budgets.clear(), db.settings.clear(), db.marketCache.clear(), db.goals.clear(), db.notifications.clear()]);
    });
    await get().initialize();
  },
}));

async function hashPin(pin: string) {
  const data = new TextEncoder().encode(`moneypilot:${pin}`);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest)).map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

async function generateRecurringExpenses() {
  const expenses = await db.expenses.toArray();
  const currentMonth = getMonthKey(new Date().toISOString());
  const recurring = expenses.filter((expense) => expense.recurring);
  const additions = recurring
    .filter((expense) => getMonthKey(expense.date) !== currentMonth)
    .filter((expense) => !expenses.some((candidate) => candidate.recurring && candidate.note === expense.note && candidate.category === expense.category && getMonthKey(candidate.date) === currentMonth))
    .map((expense) => {
      const now = new Date().toISOString();
      return {
        ...expense,
        id: crypto.randomUUID(),
        date: new Date(new Date().getFullYear(), new Date().getMonth(), Math.min(28, new Date(expense.date).getDate())).toISOString(),
        createdAt: now,
        updatedAt: now,
      };
    });

  if (additions.length > 0) {
    await db.expenses.bulkAdd(additions);
  }
}

async function refreshFinance(
  set: (partial: Partial<AppState>) => void,
  get: () => AppState,
) {
  const expenses = await db.expenses.orderBy("date").reverse().toArray();
  const { budget, economy } = get();
  set({ expenses, insights: generateAiInsights(expenses, budget, economy, get().settings.language) });
}

async function maybeAddStartupNotification(
  language: Language,
  notifications: AppNotification[],
  addNotification: AppState["addNotification"],
) {
  const lastRandom = latestNotification(notifications, (item) => item.source === "random");
  const hoursSinceLastRandom = hoursSince(lastRandom?.createdAt);
  const hasNoRandomYet = !lastRandom;
  const randomWindowPassed = hoursSinceLastRandom >= 18;
  if ((hasNoRandomYet || randomWindowPassed) && Math.random() < 0.45) {
    if (hasNoRandomYet) return;
    await addNotification(randomNotificationDraft({ language }));
  }
}

async function maybeAddActionNotification(
  action: "expense" | "budget" | "goal",
  get: () => AppState,
) {
  const state = get();
  await state.addNotification(actionNotificationDraft(action, { language: state.settings.language }));
  playAppFeedback("success");
}

function sanitizeNotification(notification: AppNotification) {
  if (!notification.body.toLowerCase().includes("silent leakage")) return notification;
  return {
    ...notification,
    title: notification.title === "Forgotten subscription?" ? "Unused subscription" : notification.title,
    body: "A subscription you no longer use quietly drains money every month. Canceling it is instant saving.",
  };
}

function latestNotification(
  notifications: AppNotification[],
  predicate: (notification: AppNotification) => boolean = () => true,
) {
  return notifications
    .filter(predicate)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
}

function hoursSince(isoDate?: string) {
  if (!isoDate) return Number.POSITIVE_INFINITY;
  return (Date.now() - new Date(isoDate).getTime()) / 36e5;
}

function minutesSince(isoDate?: string) {
  if (!isoDate) return Number.POSITIVE_INFINITY;
  return (Date.now() - new Date(isoDate).getTime()) / 6e4;
}

