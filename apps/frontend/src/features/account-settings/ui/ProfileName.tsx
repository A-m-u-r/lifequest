import { useState } from "react";
import { Button } from "@repo/ui/atoms/button";
import { Input } from "@repo/ui/atoms/input";
import { Icon } from "@repo/ui/atoms/icon";
import { settingsService } from "@/shared/api";
import { useApiMutation } from "@/shared/lib/mutations";
import css from "./SettingsForms.module.css";

export function ProfileName({ name }: { name: string }) {
  const [draft, setDraft] = useState<string | null>(null);
  const save = useApiMutation(
    settingsService.rename,
    [["session"]],
    "Имя сохранено",
  );
  const editing = draft !== null;
  const invalid = editing && draft.trim().length < 2;
  return (
    <form
      className={css.name}
      onSubmit={(event) => {
        event.preventDefault();
        if (editing && !invalid && !save.isPending)
          save.mutate(draft.trim(), { onSuccess: () => setDraft(null) });
      }}
    >
      <Input
        label="Имя героя (профиль)"
        fullWidth
        required
        readOnly={!editing}
        disabled={save.isPending}
        value={draft ?? name}
        maxLength={60}
        onChange={(e) => setDraft(e.target.value)}
        state={invalid ? "error" : "default"}
        errorMessage={invalid ? "Введите от 2 до 60 символов" : undefined}
      />
      {editing ? (
        <div className={css.actions}>
          <Button
            size="sm"
            variant="secondary"
            disabled={save.isPending}
            onClick={() => setDraft(null)}
          >
            Отмена
          </Button>
          <Button
            size="sm"
            type="submit"
            disabled={invalid || draft.trim() === name}
            isPending={save.isPending}
          >
            Сохранить
          </Button>
        </div>
      ) : (
        <Button
          className={css.edit}
          variant="ghost"
          size="sm"
          isIconOnly
          aria-label="Изменить имя"
          onClick={(event) => {
            setDraft(name);
            event.currentTarget.form?.querySelector("input")?.select();
          }}
        >
          <Icon name="pencil" size={17} />
        </Button>
      )}
    </form>
  );
}
