import { AsyncLocalStorage } from "node:async_hooks";
export const calendarZone = new AsyncLocalStorage<string>();

export function localDate(value = new Date()): string {
  const zone = calendarZone.getStore();
  if (zone)
    return new Intl.DateTimeFormat("sv-SE", {
      timeZone: zone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(value);
  return [
    value.getFullYear(),
    String(value.getMonth() + 1).padStart(2, "0"),
    String(value.getDate()).padStart(2, "0"),
  ].join("-");
}

export function shiftDate(date: string, offset: number) {
  const value = new Date(date + "T12:00:00Z");
  value.setUTCDate(value.getUTCDate() + offset);
  return value.toISOString().slice(0, 10);
}

/** День недели по календарной дате, воскресенье — 0. */
export function weekday(date: string): number {
  return new Date(`${date}T12:00:00`).getDay();
}

/** Понедельник недели, содержащей дату. */
export function startOfWeek(date: string): string {
  return shiftDate(date, -((weekday(date) + 6) % 7));
}
