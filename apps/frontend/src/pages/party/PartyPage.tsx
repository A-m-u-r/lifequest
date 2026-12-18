import { AsyncForm, SubmitButton } from "@/shared/ui/async-form";
import { returnLink } from "@/shared/lib/navigation";
import { emailPattern } from "@/shared/lib/email";
import { useState } from "react";
import { useSearchParams } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { Person } from "./Person";
import { ChallengePanel } from "./ChallengePanel";
import { Button } from "@repo/ui/atoms/button";
import { Chip } from "@repo/ui/atoms/chip";
import { Icon } from "@repo/ui/atoms/icon";
import { Input } from "@repo/ui/atoms/input";
import { NewChallengeButton } from "./ChallengeForm";
import { ChallengeBanner } from "@/features/challenge-progress";
import { HelpTip } from "@repo/ui/molecules/help-tip";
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
  IconLink,
  Screen,
  ScreenHeading,
  Panel,
  screenCss,
} from "@/shared/ui/screen";
import { PartySkeleton } from "./PartySkeleton";
import css from "./PartyPage.module.css";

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
    next.delete("create");
    if (showChallenges) next.set("tab", "challenges");
    else next.delete("tab");
    setParams(next, { replace: true });
  }
  const [email, setEmail] = useState("");

  const [removing, setRemoving] = useState<Party["friends"][number] | null>(
    null,
  );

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

  const shared =
    query.data?.challenges.filter(
      (c) =>
        c.accepted &&
        c.startedOn &&
        !c.finished &&
        c.members.some((m) => m.accepted && m.id === removing?.friendId),
    ) ?? [];
  return (
    <Screen>
      <div className={screenCss.row}>
        <BackLink
          to={params.has("create") ? "/challenges" : "/today"}
          label={params.has("create") ? "К списку" : "Сегодня"}
        />
        <IconLink
          to={
            challenges
              ? returnLink("/challenges", "/party?tab=challenges")
              : "/challenges"
          }
          icon="trophy"
        >
          Все челленджи
        </IconLink>
      </div>
      <ScreenHeading
        title="Друзья и челленджи"
        underline
        action={
          <HelpTip
            position="bottom_right"
            style={{ padding: "var(--sp-2)" }}
            title="Челлендж — задание на заданный срок для тебя и друзей"
            steps={[
              {
                text: "Введи почту друга из LifeQuest. Когда он примет заявку, создай челлендж и пригласи его.",
              },
              {
                text: "В кооперативе отметки всех участников складываются. В соревновании побеждает тот, у кого больше дней с отметкой.",
              },
              {
                text: "Как только первый друг вступит, начнётся отсчёт. Каждый день отмечай выполнение на странице «Сегодня» и получай 20 XP и 10 монет.",
              },
            ]}
          />
        }
      />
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
              <NewChallengeButton />
              {!data.challenges.some((c) => !c.finished) && (
                <p className={screenCss.muted}>
                  Здесь появятся приглашения и активные челленджи. Завершённые
                  можно посмотреть в разделе «Все челленджи».
                </p>
              )}
              {pending?.challenges.map((group) => (
                <ChallengePanel
                  key={group.id}
                  group={group}
                  data={data}
                  preview
                />
              ))}
              {data.challenges
                .filter((c) => c.accepted && !c.startedOn)
                .map((group) => (
                  <ChallengePanel
                    key={group.id}
                    group={group}
                    data={data}
                    preview
                  />
                ))}
              {data.challenges
                .filter((c) => c.accepted && !!c.startedOn && !c.finished)
                .map((group) => (
                  <ChallengeBanner
                    key={group.id}
                    group={group}
                    from="/party?tab=challenges"
                  />
                ))}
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
                    <Person key={f.id} name={f.name}>
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={save.isPending}
                        aria-label={`Удалить из друзей · ${f.name}`}
                        onClick={() => setRemoving(f)}
                      >
                        Удалить
                      </Button>
                    </Person>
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
        isOpen={!!removing}
        onClose={() => {
          if (!save.isPending) setRemoving(null);
        }}
        title="Удалить из друзей?"
        sub="Завершённые челленджи, XP и монеты сохранятся. Взаимные приглашения в челленджи отменятся."
      >
        <Modal.Body>
          <strong className={css.title}>{removing?.name}</strong>
          {shared.map((c) => (
            <p key={c.id} className={css.person}>
              «{c.title}» —{" "}
              {c.members.filter((m) => m.accepted).length === 2
                ? "закроется у вас обоих"
                : c.organizer
                  ? "друг выйдет из группы"
                  : "ты выйдешь из группы"}
              .
            </p>
          ))}
        </Modal.Body>
        <Modal.Footer>
          <Button
            variant="ghost"
            disabled={save.isPending}
            onClick={() => setRemoving(null)}
          >
            Отмена
          </Button>
          <Button
            variant="destructive"
            isPending={save.isPending}
            onClick={() =>
              removing &&
              save.mutate(
                { action: "unfriend", id: removing.id },
                { onSuccess: () => setRemoving(null) },
              )
            }
          >
            Удалить из друзей
          </Button>
        </Modal.Footer>
      </Modal>
    </Screen>
  );
}
