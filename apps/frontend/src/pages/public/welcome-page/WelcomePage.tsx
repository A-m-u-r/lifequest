import { useNavigate } from "react-router";
import { Block } from "@lifequest/ui/atoms/block";
import { Button } from "@lifequest/ui/atoms/button";
import { Chip } from "@lifequest/ui/atoms/chip";
import { Icon } from "@lifequest/ui/atoms/icon";
import { Text } from "@lifequest/ui/atoms/text";
import { Flex } from "@lifequest/ui/layouts/flex";
import { VStack } from "@lifequest/ui/layouts/v-stack";
import css from "./WelcomePage.module.css";

const benefits = [
  { icon: "sprout", text: "Старт за 2 минуты по готовым шаблонам" },
  { icon: "shield", text: "Мягкая серия без штрафов за пропуски" },
  { icon: "gift", text: "Собственный магазин реальных наград" },
] as const;

export default function WelcomePage() {
  const navigate = useNavigate();

  return (
    <main className={css.page}>
      <Flex gap="8" className={css.layout}>
        <VStack gap="5" className={css.intro}>
          <Chip kind="status" tone="success" size="sm">
            ✦ RPG-трекер жизни
          </Chip>
          <VStack gap="2" className={css.heading}>
            <Text.Title>LifeQuest</Text.Title>
            <Text.P2>
              Преврати повседневные задачи, учёбу и привычки в увлекательную
              игру без выгорания
            </Text.P2>
          </VStack>
          <div className={css.mascot} aria-hidden="true">
            🐈‍⬛
          </div>
        </VStack>

        <VStack gap="5" className={css.actions}>
          <Block radius="xl" padding="md" className={css.benefits}>
            <VStack gap="2" max>
              {benefits.map(({ icon, text }) => (
                <Flex gap="2" align="center" key={icon}>
                  <Icon name={icon} size={16} className={css.benefitIcon} />
                  <Text.P2>{text}</Text.P2>
                </Flex>
              ))}
            </VStack>
          </Block>
          <Button fullWidth size="lg" onClick={() => navigate("/login")}>
            Начать приключение
          </Button>
          <Text.P2 className={css.note} align="center">
            Продолжая, вы соглашаетесь с обработкой ПДн (152-ФЗ). Данные
            хранятся на защищённых серверах в РФ.
          </Text.P2>
        </VStack>
      </Flex>
    </main>
  );
}
