import { isAxiosError } from "axios";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/shared/lib/contexts/toasts-context";

/** Текст отказа API, пригодный для отображения в форме. */
export function errorMessage(error: unknown) {
  if (isAxiosError<{ message?: string }>(error)) {
    const message = error.response?.data?.message;
    if (typeof message === "string" && message) return message;
    if (error.response?.status === 401) return "Войдите в аккаунт повторно.";
    if (error.response?.status === 403)
      return "Доступ к этому действию закрыт.";
    if (error.response?.status === 404) return "Запись не найдена.";
  }
  return "Не удалось выполнить действие. Попробуйте ещё раз.";
}

/** Мутация с сообщением об ошибке и обновлением связанных запросов. */
export function useApiMutation<Result, Variables>(
  mutationFn: (variables: Variables) => Promise<Result>,
  keys: readonly (readonly string[])[] = [],
  success?: string,
) {
  const client = useQueryClient();
  const { getToast } = useToast();
  return useMutation({
    mutationFn,
    onSuccess: async () => {
      await Promise.all(
        keys.map((queryKey) => client.invalidateQueries({ queryKey })),
      );
      if (success) getToast({ type: "success", message: success });
    },
    onError: (error) =>
      void getToast({ type: "error", message: errorMessage(error) }),
  });
}
