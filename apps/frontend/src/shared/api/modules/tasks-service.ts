import { api, createRecord } from "../api-instance";
import type { Completion, Task, TaskInput, Today } from "../contracts";

/** Дела, привычки и выполнение на указанную дату. */
export const tasksService = {
  list: async (kind: Task["kind"], date: string) =>
    (await api.get<Task[]>("/tasks", { params: { kind, date } })).data,
  getToday: async (date: string) =>
    (await api.get<Today>("/tasks/today", { params: { date } })).data,
  get: async (id: string, date: string) =>
    (
      await api.get<Task>(`/tasks/${encodeURIComponent(id)}`, {
        params: { date },
      })
    ).data,
  create: async (payload: TaskInput) =>
    (await createRecord<Task>("/tasks", payload)).data,
  edit: (id: string, payload: TaskInput) =>
    api.patch(`/tasks/${encodeURIComponent(id)}`, payload),
  remove: (id: string) => api.delete(`/tasks/${encodeURIComponent(id)}`),
  done: async (id: string, done: boolean, date: string) =>
    (
      await api.patch<Completion>(`/tasks/${encodeURIComponent(id)}/done`, {
        done,
        date,
      })
    ).data,
};
