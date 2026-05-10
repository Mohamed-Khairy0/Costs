import { CheckCircle2, Save } from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { categories, mergeCategories } from "@/data/categories";
import { useAppStore } from "@/store/appStore";
import { isCurrentMonth } from "@/utils/date";
import { egp } from "@/utils/money";
import { useTranslation } from "@/hooks/useTranslation";
import { cashFlowDays, simulateReduction } from "@/services/productSignals";
import type { Category } from "@/types/finance";
import { getMonthKey } from "@/utils/date";
import { buildMonthlyPlanSummary } from "@/services/financePlanning";

type AllocationModelKey = "egypt" | "balanced" | "fifty";

const allocationModels: Record<AllocationModelKey, { labelKey: "egyptModel" | "balancedModel" | "fiftyThirtyTwenty"; savings: number; weights: Partial<Record<Category, number>> }> = {
  egypt: {
    labelKey: "egyptModel",
    savings: 0.2,
    weights: { Rent: 0.3, Food: 0.2, Transport: 0.1, Health: 0.1, Bills: 0.1, Other: 0.1 },
  },
  balanced: {
    labelKey: "balancedModel",
    savings: 0.18,
    weights: { Rent: 0.25, Food: 0.18, Transport: 0.08, Bills: 0.1, Health: 0.08, Education: 0.06, Shopping: 0.07, Entertainment: 0.06, Other: 0.04 },
  },
  fifty: {
    labelKey: "fiftyThirtyTwenty",
    savings: 0.2,
    weights: { Rent: 0.24, Food: 0.12, Transport: 0.06, Bills: 0.06, Health: 0.02, Entertainment: 0.1, Shopping: 0.08, Subscriptions: 0.04, Other: 0.08 },
  },
};

