import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@repo/ui/atoms/button";
import { Input } from "@repo/ui/atoms/input";
import { api, isDemo } from "@/shared/api/api-instance";
import type { Party, PartyCommand } from "@/shared/api/party";
import { useApiMutation } from "@/shared/lib/mutations";
import { QueryState, SettingsSkeleton } from "@/shared/ui/query-state";
import {
  Screen,
  ScreenHeading,
  Panel,
  IconLink,
  screenCss as css,
} from "@/shared/ui/screen";

export default function PartyPage() {
  const [email, setEmail] = useState("");
  const [title, setTitle] = useState("");
  const query = useQuery({
    queryKey: ["party"],
    queryFn: async () => (await api.get<Party>("/party")).data,
    refetchInterval: 30000,
  });
  const save = useApiMutation(
    (cmd: PartyCommand) => api.post("/party", cmd),
    [["party"]],
  );
  const action = (label: string, command: PartyCommand) => (
    <Button
      size="sm"
      variant="secondary"
      disabled={save.isPending}
      onClick={() => save.mutate(command)}
    >
      {label}
    </Button>
  );
  return (
    <Screen>
      <IconLink to="/settings" icon="arrow-left">
        Настройки
      </IconLink>
      <ScreenHeading
        title="Друзья и челленджи"
        description="Участие добровольное. Твои дела и опыт остаются личными."
      />
      {isDemo && (
        <p className={css.muted}>
          В деморежиме доступны аккаунты этого браузера.
        </p>
      )}
      <QueryState query={query} loading={<SettingsSkeleton />}>
        {({ friends, challenges }) => (
          <>
            <Panel>
              <h2>Друзья</h2>
              <form
                className={css.stack}
                onSubmit={(e) => {
                  e.preventDefault();
                  save.mutate(
                    { action: "friend", email },
                    { onSuccess: () => setEmail("") },
                  );
                }}
              >
                <Input
                  required
                  type="email"
                  label="Почта друга в LifeQuest"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
                <Button type="submit" disabled={save.isPending}>
                  Пригласить друга
                </Button>
              </form>
              {friends.map(({ id, name, status }) => (
                <div key={id} className={css.actions}>
                  <strong>{name}</strong>
                  {status === "incoming" ? (
                    <>
                      {action("Принять", {
                        action: "respond",
                        id,
                        accept: true,
                      })}
                      {action("Отклонить", {
                        action: "respond",
                        id,
                        accept: false,
                      })}
                    </>
                  ) : status === "accepted" ? (
                    "В друзьях"
                  ) : (
                    "Приглашение отправлено"
                  )}
                </div>
              ))}
            </Panel>
            <Panel>
              <h2>Общий челлендж</h2>
              <p className={css.muted}>
                Опиши цель и срок. Договоритесь сами, как подвести итоги.
                Закрытие организатором завершит челлендж для всех.
              </p>
              <form
                className={css.stack}
                onSubmit={(e) => {
                  e.preventDefault();
                  save.mutate(
                    { action: "create", title },
                    { onSuccess: () => setTitle("") },
                  );
                }}
              >
                <Input
                  label="Условия челленджа"
                  placeholder="Читать по 15 минут до воскресенья"
                  required
                  maxLength={120}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
                <Button
                  type="submit"
                  disabled={!title.trim() || save.isPending}
                >
                  Создать челлендж
                </Button>
              </form>
            </Panel>
            {challenges.map(({ id, title, accepted, organizer, members }) => (
              <Panel key={id}>
                <h2 style={{ overflowWrap: "anywhere" }}>{title}</h2>
                <p>
                  Участники ·{" "}
                  {members
                    .filter((m) => m.accepted)
                    .map((m) => m.name)
                    .join(", ")}
                </p>
                {organizer &&
                  members
                    .filter((m) => !m.accepted)
                    .map((m) => <p key={m.id}>{m.name} · ждём ответа</p>)}
                {organizer &&
                  friends
                    .filter(
                      (f) =>
                        f.status === "accepted" &&
                        !members.some((m) => m.id === f.friendId),
                    )
                    .map((f) => (
                      <div key={f.id}>
                        {action("Пригласить · " + f.name, {
                          action: "invite",
                          id,
                          friendId: f.friendId,
                        })}
                      </div>
                    ))}
                <div className={css.actions}>
                  {!accepted && action("Вступить", { action: "join", id })}
                  {action(
                    organizer
                      ? "Завершить для всех"
                      : accepted
                        ? "Выйти"
                        : "Отказаться",
                    { action: "leave", id },
                  )}
                </div>
              </Panel>
            ))}
          </>
        )}
      </QueryState>
    </Screen>
  );
}
