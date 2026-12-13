import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, Navigate, useMatch, useNavigate } from "react-router";
import { Block } from "@lifequest/ui/atoms/block";
import { Button } from "@lifequest/ui/atoms/button";
import { Checkbox } from "@lifequest/ui/atoms/checkbox";
import { Chip } from "@lifequest/ui/atoms/chip";
import { Icon } from "@lifequest/ui/atoms/icon";
import { Text } from "@lifequest/ui/atoms/text";
import { Flex } from "@lifequest/ui/layouts/flex";
import { VStack } from "@lifequest/ui/layouts/v-stack";
import { catalogQuery } from "@/entities/catalog";
import {
  readOnboardingDraft,
  saveOnboardingDraft,
} from "@/features/onboarding-draft";
import css from "./SetupSpheresPage.module.css";

function toggle(ids: string[], id: string) {
  return ids.includes(id) ? ids.filter((item) => item !== id) : [...ids, id];
}

function Spheres() {
  const navigate = useNavigate();
  const catalog = useQuery(catalogQuery("life_spheres"));
  const [selected, setSelected] = useState(() =>
    readOnboardingDraft("spheres"),
  );
  const spheres = catalog.data ?? [];
  const available = spheres.filter(({ id }) => selected.includes(id));

  return (
    <>
      <VStack gap="1" max>
        <Text.P2 className={css.step}>Шаг 2 из 3</Text.P2>
        <Text.H1>С чего начнём сегодня?</Text.H1>
        <Text.P2>
          Выбери сферы, для которых хочешь добавить первые дела.
        </Text.P2>
      </VStack>
      {catalog.isPending && <Text.P2 role="status">Загружаем сферы…</Text.P2>}
      {catalog.isError && (
        <div role="alert">
          <Text.P2>Не удалось загрузить сферы.</Text.P2>
          <Button onClick={() => void catalog.refetch()}>Повторить</Button>
        </div>
      )}
      {catalog.isSuccess && spheres.length === 0 && (
        <Text.P2 role="status">Сферы пока недоступны.</Text.P2>
      )}
      <Flex gap="2" className={css.spheres} aria-label="Важные сферы">
        {spheres.map(({ id, item }) => (
          <Chip
            key={id}
            selected={selected.includes(id)}
            onClick={() => setSelected((previous) => toggle(previous, id))}
            variant="outline"
            size="md"
          >
            <Icon name={item.icon} size={15} /> {item.name}
          </Chip>
        ))}
      </Flex>
      <VStack gap="2" max className={css.footer}>
        <Button
          fullWidth
          size="lg"
          disabled={available.length === 0}
          onClick={() => {
            saveOnboardingDraft(
              "spheres",
              available.map(({ id }) => id),
            );
            navigate("/onboarding/first-quests");
          }}
        >
          Выбрать первые квесты
        </Button>
        <Link to="/onboarding/select-hero">Назад к спутникам</Link>
      </VStack>
    </>
  );
}

function FirstQuests() {
  const navigate = useNavigate();
  const catalog = useQuery(catalogQuery("quest_templates"));
  const [spheres] = useState(() => readOnboardingDraft("spheres"));
  const [selected, setSelected] = useState(() => readOnboardingDraft("quests"));
  if (spheres.length === 0)
    return <Navigate replace to="/onboarding/setup-spheres" />;

  const quests = (catalog.data ?? []).filter(({ item }) =>
    spheres.includes(item.sphereId),
  );
  return (
    <>
      <VStack gap="1" max>
        <Text.P2 className={css.step}>Шаг 3 из 3</Text.P2>
        <Text.H1>Первые квесты</Text.H1>
        <Text.P2>Выбери из готовых дел или продолжи без них.</Text.P2>
      </VStack>
      {catalog.isPending && <Text.P2 role="status">Загружаем квесты…</Text.P2>}
      {catalog.isError && (
        <div role="alert">
          <Text.P2>Не удалось загрузить квесты.</Text.P2>
          <Button onClick={() => void catalog.refetch()}>Повторить</Button>
        </div>
      )}
      {catalog.isSuccess && quests.length === 0 && (
        <Text.P2 role="status">
          Для выбранных сфер пока нет готовых квестов.
        </Text.P2>
      )}
      {quests.length > 0 && (
        <Block radius="xl" padding="md" className={css.quests}>
          <VStack gap="2" max>
            {quests.map(({ id, item }) => (
              <Flex
                key={id}
                justify="between"
                align="center"
                className={css.quest}
              >
                <Checkbox
                  checked={selected.includes(id)}
                  onChange={() =>
                    setSelected((previous) => toggle(previous, id))
                  }
                >
                  {item.name}
                </Checkbox>
                <span className={css.xp}>+{item.baseXp} XP</span>
              </Flex>
            ))}
          </VStack>
        </Block>
      )}
      <VStack gap="2" max className={css.footer}>
        <Button
          fullWidth
          size="lg"
          disabled={!catalog.isSuccess}
          onClick={() => {
            saveOnboardingDraft(
              "quests",
              quests
                .filter(({ id }) => selected.includes(id))
                .map(({ id }) => id),
            );
            navigate("/login");
          }}
        >
          Перейти ко входу
        </Button>
        <Link to="/onboarding/setup-spheres">Назад к сферам</Link>
      </VStack>
    </>
  );
}

export default function SetupSpheresPage() {
  const firstQuests = useMatch("/onboarding/first-quests");
  return (
    <main className={css.page}>
      <VStack gap="5" className={css.shell}>
        {firstQuests ? <FirstQuests /> : <Spheres />}
      </VStack>
    </main>
  );
}
