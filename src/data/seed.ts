import type { BudgetSettings, Expense } from "@/types/finance";

const now = new Date();
const y = now.getFullYear();
const m = now.getMonth();
const iso = (day: number, monthOffset = 0) => new Date(y, m + monthOffset, day).toISOString();

export const seedExpenses: Expense[] = [
  { id: "exp_1", amount: 920, category: "Food", paymentMethod: "Wallet", date: iso(2), note: "Groceries", recurring: false, createdAt: iso(2), updatedAt: iso(2) },
  { id: "exp_2", amount: 180, category: "Transport", paymentMethod: "Cash", date: iso(3), note: "Metro and rides", recurring: false, createdAt: iso(3), updatedAt: iso(3) },
  { id: "exp_3", amount: 1450, category: "Bills", paymentMethod: "Card", date: iso(4), note: "Electricity and internet", recurring: true, createdAt: iso(4), updatedAt: iso(4) },
  { id: "exp_4", amount: 8500, category: "Rent", paymentMethod: "Bank Transfer", date: iso(1), note: "Apartment rent", recurring: true, createdAt: iso(1), updatedAt: iso(1) },
  { id: "exp_5", amount: 760, category: "Health", paymentMethod: "Card", date: iso(8), note: "Pharmacy", recurring: false, createdAt: iso(8), updatedAt: iso(8) },
  { id: "exp_6", amount: 1250, category: "Shopping", paymentMethod: "Card", date: iso(9), note: "Work clothes", recurring: false, createdAt: iso(9), updatedAt: iso(9) },
  { id: "exp_7", amount: 640, category: "Entertainment", paymentMethod: "Wallet", date: iso(10), note: "Cinema and dinner", recurring: false, createdAt: iso(10), updatedAt: iso(10) },
  { id: "exp_8", amount: 420, category: "Subscriptions", paymentMethod: "Card", date: iso(12), note: "Streaming and cloud", recurring: true, createdAt: iso(12), updatedAt: iso(12) },
  { id: "exp_9", amount: 2500, category: "Investments", paymentMethod: "Bank Transfer", date: iso(13), note: "Gold savings", recurring: false, createdAt: iso(13), updatedAt: iso(13) },
  { id: "exp_10", amount: 880, category: "Food", paymentMethod: "Wallet", date: iso(15), note: "Family lunch", recurring: false, createdAt: iso(15), updatedAt: iso(15) },
  { id: "exp_11", amount: 710, category: "Food", paymentMethod: "Wallet", date: iso(18, -1), note: "Groceries", recurring: false, createdAt: iso(18, -1), updatedAt: iso(18, -1) },
  { id: "exp_12", amount: 580, category: "Transport", paymentMethod: "Cash", date: iso(19, -1), note: "Fuel", recurring: false, createdAt: iso(19, -1), updatedAt: iso(19, -1) },
  { id: "exp_13", amount: 520, category: "Entertainment", paymentMethod: "Card", date: iso(21, -1), note: "Weekend", recurring: false, createdAt: iso(21, -1), updatedAt: iso(21, -1) }
];

export const defaultBudget: BudgetSettings = {
  id: "default",
  monthlySalary: 0,
  savingsGoal: 0,
  categoryLimits: {
    Food: 0,
    Transport: 0,
    Bills: 0,
    Rent: 0,
    Health: 0,
    Education: 0,
    Entertainment: 0,
    Shopping: 0,
    Investments: 0,
    Subscriptions: 0,
    Other: 0,
  },
  updatedAt: new Date().toISOString(),
};
