import { useNavigate } from "react-router";
import { useRefreshSession } from "@/entities/auth";
import { settingsService } from "@/shared/api";
import { useApiMutation } from "@/shared/lib/mutations";

/** Сохранение времени и состояния напоминаний. */
export function useSaveNotifications() {
  return useApiMutation(
    settingsService.saveNotifications,
    [["notifications"]],
    "Напоминания сохранены",
  );
}

/** Скачивание копии данных и удаление аккаунта с подтверждением. */
export function useAccountSettings() {
  const refresh = useRefreshSession();
  const navigate = useNavigate();
  const download = useApiMutation(async () => {
    const account = await settingsService.exportAccount();
    const browserUrl = URL.createObjectURL(
      new Blob([JSON.stringify(account, null, 2)], {
        type: "application/json",
      }),
    );
    const link = document.createElement("a");
    link.href = browserUrl;
    link.download = "lifequest-export.json";
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(browserUrl), 1000);
  });
  const remove = useApiMutation(async () => {
    await settingsService.deleteAccount();
    await refresh();
    navigate("/welcome", { replace: true });
  });
  return { download, remove };
}
