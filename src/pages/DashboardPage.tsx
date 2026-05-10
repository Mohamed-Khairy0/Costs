import { ArrowDownRight, ArrowUpRight, BadgeDollarSign, CalendarDays, Crown, Flame, PiggyBank, PlusCircle, ReceiptText, Target, WalletCards } from "lucide-react";
import { NavLink } from "react-router-dom";
import { useState } from "react";
import { Card } from "@/components/ui/Card";
import { MetricCard } from "@/components/ui/MetricCard";
import { CategoryDoughnut, TrendLine, WeeklyBars } from "@/components/charts/FinanceCharts";
import { useAppStore } from "@/store/appStore";
import { mergeCategories } from "@/data/categories";
import { egp, spokenEgp } from "@/utils/money";
import { getMonthKey, isCurrentMonth } from "@/utils/date";
import type { Category } from "@/types/finance";
import { useTranslation } from "@/hooks/useTranslation";
import { buildSmartAlerts, dailyBrief, goalContributionSuggestion, noOverspendStreak } from "@/services/productSignals";
import { UserAvatar } from "@/components/app/UserAvatar";
import { QuickAddExpenseModal } from "@/components/expenses/QuickAddExpenseModal";

export function DashboardPage() {
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const { t, label } = useTranslation();
  const expenses = useAppStore((state) => state.expenses);
  const budget = useAppStore((state) => state.budget);
  const economy = useAppStore((state) => state.economy);
  const insights = useAppStore((state) => state.insights);
  const settings = useAppStore((state) => state.settings);
  const goals = useAppStore((state) => state.goals);
  const alertsEnabled = settings.alertsEnabled;
  const allCategories = mergeCategories(settings.customCategories, expenses.map((expense) => expense.category));
  const current = expenses.filter((expense) => isCurrentMonth(expense.date));
  const total = current.reduce((sum, expense) => sum + expense.amount, 0);
  const remaining = budget.monthlySalary - total - budget.savingsGoal;
  const plannedSavingsRate = budget.monthlySalary ? Math.max(0, (budget.savingsGoal / budget.monthlySalary) * 100) : 0;
  const dailyAverage = total / Math.max(1, new Date().getDate());
  const byCategory = allCategories
    .map((category) => ({ category, value: current.filter((expense) => expense.category === category).reduce((sum, expense) => sum + expense.amount, 0) }))
    .filter((item) => item.value > 0);
  const top = byCategory.sort((a, b) => b.value - a.value)[0];
  const monthly = buildMonthlyTrend(expenses);
  const weekly = buildWeekly(current);
  const alerts = buildSmartAlerts(expenses, budget, economy, settings.language);
  const primaryGoal = goals[0];
  const brief = dailyBrief(expenses, budget, settings.language);
  const streak = noOverspendStreak(expenses, budget);
  const suggestedContribution = goalContributionSuggestion(brief.remainingAfterGoal);

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      <QuickAddExpenseModal open={quickAddOpen} onClose={() => setQuickAddOpen(false)} />
      <header className="flex flex-col gap-4 pt-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-emerald-500">MoneyPilot AI</p>
          <h1 className="mt-1 text-3xl font-black tracking-tight sm:text-4xl">{t("dashboard")}</h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-500 dark:text-slate-400">{t("dashboardSubtitle")}</p>
        </div>
        <div className="glass flex items-center gap-3 rounded-2xl px-4 py-3">
          <CalendarDays className="size-5 text-emerald-500" />
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">{t("currentMonth")}</p>
            <p className="text-sm font-bold">{new Date().toLocaleDateString("en-EG", { month: "long", year: "numeric" })}</p>
          </div>
        </div>
      </header>

      {settings.displayName ? (
        <Card className="p-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <UserAvatar name={settings.displayName} size="md" />
              <div>
                <p className="text-sm font-bold text-slate-500 dark:text-slate-400">{t("welcomeBack")}</p>
                <h2 className="text-xl font-black">{settings.displayName}</h2>
              </div>
            </div>
            <div className="flex gap-2">
              <button onClick={() => setQuickAddOpen(true)} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-emerald-500 px-3 text-sm font-bold text-white shadow-glow">
                <PlusCircle className="size-4" /> {t("addExpense")}
              </button>
              <NavLink to="/settings" className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-slate-100 px-3 text-sm font-bold text-slate-700 dark:bg-white/[0.08] dark:text-slate-100">
                <Target className="size-4" /> {t("reviewGoals")}
              </NavLink>
            </div>
          </div>
        </Card>
      ) : null}

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <MetricCard label={t("totalExpenses")} value={egp(total)} accessibilityValue={spokenEgp(total, settings.language)} detail={t("indexedTracking")} icon={<ReceiptText className="size-5" />} />
        <MetricCard label={t("remainingBudget")} value={egp(remaining)} accessibilityValue={spokenEgp(remaining, settings.language)} detail={remaining < 0 ? t("budgetPressure") : t("afterSavingsGoal")} icon={<WalletCards className="size-5" />} accent={remaining < 0 ? "red" : "emerald"} />
        <MetricCard label={t("savingsRate")} value={`${plannedSavingsRate.toFixed(0)}%`} detail={`${egp(budget.savingsGoal)} ${t("target")}`} icon={<PiggyBank className="size-5" />} accent="gold" />
        <MetricCard label={t("topCategory")} value={top ? label(top.category) : t("noSpendingYet")} detail={top ? egp(top.value) : t("noSpendingYet")} icon={<Crown className="size-5" />} accent="slate" />
        <MetricCard label={t("dailyAverage")} value={egp(dailyAverage)} accessibilityValue={spokenEgp(dailyAverage, settings.language)} detail={t("projectedFromToday")} icon={<BadgeDollarSign className="size-5" />} />
      </section>

      <section className="grid gap-3 lg:grid-cols-3">
        <Card tabIndex={0} role="group" aria-label={`${t("dailyBrief")}. ${spokenEgp(brief.spent, settings.language)} ${t("spent")}. ${brief.message}`}>
          <div aria-hidden="true">
            <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">{t("dailyBrief")}</p>
            <h2 className="mt-2 text-2xl font-black">{egp(brief.spent)} {t("spent")}</h2>
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">{brief.message}</p>
          </div>
        </Card>
        <Card tabIndex={0} role="group" aria-label={`${t("spendingStreak")}. ${streak} ${t("calmDays")}`}>
          <div aria-hidden="true" className="flex items-center gap-3">
            <div className="grid size-11 place-items-center rounded-2xl bg-emerald-500/12 text-emerald-500"><Flame className="size-5" /></div>
            <div>
              <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">{t("spendingStreak")}</p>
              <h2 className="text-2xl font-black">{streak} {t("calmDays")}</h2>
            </div>
          </div>
        </Card>
        <Card tabIndex={0} role="group" aria-label={`${t("goalAutoContribution")}. ${spokenEgp(suggestedContribution, settings.language)}. ${t("suggestedSafeTransfer")}`}>
          <div aria-hidden="true">
            <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">{t("goalAutoContribution")}</p>
            <h2 className="mt-2 text-2xl font-black">{egp(suggestedContribution)}</h2>
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">{t("suggestedSafeTransfer")}</p>
          </div>
        </Card>
      </section>

      {primaryGoal ? (
        <Card tabIndex={0} role="group" aria-label={`${t("personalGoal")}. ${primaryGoal.name}. ${spokenEgp(primaryGoal.currentAmount, settings.language)} / ${spokenEgp(primaryGoal.targetAmount, settings.language)}. ${Math.round((primaryGoal.currentAmount / Math.max(1, primaryGoal.targetAmount)) * 100)}% ${t("complete")}`}>
          <div aria-hidden="true">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <div className="grid size-12 place-items-center rounded-2xl bg-yellow-400/14 text-yellow-500">
                <Target className="size-6" />
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">{t("personalGoal")}</p>
                <h2 className="text-xl font-black">{primaryGoal.name}</h2>
              </div>
            </div>
            <p className="text-lg font-black">{egp(primaryGoal.currentAmount)} / {egp(primaryGoal.targetAmount)}</p>
          </div>
            <div className="mt-4 h-3 rounded-full bg-slate-200 dark:bg-white/10">
            <div className="h-full rounded-full bg-yellow-400" style={{ width: `${Math.min(100, (primaryGoal.currentAmount / Math.max(1, primaryGoal.targetAmount)) * 100)}%` }} />
          </div>
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
            {Math.round((primaryGoal.currentAmount / Math.max(1, primaryGoal.targetAmount)) * 100)}% {t("complete")}
            {primaryGoal.targetDate ? ` · ${t("targetDate")} ${new Date(primaryGoal.targetDate).toLocaleDateString("en-EG")}` : ""}
          </p>
          </div>
        </Card>
      ) : null}

      <section className="grid gap-4 xl:grid-cols-[1.2fr_0.8fr]">
        <Card className="min-h-80">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold">{t("monthlyTrend")}</h2>
              <p className="text-sm text-slate-500 dark:text-slate-400">{t("trendSubtitle")}</p>
            </div>
            <span className="rounded-full bg-emerald-500/12 px-3 py-1 text-xs font-bold text-emerald-500">{t("forecastReady")}</span>
          </div>
          <div className="h-64"><TrendLine labels={monthly.labels} values={monthly.values} /></div>
        </Card>

        <Card className="min-h-80">
          <h2 className="text-lg font-bold">{t("categoriesTitle")}</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">{t("categoriesSubtitle")}</p>
          <div className="mt-4 h-64"><CategoryDoughnut data={byCategory as Array<{ category: Category; value: number }>} labelFor={(category) => label(category)} /></div>
        </Card>
      </section>

      <section className="grid gap-4 xl:grid-cols-[0.9fr_1.1fr]">
        <Card>
          <h2 className="text-lg font-bold">{t("weeklySpending")}</h2>
          <div className="mt-4 h-56"><WeeklyBars labels={weekly.labels} values={weekly.values} /></div>
        </Card>
        <Card>
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold">{t("markets")}</h2>
            <span className={`rounded-full px-3 py-1 text-xs font-bold ${marketStatusClass(economy?.source)}`}>
              {t((economy?.source ?? "offline") as "live" | "cached" | "offline")}
            </span>
          </div>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            {t("lastUpdated")}: {economy ? new Date(economy.fetchedAt).toLocaleString("en-EG") : "-"}
          </p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {economy?.currencyRates.map((rate) => <MarketTile key={rate.code} title={rate.label} value={`${rate.value.toFixed(2)} EGP`} change={rate.change} trendLabel={t("vsYesterday")} />)}
            {economy?.goldRates.map((rate) => <MarketTile key={rate.label} title={`${t("gold")} ${rate.label}`} value={`${rate.value.toLocaleString("en-EG")} ${rate.unit}`} change={rate.change} trendLabel={t("today")} />)}
            {economy && economy.goldRates.length === 0 ? (
              <div className="rounded-2xl bg-slate-950/[0.04] p-4 dark:bg-white/[0.05]">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">{t("gold")}</p>
                <p className="mt-2 text-sm font-bold text-yellow-500">{t("goldNeedsKey")}</p>
              </div>
            ) : null}
          </div>
        </Card>
      </section>

      <Card>
        <h2 className="text-lg font-bold">{t("aiSignals")}</h2>
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          {insights.slice(0, 3).map((insight) => (
            <div key={insight.id} className="rounded-2xl bg-slate-950/[0.04] p-4 dark:bg-white/[0.05]">
              <p className="font-bold">{insight.title}</p>
              <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">{insight.detail}</p>
            </div>
          ))}
        </div>
      </Card>

      {alertsEnabled ? (
        <Card>
          <h2 className="text-lg font-bold">{t("smartAlerts")}</h2>
          <div className="mt-4 grid gap-3 md:grid-cols-4">
            {alerts.map((alert) => (
              <div key={alert.title} className={`rounded-2xl p-4 ${alert.tone === "critical" ? "bg-red-500/10 text-red-500" : alert.tone === "warning" ? "bg-yellow-400/10 text-yellow-500" : "bg-emerald-500/10 text-emerald-500"}`}>
                <p className="font-black">{alert.title}</p>
                <p className="mt-2 text-sm text-slate-500 dark:text-slate-300">{alert.detail}</p>
              </div>
            ))}
          </div>
        </Card>
      ) : null}
    </div>
  );
}

