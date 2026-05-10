import { BrainCircuit, LineChart, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import { Card } from "@/components/ui/Card";
import { TrendLine } from "@/components/charts/FinanceCharts";
import { forecastProvider } from "@/services/forecastService";
import { useAppStore } from "@/store/appStore";
import type { ForecastResponse } from "@/types/finance";
import { egp } from "@/utils/money";
import { useTranslation } from "@/hooks/useTranslation";
import { categories } from "@/data/categories";
import type { Category } from "@/types/finance";
import { buildMonthlyReport, evaluatePurchase } from "@/services/financePlanning";
import { mergeCategories } from "@/data/categories";

export function InsightsPage() {
  const { t, label } = useTranslation();
  const insights = useAppStore((state) => state.insights);
  const expenses = useAppStore((state) => state.expenses);
  const budget = useAppStore((state) => state.budget);
  const settings = useAppStore((state) => state.settings);
  const economy = useAppStore((state) => state.economy);
  const [forecast, setForecast] = useState<ForecastResponse | null>(null);
  const [purchaseAmount, setPurchaseAmount] = useState(0);
  const [purchaseCategory, setPurchaseCategory] = useState<Category>("Shopping");

  useEffect(() => {
    void forecastProvider.forecastExpenses(expenses).then(setForecast);
  }, [expenses]);
  const pressure = buildEconomicPressure(economy);
  const purchase = evaluatePurchase(purchaseAmount, purchaseCategory, expenses, budget, settings.language);
  const reportCategories = mergeCategories(settings.customCategories, expenses.map((expense) => expense.category));
  const report = buildMonthlyReport(expenses, budget, settings.language, reportCategories);

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <header>
        <p className="text-sm font-semibold text-emerald-500">{t("ruleBasedAi")}</p>
        <h1 className="mt-1 text-3xl font-black">{t("insights")}</h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-500 dark:text-slate-400">{t("insightsSubtitle")}</p>
      </header>

      <section className="grid gap-3 md:grid-cols-2">
        {insights.map((insight) => (
          <Card key={insight.id}>
            <div className="flex gap-3">
              <div className={`grid size-11 shrink-0 place-items-center rounded-2xl ${toneClass(insight.tone)}`}><Sparkles className="size-5" /></div>
              <div>
                <h2 className="font-black">{insight.title}</h2>
                <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">{insight.detail}</p>
                {insight.impactEgp ? <p className="mt-3 text-sm font-bold text-emerald-500">{t("estimatedImpact")}: {egp(insight.impactEgp)}</p> : null}
              </div>
            </div>
          </Card>
        ))}
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <Card>
          <h2 className="text-lg font-bold">{t("beforeYouBuy")}</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_180px]">
            <label>
              <span className="sr-only">{t("purchaseAmount")}</span>
              <input className="input" type="number" placeholder={t("purchaseAmount")} value={purchaseAmount || ""} onChange={(event) => setPurchaseAmount(Number(event.target.value))} />
            </label>
            <label>
              <span className="sr-only">{t("category")}</span>
              <select className="input" value={purchaseCategory} onChange={(event) => setPurchaseCategory(event.target.value as Category)}>
                {categories.map((category) => <option key={category} value={category}>{label(category)}</option>)}
              </select>
            </label>
          </div>
          <div className={`mt-4 rounded-2xl p-4 ${purchase.approved ? "bg-emerald-500/10 text-emerald-500" : "bg-red-500/10 text-red-500"}`}>
            <p className="font-black">{purchase.message}</p>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{t("remainingAfterPurchase")}: {egp(purchase.remainingAfterGoal)}</p>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{t("categoryAfterPurchase")}: {egp(purchase.categoryAfter)} / {egp(purchase.limit)}</p>
          </div>
        </Card>

        <Card>
          <h2 className="text-lg font-bold">{t("monthlyReport")}</h2>
          <div className="mt-4 grid gap-3">
            <ReportRow label={t("monthTotal")} value={egp(report.total)} />
            <ReportRow label={t("topCategory")} value={report.topCategory ? `${label(report.topCategory)} · ${egp(report.topSpent)}` : t("noSpendingYet")} />
            <ReportRow label={t("savingsRate")} value={`${report.savingsRate.toFixed(0)}%`} />
            <ReportRow label={t("biggestOverspend")} value={report.overCategory ? `${label(report.overCategory)} · ${egp(report.overAmount)}` : t("noOverspend")} />
          </div>
          <p className="mt-4 rounded-2xl bg-slate-950/[0.04] p-4 text-sm font-semibold text-slate-600 dark:bg-white/[0.05] dark:text-slate-300">
            {t("adviceForNextMonth")}: {report.advice}
          </p>
        </Card>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <Card>
          <div className="flex items-center gap-3">
            <BrainCircuit className="size-5 text-emerald-500" />
            <div>
              <h2 className="text-lg font-bold">{t("expenseForecastAdapter")}</h2>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{t("expenseForecastSubtitle")}</p>
            </div>
          </div>
          <div className="mt-4 grid gap-3">
            {forecast?.points.map((point) => (
              <div key={point.label} className="flex items-center justify-between rounded-2xl bg-slate-950/[0.04] p-4 dark:bg-white/[0.05]">
                <div>
                  <p className="font-bold">{forecastPointLabel(point.label, t)}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{Math.round(point.confidence * 100)}% {t("confidence")} · {forecastModelLabel(forecast.model, t)}</p>
                </div>
                <p className="font-black">{egp(point.value)}</p>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <div className="flex items-center gap-3">
            <LineChart className="size-5 text-yellow-500" />
            <h2 className="text-lg font-bold">{t("economicPressure")}</h2>
          </div>
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">{t("economicPressureSubtitle")}</p>
          <div className="mt-4 grid grid-cols-3 gap-2">
            <PressurePill label={t("pressureScore")} value={`${pressure.score}/100`} />
            <PressurePill label="USD" value={pressure.usdLabel} />
            <PressurePill label="Gold" value={pressure.goldLabel} />
          </div>
          <div className="mt-4 h-56">
            {pressure.values.length > 0 ? (
              <TrendLine labels={pressure.labels} values={pressure.values} />
            ) : (
              <div className="grid h-full place-items-center rounded-2xl bg-slate-950/[0.04] p-6 text-center text-sm text-slate-500 dark:bg-white/[0.05] dark:text-slate-400">
                {t("noMarketSignals")}
              </div>
            )}
          </div>
          <p className={`mt-3 text-sm font-bold ${pressure.score >= 65 ? "text-red-500" : pressure.score >= 35 ? "text-yellow-500" : "text-emerald-500"}`}>
            {pressure.score >= 65 ? t("highPressure") : pressure.score >= 35 ? t("mediumPressure") : t("lowPressure")}
          </p>
        </Card>
      </section>
    </div>
  );
}

function ReportRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-2xl bg-slate-950/[0.04] p-3 dark:bg-white/[0.05]">
      <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">{label}</p>
      <p className="font-black">{value}</p>
    </div>
  );
}

