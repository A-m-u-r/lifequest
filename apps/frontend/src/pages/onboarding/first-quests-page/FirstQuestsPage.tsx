import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router";
import { Button } from "@repo/ui/atoms/button";
import { Icon } from "@repo/ui/atoms/icon";
import { useSession } from "@/entities/auth";
import { templatesQuery } from "@/entities/catalog";
import { useFinishOnboarding } from "@/features/first-quests";
import {
  onboardingStep,
  readOnboardingDraft,
  saveOnboardingDraft,
} from "@/features/onboarding-draft";
import { destinationLink, safeDestination } from "@/shared/lib/navigation";
import { QueryState } from "@/shared/ui/query-state";
import { ScreenHeading } from "@/shared/ui/screen";
import { QuestSuggestions, RewardExample } from "../QuestSuggestions";
import css from "../Onboarding.module.css";

/** Финальный выбор шаблонов и привязка онбординга к аккаунту. */
export default function FirstQuestsPage() {
  const session = useSession();
  const catalog = useQuery(templatesQuery);
  const finish = useFinishOnboarding();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const redirect = params.get("redirect");
  const [selected, setSelected] = useState(() => readOnboardingDraft("quests"));
  const spheres = readOnboardingDraft("spheres");
  const heroId = readOnboardingDraft("hero")[0];
  const step = onboardingStep();
  if (session.data?.onboardingCompleted)
    return <Navigate replace to={safeDestination(redirect)} />;
  if (step !== "/onboarding/first-quests")
    return <Navigate replace to={destinationLink(step, redirect)} />;
  return (
    <main className={css.page}>
      <ScreenHeading
        title="Первые квесты"
        description="Добавь готовые дела или продолжи без них."
      />
      <QueryState query={catalog}>
        {(templates) => {
          const quests = templates.filter(({ sphereId }) =>
            spheres.includes(sphereId),
          );
          return (
            <>
              <QuestSuggestions
                quests={quests}
                selection={{
                  ids: selected,
                  toggle: (id, checked) =>
                    setSelected((previous) =>
                      checked
                        ? [...previous, id]
                        : previous.filter((item) => item !== id),
                    ),
                }}
              />
              <RewardExample />
              <footer className={css.footer}>
                <QueryState query={session}>
                  {(user) => (
                    <Button
                      variant="success"
                      fullWidth
                      size="lg"
                      className={css.next}
                      isPending={finish.isPending}
                      data-testid="onboarding-finish-button"
                      onClick={() => {
                        const templateIds = quests
                          .filter(({ id }) => selected.includes(id))
                          .map(({ id }) => id);
                        saveOnboardingDraft("quests", templateIds);
                        if (!user) {
                          navigate(destinationLink("/register", redirect));
                          return;
                        }
                        if (
                          heroId === "NOIR" ||
                          heroId === "ZEFIR" ||
                          heroId === "OWL"
                        ) {
                          finish.mutate({ heroId, spheres, templateIds });
                        }
                      }}
                    >
                      <Icon name="check" size={18} />
                      {user ? "Готово! Перейти к квестам" : "Создать аккаунт"}
                    </Button>
                  )}
                </QueryState>
                <Link
                  to={destinationLink("/onboarding/setup-spheres", redirect)}
                >
                  Назад к сферам
                </Link>
              </footer>
            </>
          );
        }}
      </QueryState>
      {catalog.data === undefined && (
        <Link to={destinationLink("/onboarding/setup-spheres", redirect)}>
          Назад к сферам
        </Link>
      )}
    </main>
  );
}