export function BudgetPage() {
  const { t, label } = useTranslation();
  const budget = useAppStore((state) => state.budget);
  const expenses = useAppStore((state) => state.expenses);
  const settings = useAppStore((state) => state.settings);
  const updateBudget = useAppStore((state) => state.updateBudget);
  const [salary, setSalary] = useState(budget.monthlySalary);
  const [goal, setGoal] = useState(budget.savingsGoal);
  const [limits, setLimits] = useState(budget.categoryLimits);
  const [modelKey, setModelKey] = useState<AllocationModelKey>("egypt");
  const [appliedSummary, setAppliedSummary] = useState<{ allocated: number; unallocated: number; savingsRate: number } | null>(null);
  const [simCategory, setSimCategory] = useState<Category>("Entertainment");
  const [simPercent, setSimPercent] = useState(20);
  const current = expenses.filter((expense) => isCurrentMonth(expense.date));
  const monthKey = getMonthKey(new Date().toISOString());
  const [monthlyPlan, setMonthlyPlan] = useState<Partial<Record<Category, number>>>(budget.monthlyPlans?.[monthKey] ?? {});
  const allCategories = mergeCategories(settings.customCategories, expenses.map((expense) => expense.category));
  const model = allocationModels[modelKey];
  const suggested = useMemo(() => buildAllocation(salary, model.weights), [salary, model.weights]);
  const suggestedSavingsGoal = Math.round(salary * model.savings);
  const planSummary = buildMonthlyPlanSummary(expenses, { ...budget, categoryLimits: limits, monthlyPlans: { ...(budget.monthlyPlans ?? {}), [monthKey]: monthlyPlan } }, settings.language);
  const earlyWarnings = planSummary.filter((item) => item.tone !== "positive" && item.limit > 0);
  const flow = cashFlowDays(expenses);

  async function save() {
    await updateBudget({ monthlySalary: salary, savingsGoal: goal, categoryLimits: limits, monthlyPlans: { ...(budget.monthlyPlans ?? {}), [monthKey]: monthlyPlan } });
  }

  function applyAllocation() {
    const nextLimits = { ...limits, ...suggested };
    const allocated = Object.values(nextLimits).reduce((sum, value) => sum + (value ?? 0), 0) + suggestedSavingsGoal;
    const unallocated = salary - allocated;
    setLimits(nextLimits);
    setGoal(suggestedSavingsGoal);
    setAppliedSummary({
      allocated,
      unallocated,
      savingsRate: salary > 0 ? Math.max(0, (suggestedSavingsGoal / salary) * 100) : 0,
    });
  }

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <header>
        <h1 className="text-3xl font-black">{t("budget")}</h1>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">{t("budgetSubtitle")}</p>
      </header>

      <Card>
        <div className="grid gap-4 md:grid-cols-2">
          <label className="grid gap-2 text-sm font-semibold">{t("monthlySalary")}<input className="input" type="number" value={salary} onChange={(event) => setSalary(Number(event.target.value))} /></label>
          <label className="grid gap-2 text-sm font-semibold">{t("savingsGoal")}<input className="input" type="number" value={goal} onChange={(event) => setGoal(Number(event.target.value))} /></label>
        </div>
        <Button className="mt-4" onClick={save}><Save className="size-4" /> {t("saveBudget")}</Button>
      </Card>

      <Card>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-lg font-bold">{t("monthlyPlan")}</h2>
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">{t("monthlyPlanSubtitle")}</p>
          </div>
          <div className={`rounded-2xl px-4 py-3 text-sm font-bold ${earlyWarnings.length > 0 ? "bg-red-500/10 text-red-500" : "bg-emerald-500/10 text-emerald-500"}`}>
            {earlyWarnings.length > 0 ? `${t("earlyWarning")}: ${earlyWarnings.length}` : t("noEarlyWarnings")}
          </div>
        </div>
        <div className="mt-5 grid gap-3 md:grid-cols-2">
          {allCategories.map((category) => {
            const summary = planSummary.find((item) => item.category === category);
            const value = monthlyPlan[category] ?? "";
            return (
              <div key={category} className="rounded-2xl bg-slate-950/[0.04] p-4 dark:bg-white/[0.05]">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="font-bold">{label(category)}</p>
                    <p className={`mt-1 text-xs font-semibold ${summary?.tone === "critical" ? "text-red-500" : summary?.tone === "warning" ? "text-yellow-500" : "text-slate-500 dark:text-slate-400"}`}>
                      {summary?.message}
                    </p>
                  </div>
                  <input
                    className="input w-28 shrink-0"
                    type="number"
                    aria-label={`${t("monthlyPlan")}: ${label(category)}`}
                    placeholder={egp(limits[category] ?? 0)}
                    value={value}
                    onChange={(event) => setMonthlyPlan({ ...monthlyPlan, [category]: event.target.value === "" ? undefined : Number(event.target.value) })}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      <Card>
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h2 className="text-lg font-bold">{t("salaryAllocation")}</h2>
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">{t("allocationSubtitle")}</p>
          </div>
          <div className="grid gap-2 sm:grid-cols-[220px_auto]">
            <label className="grid gap-2 text-sm font-semibold text-slate-600 dark:text-slate-300">
              {t("allocationModel")}
              <select className="input" value={modelKey} onChange={(event) => setModelKey(event.target.value as AllocationModelKey)}>
                {(Object.keys(allocationModels) as AllocationModelKey[]).map((key) => <option key={key} value={key}>{t(allocationModels[key].labelKey)}</option>)}
              </select>
            </label>
            <Button className="self-end" onClick={applyAllocation}><CheckCircle2 className="size-4" /> {t("applyAllocation")}</Button>
          </div>
        </div>

        {appliedSummary ? (
          <div className="mt-4 grid gap-3 md:grid-cols-3">
            <SummaryTile label={t("allocatedBudget")} value={egp(appliedSummary.allocated)} />
            <SummaryTile label={t("unallocated")} value={egp(appliedSummary.unallocated)} tone={appliedSummary.unallocated < 0 ? "bad" : "good"} />
            <SummaryTile label={t("actualSavingsRate")} value={`${appliedSummary.savingsRate.toFixed(0)}%`} />
          </div>
        ) : null}

        <div className="mt-5">
          <h3 className="text-sm font-black text-slate-700 dark:text-slate-200">{t("suggestedVsActual")}</h3>
          <div className="mt-3 grid gap-3 md:grid-cols-2">
            {allCategories.map((category) => {
              const proposed = suggested[category] ?? 0;
              const spent = current.filter((expense) => expense.category === category).reduce((sum, expense) => sum + expense.amount, 0);
              const diff = proposed - spent;
              return (
                <div key={category} className="rounded-2xl bg-slate-950/[0.04] p-4 dark:bg-white/[0.05]">
                  <div className="flex items-start justify-between gap-3">
                    <p className="font-bold">{label(category)}</p>
                    <span className={`text-xs font-black ${diff >= 0 ? "text-emerald-500" : "text-red-500"}`}>{diff >= 0 ? t("underPlan") : t("overPlan")}</span>
                  </div>
                  <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                    {t("suggested")} {egp(proposed)} / {t("actual")} {egp(spent)}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </Card>

      <section className="grid gap-4 lg:grid-cols-2">
        <Card>
          <h2 className="text-lg font-bold">{t("whatIfSimulator")}</h2>
          <div className="mt-4 grid gap-3">
            <label>
              <span className="sr-only">{t("category")}</span>
              <select className="input" value={simCategory} onChange={(event) => setSimCategory(event.target.value as Category)}>{allCategories.map((category) => <option key={category} value={category}>{label(category)}</option>)}</select>
            </label>
            <label>
              <span className="sr-only">{t("whatIfSimulator")}</span>
              <input className="input" type="number" value={simPercent} onChange={(event) => setSimPercent(Number(event.target.value))} />
            </label>
            <p className="text-sm font-bold text-emerald-500">{t("potentialSaving")}: {egp(simulateReduction(expenses, simCategory, simPercent))}</p>
          </div>
        </Card>
        <Card>
          <h2 className="text-lg font-bold">{t("cashFlowCalendar")}</h2>
          <div className="mt-4 grid grid-cols-7 gap-1">
            {flow.map((day) => (
              <div key={day.day} className={`aspect-square rounded-lg p-1 text-[10px] font-bold ${day.total > 0 ? "bg-emerald-500 text-white" : "bg-slate-950/[0.04] text-slate-400 dark:bg-white/[0.05]"}`}>
                {day.day}
              </div>
            ))}
          </div>
        </Card>
      </section>

      <section className="grid gap-3">
        {allCategories.map((category) => {
          const spent = current.filter((expense) => expense.category === category).reduce((sum, expense) => sum + expense.amount, 0);
          const limit = limits[category] ?? 0;
          const progress = limit > 0 ? Math.min(100, (spent / limit) * 100) : 0;
          const exceeded = spent > limit;
          return (
            <Card key={category}>
              <div className="flex items-center justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-3">
                    <p className="font-bold">{label(category)}</p>
                    <p className={`text-sm font-bold ${exceeded ? "text-red-500" : "text-slate-500 dark:text-slate-400"}`}>{egp(spent)} / {egp(limit)}</p>
                  </div>
                  <div className="mt-3 h-2 rounded-full bg-slate-200 dark:bg-white/10">
                    <div className={`h-full rounded-full ${exceeded ? "bg-red-500" : "bg-emerald-500"}`} style={{ width: `${progress}%` }} />
                  </div>
                  {exceeded ? <p className="mt-2 text-xs font-semibold text-red-500">{t("limitExceededBy")} {egp(spent - limit)}</p> : null}
                </div>
                <input className="input w-28 shrink-0" type="number" aria-label={`${t("budget")}: ${label(category)}`} value={limit} onChange={(event) => setLimits({ ...limits, [category]: Number(event.target.value) })} />
              </div>
            </Card>
          );
        })}
      </section>
    </div>
  );
}

function buildAllocation(salary: number, weights: Partial<Record<Category, number>>) {
  return Object.fromEntries(categories.map((category) => [category, Math.round(salary * (weights[category] ?? 0))])) as Record<Category, number>;
}

function SummaryTile({ label, value, tone = "normal" }: { label: string; value: string; tone?: "normal" | "good" | "bad" }) {
  const toneClass = tone === "good" ? "text-emerald-500" : tone === "bad" ? "text-red-500" : "text-slate-950 dark:text-white";
  return (
    <div className="rounded-2xl bg-slate-950/[0.04] p-4 dark:bg-white/[0.05]">
      <p className="text-xs font-bold uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">{label}</p>
      <p className={`mt-2 text-xl font-black ${toneClass}`}>{value}</p>
    </div>
  );
}
