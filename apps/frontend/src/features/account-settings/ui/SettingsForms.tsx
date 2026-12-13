import { useQuery } from "@tanstack/react-query";
import { Controller, useForm, useWatch } from "react-hook-form";
import { Button } from "@repo/ui/atoms/button";
import { Input } from "@repo/ui/atoms/input";
import styles from "./SettingsForms.module.css";
import { useDisclosure } from "@repo/ui/hooks/use-disclosure";
import { useLogout } from "@/features/logout";
import { settingsService } from "@/shared/api";
import type { Notifications, User } from "@/shared/api";
import { ActionDialog } from "@/shared/ui/action-dialog";
import { QueryState } from "@/shared/ui/query-state";
import { Panel, screenCss as css } from "@/shared/ui/screen";
import {
  useAccountSettings,
  useSaveNotifications,
} from "../model/useAccountSettings";

const reminders = [
  { active: "morning", time: "morningTime", label: "Утренний план" },
  { active: "evening", time: "eveningTime", label: "Вечерние итоги" },
] as const;

function RemindersForm({ initial }: { initial: Notifications }) {
  const form = useForm<Notifications>({ defaultValues: initial });
  const save = useSaveNotifications();
  const values = useWatch({ control: form.control });
  return (
    <form
      className={styles.reminders}
      onSubmit={form.handleSubmit((data) =>
        save.mutate(data, { onSuccess: () => form.reset(data) }),
      )}
    >
      {reminders.map(({ active, time, label }) => (
        <div className={styles.reminder} key={active}>
          <span>{label}</span>
          <Controller
            name={active}
            control={form.control}
            render={({ field }) => (
              <Button
                role="switch"
                variant="ghost"
                size="sm"
                className={styles.switch}
                aria-label={label}
                aria-checked={field.value}
                disabled={save.isPending}
                data-testid={`settings-${active}-toggle`}
                onClick={() => {
                  if (!values[time]) form.resetField(time);
                  field.onChange(!field.value);
                }}
              >
                <span />
              </Button>
            )}
          />
          <Input
            aria-label={`Время · ${label.toLowerCase()}`}
            type="time"
            disabled={!values[active] || save.isPending}
            required={values[active]}
            {...form.register(time)}
          />
        </div>
      ))}
      {form.formState.isDirty && (
        <Button type="submit" isPending={save.isPending}>
          Сохранить напоминания
        </Button>
      )}
    </form>
  );
}

/** Время и переключатели утренних и вечерних напоминаний. */
export function NotificationsSettings() {
  const reminders = useQuery({
    queryKey: ["notifications"],
    queryFn: settingsService.notifications,
  });
  return (
    <QueryState query={reminders}>
      {(settings) => <RemindersForm initial={settings} />}
    </QueryState>
  );
}

/** Управление данными и сессией пользователя. */
export function AccountSettings({ user }: { user: User }) {
  const dialog = useDisclosure();
  const { download, remove } = useAccountSettings();
  const logout = useLogout();
  return (
    <>
      <Panel>
        <h2>{user.name}</h2>
        <p>{user.email}</p>
        <Button
          variant="secondary"
          isPending={logout.isPending}
          data-testid="logout-button"
          onClick={logout.logout}
        >
          Выйти
        </Button>
      </Panel>
      <Panel>
        <h2>Данные аккаунта</h2>
        <div className={css.actions}>
          <Button
            variant="secondary"
            isPending={download.isPending}
            data-testid="settings-export-button"
            onClick={() => download.mutate()}
          >
            Экспорт JSON
          </Button>
          <Button
            variant="destructive"
            onClick={dialog.onOpen}
            data-testid="settings-delete-button"
          >
            Удалить аккаунт
          </Button>
        </div>
      </Panel>
      <ActionDialog
        title="Удалить аккаунт?"
        isOpen={dialog.isOpen}
        onClose={dialog.onClose}
        destructive
        label="Удалить аккаунт"
        confirmTestId="account-delete-confirm"
        pending={remove.isPending}
        confirm={() => remove.mutate()}
      >
        <p>
          Все данные аккаунта, включая дела, цели и награды, будут удалены
          навсегда.
        </p>
      </ActionDialog>
    </>
  );
}
