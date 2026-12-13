import { Block } from "@repo/ui/atoms/block";
import { Button } from "@repo/ui/atoms/button";
import { Icon } from "@repo/ui/atoms/icon";
import { ProgressBar } from "@repo/ui/atoms/progress-bar";
import { Text } from "@repo/ui/atoms/text";
import { Flex } from "@repo/ui/layouts/flex";
import { VStack } from "@repo/ui/layouts/v-stack";
import { Link, useNavigate, useSearchParams } from "react-router";
import { destinationLink } from "@/shared/lib/navigation";
import { GiftIcon, RocketIcon, StreakIcon } from "./BenefitIcons";
import { NoirMascot } from "./NoirMascot";
import css from "./WelcomePage.module.css";

const benefits = [
  {
    Illustration: RocketIcon,
    title: "Старт за 2 минуты по готовым шаблонам",
    text: "С быстрыми квестами",
  },
  {
    Illustration: StreakIcon,
    title: "Мягкая серия без штрафов за пропуски",
    text: "Сохраняй прогресс без стресса",
  },
  {
    Illustration: GiftIcon,
    title: "Собственный магазин реальных наград",
    text: "Награждай себя за победы",
  },
] as const;

const habitDots = ["done", "done", "active", "rest", "rest"] as const;

/** Декоративные карточки-подсказки вокруг маскота. */
function MascotCards() {
  return (
    <div className={css.mascotCards} aria-hidden="true">
      <Block radius="lg" padding="sm" className={css.mascotCardQuest}>
        <Flex gap="2" align="start">
          <span className={css.cardIconQuest}>
            <Icon name="list-checks" size={16} />
          </span>
          <VStack gap="1">
            <Text.P1Bold className={css.cardTitle}>
              Ежедневный квест
            </Text.P1Bold>
            <Text.P2 className={css.cardMeta}>+50 XP</Text.P2>
            <ProgressBar value={64} className={css.cardProgress} />
          </VStack>
        </Flex>
      </Block>
      <Block radius="lg" padding="sm" className={css.mascotCardLevel}>
        <Flex gap="2" align="center">
          <Icon name="heart" size={16} className={css.cardHeart} />
          <Text.P1Bold className={css.cardTitle}>LVL 1</Text.P1Bold>
          <ProgressBar
            value={35}
            color="warning"
            className={css.cardLevelBar}
          />
        </Flex>
      </Block>
      <Block radius="lg" padding="sm" className={css.mascotCardHabits}>
        <Text.P2 className={css.cardHabitsLabel}>Твои привычки</Text.P2>
        <Flex gap="1">
          {habitDots.map((state, index) => (
            <span key={index} className={css.habitDot} data-state={state} />
          ))}
        </Flex>
      </Block>
    </div>
  );
}

export default function WelcomePage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const redirect = params.get("redirect");

  return (
    <main className={css.page}>
      <div className={css.layout}>
        <VStack gap="5" className={css.intro}>
          <Text.Title className={css.appName}>LifeQuest</Text.Title>
          <Text.H2 className={css.slogan}>
            Преврати повседневные задачи, учёбу и привычки в увлекательную игру
            без выгорания
          </Text.H2>
          <div className={css.mascot} aria-hidden="true">
            <NoirMascot />
            <MascotCards />
          </div>
        </VStack>

        <VStack gap="5" className={css.actions}>
          <Block radius="xl" padding="lg" className={css.card}>
            <VStack gap="4">
              <Text.H2 align="center">
                Твоё приключение
                <br />
                начинается здесь
              </Text.H2>
              <VStack gap="4" align="start">
                {benefits.map(({ Illustration, title, text }) => (
                  <Flex
                    gap="3"
                    align="center"
                    key={title}
                    className={css.benefit}
                  >
                    <span className={css.benefitIcon}>
                      <Illustration />
                    </span>
                    <VStack gap="1">
                      <Text.P1Bold>{title}</Text.P1Bold>
                      <Text.P2>{text}</Text.P2>
                    </VStack>
                  </Flex>
                ))}
              </VStack>
              <Button
                fullWidth
                size="lg"
                data-testid="welcome-start-button"
                onClick={() =>
                  navigate(
                    destinationLink(
                      redirect ? "/login" : "/onboarding/select-hero",
                      redirect,
                    ),
                  )
                }
              >
                Начать приключение
              </Button>
              <Text.P2 align="center" className={css.note}>
                <Link
                  to={destinationLink("/login", redirect)}
                  className={css.noteLink}
                >
                  Уже есть аккаунт? Войти
                </Link>
              </Text.P2>
              <Text.P2 align="center" className={css.legal}>
                При регистрации потребуется согласие на обработку персональных
                данных.{" "}
                <Link to={destinationLink("/privacy", redirect)}>
                  Подробнее
                </Link>
              </Text.P2>
            </VStack>
          </Block>
        </VStack>
      </div>
    </main>
  );
}
