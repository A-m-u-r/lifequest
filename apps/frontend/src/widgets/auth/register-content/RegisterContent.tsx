import { Block } from "@lifequest/ui/atoms/block";
import { Text } from "@lifequest/ui/atoms/text";
import { Flex } from "@lifequest/ui/layouts/flex";
import { VStack } from "@lifequest/ui/layouts/v-stack";
import { RegisterForm } from "@/features/register";
import css from "./RegisterContent.module.css";
export default function RegisterContent() {
  return (
    <Flex gap="5" className={css.content}>
      <Block className={css.welcome} padding="lg" radius="xl">
        <Flex gap="3" align="center">
          <div className={css.mascot} aria-hidden="true">
            ✦
          </div>
          <VStack gap="1" align="start">
            <Text.P2 className={css.badge}>Новый путь!</Text.P2>
            <Text.H1>Создать аккаунт</Text.H1>
            <Text.P2>
              Выбери спутника и пройди путь к большому XP и наградам
            </Text.P2>
          </VStack>
        </Flex>
      </Block>
      <section className={css.formCard} aria-label="Данные для регистрации">
        <RegisterForm />
      </section>
    </Flex>
  );
}
