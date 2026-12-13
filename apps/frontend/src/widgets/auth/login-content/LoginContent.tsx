import { Block } from "@lifequest/ui/atoms/block";
import { Text } from "@lifequest/ui/atoms/text";
import { Flex } from "@lifequest/ui/layouts/flex";
import { VStack } from "@lifequest/ui/layouts/v-stack";
import { Checkbox } from "@lifequest/ui/atoms/checkbox";
import { LoginForm } from "@/features/login";
import css from "./LoginContent.module.css";
export default function LoginContent() {
  return (
    <Flex gap="5" className={css.content}>
      <Block className={css.welcome} padding="lg" radius="xl">
        <Flex gap="3" align="center">
          <div className={css.mascot} aria-hidden="true">
            ✦
          </div>
          <VStack gap="1" align="start">
            <Text.P2 className={css.badge}>С возвращением!</Text.P2>
            <Text.H1>Войти в LifeQuest</Text.H1>
            <Text.P2>Твои крутые награды уже ждут в накопителе монет</Text.P2>
          </VStack>
        </Flex>
      </Block>
      <section className={css.formCard} aria-label="Данные для входа">
        <LoginForm>
          <LoginForm.Fields />
          <div className={css.formOptions}>
            <Checkbox defaultChecked>Запомнить устройство</Checkbox>
          </div>
          <div className={css.submit}>
            <LoginForm.SubmitButton />
          </div>
        </LoginForm>
      </section>
    </Flex>
  );
}
