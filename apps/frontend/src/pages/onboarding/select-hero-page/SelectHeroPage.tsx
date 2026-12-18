import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Link,
  Navigate,
  useMatch,
  useNavigate,
  useSearchParams,
} from "react-router";
import { Button } from "@repo/ui/atoms/button";
import { Icon } from "@repo/ui/atoms/icon";
import { RadioCards } from "@repo/ui/atoms/radio-card";
import { portraits } from "@/entities/mascot";
import { useSession } from "@/entities/auth";
import { heroesQuery } from "@/entities/catalog";
import {
  readOnboardingDraft,
  saveOnboardingDraft,
} from "@/features/onboarding-draft";
import { useSelectHero } from "@/features/select-hero";
import {
  destinationLink,
  returnDestination,
  safeDestination,
} from "@/shared/lib/navigation";
import { HeroCatalogSkeleton } from "./HeroCatalogSkeleton";
import { QueryState } from "@/shared/ui/query-state";
import { OnboardingBack } from "../OnboardingBack";
import css from "./SelectHeroPage.module.css";

/** Общий каталог выбора и смены спутника. */
export default function SelectHeroPage() {
  const changing = Boolean(useMatch("/hero/select"));
  const session = useSession();
  const [selected, setSelected] = useState(() =>
    changing
      ? session.data?.heroId
      : (readOnboardingDraft("hero")[0] ?? "NOIR"),
  );
  const catalog = useQuery(heroesQuery);
  const select = useSelectHero();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const backTo = returnDestination(params, "/hero", "/settings");
  if (!changing && session.data?.onboardingCompleted)
    return <Navigate replace to={safeDestination(params.get("redirect"))} />;
  return (
    <div className={changing ? css.profile : css.page}>
      {!changing && (
        <OnboardingBack
          to={destinationLink("/welcome", params.get("redirect"))}
        />
      )}
      <section className={css.shell}>
        <div className={css.intro}>
          <h1>{changing ? "Сменить спутника" : "Выбери своего спутника"}</h1>
          <p>
            {changing
              ? "Твои дела, монеты и опыт сохранятся."
              : "У каждого спутника свой характер. Прогресс общий."}
          </p>
        </div>
        <QueryState query={catalog} loading={<HeroCatalogSkeleton />}>
          {(catalog) => {
            const heroes = catalog.filter(({ id }) =>
              Object.hasOwn(portraits, id),
            );
            const current = heroes.find(({ id }) => id === selected);
            return (
              <>
                <RadioCards
                  value={current?.id ?? ""}
                  onChange={setSelected}
                  aria-label="Выбор спутника"
                  className={css.cards}
                  disabled={select.isPending}
                >
                  {heroes.map((hero) => (
                    <RadioCards.Card
                      key={hero.id}
                      value={hero.id}
                      className={css.card}
                      data-testid={`onboarding-hero-card-${hero.id}`}
                    >
                      <span className={css.cardContent}>
                        <span className={css.heroImage}>
                          <img
                            className={css.portrait}
                            src={portraits[hero.id].src}
                            alt=""
                          />
                        </span>
                        <span className={css.cardText}>
                          <span className={css.nameRow}>
                            <strong>{hero.name}</strong>
                            <span className={css.trait}>
                              {portraits[hero.id].trait}
                            </span>
                          </span>
                          <span className={css.description}>
                            {hero.description}
                          </span>
                        </span>
                        {hero.id === current?.id && (
                          <span className={css.check} aria-hidden="true">
                            <Icon name="check" size={16} />
                          </span>
                        )}
                      </span>
                    </RadioCards.Card>
                  ))}
                </RadioCards>
                {!heroes.length && (
                  <p role="status">Спутники пока недоступны.</p>
                )}
                <div className={css.actions}>
                  <Button
                    className={css.submit}
                    fullWidth
                    size="lg"
                    data-testid="onboarding-hero-submit"
                    disabled={!current}
                    isPending={select.isPending}
                    onClick={() => {
                      if (!current) return;
                      if (changing) {
                        // Возврат на исходный экран — сразу, без ожидания тостов:
                        // иначе этот экран остаётся в кэше и мерцает при редиректе.
                        navigate(backTo, { replace: true });
                        select.mutate(current.id);
                      } else {
                        saveOnboardingDraft("hero", [current.id]);
                        navigate(
                          destinationLink(
                            "/onboarding/setup-spheres",
                            params.get("redirect"),
                          ),
                        );
                      }
                    }}
                  >
                    {changing ? "Сохранить выбор" : "Выбрать спутника"}
                    {!changing && (
                      <Icon name="arrow-left" className={css.arrow} />
                    )}
                  </Button>
                  {!changing && (
                    <p>
                      Все спутники доступны бесплатно. Ты сможешь сменить героя
                      в любой момент.
                    </p>
                  )}
                </div>
              </>
            );
          }}
        </QueryState>
        {changing && (
          <Link to={backTo} replace>
            {backTo === "/settings" ? "Назад к настройкам" : "Назад к профилю"}
          </Link>
        )}
      </section>
    </div>
  );
}
