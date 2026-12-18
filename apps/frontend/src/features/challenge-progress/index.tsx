import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router";
import { returnLink } from "@/shared/lib/navigation";
import { CardArrow, screenCss } from "@/shared/ui/screen";
import { Button } from "@repo/ui/atoms/button";
import { Icon } from "@repo/ui/atoms/icon";
import { ProgressBar } from "@repo/ui/atoms/progress-bar";
import { heroQuery, rememberReaction } from "@/entities/hero";
import { api } from "@/shared/api/api-instance";
import type { Challenge } from "@/shared/api/party";
import { displayDate } from "@/shared/lib/calendar";
import { errorMessage } from "@/shared/lib/mutations";
import { useToast } from "@/shared/lib/contexts/toasts-context";
import css from "./progress.module.css";

export function challengeStanding(
  group: Pick<
    Challenge,
    "mode" | "members" | "target" | "days" | "total" | "finished"
  >,
) {
  const players = group.members
    .filter((m) => m.accepted)
    .sort((a, b) => b.score - a.score);
  const best = players[0]?.score ?? 0;
  const leaders = players
    .filter((m) => m.score === best)
    .map((m) => m.name)
    .join(", ");
  if (group.mode === "coop") {
    const achieved = group.total >= group.target;
    return {
      value: group.total,
      max: group.target,
      label: achieved
        ? "Общая цель достигнута"
        : group.finished
          ? "Цель не достигнута"
          : "Вместе",
      players,
    };
  }
  const tie = players.length > 1 && players[1]?.score === best;
  const label = !best
    ? group.finished
      ? "Нет отметок"
      : "Пока без отметок"
    : (group.finished
        ? tie
          ? "Ничья · "
          : "Победа · "
        : tie
          ? "Делят лидерство · "
          : "Лидер · ") + leaders;
  return { value: best, max: group.days, label, players };
}

function DailyCheck({ group }: { group: Challenge }) {
  const client = useQueryClient();
  const { getToast } = useToast();
  const check = useMutation({
    mutationFn: async (done: boolean) =>
      (
        await api.post<{ changed: boolean }>("/party", {
          action: "check",
          id: group.id,
          day: group.day,
          done,
        })
      ).data,
    onSuccess: ({ changed }, done) => {
      if (!changed) return;
      const hero = client.getQueryData(heroQuery.queryKey);
      if (done)
        rememberReaction(
          client,
          hero && hero.xp + 20 >= hero.xpToNext ? "LevelUp" : "TaskSuccess",
        );
      void getToast({
        type: "success",
        message: done
          ? "Челлендж · +20 XP · +10 монет"
          : "Отметка снята · −20 XP · −10 монет",
      });
    },
    onError: (error) => {
      void getToast({ type: "error", message: errorMessage(error) });
    },
    onSettled: async () => {
      await Promise.all(
        ["party", "hero", "wallet", "rewards", "streak"].map((key) =>
          client.invalidateQueries({ queryKey: [key] }),
        ),
      );
    },
  });
  return (
    <Button
      variant={group.done ? "secondary" : "primary"}
      fullWidth
      isPending={check.isPending}
      onClick={() => check.mutate(!group.done)}
    >
      <Icon name={group.done ? "refresh-cw" : "check"} />
      {group.done ? "Отменить отметку" : "Выполнить сегодня"}
    </Button>
  );
}

export function ChallengeProgress({
  group,
  compact = false,
  viewerId,
}: {
  group: Challenge;
  compact?: boolean;
  viewerId?: string;
}) {
  const { value, max, label, players } = challengeStanding(group);
  const race = group.mode === "race";
  return (
    <div className={css.stack}>
      <div className={css.meta}>
        <Icon name={race ? "trophy" : "users-round"} size={16} />
        {race ? "Соревновательный" : "Кооперативный"} · {group.days} д.
      </div>
      {group.end && group.startedOn ? (
        <small>
          {group.finished ? "Завершён · " : ""}
          {displayDate(group.startedOn)} — {displayDate(group.end)}
        </small>
      ) : (
        <small>Старт после вступления первого друга</small>
      )}
      {!group.startedOn || !group.accepted ? (
        <p>
          {race
            ? "Победит тот, кто выполнит задание в большее число дней."
            : `Общая цель в отметках за весь срок — ${group.target}.`}{" "}
          Каждый может поставить одну отметку в день.
        </p>
      ) : (
        <>
          <div className={css.line}>
            <strong>{label}</strong>
            <b>
              {value} / {max}
            </b>
          </div>
          <ProgressBar
            value={Math.min(100, Math.round((value / max) * 100))}
            color={value >= max ? "success" : "primary"}
            aria-label={race ? "Лучший результат" : "Общий прогресс"}
          />
          {!group.finished && (
            <>
              <small className={group.done ? css.earned : undefined}>
                {group.done ? "Выполнено сегодня" : "За день"} · 20 XP и 10
                монет
              </small>
              <DailyCheck group={group} />
            </>
          )}
          {!compact && <h2>Участники · {players.length}</h2>}
          {!compact &&
            players.map((m) => (
              <div className={css.player} key={m.id}>
                <div className={css.line}>
                  <span>
                    {race && (
                      <b>
                        {players.findIndex((p) => p.score === m.score) + 1}
                        .{" "}
                      </b>
                    )}
                    {m.name}
                    {m.id === viewerId ? " (ты)" : ""}
                  </span>
                  <span>
                    {m.score} / {group.days}
                  </span>
                </div>
                <ProgressBar
                  color={
                    race && m.score > 0 && m.score === value
                      ? "warning"
                      : "primary"
                  }
                  value={Math.round((m.score / group.days) * 100)}
                  aria-label={"Прогресс · " + m.name}
                />
              </div>
            ))}
        </>
      )}
    </div>
  );
}

export function ChallengeBanner({
  group,
  from,
  children,
}: {
  group: Challenge;
  from: string;
  children?: React.ReactNode;
}) {
  const caption =
    from === "/today"
      ? "Челлендж на сегодня"
      : !group.accepted
        ? "Приглашение"
        : group.finished
          ? "Результат"
          : group.organizer
            ? "Мой челлендж"
            : "Участвую";
  return (
    <article
      className={[screenCss.panel, screenCss.staticPress, css.banner].join(" ")}
    >
      <div className={css.caption}>
        <span>{caption}</span>
        <CardArrow />
      </div>
      <h3 className={css.name}>
        <Link
          to={returnLink("/challenges/" + encodeURIComponent(group.id), from)}
        >
          {group.title}
        </Link>
      </h3>
      <ChallengeProgress group={group} compact />
      {children}
    </article>
  );
}
