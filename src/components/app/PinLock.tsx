import { useState } from "react";
import { LockKeyhole } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { useAppStore } from "@/store/appStore";
import { useTranslation } from "@/hooks/useTranslation";

export function PinLock({ onUnlock }: { onUnlock: () => void }) {
  const { t } = useTranslation();
  const unlockWithPin = useAppStore((state) => state.unlockWithPin);
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");

  async function unlock() {
    if (await unlockWithPin(pin)) {
      onUnlock();
      return;
    }
    setError(t("wrongPin"));
    setPin("");
  }

  return (
    <main className="app-bg grid min-h-screen place-items-center px-4 text-slate-950 dark:text-white">
      <Card className="w-full max-w-sm text-center">
        <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-emerald-500 text-white shadow-glow">
          <LockKeyhole className="size-7" />
        </div>
        <h1 className="mt-5 text-2xl font-black">{t("lockedTitle")}</h1>
        <label className="grid gap-2">
          <span className="sr-only">{t("newPin")}</span>
          <input className="input mt-5 text-center text-xl tracking-[0.35em]" inputMode="numeric" maxLength={8} type="password" value={pin} onChange={(event) => setPin(event.target.value.replace(/\D/g, ""))} onKeyDown={(event) => event.key === "Enter" && void unlock()} aria-invalid={Boolean(error)} aria-describedby={error ? "pin-error" : undefined} />
        </label>
        {error ? <p id="pin-error" className="mt-3 text-sm font-semibold text-red-500" role="alert">{error}</p> : null}
        <Button className="mt-4 w-full" disabled={pin.length < 4} onClick={unlock}>{t("unlock")}</Button>
      </Card>
    </main>
  );
}