function toneClass(tone: string) {
  if (tone === "positive") return "bg-emerald-500/12 text-emerald-500";
  if (tone === "critical") return "bg-red-500/12 text-red-500";
  if (tone === "warning") return "bg-yellow-400/14 text-yellow-600 dark:text-yellow-300";
  return "bg-slate-500/12 text-slate-500";
}

function PressurePill({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-slate-950/[0.04] p-3 dark:bg-white/[0.05]">
      <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">{label}</p>
      <p className="mt-1 text-sm font-black">{value}</p>
    </div>
  );
}

function buildEconomicPressure(economy: ReturnType<typeof useAppStore.getState>["economy"]) {
  const currency = economy?.currencyRates ?? [];
  const usd = currency.find((rate) => rate.code === "USD");
  const gold21 = economy?.goldRates.find((rate) => rate.label === "21K");
  const labels: string[] = currency.map((rate) => rate.code);
  const values = currency.map((rate) => Math.min(100, Math.round(Math.abs(rate.change) * 28 + (rate.code === "USD" ? 12 : 6))));

  if (gold21) {
    labels.push("Gold");
    values.push(Math.min(100, Math.round(Math.max(0, gold21.value / 250))));
  }

  const score = values.length ? Math.round(values.reduce((total, value) => total + value, 0) / values.length) : 0;

  return {
    labels,
    values,
    score,
    usdLabel: usd ? `${usd.value.toFixed(2)} (${usd.change >= 0 ? "+" : ""}${usd.change.toFixed(2)}%)` : "-",
    goldLabel: gold21 ? Math.round(gold21.value).toLocaleString("en-EG") : "-",
  };
}

function forecastPointLabel(label: string, t: ReturnType<typeof useTranslation>["t"]) {
  if (label === "Next month") return t("forecastNextMonth");
  if (label === "+2 months") return t("forecastInTwoMonths");
  if (label === "+3 months") return t("forecastInThreeMonths");
  return label;
}

function forecastModelLabel(model: ForecastResponse["model"], t: ReturnType<typeof useTranslation>["t"]) {
  if (model === "local-seasonal-average") return t("forecastModelLocal");
  return model;
}