function marketStatusClass(status?: string) {
  if (status === "live") return "bg-emerald-500/12 text-emerald-500";
  if (status === "cached") return "bg-yellow-400/14 text-yellow-600 dark:text-yellow-300";
  return "bg-red-500/12 text-red-500";
}

function MarketTile({ title, value, change, trendLabel }: { title: string; value: string; change: number; trendLabel: string }) {
  const up = change >= 0;
  return (
    <div className="rounded-2xl bg-slate-950/[0.04] p-4 dark:bg-white/[0.05]">
      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">{title}</p>
      <p className="mt-2 text-lg font-black">{value}</p>
      <p className={`mt-2 flex items-center gap-1 text-sm font-bold ${up ? "text-emerald-500" : "text-red-500"}`}>
        {up ? <ArrowUpRight className="size-4" /> : <ArrowDownRight className="size-4" />}
        {Math.abs(change).toFixed(2)}% {trendLabel}
      </p>
    </div>
  );
}

function buildMonthlyTrend(expenses: ReturnType<typeof useAppStore.getState>["expenses"]) {
  const labels = Array.from({ length: 6 }, (_, index) => {
    const d = new Date();
    d.setMonth(d.getMonth() - (5 - index));
    return d.toLocaleDateString("en-EG", { month: "short" });
  });
  const keys = Array.from({ length: 6 }, (_, index) => {
    const d = new Date();
    d.setMonth(d.getMonth() - (5 - index));
    return getMonthKey(d.toISOString());
  });
  return {
    labels,
    values: keys.map((key) => expenses.filter((expense) => getMonthKey(expense.date) === key).reduce((sum, expense) => sum + expense.amount, 0)),
  };
}

function buildWeekly(expenses: ReturnType<typeof useAppStore.getState>["expenses"]) {
  const labels = ["Sat", "Sun", "Mon", "Tue", "Wed", "Thu", "Fri"];
  const values = labels.map((_, index) => expenses.filter((expense) => new Date(expense.date).getDay() === (index + 6) % 7).reduce((sum, expense) => sum + expense.amount, 0));
  return { labels, values };
}
