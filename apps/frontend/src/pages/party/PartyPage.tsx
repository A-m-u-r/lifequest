import { AsyncForm, SubmitButton } from "@/shared/ui/async-form";
import { emailPattern } from "@/shared/lib/email";
import { useState, type ReactNode } from "react";
import { useSearchParams } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { Avatar } from "@repo/ui/atoms/avatar";
import { Button } from "@repo/ui/atoms/button";
import { Chip } from "@repo/ui/atoms/chip";
import { Icon } from "@repo/ui/atoms/icon";
import { Input } from "@repo/ui/atoms/input";
import { TextArea } from "@repo/ui/atoms/textarea";
import { Segment } from "@repo/ui/molecules/segment";
import { Modal } from "@repo/ui/organisms/modal";
import { useSession } from "@/entities/auth";
import { invitations, partyQuery } from "@/entities/party";
import { api, isDemo } from "@/shared/api/api-instance";
import type { Party, PartyCommand } from "@/shared/api/party";
import { errorMessage, useApiMutation } from "@/shared/lib/mutations";
import { QueryState } from "@/shared/ui/query-state";
import {
  BackLink,
  Screen,
  ScreenHeading,
  Panel,
  screenCss,
} from "@/shared/ui/screen";
import { PartySkeleton } from "./PartySkeleton";
import css from "./PartyPage.module.css";

type Challenge = Party["challenges"][number];

function Person({ name, children }: { name: string; children?: ReactNode }) {
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();
  return (
    <div className={css.row}>
      <div className={css.person}>
        <Avatar aria-hidden person={{ name, initials }} size={34} />
        <strong>{name}</strong>
      </div>
      {children}
    </div>
  );
}

function Count({ value }: { value: number }) {
  return value ? (
    <Chip kind="status" tone="primary" variant="solid">
      {value}
    </Chip>
  ) : null;
}

