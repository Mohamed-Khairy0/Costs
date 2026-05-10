import { NavLink, Outlet } from "react-router-dom";
import { motion } from "framer-motion";
import { BarChart3, Bot, BrainCircuit, Landmark, LayoutDashboard, Plus, ReceiptText, Settings } from "lucide-react";
import { useAppBootstrap } from "@/hooks/useAppBootstrap";
import { useThemeSync } from "@/hooks/useTheme";
import { useTranslation } from "@/hooks/useTranslation";
import { useAppStore } from "@/store/appStore";
import { OnboardingGate } from "@/components/app/OnboardingGate";
import { PinLock } from "@/components/app/PinLock";
import { useState } from "react";
import { UserAvatar } from "@/components/app/UserAvatar";
import { NotificationCenter } from "@/components/app/NotificationCenter";
import { AppTour } from "@/components/app/AppTour";
import { QuickAddExpenseModal } from "@/components/expenses/QuickAddExpenseModal";

const navItems = [
  { to: "/dashboard", labelKey: "dashboard", icon: LayoutDashboard },
  { to: "/expenses", labelKey: "expenses", icon: ReceiptText },
  { to: "/budget", labelKey: "budget", icon: Landmark },
  { to: "/insights", labelKey: "insights", icon: BrainCircuit },
  { to: "/assistant", labelKey: "assistant", icon: Bot },
  { to: "/settings", labelKey: "settings", icon: Settings },
] as const;

export function AppLayout() {
  const ready = useAppBootstrap();
  useThemeSync();
  const { t, dir } = useTranslation();
  const settings = useAppStore((state) => state.settings);
  const [unlocked, setUnlocked] = useState(false);
  const [quickAddOpen, setQuickAddOpen] = useState(false);

  if (!ready) {
    return (
      <main className="app-bg grid min-h-screen place-items-center text-slate-950 dark:text-white">
        <div className="text-center">
          <div className="mx-auto mb-4 grid size-14 place-items-center rounded-2xl bg-emerald-500 text-xl font-black text-white shadow-glow">MP</div>
          <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">{t("loading")}</p>
        </div>
      </main>
    );
  }

  if (!settings.onboarded) {
    return <OnboardingGate />;
  }

  if (settings.pinEnabled && !unlocked && shouldLock(settings.pinLastUnlockedAt)) {
    return <PinLock onUnlock={() => setUnlocked(true)} />;
  }

  return (
    <div dir={dir} className={`app-bg app-shell safe-top min-h-screen text-slate-950 dark:text-white ${settings.screenReaderMode ? "screen-reader-mode" : ""}`}>
      <NotificationCenter />
      <AppTour />
      <QuickAddExpenseModal open={quickAddOpen} onClose={() => setQuickAddOpen(false)} />
      <aside className="fixed inset-y-0 hidden w-72 border-r border-slate-200/70 bg-white/[0.65] p-5 backdrop-blur-xl dark:border-white/[0.08] dark:bg-black/20 lg:block">
        <Logo />
        <nav className="mt-8 grid gap-2">
          {navItems.map((item) => (
            <NavItem key={item.to} {...item} label={t(item.labelKey)} />
          ))}
        </nav>
        <div className="absolute bottom-5 left-5 right-5 rounded-2xl border border-emerald-500/20 bg-emerald-500/10 p-4">
          <BarChart3 className="mb-3 size-5 text-emerald-500" />
          <p className="text-sm font-semibold">{t("offlineFirst")}</p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{t("localVault")}</p>
        </div>
      </aside>

      <main className="min-h-screen min-w-0 px-4 pb-28 pt-4 sm:px-6 lg:ms-72 lg:px-8 lg:pb-8">
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
          <Outlet />
        </motion.div>
      </main>

      <nav className="safe-bottom fixed inset-x-0 bottom-0 z-20 border-t border-slate-200/70 bg-white/[0.85] px-2 py-2 backdrop-blur-xl dark:border-white/[0.08] dark:bg-[#07100d]/90 lg:hidden">
        <div className="mx-auto grid max-w-lg grid-cols-6 gap-1">
          {navItems.map((item) => (
            <NavLink key={item.to} to={item.to} className={({ isActive }) => `flex min-h-14 flex-col items-center justify-center gap-1 rounded-2xl text-[11px] font-semibold transition ${isActive ? "bg-emerald-500 text-white shadow-glow" : "text-slate-500 dark:text-slate-400"}`}>
              <item.icon className="size-5" />
              <span>{t(item.labelKey)}</span>
            </NavLink>
          ))}
        </div>
      </nav>

      <button type="button" onClick={() => setQuickAddOpen(true)} aria-label={t("quickAddExpense")} className="fixed bottom-24 right-5 z-30 grid size-14 place-items-center rounded-full bg-emerald-500 text-white shadow-glow lg:hidden">
        <Plus className="size-6" />
      </button>
      <button type="button" onClick={() => setQuickAddOpen(true)} className="fixed bottom-6 right-6 z-30 hidden min-h-12 items-center gap-2 rounded-xl bg-emerald-500 px-4 text-sm font-bold text-white shadow-glow lg:inline-flex">
        <Plus className="size-5" aria-hidden="true" /> {t("quickAddExpense")}
      </button>
    </div>
  );
}

function shouldLock(lastUnlockedAt?: string) {
  if (!lastUnlockedAt) return true;
  return Date.now() - new Date(lastUnlockedAt).getTime() > 5 * 60 * 1000;
}

function Logo() {
  const { t } = useTranslation();
  return (
    <div className="flex items-center gap-3">
      <div className="grid size-12 place-items-center rounded-2xl bg-emerald-500 text-base font-black text-white shadow-glow">MP</div>
      <div>
        <p className="text-lg font-black tracking-tight">MoneyPilot AI</p>
        <p className="text-xs text-slate-500 dark:text-slate-400">{t("appSubtitle")}</p>
      </div>
    </div>
  );
}

function NavItem({ to, label, icon: Icon }: { to: string; label: string; icon: typeof LayoutDashboard }) {
  return (
    <NavLink to={to} className={({ isActive }) => `flex min-h-12 items-center gap-3 rounded-2xl px-4 text-sm font-semibold transition ${isActive ? "bg-emerald-500 text-white shadow-glow" : "text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-white/[0.08]"}`}>
      <Icon className="size-5" />
      {label}
    </NavLink>
  );
}
