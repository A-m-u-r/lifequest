import { Button } from "@lifequest/ui/atoms/button";
import { Icon } from "@lifequest/ui/atoms/icon";
import { Text } from "@lifequest/ui/atoms/text";
import css from "./error-handler.module.css";

export interface ErrorHandlerProps {
  error: unknown;
  resetErrorBoundary: () => void;
}

export function ErrorHandler({ error, resetErrorBoundary }: ErrorHandlerProps) {
  return (
    <div className={css.wrapper}>
      <Icon
        className={css.icon}
        name="triangle-exclamation-point"
        size={40}
        aria-hidden="true"
      />
      <Text.H2 className={css.title}>Что-то пошло не так:</Text.H2>
      {/* Vite provides DEV as a built-in flag; it is not a Turbo task env var. */}
      {/* eslint-disable-next-line turbo/no-undeclared-env-vars */}
      {import.meta.env.DEV ? (
        <blockquote className={css.detail}>
          {error instanceof Error ? error.message : String(error)}
        </blockquote>
      ) : null}
      <Button variant="ghost" size="sm" onClick={resetErrorBoundary}>
        Повторить
      </Button>
    </div>
  );
}
