import { streakService } from "@/shared/api";
import { useApiMutation } from "@/shared/lib/mutations";

export function useFreeze() {
  return useApiMutation(
    streakService.freeze,
    [["streak"], ["hero"]],
    "Заморозка включена",
  );
}
export function useVacation() {
  return useApiMutation(
    streakService.vacation,
    [["streak"], ["hero"]],
    "Режим каникул включён",
  );
}
export function useEndVacation() {
  return useApiMutation(
    streakService.endVacation,
    [["streak"], ["hero"]],
    "Каникулы завершены",
  );
}
export function useRestoreLoad() {
  return useApiMutation(
    streakService.restoreLoad,
    [["streak"], ["tasks"]],
    "Обычная нагрузка восстановлена",
  );
}
export function useReduceLoad() {
  return useApiMutation(
    streakService.reduceLoad,
    [["streak"], ["tasks"]],
    "Нагрузка снижена",
  );
}
export function useAcknowledgeReturn() {
  return useApiMutation(streakService.acknowledgeReturn, [["streak"]]);
}
