import { useQuery } from "@tanstack/react-query";
import {
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router";
import { EmptyState } from "@repo/ui/molecules/empty-state";
import { partyQuery } from "@/entities/party";
import { ChallengeBanner } from "@/features/challenge-progress";
import { returnDestination, returnLink } from "@/shared/lib/navigation";
import { QueryState } from "@/shared/ui/query-state";
import {
  Screen,
  ScreenHeading,
  BackLink,
  IconLink,
  screenCss,
} from "@/shared/ui/screen";
import { NewChallengeButton } from "./ChallengeForm";
import { ChallengePanel } from "./ChallengePanel";
import { ChallengesSkeleton } from "./PartySkeleton";
import css from "./PartyPage.module.css";

const tab = "/party?tab=challenges";
const fromTab = returnLink("/challenges", tab);
export default function ChallengesPage() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();
  const query = useQuery(partyQuery);
  const back = id
    ? returnDestination(params, "/challenges", fromTab, tab, "/today")
    : returnDestination(params, "/party", tab);
  const backLabel =
    back === "/today"
      ? "Сегодня"
      : back.startsWith("/party")
        ? "Друзья и челленджи"
        : "Все челленджи";
  return (
    <Screen className={screenCss.staticPress}>
      <div className={screenCss.row}>
        <BackLink to={back} label={backLabel} />
        {id && !back.startsWith("/challenges") && (
          <IconLink to="/challenges" icon="trophy">
            Все челленджи
          </IconLink>
        )}
      </div>
      <QueryState query={query} loading={<ChallengesSkeleton detail={!!id} />}>
        {(data) => {
          if (id) {
            const group = data.challenges.find((c) => c.id === id);
            if (!group)
              return (
                <EmptyState
                  icon="trophy"
                  title="Челлендж недоступен"
                  text="Возможно, его закрыли или ты больше не участвуешь."
                  action={
                    <IconLink to="/challenges" icon="list-checks">
                      К списку
                    </IconLink>
                  }
                />
              );
            return (
              <ChallengePanel
                key={id}
                group={group}
                data={data}
                onExit={() => navigate(back, { replace: true })}
              />
            );
          }
          const groups = data.challenges;
          const sections = [
            { title: "Приглашения", items: groups.filter((c) => !c.accepted) },
            {
              title: "Активные",
              items: groups
                .filter((c) => c.accepted && c.startedOn && !c.finished)
                .sort(
                  (a, b) =>
                    Number(a.done) - Number(b.done) ||
                    (a.end ?? "").localeCompare(b.end ?? ""),
                ),
            },
            {
              title: "Ожидают старта",
              items: groups.filter((c) => c.accepted && !c.startedOn),
            },
            {
              title: "Завершённые",
              items: groups
                .filter((c) => c.finished && c.accepted)
                .sort((a, b) => (b.end ?? "").localeCompare(a.end ?? "")),
            },
          ];
          return (
            <>
              <ScreenHeading title="Все челленджи" underline />
              <NewChallengeButton />
              {!groups.length && (
                <EmptyState
                  icon="trophy"
                  title="Пока нет челленджей"
                  text="Создай челлендж и пригласи друзей. Отсчёт начнётся, когда присоединится первый друг."
                />
              )}
              {sections.map(
                ({ title, items }) =>
                  items.length > 0 && (
                    <section key={title} className={css.section}>
                      <h2>
                        {title} · {items.length}
                      </h2>
                      {items.map((group) => (
                        <ChallengeBanner
                          key={group.id}
                          group={group}
                          from={location.pathname + location.search}
                        />
                      ))}
                    </section>
                  ),
              )}
            </>
          );
        }}
      </QueryState>
    </Screen>
  );
}
