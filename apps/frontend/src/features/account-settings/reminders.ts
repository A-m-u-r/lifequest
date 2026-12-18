import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { authService, settingsService, type Notifications } from "@/shared/api";
import { localDate } from "@/shared/lib/calendar";

export const remindersQuery = {
  queryKey: ["notifications"],
  queryFn: settingsService.notifications,
};

export function permission() {
  return typeof Notification === "undefined"
    ? "unsupported"
    : Notification.permission;
}

export async function enableReminders() {
  if (permission() === "default") await Notification.requestPermission();
  return permission();
}

export function due(settings: Notifications, now: Date) {
  const time = now.toTimeString().slice(0, 5);
  return (["morning", "evening"] as const).filter(
    (slot) =>
      settings[slot] &&
      settings[(slot + "Time") as "morningTime" | "eveningTime"] === time,
  );
}

async function notify(tag: string, body: string) {
  const options = { body, tag };
  try {
    new Notification("LifeQuest", options);
  } catch (error) {
    if (!navigator.serviceWorker) throw error;
    await navigator.serviceWorker.register("/reminders.js");
    const worker = await navigator.serviceWorker.ready;
    await worker.showNotification("LifeQuest", options);
  }
}

export async function deliver(
  userId: string,
  settings: Notifications,
  active: () => boolean,
) {
  if (permission() !== "granted") return;
  const now = new Date();
  for (const slot of due(settings, now)) {
    const key = "lifequest.reminder." + userId + "." + slot;
    const date = localDate(now);
    const send = async () => {
      if (!active() || localStorage.getItem(key) === date) return;
      // В другой вкладке могли сменить расписание или аккаунт.
      const [user, current] = await Promise.all([
        authService.me(),
        settingsService.notifications(),
      ]);
      const time = new Date();
      if (
        !active() ||
        user?.id !== userId ||
        localDate(time) !== date ||
        !due(current, time).includes(slot)
      )
        return;
      await notify(
        key,
        slot === "morning"
          ? "Выбери первое дело на сегодня."
          : "Пора подвести итоги дня.",
      );
      localStorage.setItem(key, date);
    };
    if (navigator.locks) await navigator.locks.request(key, send);
    else await send();
  }
}

export function Reminders({ userId }: { userId: string }) {
  const { data } = useQuery({ ...remindersQuery, refetchInterval: 60000 });
  useEffect(() => {
    if (!data) return;
    let active = true;
    const tick = () => {
      void deliver(userId, data, () => active).catch(() => {
        /* Повторим в пределах этой минуты. */
      });
    };
    tick();
    const timer = window.setInterval(tick, 15000);
    window.addEventListener("focus", tick);
    return () => {
      active = false;
      window.clearInterval(timer);
      window.removeEventListener("focus", tick);
    };
  }, [data, userId]);
  return null;
}
