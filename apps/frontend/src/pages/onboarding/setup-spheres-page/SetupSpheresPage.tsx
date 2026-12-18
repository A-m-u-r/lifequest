import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Navigate, useNavigate, useSearchParams } from "react-router";
import { Button } from "@repo/ui/atoms/button";
import { Block } from "@repo/ui/atoms/block";
import { Checkbox } from "@repo/ui/atoms/checkbox";
import { Chip } from "@repo/ui/atoms/chip";
import { Icon } from "@repo/ui/atoms/icon";
import { difficulties } from "@/entities/task";
import { spheresQuery, templatesQuery } from "@/entities/catalog";
import { useSession } from "@/entities/auth";
import { useFinishOnboarding } from "@/features/first-quests";
import {
  readOnboardingDraft,
  saveOnboardingDraft,
} from "@/features/onboarding-draft";
import { destinationLink, safeDestination } from "@/shared/lib/navigation";
import type { THeroId } from "@/shared/api";
import { Skeleton } from "@repo/ui/atoms/skeleton";
import { SkeletonEntry, QueryState } from "@/shared/ui/query-state";
import { ScreenHeading } from "@/shared/ui/screen";
import { RewardExample } from "../QuestSuggestions";
import { OnboardingBack } from "../OnboardingBack";
import css from "../Onboarding.module.css";

/** Выбор сфер и стартовых дел — финальный шаг онбординга из двух экранов. */
export default function SetupSpheresPage() {
  const session = useSession();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const redirect = params.get("redirect");
  const heroLink = destinationLink("/onboarding/select-hero", redirect);
  const catalog = useQuery(spheresQuery);
  const templates = useQuery(templatesQuery);
  const finish = useFinishOnboarding();
  const [heroId] = useState(
    () => readOnboardingDraft("hero")[0] as THeroId | undefined,
  );
  const [selected, setSelected] = useState(() =>
    readOnboardingDraft("spheres"),
  );
  const [questIds, setQuestIds] = useState(() => readOnboardingDraft("quests"));
  useEffect(() => {
    saveOnboardingDraft("submitted", []);
    saveOnboardingDraft("spheres", selected);
    saveOnboardingDraft("quests", questIds);
  }, [selected, questIds]);
  if (session.data?.onboardingCompleted)
    return <Navigate replace to={safeDestination(redirect)} />;
  if (!heroId) return <Navigate replace to={heroLink} />;

  return (
    <main className={css.page}>
      <OnboardingBack
        to={heroLink}
        onBack={() => saveOnboardingDraft("spheres", selected)}
      />
      <ScreenHeading
        title="С чего начнём сегодня?"
        description="Отметь сферы и добавь готовые дела — или начни без них."
      />
      <QueryState
        query={catalog}
        loading={
          <>
            <div
              className={css.chips}
              role="status"
              aria-label="Загружаем сферы"
            >
              {[96, 114, 86, 130, 100, 88].map((width) => (
                <Skeleton key={width} width={width} height={38} border="99px" />
              ))}
            </div>
            <RewardExample />
            <footer className={css.footer}>
              <Skeleton height={48} />
            </footer>
          </>
        }
      >
        {(spheres) => {
          const available = spheres
            .filter(({ id }) => selected.includes(id))
            .map(({ id }) => id);
          const suggestions = templates.data?.filter(({ sphereId }) =>
            available.includes(sphereId),
          );
          return (
            <>
              <div className={css.chips} aria-label="Жизненные сферы">
                {spheres.map(({ id, name, icon }) => (
                  <Chip
                    disabled={finish.isPending}
                    size="md"
                    variant="outline"
                    tone={selected.includes(id) ? "primary" : "neutral"}
                    key={id}
                    data-testid={`onboarding-sphere-chip-${id}`}
                    selected={selected.includes(id)}
                    aria-pressed={selected.includes(id)}
                    onClick={() =>
                      setSelected((previous) =>
                        previous.includes(id)
                          ? previous.filter((item) => item !== id)
                          : [...previous, id],
                      )
                    }
                  >
                    <Icon name={icon} size={16} />
                    {name}
                  </Chip>
                ))}
              </div>
              {!spheres.length && <p role="status">Сферы пока недоступны.</p>}
              {available.length > 0 && templates.isPending && (
                <SkeletonEntry rows={2} label="Загружаем квесты…" />
              )}
              {templates.isError && (
                <QueryState query={templates}>{() => null}</QueryState>
              )}
              {available.length > 0 && suggestions?.length === 0 && (
                <p>Для выбранных сфер пока нет шаблонов.</p>
              )}
              {suggestions && suggestions.length > 0 && (
                <Block radius="xl" className={css.list}>
                  <h2>Рекомендуемые первые квесты</h2>
                  {suggestions.map(({ id, title, difficulty }) => (
                    <div key={id} className={css.row}>
                      <Checkbox
                        disabled={finish.isPending}
                        color="success"
                        data-testid={`onboarding-quest-toggle-${id}`}
                        checked={questIds.includes(id)}
                        onChange={(checked) =>
                          setQuestIds((previous) =>
                            checked
                              ? [...previous, id]
                              : previous.filter((item) => item !== id),
                          )
                        }
                      >
                        {title}
                      </Checkbox>
                      <Chip kind="status" tone="success">
                        +{difficulties.find((o) => o.id === difficulty)?.xp} XP
                      </Chip>
                    </div>
                  ))}
                </Block>
              )}
              <RewardExample />
              <footer className={css.footer}>
                <QueryState query={session} loading={<Skeleton height={48} />}>
                  {(user) => (
                    <Button
                      variant="success"
                      fullWidth
                      size="lg"
                      className={css.next}
                      disabled={
                        !available.length ||
                        templates.isPending ||
                        templates.isError
                      }
                      isPending={finish.isPending}
                      data-testid="onboarding-spheres-next"
                      onClick={() => {
                        const templateIds = questIds.filter((id) =>
                          suggestions?.some((t) => t.id === id),
                        );
                        if (!user) {
                          saveOnboardingDraft("spheres", available);
                          saveOnboardingDraft("quests", templateIds);
                          saveOnboardingDraft("submitted", [heroId]);
                          navigate(destinationLink("/register", redirect));
                          return;
                        }
                        // После записи сессии переход выполняет только Navigate выше.
                        finish.mutate({
                          heroId,
                          spheres: available,
                          templateIds,
                        });
                      }}
                    >
                      {user ? "Готово" : "Создать аккаунт"}
                    </Button>
                  )}
                </QueryState>
              </footer>
            </>
          );
        }}
      </QueryState>
    </main>
  );
}
