import { useState } from "react";
import { Icon } from "@repo/ui/atoms/icon";
import { Input } from "@repo/ui/atoms/input";
import { TextArea } from "@repo/ui/atoms/textarea";
import { Select } from "@repo/ui/atoms/select";
import { AsyncForm, SubmitButton } from "@/shared/ui/async-form";
import type { ChallengeMode, PartyCommand } from "@/shared/api/party";
import { Button } from "@repo/ui/atoms/button";
import { Modal } from "@repo/ui/organisms/modal";
import { useSearchParams } from "react-router";
import { api } from "@/shared/api/api-instance";
import { useApiMutation } from "@/shared/lib/mutations";
import { screenCss } from "@/shared/ui/screen";
import css from "./PartyPage.module.css";

type Create = Extract<PartyCommand, { action: "create" }>;
export function NewChallengeButton() {
  const [params, setParams] = useSearchParams();
  const [open, setOpen] = useState(() => params.get("create") === "1");
  const save = useApiMutation(
    (command: Create) => api.post("/party", command),
    [["party"]],
    "Челлендж создан. Теперь можно пригласить друзей.",
  );
  function close() {
    setOpen(false);
    if (params.has("create")) {
      const next = new URLSearchParams(params);
      next.delete("create");
      setParams(next, { replace: true });
    }
  }
  return (
    <>
      <Button
        size="sm"
        style={{ justifySelf: "start" }}
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        <Icon name="plus" />
        Новый челлендж
      </Button>
      <Modal
        title="Новый челлендж"
        isOpen={open}
        onClose={() => {
          if (!save.isPending) close();
        }}
      >
        <ChallengeForm
          pending={save.isPending}
          create={(command) => save.mutate(command, { onSuccess: close })}
        />
      </Modal>
    </>
  );
}

function ChallengeForm({
  pending,
  create,
}: {
  pending: boolean;
  create: (command: Create) => void;
}) {
  const [title, setTitle] = useState("");
  const [mode, setMode] = useState<ChallengeMode>("coop");
  const [duration, setDuration] = useState("7");
  const [goal, setGoal] = useState<string | null>(null);
  const days = Number(duration);
  const target = mode === "race" ? days : Number(goal ?? duration);
  const validDays = Number.isInteger(days) && days >= 1 && days <= 30;
  const validGoal =
    Number.isInteger(target) && target >= 1 && target <= days * 2;
  return (
    <AsyncForm
      className={css.challengeDialog}
      ready={!!title.trim() && validDays && validGoal}
      pending={pending}
      onSubmit={() =>
        create({ action: "create", title: title.trim(), days, mode, target })
      }
    >
      <Modal.Body className={css.fields}>
        <TextArea
          rows={2}
          fullWidth
          required
          maxLength={120}
          label="Общая цель"
          placeholder="Читать по 15 минут каждый день"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <Select
          label="Режим"
          value={mode}
          onChange={(e) => setMode(e.target.value === "race" ? "race" : "coop")}
        >
          <option value="coop">Кооперативный</option>
          <option value="race">Соревновательный</option>
        </Select>
        <p className={screenCss.muted}>
          {mode === "coop"
            ? "Отметки всех участников складываются."
            : "Победит тот, кто выполнит задание в большее число дней. При равном результате — ничья."}
        </p>
        <div className={css.numbers}>
          <Input
            label="Дней"
            required
            type="number"
            fullWidth
            inputMode="numeric"
            min={1}
            max={30}
            value={duration}
            onChange={(e) => setDuration(e.target.value)}
            state={validDays ? "default" : "error"}
            errorMessage="От 1 до 30 дней"
          />
          {mode === "coop" && (
            <Input
              label="Отметок вместе"
              required
              type="number"
              fullWidth
              inputMode="numeric"
              min={1}
              max={days * 2}
              value={goal ?? duration}
              onChange={(e) => setGoal(e.target.value)}
              state={!validDays || validGoal ? "default" : "error"}
              errorMessage={"От 1 до " + days * 2}
            />
          )}
        </div>
        <p className={screenCss.muted}>
          Старт — когда вступит первый друг. У каждого одна отметка в день по
          твоему часовому поясу.
        </p>
      </Modal.Body>
      <Modal.Footer>
        <SubmitButton fullWidth>
          <Icon name="plus" />
          Создать челлендж
        </SubmitButton>
      </Modal.Footer>
    </AsyncForm>
  );
}
