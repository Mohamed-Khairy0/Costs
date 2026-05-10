import { Bell, Download, KeyRound, Moon, Plus, Sun, Trash2, Upload } from "lucide-react";
import { useRef, useState } from "react";
import { FileText } from "lucide-react";
import { Map } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { useAppStore } from "@/store/appStore";
import { useTranslation } from "@/hooks/useTranslation";
import { UserAvatar } from "@/components/app/UserAvatar";
import { openPrintableReport } from "@/services/reportExport";

export function SettingsPage() {
  const { t } = useTranslation();
  const settings = useAppStore((state) => state.settings);
  const setTheme = useAppStore((state) => state.setTheme);
  const setLanguage = useAppStore((state) => state.setLanguage);
  const updateSettings = useAppStore((state) => state.updateSettings);
  const setPin = useAppStore((state) => state.setPin);
  const exportData = useAppStore((state) => state.exportData);
  const importData = useAppStore((state) => state.importData);
  const clearAllData = useAppStore((state) => state.clearAllData);
  const economy = useAppStore((state) => state.economy);
  const expenses = useAppStore((state) => state.expenses);
  const budget = useAppStore((state) => state.budget);
  const goals = useAppStore((state) => state.goals);
  const addGoal = useAppStore((state) => state.addGoal);
  const updateGoal = useAppStore((state) => state.updateGoal);
  const deleteGoal = useAppStore((state) => state.deleteGoal);
  const fileRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState("");
  const [pin, setPinValue] = useState("");
  const [name, setName] = useState(settings.displayName ?? "");
  const [goalName, setGoalName] = useState("");
  const [goalTarget, setGoalTarget] = useState(0);
  const [goalCurrent, setGoalCurrent] = useState(0);
  const [goalProgress, setGoalProgress] = useState<Record<string, number>>({});

  async function downloadBackup() {
    const data = await exportData();
    const blob = new Blob([data], { type: "application/json" });
    const fileName = `moneypilot-backup-${Date.now()}.json`;
    const file = new File([blob], fileName, { type: "application/json" });
    if (navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file], title: "MoneyPilot AI backup" });
      setMessage(t("backupReady"));
      return;
    }
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = fileName;
    anchor.click();
    URL.revokeObjectURL(url);
    setMessage(t("backupReady"));
  }

  async function restore(file: File) {
    await importData(await file.text());
    setMessage(t("backupRestored"));
  }

  function exportReport() {
    const opened = openPrintableReport({ expenses, budget, goals, economy, language: settings.language });
    setMessage(opened ? t("reportOpened") : t("reportBlocked"));
  }

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <header>
        <h1 className="text-3xl font-black">{t("settings")}</h1>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">{t("settingsSubtitle")}</p>
      </header>

      <Card>
        <h2 className="text-lg font-bold">{t("profile")}</h2>
        <div className="mt-4 flex items-center gap-3">
          <UserAvatar name={name || settings.displayName} size="lg" />
          <div className="grid flex-1 gap-3 sm:grid-cols-[1fr_auto]">
            <label>
              <span className="sr-only">{t("yourName")}</span>
              <input className="input" value={name} placeholder={t("yourName")} onChange={(event) => setName(event.target.value)} />
            </label>
            <Button onClick={() => void updateSettings({ displayName: name.trim() })}>{t("saveName")}</Button>
          </div>
        </div>
      </Card>

      <Card>
        <h2 className="text-lg font-bold">{t("personalGoals")}</h2>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">{t("personalGoalsSubtitle")}</p>
        <div className="mt-4 grid gap-3 md:grid-cols-[1fr_140px_140px_auto]">
          <label>
            <span className="sr-only">{t("goalName")}</span>
            <input className="input" value={goalName} placeholder={t("goalName")} onChange={(event) => setGoalName(event.target.value)} />
          </label>
          <label>
            <span className="sr-only">{t("targetAmount")}</span>
            <input className="input" type="number" value={goalTarget} onChange={(event) => setGoalTarget(Number(event.target.value))} placeholder={t("targetAmount")} />
          </label>
          <label>
            <span className="sr-only">{t("savedSoFar")}</span>
            <input className="input" type="number" value={goalCurrent} onChange={(event) => setGoalCurrent(Number(event.target.value))} placeholder={t("savedSoFar")} />
          </label>
          <Button disabled={!goalName || goalTarget <= 0} onClick={() => void addGoal({ name: goalName, targetAmount: goalTarget, currentAmount: goalCurrent }).then(() => { setGoalName(""); setGoalTarget(0); setGoalCurrent(0); })}>
            <Plus className="size-4" /> {t("add")}
          </Button>
        </div>
        <div className="mt-4 grid gap-3">
          {goals.map((goal) => (
            <div key={goal.id} className="rounded-2xl bg-slate-950/[0.04] p-4 dark:bg-white/[0.05]">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="font-black">{goal.name}</p>
                  <p className="text-sm text-slate-500 dark:text-slate-400">{t("savedSoFar")}: {goal.currentAmount.toLocaleString("en-EG")} / {t("targetAmount")}: {goal.targetAmount.toLocaleString("en-EG")} EGP</p>
                </div>
                <Button variant="ghost" className="text-red-500" onClick={() => void deleteGoal(goal.id)}>{t("delete")}</Button>
              </div>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
                <div className="h-full rounded-full bg-emerald-500" style={{ width: `${Math.min(100, (goal.currentAmount / Math.max(1, goal.targetAmount)) * 100)}%` }} />
              </div>
              <div className="mt-3 grid gap-2 sm:grid-cols-[1fr_auto_auto_auto]">
                <label className="grid gap-1 text-xs font-bold text-slate-500 dark:text-slate-400">
                  {t("savedSoFar")}
                  <span className="sr-only">{`${t("goalCurrent")}: ${goal.name}`}</span>
                  <input className="input" type="number" value={goal.currentAmount} onChange={(event) => void updateGoal(goal.id, { currentAmount: Number(event.target.value) })} />
                </label>
                <label className="grid gap-1 text-xs font-bold text-slate-500 dark:text-slate-400">
                  {t("addProgress")}
                  <input className="input w-full sm:w-32" type="number" value={goalProgress[goal.id] || ""} onChange={(event) => setGoalProgress({ ...goalProgress, [goal.id]: Number(event.target.value) })} placeholder={t("progressAmount")} />
                </label>
                <Button className="self-end" variant="ghost" disabled={!goalProgress[goal.id]} onClick={() => {
                  const amount = goalProgress[goal.id] ?? 0;
                  void updateGoal(goal.id, { currentAmount: goal.currentAmount + amount });
                  setGoalProgress({ ...goalProgress, [goal.id]: 0 });
                }}>{t("add")}</Button>
                <span className="rounded-xl bg-emerald-500/10 px-3 py-3 text-sm font-bold text-emerald-500">{Math.round((goal.currentAmount / Math.max(1, goal.targetAmount)) * 100)}%</span>
              </div>
              <p className="mt-2 text-xs font-semibold text-slate-500 dark:text-slate-400">{t("goalProgressHelp")}</p>
            </div>
          ))}
        </div>
      </Card>

      <Card>
        <h2 className="text-lg font-bold">{t("appearance")}</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <Button variant={settings.theme === "dark" ? "primary" : "ghost"} onClick={() => void setTheme("dark")}><Moon className="size-4" /> {t("dark")}</Button>
          <Button variant={settings.theme === "light" ? "primary" : "ghost"} onClick={() => void setTheme("light")}><Sun className="size-4" /> {t("light")}</Button>
        </div>
      </Card>

      <Card>
        <h2 className="text-lg font-bold">{t("language")}</h2>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <Button variant={settings.language === "en" ? "primary" : "ghost"} onClick={() => void setLanguage("en")}>English</Button>
          <Button variant={settings.language === "ar" ? "primary" : "ghost"} onClick={() => void setLanguage("ar")}>العربية</Button>
        </div>
      </Card>

      <Card>
        <h2 className="text-lg font-bold">{t("accessibility")}</h2>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">{t("accessibilitySubtitle")}</p>
        <Button className="mt-4" variant={settings.screenReaderMode ? "primary" : "ghost"} onClick={() => void updateSettings({ screenReaderMode: !settings.screenReaderMode })}>
          {settings.screenReaderMode ? t("enabled") : t("disabled")}
        </Button>
      </Card>

      <Card>
        <h2 className="text-lg font-bold">{t("guidedTour")}</h2>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">{t("guidedTourSubtitle")}</p>
        <Button className="mt-4" variant="secondary" onClick={() => void updateSettings({ tourCompleted: false })}>
          <Map className="size-4" /> {t("restartTour")}
        </Button>
      </Card>

      <Card>
        <h2 className="text-lg font-bold">{t("security")}</h2>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">{t("securitySubtitle")}</p>
        <div className="mt-4 rounded-2xl bg-slate-950/[0.04] p-4 text-sm font-semibold dark:bg-white/[0.05]">{t("biometricPlaceholder")}: {settings.biometricEnabled ? t("enabled") : t("disabled")}</div>
        <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_auto_auto]">
          <label>
            <span className="sr-only">{t("newPin")}</span>
            <input className="input" inputMode="numeric" maxLength={8} placeholder={t("newPin")} type="password" value={pin} onChange={(event) => setPinValue(event.target.value.replace(/\D/g, ""))} />
          </label>
          <Button disabled={pin.length < 4} onClick={() => void setPin(pin).then(() => setPinValue(""))}><KeyRound className="size-4" /> {t("setPin")}</Button>
          <Button variant="ghost" onClick={() => void updateSettings({ pinEnabled: false, pinHash: undefined })}>{t("disable")}</Button>
        </div>
      </Card>

      <Card>
        <h2 className="text-lg font-bold">{t("notifications")}</h2>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">{t("notificationsSubtitle")}</p>
        <Button className="mt-4" variant={settings.alertsEnabled ? "primary" : "ghost"} onClick={() => void updateSettings({ alertsEnabled: !settings.alertsEnabled })}>
          <Bell className="size-4" /> {settings.alertsEnabled ? t("enabled") : t("disabled")}
        </Button>
      </Card>

      <Card>
        <h2 className="text-lg font-bold">{t("apiStatus")}</h2>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">{t("apiStatusDetail")}</p>
        <p className="mt-3 rounded-2xl bg-emerald-500/10 p-4 text-sm font-semibold text-emerald-500">{t("liveCurrencies")}</p>
        <div className="mt-3 rounded-2xl bg-slate-950/[0.04] p-4 text-sm font-semibold dark:bg-white/[0.05]">
          {t("marketStatus")}: {t((economy?.source ?? "offline") as "live" | "cached" | "offline")}
        </div>
      </Card>

      <Card>
        <h2 className="text-lg font-bold">{t("data")}</h2>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">{t("dataSubtitle")}</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Button variant="secondary" onClick={exportReport}><FileText className="size-4" /> {t("exportReportPdf")}</Button>
          <Button variant="ghost" onClick={downloadBackup}><Download className="size-4" /> {t("exportJson")}</Button>
          <Button variant="ghost" onClick={() => fileRef.current?.click()}><Upload className="size-4" /> {t("restore")}</Button>
          <Button variant="danger" onClick={() => void clearAllData()}><Trash2 className="size-4" /> {t("clearData")}</Button>
        </div>
        <input ref={fileRef} hidden type="file" accept="application/json" aria-label={t("restore")} onChange={(event) => event.target.files?.[0] && void restore(event.target.files[0])} />
        {message ? <p className="mt-3 text-sm font-semibold text-emerald-500" role="status">{message}</p> : null}
      </Card>
    </div>
  );
}
