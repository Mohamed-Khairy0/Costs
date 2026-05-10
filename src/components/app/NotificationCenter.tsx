import { Bell, Check, Lightbulb, Megaphone, Newspaper, Sparkles, Trash2, TrendingUp, X } from "lucide-react";
import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { Button } from "@/components/ui/Button";
import { useAppStore } from "@/store/appStore";
import type { AppNotification } from "@/types/finance";
import { useTranslation } from "@/hooks/useTranslation";

export function NotificationCenter() {
  const { t } = useTranslation();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const notifications = useAppStore((state) => state.notifications);
  const latestToast = useAppStore((state) => state.latestToast);
  const markNotificationRead = useAppStore((state) => state.markNotificationRead);
  const clearNotifications = useAppStore((state) => state.clearNotifications);
  const dismissToast = useAppStore((state) => state.dismissToast);
  const maybeAddPeriodicNotification = useAppStore((state) => state.maybeAddPeriodicNotification);
  const unread = notifications.filter((item) => !item.readAt).length;

  useEffect(() => {
    if (!latestToast) return;
    const timeout = window.setTimeout(dismissToast, 6500);
    return () => window.clearTimeout(timeout);
  }, [latestToast, dismissToast]);

  useEffect(() => {
    const notify = () => {
      if (document.visibilityState === "visible") {
        void maybeAddPeriodicNotification();
      }
    };
    const interval = window.setInterval(notify, 10 * 60 * 1000);
    return () => window.clearInterval(interval);
  }, [maybeAddPeriodicNotification]);

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  return (
    <>
      <button
        className="fixed end-4 top-[calc(env(safe-area-inset-top)+1rem)] z-40 grid size-12 place-items-center rounded-2xl border border-slate-200/70 bg-white/[0.82] text-slate-700 shadow-xl backdrop-blur-xl transition hover:scale-[1.02] dark:border-white/[0.08] dark:bg-[#07100d]/90 dark:text-white"
        onClick={() => setOpen((value) => !value)}
        aria-label={t("notifications")}
      >
        <Bell className="size-5" />
        {unread > 0 ? <span className="absolute -right-1 -top-1 grid min-w-5 place-items-center rounded-full bg-emerald-500 px-1 text-[11px] font-black text-white">{unread}</span> : null}
      </button>

      {open ? (
        <div className="fixed end-4 top-[calc(env(safe-area-inset-top)+5rem)] z-40 w-[min(24rem,calc(100vw-2rem))] rounded-3xl border border-slate-200/70 bg-white/[0.92] p-4 shadow-2xl backdrop-blur-xl dark:border-white/[0.08] dark:bg-[#07100d]/95" role="dialog" aria-modal="false" aria-labelledby="notification-inbox-title">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p id="notification-inbox-title" className="text-lg font-black">{t("notificationInbox")}</p>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">{notifications.length} {t("notifications")}</p>
            </div>
            <button className="grid size-9 place-items-center rounded-xl bg-slate-950/[0.04] dark:bg-white/[0.08]" onClick={() => setOpen(false)} aria-label={t("cancel")}>
              <X className="size-4" />
            </button>
          </div>

          <div className="mt-4 max-h-[60vh] space-y-3 overflow-y-auto pe-1">
            {notifications.length === 0 ? (
              <div className="rounded-2xl bg-slate-950/[0.04] p-5 text-center text-sm font-semibold text-slate-500 dark:bg-white/[0.05] dark:text-slate-400">
                {t("noNotifications")}
              </div>
            ) : notifications.map((notification) => (
              <NotificationItem key={notification.id} notification={notification} onRead={() => void markNotificationRead(notification.id)} />
            ))}
          </div>

          {notifications.length > 0 ? (
            <Button className="mt-4 w-full" variant="ghost" onClick={() => void clearNotifications()}>
              <Trash2 className="size-4" /> {t("clearNotifications")}
            </Button>
          ) : null}
        </div>
      ) : null}

      {latestToast ? <NotificationToast notification={latestToast} onClose={dismissToast} /> : null}
    </>
  );
}

function NotificationItem({ notification, onRead }: { notification: AppNotification; onRead: () => void }) {
  const { t } = useTranslation();
  const Icon = iconFor(notification.kind);
  return (
    <div className={`rounded-2xl border p-3 ${notification.readAt ? "border-transparent bg-slate-950/[0.04] dark:bg-white/[0.05]" : "border-emerald-500/30 bg-emerald-500/10"}`}>
      <div className="flex gap-3">
        <div className={`grid size-10 shrink-0 place-items-center rounded-xl ${toneClass(notification.tone)}`}><Icon className="size-4" /></div>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <p className="font-black">{notification.title}</p>
            {!notification.readAt ? (
              <button className="grid size-8 shrink-0 place-items-center rounded-xl bg-white/70 text-emerald-600 dark:bg-black/20" onClick={onRead} title={t("markRead")} aria-label={t("markRead")}>
                <Check className="size-4" />
              </button>
            ) : null}
          </div>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{notification.body}</p>
          <p className="mt-2 text-xs font-semibold text-slate-400">{new Date(notification.createdAt).toLocaleString("en-EG")}</p>
        </div>
      </div>
    </div>
  );
}

function NotificationToast({ notification, onClose }: { notification: AppNotification; onClose: () => void }) {
  const { t } = useTranslation();
  const Icon = iconFor(notification.kind);
  return (
    <div className="fixed inset-x-4 top-[calc(env(safe-area-inset-top)+1rem)] z-50 mx-auto w-auto max-w-[30rem] rounded-3xl border border-white/30 bg-white/[0.92] p-4 shadow-2xl backdrop-blur-xl dark:border-white/[0.08] dark:bg-[#07100d]/95" role="status">
      <div className="flex gap-3">
        <div className={`grid size-11 shrink-0 place-items-center rounded-2xl ${toneClass(notification.tone)}`}><Icon className="size-5" /></div>
        <div className="min-w-0 flex-1">
          <p className="font-black">{notification.title}</p>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{notification.body}</p>
        </div>
        <button className="grid size-8 shrink-0 place-items-center rounded-xl bg-slate-950/[0.04] dark:bg-white/[0.08]" onClick={onClose} aria-label={t("cancel")}>
          <X className="size-4" />
        </button>
      </div>
    </div>
  );
}

function iconFor(kind: AppNotification["kind"]) {
  if (kind === "market") return Newspaper;
  if (kind === "investment") return TrendingUp;
  if (kind === "motivation") return Sparkles;
  if (kind === "recommendation") return Megaphone;
  return Lightbulb;
}

function toneClass(tone: AppNotification["tone"]) {
  if (tone === "positive") return "bg-emerald-500/12 text-emerald-500";
  if (tone === "warning") return "bg-yellow-400/14 text-yellow-600 dark:text-yellow-300";
  if (tone === "critical") return "bg-red-500/12 text-red-500";
  return "bg-slate-500/12 text-slate-500 dark:text-slate-300";
}
