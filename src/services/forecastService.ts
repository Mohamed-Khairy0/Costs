import type { Expense, ForecastResponse } from "@/types/finance";
import { getMonthKey } from "@/utils/date";

const BACKEND_URL = import.meta.env.VITE_MONEYPILOT_BACKEND_URL;

export interface ForecastProvider {
  forecastExpenses(expenses: Expense[]): Promise<ForecastResponse>;
  forecastInflation(): Promise<ForecastResponse>;
  forecastUsd(): Promise<ForecastResponse>;
  forecastGold(): Promise<ForecastResponse>;
}

export class LocalForecastProvider implements ForecastProvider {
  async forecastExpenses(expenses: Expense[]): Promise<ForecastResponse> {
    const totals = monthlyTotals(expenses);
    const currentMonth = totals.at(-1)?.total ?? 0;
    const previous = totals.slice(-6, -1).map((item) => item.total);
    const recurring = expenses
      .filter((expense) => expense.recurring && getMonthKey(expense.date) === getMonthKey(new Date().toISOString()))
      .reduce((sum, expense) => sum + expense.amount, 0);
    const average = previous.length > 0 ? previous.reduce((sum, value) => sum + value, 0) / previous.length : currentMonth;
    const trend = previous.length >= 2 ? (previous.at(-1)! - previous[0]) / Math.max(1, previous.length - 1) : 0;
    const base = Math.max(currentMonth, average, recurring);

    return {
      model: "local-seasonal-average",
      generatedAt: new Date().toISOString(),
      points: ["Next month", "+2 months", "+3 months"].map((label, index) => ({
        label,
        value: Math.max(0, Math.round(base + trend * (index + 1))),
        confidence: Math.max(0.45, 0.82 - index * 0.1 - (previous.length < 3 ? 0.18 : 0)),
      })),
    };
  }

  async forecastInflation() {
    return this.series(0, 0, "local-seasonal-average");
  }

  async forecastUsd() {
    return this.series(0, 0, "local-seasonal-average");
  }

  async forecastGold() {
    return this.series(0, 0, "local-seasonal-average");
  }

  private async series(base: number, step: number, model: ForecastResponse["model"]): Promise<ForecastResponse> {
    return {
      model,
      generatedAt: new Date().toISOString(),
      points: ["30d", "60d", "90d"].map((label, index) => ({
        label,
        value: Number((base + step * (index + 1)).toFixed(2)),
        confidence: 0.74 - index * 0.06,
      })),
    };
  }
}

export class HybridForecastProvider implements ForecastProvider {
  private local = new LocalForecastProvider();

  async forecastExpenses(expenses: Expense[]): Promise<ForecastResponse> {
    if (!BACKEND_URL) {
      return this.local.forecastExpenses(expenses);
    }

    try {
      const response = await fetch(`${BACKEND_URL}/forecast/expenses`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ expenses, periods: 3 }),
        signal: AbortSignal.timeout(1200),
      });
      if (!response.ok) {
        throw new Error(`Backend forecast failed: ${response.status}`);
      }
      return (await response.json()) as ForecastResponse;
    } catch {
      return this.local.forecastExpenses(expenses);
    }
  }

  forecastInflation() {
    return this.local.forecastInflation();
  }

  forecastUsd() {
    return this.local.forecastUsd();
  }

  forecastGold() {
    return this.local.forecastGold();
  }
}

export const forecastProvider = new HybridForecastProvider();

function monthlyTotals(expenses: Expense[]) {
  const totals = new Map<string, number>();
  for (let index = 5; index >= 0; index -= 1) {
    const date = new Date();
    date.setMonth(date.getMonth() - index);
    totals.set(getMonthKey(date.toISOString()), 0);
  }
  for (const expense of expenses) {
    const key = getMonthKey(expense.date);
    if (totals.has(key)) {
      totals.set(key, (totals.get(key) ?? 0) + expense.amount);
    }
  }
  return Array.from(totals.entries()).map(([month, total]) => ({ month, total }));
}

// Future adapters should implement ForecastProvider and proxy to Python services:
// ARIMA for compact time-series baselines, Prophet for seasonality, XGBoost for
// multi-factor models using category spend, inflation, FX, and gold features.
