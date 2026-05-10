import { useState } from "react";
import { ShieldCheck, WalletCards } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { useAppStore } from "@/store/appStore";
import { useTranslation } from "@/hooks/useTranslation";
import type { Category } from "@/types/finance";
import { defaultBudget } from "@/data/seed";

export function OnboardingGate() {
  const { t } = useTranslation();
  const completeOnboarding = useAppStore((state) => state.completeOnboarding);
  const setPin = useAppStore((state) => state.setPin);
  const [name, setName] = useState("");
  const [salary, setSalary] = useState(0);
  const [goal, setGoal] = useState(0);
  const [categoryLimits, setCategoryLimits] = useState<Partial<Record<Category, number>>>({});
  const [pin, setPinValue] = useState("");

  async function start() {
    const nextLimits = { ...defaultBudget.categoryLimits, ...categoryLimits } as Record<Category, number>;
    await completeOnboarding({ monthlySalary: salary, savingsGoal: goal, categoryLimits: nextLimits }, { displayName: name.trim() });
    if (pin.length >= 4) {
      await setPin(pin);
    }
  }

  function applyQuickSetup() {
    const nextGoal = Math.round(salary * 0.2);
    setGoal(nextGoal);
    setCategoryLimits({
      Rent: Math.round(salary * 0.28),
      Food: Math.round(salary * 0.18),
      Transport: Math.round(salary * 0.08),
      Bills: Math.round(salary * 0.08),
      Health: Math.round(salary * 0.06),
      Education: Math.round(salary * 0.05),
      Entertainment: Math.round(salary * 0.05),
      Shopping: Math.round(salary * 0.06),
      Subscriptions: Math.round(salary * 0.02),
      Other: Math.round(salary * 0.04),
    });
  }

  return (
    <main className="app-bg grid min-h-screen place-items-center px-4 text-slate-950 dark:text-white">
      <Card className="w-full max-w-md">
        <div className="grid size-14 place-items-center rounded-2xl bg-emerald-500 text-white shadow-glow">
          <WalletCards className="size-7" />
        </div>
        <h1 className="mt-5 text-3xl font-black">MoneyPilot AI</h1>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">{t("onboardingSubtitle")}</p>
        <div className="mt-5 grid gap-3">
          <label className="grid gap-2 text-sm font-semibold">{t("yourName")}<input className="input" value={name} placeholder={t("exampleName")} onChange={(event) => setName(event.target.value)} /></label>
          <label className="grid gap-2 text-sm font-semibold">{t("monthlySalary")}<input className="input" type="number" value={salary} onChange={(event) => setSalary(Number(event.target.value))} /></label>
          <label className="grid gap-2 text-sm font-semibold">{t("savingsGoal")}<input className="input" type="number" value={goal} onChange={(event) => setGoal(Number(event.target.value))} /></label>
          <Button type="button" variant="ghost" disabled={salary <= 0} onClick={applyQuickSetup}>{t("applyStarterBudget")}</Button>
          <label className="grid gap-2 text-sm font-semibold">{t("optionalPin")}<input className="input" inputMode="numeric" maxLength={8} type="password" value={pin} onChange={(event) => setPinValue(event.target.value.replace(/\D/g, ""))} /></label>
        </div>
        <Button className="mt-5 w-full" onClick={start}><ShieldCheck className="size-4" /> {t("start")}</Button>
      </Card>
    </main>
  );
}
