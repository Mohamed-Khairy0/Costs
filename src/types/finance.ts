export type Language = "en" | "ar";
export type ThemeMode = "light" | "dark" | "system";

export type KnownCategory =
  | "Food"
  | "Transport"
  | "Bills"
  | "Rent"
  | "Health"
  | "Education"
  | "Entertainment"
  | "Shopping"
  | "Investments"
  | "Subscriptions"
  | "Other";

export type Category = KnownCategory | (string & {});

export type PaymentMethod = "Cash" | "Card" | "Wallet" | "Bank Transfer";

export type Expense = {
  id: string;
  amount: number;
  category: Category;
  paymentMethod: PaymentMethod;
  date: string;
  note?: string;
  recurring: boolean;
  createdAt: string;
  updatedAt: string;
};

export type PersonalGoal = {
  id: string;
  name: string;
  targetAmount: number;
  currentAmount: number;
  targetDate?: string;
  createdAt: string;
  updatedAt: string;
};

export type BudgetSettings = {
  id: "default";
  monthlySalary: number;
  savingsGoal: number;
  categoryLimits: Record<Category, number>;
  monthlyPlans?: Record<string, Partial<Record<Category, number>>>;
  updatedAt: string;
};

export type UserSettings = {
  id: "default";
  displayName?: string;
  language: Language;
  theme: ThemeMode;
  pinHash?: string;
  pinEnabled: boolean;
  pinLastUnlockedAt?: string;
  biometricEnabled: boolean;
  customCategories?: Category[];
  onboarded: boolean;
  tourCompleted?: boolean;
  screenReaderMode?: boolean;
  alertsEnabled: boolean;
};

export type CurrencyRate = {
  code: "USD" | "EUR" | "SAR";
  label: string;
  value: number;
  change: number;
};

export type GoldRate = {
  label: "21K" | "Global";
  value: number;
  unit: string;
  change: number;
};

export type MarketDataStatus = "live" | "cached" | "offline";

export type EconomicSnapshot = {
  id?: "latest";
  fetchedAt: string;
  source: MarketDataStatus;
  cachedAt?: string;
  error?: string;
  inflationYoY: number;
  inflationTrend: Array<{ month: string; value: number }>;
  currencyRates: CurrencyRate[];
  goldRates: GoldRate[];
  usdTrend: Array<{ month: string; value: number }>;
  goldTrend: Array<{ month: string; value: number }>;
};

export type AiInsight = {
  id: string;
  tone: "positive" | "warning" | "critical" | "neutral";
  title: string;
  detail: string;
  impactEgp?: number;
};

export type AppNotification = {
  id: string;
  kind: "tip" | "recommendation" | "market" | "motivation" | "investment" | "action";
  tone: "positive" | "warning" | "critical" | "neutral";
  title: string;
  body: string;
  source: "random" | "expense" | "budget" | "goal" | "market" | "system";
  sourceName?: string;
  url?: string;
  createdAt: string;
  readAt?: string;
};

export type ForecastPoint = {
  label: string;
  value: number;
  confidence: number;
};

export type ForecastResponse = {
  model: "local-seasonal-average" | "future-arima" | "future-prophet" | "future-xgboost";
  generatedAt: string;
  points: ForecastPoint[];
};
