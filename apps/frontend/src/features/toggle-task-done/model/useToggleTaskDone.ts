import { isAxiosError } from "axios";
import { useState } from "react";
import {
  useMutation,
  useMutationState,
  useQueryClient,
} from "@tanstack/react-query";
import { heroQuery, rememberReaction } from "@/entities/hero";
import { tasksQuery, taskQuery, todayQuery } from "@/entities/task";
import { walletQuery } from "@/entities/wallet";
import { tasksService } from "@/shared/api";
import type { Completion, Task } from "@/shared/api";
import { useToast } from "@/shared/lib/contexts/toasts-context";
import { errorMessage } from "@/shared/lib/mutations";

type Feedback = { kind: "level" | "day"; result: Completion };

/** Оптимистично меняет отметку, применяет серверный прогресс и откатывает ошибку. */
export function useToggleTaskDone(date: string) {
  const client = useQueryClient();
  const { getToast } = useToast();
  const [feedback, setFeedback] = useState<Feedback[]>([]);
  const mutationKey = ["task-completion", date] as const;
  const pendingIds = useMutationState({
    filters: { mutationKey, status: "pending" },
    select: (mutation) => (mutation.state.variables as Task).id,
  });

  // Для каждого изменения берём текущий список: пока запрос в очереди,
  // пользователь может успеть отметить ещё несколько дел.
  function setDone(task: Task, done: boolean) {
    const update = (item: Task) =>
      item.id === task.id && item.done !== done ? { ...item, done } : item;
    client.setQueryData(todayQuery(date).queryKey, (today) => {
      const current = today?.items.find((item) => item.id === task.id);
      if (!today || !current || current.done === done) return today;
      return {
        ...today,
        items: today.items.map(update),
        doneCount: today.doneCount + (done ? 1 : -1),
      };
    });
    client.setQueryData(tasksQuery(task.kind, date).queryKey, (list) =>
      list?.map(update),
    );
    client.setQueryData(
      taskQuery(task.id, date).queryKey,
      (item) => item && update(item),
    );
  }

  const mutation = useMutation({
    mutationKey,
    scope: { id: "task-completion" },
    onMutate: async (task: Task) => {
      await client.cancelQueries({ queryKey: ["tasks"] });
      setDone(task, !task.done);
    },
    // Опыт меняем в порядке отправки запросов, чтобы ответ предыдущего
    // дела не затёр прибавку за следующее.
    mutationFn: async (task: Task) => {
      await client.cancelQueries({ queryKey: ["hero"] });
      const hero = client.getQueryData(heroQuery.queryKey);
      if (hero)
        client.setQueryData(heroQuery.queryKey, {
          ...hero,
          xp: Math.max(
            0,
            Math.min(
              hero.xpToNext,
              hero.xp + (task.done ? -task.xpReward : task.xpReward),
            ),
          ),
        });
      try {
        return await tasksService.done(task.id, !task.done, date);
      } catch (error) {
        if (hero) client.setQueryData(heroQuery.queryKey, hero);
        throw error;
      }
    },
    onSuccess: (result) => {
      if (result.earned)
        getToast({
          type: "success",
          message: `+${result.earned.xp} XP · +${result.earned.coins} монет`,
        });
      rememberReaction(
        client,
        result.levelUp
          ? "LevelUp"
          : result.dayComplete
            ? "StreakReward"
            : result.earned
              ? "TaskSuccess"
              : null,
      );
      client.setQueryData(heroQuery.queryKey, result.hero);
      client.setQueryData(walletQuery.queryKey, result.wallet);
      const next: Feedback[] = [];
      if (result.levelUp) next.push({ kind: "level", result });
      if (result.dayComplete) next.push({ kind: "day", result });
      if (next.length) setFeedback((queue) => [...queue, ...next]);
    },
    onError: async (error, task) => {
      if (
        isAxiosError(error) &&
        (!error.response || error.response.status >= 500)
      ) {
        const actual = await tasksService
          .get(task.id, date)
          .catch(() => undefined);
        setDone(task, actual?.done ?? task.done);
        getToast({
          type: actual?.done === !task.done ? "success" : "info",
          message: actual
            ? actual.done
              ? "Выполнение подтверждено."
              : "Отметки нет."
            : "Не удалось проверить отметку. Проверь её после восстановления связи.",
        });
        return;
      }
      setDone(task, task.done);
      getToast({ type: "error", message: errorMessage(error) });
    },
    onSettled: async () => {
      // Промежуточный ответ сервера ещё не содержит отметок из очереди.
      if (client.isMutating({ mutationKey: ["task-completion"] }) > 1) return;
      await Promise.all(
        [["tasks"], ["hero"], ["wallet"], ["streak"], ["rewards"]].map(
          (queryKey) => client.invalidateQueries({ queryKey }),
        ),
      );
    },
  });
  return {
    toggle: mutation.mutate,
    pending: pendingIds.length > 0,
    pendingIds,
    latest: mutation.data,
    result: feedback[0]?.result,
    showModal: feedback[0]?.kind,
    dismiss: () => setFeedback((queue) => queue.slice(1)),
  };
}
