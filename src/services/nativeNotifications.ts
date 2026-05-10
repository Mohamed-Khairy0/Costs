import { Capacitor } from "@capacitor/core";
import { LocalNotifications } from "@capacitor/local-notifications";
import type { AppNotification, Language } from "@/types/finance";
import { randomNotificationDraft } from "@/services/notificationEngine";

const DAILY_REMINDER_BASE_ID = 730_000;

export async function scheduleNativeNotification(notification: AppNotification) {
  if (!canUseNativeNotifications()) return;
  const allowed = await ensureNotificationPermission();
  if (!allowed) return;

  await LocalNotifications.schedule({
    notifications: [{
      id: numericId(notification.id),
      title: notification.title,
      body: notification.body,
      schedule: { at: new Date(Date.now() + 1200) },
    }],
  });
}

export async function scheduleDailyNativeReminders(language: Language) {
  if (!canUseNativeNotifications()) return;
  const allowed = await ensureNotificationPermission();
  if (!allowed) return;

  await LocalNotifications.cancel({
    notifications: Array.from({ length: 7 }, (_, index) => ({ id: DAILY_REMINDER_BASE_ID + index })),
  });

  await LocalNotifications.schedule({
    notifications: Array.from({ length: 7 }, (_, index) => {
      const draft = randomNotificationDraft({ language }, index % 3 === 0 ? "recommendation" : "tip");
      return {
        id: DAILY_REMINDER_BASE_ID + index,
        title: draft.title,
        body: draft.body,
        schedule: { at: nextReminderDate(index) },
      };
    }),
  });
}

export async function cancelDailyNativeReminders() {
  if (!canUseNativeNotifications()) return;
  await LocalNotifications.cancel({
    notifications: Array.from({ length: 7 }, (_, index) => ({ id: DAILY_REMINDER_BASE_ID + index })),
  });
}

function canUseNativeNotifications() {
  return Capacitor.isNativePlatform();
}

async function ensureNotificationPermission() {
  const current = await LocalNotifications.checkPermissions();
  if (current.display === "granted") return true;
  const requested = await LocalNotifications.requestPermissions();
  return requested.display === "granted";
}

function nextReminderDate(offsetDays: number) {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays + 1);
  date.setHours(20, 30, 0, 0);
  return date;
}

function numericId(id: string) {
  let hash = 0;
  for (const char of id) {
    hash = ((hash << 5) - hash + char.charCodeAt(0)) | 0;
  }
  return Math.abs(hash % 1_000_000) + 10_000;
}