export default function PartyPage() {
  const [params, setParams] = useSearchParams();
  const challenges = params.get("tab") === "challenges";
  function switchTab(showChallenges: boolean) {
    const next = new URLSearchParams(params);
    if (showChallenges) next.set("tab", "challenges");
    else next.delete("tab");
    setParams(next, { replace: true });
  }
  const [email, setEmail] = useState("");
  const [title, setTitle] = useState("");
  const [leaving, setLeaving] = useState<Challenge | null>(null);
  const session = useSession();
  const address = email.trim().toLowerCase();
  const self = !!address && address === session.data?.email.toLowerCase();
  const query = useQuery(partyQuery);
  const save = useApiMutation(
    (cmd: PartyCommand) => api.post("/party", cmd),
    [["party"]],
  );
  const validEmail = emailPattern.test(address);
  const [emailBlurred, setEmailBlurred] = useState(false);
  const emailError = self
    ? "Это почта твоего аккаунта. Введи адрес друга."
    : emailBlurred && address && !validEmail
      ? "Проверь формат почты."
      : save.isError &&
          save.variables.action === "friend" &&
          save.variables.email === address
        ? errorMessage(save.error)
        : undefined;
  const action = (label: string, command: PartyCommand, secondary = false) => (
    <Button
      size="sm"
      variant={secondary ? "ghost" : "primary"}
      disabled={save.isPending}
      isPending={
        save.isPending &&
        JSON.stringify(save.variables) === JSON.stringify(command)
      }
      onClick={() => save.mutate(command)}
    >
      {label}
    </Button>
  );
  const pending = query.data && invitations(query.data);
  const confirmed =
    query.data?.friends.filter((f) => f.status === "accepted") ?? [];
  const outgoing =
    query.data?.friends.filter((f) => f.status === "outgoing") ?? [];

  function challengeCard(group: Challenge) {
    const { id, organizer, accepted, members } = group;
    const available = confirmed.filter(
      (f) => !members.some((m) => m.id === f.friendId),
    );
    return (
      <Panel key={id}>
        <div className={css.caption}>
          <Icon name="trophy" size={18} />
          {organizer ? "Мой челлендж" : accepted ? "Участвую" : "Приглашение"}
        </div>
        <h3 className={css.title}>{group.title}</h3>
        {members.map((m) => (
          <Person key={m.id} name={m.name}>
            {!m.accepted && (
              <Chip kind="status" tone="warning">
                Ждём ответа
              </Chip>
            )}
          </Person>
        ))}
        {organizer && available.length > 0 && (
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
        {organizer && !confirmed.length && (
          <Button variant="secondary" onClick={() => switchTab(false)}>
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
              {organizer ? "Завершить для всех" : "Выйти из челленджа"}
            </Button>
          ) : (
            <>
              {action("Вступить", { action: "join", id })}
              {action("Отказаться", { action: "leave", id }, true)}
            </>
          )}
        </div>
      </Panel>
    );
  }

  return (
    <Screen>
      <BackLink to="/today" label="Сегодня" />
      <ScreenHeading title="Друзья и челленджи" underline />
      <Segment
        size="lg"
        isDisabled={save.isPending}
        aria-label="Раздел"
        selectedKey={challenges ? "challenges" : "friends"}
        onSelectionChange={(key) => switchTab(key === "challenges")}
      >
        <Segment.Item id="friends" className={css.tab}>
          <Icon name="users-round" size={17} />
          Друзья
          <Count value={pending?.friends.length ?? 0} />
        </Segment.Item>
        <Segment.Item id="challenges" className={css.tab}>
          <Icon name="trophy" size={17} />
          Челленджи
          <Count value={pending?.challenges.length ?? 0} />
        </Segment.Item>
      </Segment>
      <QueryState query={query} loading={<PartySkeleton />}>
        {(data) =>
          challenges ? (
            <>
              {pending?.challenges.map(challengeCard)}
              <Panel>
                <h2>Новый челлендж</h2>
                <AsyncForm
                  ready={!!title.trim() && !save.isPending}
                  pending={save.isPending && save.variables.action === "create"}
                  className={css.form}
                  onSubmit={() => {
                    save.mutate(
                      { action: "create", title: title.trim() },
                      { onSuccess: () => setTitle("") },
                    );
                  }}
                >
                  <TextArea
                    fullWidth
                    label="Общая цель и срок"
                    placeholder="Читать по 15 минут до воскресенья"
                    required
                    maxLength={120}
                    disabled={save.isPending}
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                  />
                  <p className={screenCss.muted}>
                    После создания пригласи друзей в карточке челленджа. Твои
                    дела и опыт останутся личными.
                  </p>
                  <SubmitButton>
                    <Icon name="plus" />
                    Создать челлендж
                  </SubmitButton>
                </AsyncForm>
              </Panel>
              {data.challenges.filter((c) => c.accepted).map(challengeCard)}
            </>
          ) : (
            <>
              {!!pending?.friends.length && (
                <Panel>
                  <h2>Входящие заявки</h2>
                  {pending.friends.map((f) => (
                    <Person key={f.id} name={f.name}>
                      <div className={css.buttons}>
                        {action("Принять", {
                          action: "respond",
                          id: f.id,
                          accept: true,
                        })}
                        {action(
                          "Отклонить",
                          { action: "respond", id: f.id, accept: false },
                          true,
                        )}
                      </div>
                    </Person>
                  ))}
                </Panel>
              )}
              <Panel>
                <h2>Добавить друга</h2>
                <AsyncForm
                  ready={validEmail && !self && !save.isPending}
                  pending={save.isPending && save.variables.action === "friend"}
                  className={css.form}
                  onSubmit={() => {
                    save.mutate(
                      { action: "friend", email: address },
                      { onSuccess: () => setEmail("") },
                    );
                  }}
                >
                  <Input
                    required
                    type="email"
                    label="Почта друга в LifeQuest"
                    placeholder="friend@example.com"
                    autoComplete="off"
                    state={emailError ? "error" : "default"}
                    errorMessage={emailError}
                    disabled={save.isPending}
                    value={email}
                    onBlur={() => setEmailBlurred(true)}
                    onChange={(e) => {
                      setEmailBlurred(false);
                      setEmail(e.target.value);
                    }}
                  />
                  <p className={screenCss.muted}>
                    {isDemo
                      ? "В деморежиме доступны аккаунты этого браузера."
                      : "Друг увидит заявку здесь, во вкладке «Друзья». Письмо на почту не придёт."}
                  </p>
                  <SubmitButton>
                    <Icon name="plus" />
                    Отправить заявку в друзья
                  </SubmitButton>
                </AsyncForm>
              </Panel>
              {!!confirmed.length && (
                <Panel>
                  <h2>Мои друзья · {confirmed.length}</h2>
                  {confirmed.map((f) => (
                    <Person key={f.id} name={f.name} />
                  ))}
                </Panel>
              )}
              {!!outgoing.length && (
                <Panel>
                  <h2>Исходящие заявки</h2>
                  {outgoing.map((f) => (
                    <Person key={f.id} name={f.name}>
                      <Chip kind="status" tone="neutral">
                        Заявка отправлена
                      </Chip>
                    </Person>
                  ))}
                </Panel>
              )}
            </>
          )
        }
      </QueryState>
      <Modal
        size="sm"
        isOpen={!!leaving}
        onClose={() => {
          if (!save.isPending) setLeaving(null);
        }}
        title={
          leaving?.organizer ? "Завершить челлендж?" : "Выйти из челленджа?"
        }
        sub={
          leaving?.organizer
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
                { onSuccess: () => setLeaving(null) },
              )
            }
          >
            {leaving?.organizer ? "Завершить" : "Выйти"}
          </Button>
        </Modal.Footer>
      </Modal>
    </Screen>
  );
}
