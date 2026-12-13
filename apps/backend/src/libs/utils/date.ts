/** Дата в локальном календаре пользователя. */
export function localDate(value = new Date()): string {
  const year = value.getFullYear();
  const month = String(value.getMonth() + 1).padStart(2, "0");
  const day = String(value.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/** Смещение даты без перескока через границу часового пояса. */
export function shiftDate(date: string, offset: number): string {
  const value = new Date(`${date}T12:00:00`);
  value.setDate(value.getDate() + offset);
  return localDate(value);
}

/** День недели по календарной дате, воскресенье — 0. */
export function weekday(date: string): number {
  return new Date(`${date}T12:00:00`).getDay();
}

/** Понедельник недели, содержащей дату. */
export function startOfWeek(date: string): string {
  return shiftDate(date, -((weekday(date) + 6) % 7));
}
