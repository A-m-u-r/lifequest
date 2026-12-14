import { useMutation, useQueryClient } from "@tanstack/react-query";
import { rewardsService } from "@/shared/api";
import { errorMessage } from "@/shared/lib/mutations";
import { useToast } from "@/shared/lib/contexts/toasts-context";

/**
 * Создаёт личную награду и обновляет всё, что от неё зависит:
 * витрину, кошелёк и закреплённую награду на «Сегодня».
 */
export function useCreateReward() {
  const client = useQueryClient();
  const { getToast } = useToast();
  return useMutation({
    mutationFn: rewardsService.create,
    onSuccess: () => {
      void Promise.all([
        client.invalidateQueries({ queryKey: ["rewards"] }),
        client.invalidateQueries({ queryKey: ["wallet"] }),
        client.invalidateQueries({ queryKey: ["tasks", "today"] }),
      ]);
      // Не ждём закрытия тоста (4 секунды): сохранение не должно висеть в pending.
      getToast({ type: "success", message: "Награда добавлена" });
    },
    onError: (error) =>
      getToast({ type: "error", message: errorMessage(error) }),
  });
}
