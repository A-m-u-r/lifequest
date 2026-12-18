import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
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
  const mutation = useMutation({
    scope: { id: "task-completion" },
    mutationFn: (task: Task) => tasksService.done(task.id, !task.done, date),
    onMutate: async (task) => {
      await Promise.all([
        client.cancelQueries({ queryKey: ["tasks"] }),
        client.cancelQueries({ queryKey: ["hero"] }),
      ]);
      const todayKey = todayQuery(date).queryKey;
      const listKey = tasksQuery(task.kind, date).queryKey;
      const detailKey = taskQuery(task.id, date).queryKey;
      const today = client.getQueryData(todayKey);
      const list = client.getQueryData(listKey);
      const detail = client.getQueryData(detailKey);
      const hero = client.getQueryData(heroQuery.queryKey);
      const update = (item: Task) =>
        item.id === task.id ? { ...item, done: !task.done } : item;
      if (today?.items.some((item) => item.id === task.id))
        client.setQueryData(todayKey, {
          ...today,
          items: today.items.map(update),
          doneCount: today.doneCount + (task.done ? -1 : 1),
        });
      if (list) client.setQueryData(listKey, list.map(update));
      if (detail) client.setQueryData(detailKey, update(detail));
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
      return () => {
        if (today) client.setQueryData(todayKey, today);
        if (list) client.setQueryData(listKey, list);
        if (detail) client.setQueryData(detailKey, detail);
        if (hero) client.setQueryData(heroQuery.queryKey, hero);
      };
    },
    onSuccess: (result) => {
      rememberReaction(
        client,
        result.levelUp
          ? "LevelUp"
          : result.dayComplete
            ? "StreakReward"
            : result.task.done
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
    onError: (error, _task, rollback) => {
      rollback?.();
      getToast({ type: "error", message: errorMessage(error) });
    },
    onSettled: async () => {
      await Promise.all(
        [["tasks"], ["hero"], ["wallet"], ["streak"], ["rewards"]].map(
          (queryKey) => client.invalidateQueries({ queryKey }),
        ),
      );
    },
  });
  return {
    toggle: mutation.mutate,
    pending: mutation.isPending,
    result: feedback[0]?.result,
    showModal: feedback[0]?.kind,
    dismiss: () => setFeedback((queue) => queue.slice(1)),
  };
}
