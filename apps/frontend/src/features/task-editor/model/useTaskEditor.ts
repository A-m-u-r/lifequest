import { tasksService } from "@/shared/api";
import type { TaskInput } from "@/shared/api";
import { useApiMutation } from "@/shared/lib/mutations";

/** Создание дела или привычки, редактирование и удаление. */
export function useSaveTask(id?: string) {
  return useApiMutation(
    async (payload: TaskInput) => {
      if (id) return tasksService.edit(id, payload);
      return tasksService.create(payload);
    },
    [["tasks"], ["hero"], ["goals"]],
    id ? "Изменения сохранены" : "Дело добавлено",
  );
}

export function useDeleteTask() {
  return useApiMutation(
    tasksService.remove,
    [["tasks"], ["hero"], ["wallet"], ["streak"], ["rewards"]],
    "Дело удалено",
  );
}
