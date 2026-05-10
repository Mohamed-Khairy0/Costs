import { ArrowLeft, ArrowRight, CheckCircle2, Gauge, Landmark, Lightbulb, ReceiptText, Settings, WalletCards, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/Button";
import { useAppStore } from "@/store/appStore";
import { useTranslation } from "@/hooks/useTranslation";

const steps = [
  { route: "/dashboard", icon: Gauge, titleKey: "tourDashboardTitle", bodyKey: "tourDashboardBody" },
  { route: "/expenses", icon: ReceiptText, titleKey: "tourExpensesTitle", bodyKey: "tourExpensesBody" },
  { route: "/budget", icon: Landmark, titleKey: "tourBudgetTitle", bodyKey: "tourBudgetBody" },
  { route: "/insights", icon: Lightbulb, titleKey: "tourInsightsTitle", bodyKey: "tourInsightsBody" },
  { route: "/settings", icon: Settings, titleKey: "tourSettingsTitle", bodyKey: "tourSettingsBody" },
] as const;

export function AppTour() {
  const { t, dir } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const settings = useAppStore((state) => state.settings);
  const updateSettings = useAppStore((state) => state.updateSettings);
  const [stepIndex, setStepIndex] = useState(0);
  const open = settings.onboarded && !settings.tourCompleted;
  const step = steps[stepIndex];
  const Icon = step.icon;
  const isLast = stepIndex === steps.length - 1;
  const progressLabel = useMemo(() => `${stepIndex + 1} / ${steps.length}`, [stepIndex]);

  useEffect(() => {
    if (open && location.pathname !== step.route) {
      navigate(step.route);
    }
  }, [location.pathname, navigate, open, step.route]);

  if (!open) return null;

  async function closeTour() {
    await updateSettings({ tourCompleted: true });
  }

  function goTo(index: number) {
    const nextIndex = Math.min(Math.max(index, 0), steps.length - 1);
    setStepIndex(nextIndex);
    navigate(steps[nextIndex].route);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end bg-slate-950/50 p-3 backdrop-blur-sm sm:items-center sm:justify-center" role="presentation">
      <section
        aria-labelledby="app-tour-title"
        aria-describedby="app-tour-body"
        role="dialog"
        aria-modal="true"
        dir={dir}
        className="w-full max-w-lg rounded-2xl border border-white/15 bg-white p-5 text-slate-950 shadow-2xl dark:bg-[#101614] dark:text-white"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="grid size-12 shrink-0 place-items-center rounded-2xl bg-emerald-500 text-white shadow-glow">
              <Icon className="size-6" aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs font-bold text-emerald-500">{t("tourStep")} {progressLabel}</p>
              <h2 id="app-tour-title" className="text-xl font-black">{t(step.titleKey)}</h2>
            </div>
          </div>
          <button type="button" onClick={() => void closeTour()} className="grid size-10 place-items-center rounded-xl bg-slate-100 text-slate-600 dark:bg-white/[0.08] dark:text-slate-200" aria-label={t("skipTour")}>
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>

        <p id="app-tour-body" className="mt-4 text-sm leading-6 text-slate-600 dark:text-slate-300">{t(step.bodyKey)}</p>

        <div className="mt-5 flex items-center gap-2" aria-hidden="true">
          {steps.map((item, index) => (
            <span key={item.route} className={`h-2 flex-1 rounded-full ${index <= stepIndex ? "bg-emerald-500" : "bg-slate-200 dark:bg-white/10"}`} />
          ))}
        </div>

        <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-[auto_1fr_auto_auto]">
          <Button variant="ghost" onClick={() => void closeTour()}>{t("skipTour")}</Button>
          <div className="hidden sm:block" />
          <Button variant="ghost" disabled={stepIndex === 0} onClick={() => goTo(stepIndex - 1)}>
            <ArrowLeft className="size-4" aria-hidden="true" /> {t("previous")}
          </Button>
          <Button onClick={() => isLast ? void closeTour() : goTo(stepIndex + 1)}>
            {isLast ? <CheckCircle2 className="size-4" aria-hidden="true" /> : <ArrowRight className="size-4" aria-hidden="true" />}
            {isLast ? t("finishTour") : t("next")}
          </Button>
        </div>

        <div className="mt-4 flex items-center gap-2 rounded-xl bg-emerald-500/10 p-3 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
          <WalletCards className="size-4 shrink-0" aria-hidden="true" />
          <span>{t("tourRestartHint")}</span>
        </div>
      </section>
    </div>
  );
}
