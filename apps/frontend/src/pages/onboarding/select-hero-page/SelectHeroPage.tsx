import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router";
import { Button } from "@lifequest/ui/atoms/button";
import { Text } from "@lifequest/ui/atoms/text";
import { RadioCards } from "@lifequest/ui/atoms/radio-card";
import { Flex } from "@lifequest/ui/layouts/flex";
import { VStack } from "@lifequest/ui/layouts/v-stack";
import { catalogQuery } from "@/entities/catalog";
import {
  readOnboardingDraft,
  saveOnboardingDraft,
} from "@/features/onboarding-draft";
import css from "./SelectHeroPage.module.css";

const heroStyles: Record<string, { emoji: string; tone: string }> = {
  nuar: { emoji: "🐈‍⬛", tone: "mint" },
  zephyr: { emoji: "🦄", tone: "sky" },
  owl: { emoji: "🦉", tone: "peach" },
};

export default function SelectHeroPage() {
  const [selected, setSelected] = useState(
    () => readOnboardingDraft("hero")[0],
  );
  const catalog = useQuery(catalogQuery("hero_archetypes"));
  const heroes = (catalog.data ?? []).filter(({ item }) => item.availableFree);
  const current = heroes.find(({ id }) => id === selected);
  const navigate = useNavigate();

  return (
    <main className={css.page}>
      <VStack gap="5" className={css.shell}>
        <Flex justify="between" align="center" className={css.progress}>
          <Text.P2>Шаг 1 из 3</Text.P2>
          <Text.P2>Можно менять в любое время</Text.P2>
        </Flex>

        <VStack gap="1" max>
          <Text.H1>Выбери своего спутника</Text.H1>
          <Text.P2>
            У спутников разные характеры. Награды за дела одинаковы.
          </Text.P2>
        </VStack>

        {catalog.isPending && (
          <Text.P2 role="status">Загружаем спутников…</Text.P2>
        )}
        {catalog.isError && (
          <div role="alert">
            <Text.P2>Не удалось загрузить спутников.</Text.P2>
            <Button onClick={() => void catalog.refetch()}>Повторить</Button>
          </div>
        )}
        {catalog.isSuccess && heroes.length === 0 && (
          <Text.P2 role="status">Спутники пока недоступны.</Text.P2>
        )}
        <RadioCards
          value={current?.id ?? ""}
          onChange={setSelected}
          aria-label="Выбор спутника"
          className={css.cards}
          withCheck={false}
        >
          {heroes.map((hero) => {
            const appearance = heroStyles[hero.code];
            return (
              <RadioCards.Card
                key={hero.id}
                value={hero.id}
                className={css.card}
              >
                <VStack gap="1" align="center" className={css.cardContent}>
                  {appearance && (
                    <span
                      className={`${css.heroImage} ${css[appearance.tone]}`}
                      aria-hidden="true"
                    >
                      {appearance.emoji}
                    </span>
                  )}
                  <Text.P1Bold>{hero.item.name}</Text.P1Bold>
                  <Text.P2>{hero.item.description}</Text.P2>
                </VStack>
              </RadioCards.Card>
            );
          })}
        </RadioCards>

        <VStack gap="2" max className={css.footer}>
          <Button
            fullWidth
            size="lg"
            disabled={!current}
            onClick={() => {
              if (!current) return;
              saveOnboardingDraft("hero", [current.id]);
              navigate("/onboarding/setup-spheres");
            }}
          >
            Выбрать спутника →
          </Button>
        </VStack>
      </VStack>
    </main>
  );
}
