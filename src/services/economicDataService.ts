import type { EconomicSnapshot } from "@/types/finance";
import { db } from "@/services/db";

const FRANKFURTER_API = "https://api.frankfurter.dev/v2";
const GOLD_API = "https://api.gold-api.com/price/XAU";
const TROY_OUNCE_GRAMS = 31.1034768;

export async function getEconomicSnapshot(): Promise<EconomicSnapshot> {
  const snapshot = await fetchLiveEconomicSnapshot();
  const hasLiveData = snapshot.currencyRates.length > 0 || snapshot.goldRates.length > 0;

  if (hasLiveData) {
    await db.marketCache.put({ ...snapshot, id: "latest", cachedAt: new Date().toISOString() });
    return snapshot;
  }

  const cached = await db.marketCache.get("latest");
  if (cached) {
    return {
      ...cached,
      source: "cached",
      error: snapshot.error,
    };
  }

  return emptyOfflineSnapshot(snapshot.error ?? "Market APIs unavailable");
}

async function fetchLiveEconomicSnapshot(): Promise<EconomicSnapshot> {
  const errors: string[] = [];
  const rates = await Promise.all([
    safe(() => getCurrencyRate("USD"), errors, "USD/EGP"),
    safe(() => getCurrencyRate("EUR"), errors, "EUR/EGP"),
    safe(() => getCurrencyRate("SAR"), errors, "SAR/EGP"),
  ]);
  const currencyRates = rates.filter((rate) => rate !== null);
  const usd = currencyRates.find((rate) => rate.code === "USD");
  const [gold, usdTrend] = await Promise.all([
    usd ? safe(() => getGoldRates(usd.value), errors, "Gold") : Promise.resolve(null),
    safe(() => getMonthlyCurrencyTrend("USD"), errors, "USD trend"),
  ]);

  return {
    id: "latest",
    fetchedAt: new Date().toISOString(),
    source: currencyRates.length > 0 || gold ? "live" : "offline",
    error: errors.length > 0 ? errors.join(" · ") : undefined,
    inflationYoY: 0,
    currencyRates,
    goldRates: gold ?? [],
    inflationTrend: [
      { month: "Jan", value: 0 },
      { month: "Feb", value: 0 },
      { month: "Mar", value: 0 },
      { month: "Apr", value: 0 },
      { month: "May", value: 0 },
    ],
    usdTrend: usdTrend ?? buildFlatTrend(usd?.value ?? 0),
    goldTrend: [],
  };
}

function emptyOfflineSnapshot(error: string): EconomicSnapshot {
  return {
    id: "latest",
    fetchedAt: new Date().toISOString(),
    source: "offline",
    error,
    inflationYoY: 0,
    currencyRates: [],
    goldRates: [],
    inflationTrend: [],
    usdTrend: [],
    goldTrend: [],
  };
}

async function getCurrencyRate(code: "USD" | "EUR" | "SAR") {
  const [latest, previous] = await Promise.all([
    fetchJson<FrankfurterRate>(`${FRANKFURTER_API}/rate/${code}/EGP`),
    fetchJson<FrankfurterRate>(`${FRANKFURTER_API}/rate/${code}/EGP?date=${previousWeekdayIso()}`),
  ]);
  const change = previous.rate ? ((latest.rate - previous.rate) / previous.rate) * 100 : 0;

  return {
    code,
    label: `${code}/EGP`,
    value: Number(latest.rate.toFixed(2)),
    change: Number(change.toFixed(2)),
  };
}

async function safe<T>(
  task: () => Promise<T>,
  errors: string[],
  label: string,
): Promise<T | null> {
  try {
    return await task();
  } catch (error) {
    errors.push(`${label}: ${error instanceof Error ? error.message : "unavailable"}`);
    return null;
  }
}

function buildFlatTrend(value: number) {
  const labels = Array.from({ length: 6 }, (_, index) => {
    const date = new Date();
    date.setMonth(date.getMonth() - (5 - index));
    return date.toLocaleDateString("en-EG", { month: "short" });
  });
  return labels.map((month) => ({ month, value }));
}

async function getMonthlyCurrencyTrend(code: "USD" | "EUR" | "SAR") {
  const today = new Date();
  const from = new Date(today);
  from.setMonth(today.getMonth() - 5);
  const data = await fetchJson<FrankfurterSeries>(
    `${FRANKFURTER_API}/rates?base=${code}&quotes=EGP&from=${dateIso(from)}&to=${dateIso(today)}&group=month`,
  );

  return Object.entries(data.rates).map(([date, rates]) => ({
    month: new Date(date).toLocaleDateString("en-EG", { month: "short" }),
    value: Number(rates.EGP.toFixed(2)),
  }));
}

async function getGoldRates(usdEgp: number) {
  const data = await fetchJson<GoldApiResponse>(GOLD_API);
  const ounceUsd = data.price;
  const gram24 = (ounceUsd * usdEgp) / TROY_OUNCE_GRAMS;
  const gram21 = gram24 * 0.875;

  return [
    { label: "21K" as const, value: Number(gram21.toFixed(2)), unit: "EGP/g", change: 0 },
    { label: "Global" as const, value: Number(ounceUsd.toFixed(2)), unit: "USD/oz", change: 0 },
  ];
}

async function fetchJson<T>(url: string): Promise<T> {
  const response = await fetch(url, { headers: { Accept: "application/json" } });
  if (!response.ok) {
    throw new Error(`Market API failed: ${response.status}`);
  }
  return response.json() as Promise<T>;
}

function previousWeekdayIso() {
  const date = new Date();
  date.setDate(date.getDate() - 1);
  while ([0, 6].includes(date.getDay())) {
    date.setDate(date.getDate() - 1);
  }
  return dateIso(date);
}

function dateIso(date: Date) {
  return date.toISOString().slice(0, 10);
}

type FrankfurterRate = {
  date: string;
  base: string;
  quote: string;
  rate: number;
};

type FrankfurterSeries = {
  rates: Record<string, { EGP: number }>;
};

type GoldApiResponse = {
  symbol?: string;
  name?: string;
  price: number;
  currency?: string;
  updatedAt?: string;
  timestamp?: string;
};
