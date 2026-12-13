import { queryOptions } from "@tanstack/react-query";
import { tasksService } from "@/shared/api";
import { localDate } from "@/shared/lib/calendar";
import type { TaskKind } from "@/shared/api";
export type { Task, TaskInput, Difficulty } from "@/shared/api";

export const todayQuery = (date = localDate()) =>
  queryOptions({
    queryKey: ["tasks", "today", date],
    queryFn: () => tasksService.getToday(date),
  });
export const tasksQuery = (kind: TaskKind, date = localDate()) =>
  queryOptions({
    queryKey: ["tasks", kind, date],
    queryFn: () => tasksService.list(kind, date),
  });
export const taskQuery = (id: string, date = localDate()) =>
  queryOptions({
    queryKey: ["tasks", "detail", id, date],
    queryFn: () => tasksService.get(id, date),
  });

export const difficulties = [
  { id: "easy", label: "Легко", xp: 20 },
  { id: "medium", label: "Средне", xp: 40 },
  { id: "hard", label: "Сложно", xp: 50 },
] as const;
export const weekdays = [
  { id: 1, label: "Пн" },
  { id: 2, label: "Вт" },
  { id: 3, label: "Ср" },
  { id: 4, label: "Чт" },
  { id: 5, label: "Пт" },
  { id: 6, label: "Сб" },
  { id: 0, label: "Вс" },
] as const;
