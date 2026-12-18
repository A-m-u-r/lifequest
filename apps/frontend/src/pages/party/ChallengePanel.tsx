import { useState } from "react";
import { useNavigate } from "react-router";
import { Button } from "@repo/ui/atoms/button";
import { Chip } from "@repo/ui/atoms/chip";
import { Icon } from "@repo/ui/atoms/icon";
import { Modal } from "@repo/ui/organisms/modal";
import {
  ChallengeBanner,
  ChallengeProgress,
} from "@/features/challenge-progress";
import { invitations } from "@/entities/party";
import { useQuery } from "@tanstack/react-query";
import { sessionQuery } from "@/entities/auth";
import { api } from "@/shared/api/api-instance";
import type { Party, PartyCommand, Challenge } from "@/shared/api/party";
import { useApiMutation } from "@/shared/lib/mutations";
import { Panel, ScreenHeading, screenCss } from "@/shared/ui/screen";
import { Person } from "./Person";
import css from "./PartyPage.module.css";

export function ChallengePanel({
  group,
  data,
  preview = false,
  onExit,
}: {
  group: Challenge;
  data: Party;
  preview?: boolean;
  onExit?: () => void;
}) {
  const navigate = useNavigate();
  const viewer = useQuery({ ...sessionQuery, refetchOnMount: false }).data;
  const [leaving, setLeaving] = useState<Challenge | null>(null);
  const save = useApiMutation(
    (cmd: PartyCommand) => api.post("/party", cmd),
    [["party"]],
  );
  const confirmed = data.friends.filter((f) => f.status === "accepted");
  const outgoing = data.friends.filter((f) => f.status === "outgoing");
  const pending = invitations(data);
  const action = (label: string, command: PartyCommand, secondary = false) => (
    <Button
      size="sm"
      variant={secondary ? "ghost" : "primary"}
      disabled={save.isPending}
      isPending={
        save.isPending &&
        JSON.stringify(save.variables) === JSON.stringify(command)
      }
      onClick={() =>
        save.mutate(command, {
          onSuccess: () => {
            if (command.action === "leave") onExit?.();
          },
        })
      }
    >
      {label}
    </Button>
  );
  const { id, organizer, accepted, members } = group;
  const available = confirmed.filter(
    (f) => !members.some((m) => m.id === f.friendId),
  );

  const controls = (
    <>
      {" "}
      {members
        .filter((m) => !group.startedOn || !accepted || !m.accepted)
        .map((m) => (
          <Person key={m.id} name={m.name}>
            {!m.accepted && (
              <Chip kind="status" tone="warning">
                Ждём ответа
              </Chip>
            )}
          </Person>
        ))}
      {!group.finished && organizer && available.length > 0 && (
        <details className={css.picker}>
          <summary>
            <Icon name="users-round" size={17} />
            Пригласить друзей
            <Icon name="chevron-down" size={16} />
          </summary>
          {available.map((f) => (
            <Person key={f.id} name={f.name}>
              {action("Пригласить", {
                action: "invite",
                id,
                friendId: f.friendId,
              })}
            </Person>
          ))}
        </details>
      )}
      {!group.finished && organizer && !confirmed.length && (
        <Button variant="secondary" onClick={() => navigate("/party")}>
          {outgoing.length || pending?.friends.length
            ? "Проверить заявки в друзья"
            : "Добавить друга"}
        </Button>
      )}
      <div className={screenCss.actions}>
        {accepted ? (
          <Button
            variant="ghost"
            size="sm"
            disabled={save.isPending}
            onClick={() => setLeaving(group)}
          >
            {group.finished
              ? "Скрыть результат"
              : organizer
                ? "Завершить для всех"
                : "Выйти из челленджа"}
          </Button>
        ) : (
          <>
            {action("Вступить", { action: "join", id })}
            {action("Отказаться", { action: "leave", id }, true)}
          </>
        )}
      </div>
    </>
  );
  const day = group.startedOn
    ? Math.min(
        group.days,
        1 + (Date.parse(group.day) - Date.parse(group.startedOn)) / 86400000,
      )
    : null;
  return (
    <>
      {preview ? (
        <ChallengeBanner group={group} from="/party?tab=challenges">
          {controls}
        </ChallengeBanner>
      ) : (
        <>
          <ScreenHeading title={group.title} underline />
          <Panel>
            <div className={css.caption}>
              <Icon name="trophy" size={18} />
              {!accepted
                ? "Приглашение"
                : group.finished
                  ? "Итоги челленджа"
                  : day
                    ? `День ${day} из ${group.days}`
                    : "Ожидаем старта"}
            </div>
            <ChallengeProgress group={group} viewerId={viewer?.id} />
            {group.startedOn && accepted && (
              <p className={screenCss.muted}>
                {group.mode === "race"
                  ? "Побеждает участник с наибольшим числом отмеченных дней. При равном счёте — ничья."
                  : "Каждая отметка приближает команду к общей цели."}{" "}
                {!group.finished &&
                  "Каждый участник может отметиться один раз в день."}
              </p>
            )}
            {controls}
          </Panel>
        </>
      )}
      <Modal
        size="sm"
        isOpen={!!leaving}
        onClose={() => {
          if (!save.isPending) setLeaving(null);
        }}
        title={
          leaving?.finished
            ? "Скрыть результат?"
            : leaving?.organizer
              ? "Завершить челлендж?"
              : "Выйти из челленджа?"
        }
        sub={
          leaving?.finished
            ? "Результат исчезнет только у тебя. Остальные участники по-прежнему увидят итоговый счёт."
            : leaving?.organizer
              ? "Челлендж исчезнет у всех участников. Отменить это нельзя."
              : "Чтобы вернуться, понадобится новое приглашение."
        }
      >
        <Modal.Body>
          <strong className={css.title}>{leaving?.title}</strong>
        </Modal.Body>
        <Modal.Footer>
          <Button
            variant="ghost"
            disabled={save.isPending}
            onClick={() => setLeaving(null)}
          >
            Отмена
          </Button>
          <Button
            variant="destructive"
            isPending={save.isPending}
            onClick={() =>
              leaving &&
              save.mutate(
                { action: "leave", id: leaving.id },
                {
                  onSuccess: () => {
                    setLeaving(null);
                    onExit?.();
                  },
                },
              )
            }
          >
            {leaving?.finished
              ? "Скрыть"
              : leaving?.organizer
                ? "Завершить"
                : "Выйти"}
          </Button>
        </Modal.Footer>
      </Modal>
    </>
  );
}
