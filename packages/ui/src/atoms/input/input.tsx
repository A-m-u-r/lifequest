import { useId, useState } from "react";
import type { ComponentPropsWithRef, ReactNode } from "react";
import { Icon } from "../icon";
import { classNames } from "../../libs/class-names";
import css from "./input.module.css";

export type InputState = "default" | "error";
export type InputVariant = "outline" | "filled" | "flushed";

const VARIANT_CLASS: Record<InputVariant, string | undefined> = {
  outline: undefined,
  filled: css.ui_input__field__filled,
  flushed: css.ui_input__field__flushed,
};

export interface InputProps extends Omit<
  ComponentPropsWithRef<"input">,
  "size"
> {
  label?: ReactNode;
  state?: InputState;
  errorMessage?: string;
  variant?: InputVariant;
  fullWidth?: boolean;
  /** Показывать кнопку «глазик» для смены типа поля. */
  revealable?: boolean;
  /** data-testid кнопки «глазик», если нужен отдельный от label селектор. */
  revealTestId?: string;
}

/** Типы полей, к которым применим «глазик» скрытия пароля. */
const REVEALABLE_TYPES = new Set<string>(["password", "text"]);

/** Кнопка-«глазик» внутри поля: переключает пароль между ••• и текстом. */
function RevealToggle({
  revealed,
  testId,
  onToggle,
}: {
  revealed: boolean;
  testId?: string;
  onToggle: () => void;
}) {
  const label = revealed ? "Скрыть пароль" : "Показать пароль";
  return (
    <button
      type="button"
      className={css.ui_input__reveal}
      aria-label={label}
      title={label}
      data-testid={testId}
      onClick={onToggle}
    >
      <Icon name={revealed ? "eye-off" : "eye"} size={18} />
    </button>
  );
}

export function Input({
  label,
  state = "default",
  errorMessage,
  variant = "outline",
  fullWidth = false,
  revealable = false,
  revealTestId,
  type,
  className,
  id,
  disabled,
  required,
  "aria-describedby": ariaDescribedby,
  ...rest
}: InputProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const isError = state === "error";
  const errorId = `${inputId}-error`;
  const describedBy =
    [ariaDescribedby, isError && errorMessage ? errorId : undefined]
      .filter(Boolean)
      .join(" ") || undefined;
  const canReveal = revealable && REVEALABLE_TYPES.has(type ?? "text");
  const [revealed, setRevealed] = useState(false);

  return (
    <div
      className={classNames(css.ui_input, { [css.ui_input__full]: fullWidth }, [
        className,
      ])}
    >
      {label ? (
        <label
          htmlFor={inputId}
          className={classNames(css.ui_input__label, {
            [css.ui_input__label__disabled]: disabled,
          })}
        >
          {label}
          {required ? (
            <span
              className={css.ui_input__required}
              aria-hidden
              title="Обязательное поле"
            >
              *
            </span>
          ) : null}
        </label>
      ) : null}
      <div className={css.ui_input__control}>
        <input
          id={inputId}
          className={classNames(
            css.ui_input__field,
            {
              [css.ui_input__field__error]: isError,
              [css.ui_input__field__full]: fullWidth,
              [css.ui_input__field__reveal]: canReveal,
            },
            [VARIANT_CLASS[variant]],
          )}
          required={required}
          aria-describedby={describedBy}
          disabled={disabled}
          aria-required={required || undefined}
          aria-invalid={isError || undefined}
          type={canReveal && revealed && type === "password" ? "text" : type}
          {...rest}
        />
        {canReveal && !disabled ? (
          <RevealToggle
            revealed={revealed}
            testId={revealTestId}
            onToggle={() => setRevealed((value) => !value)}
          />
        ) : null}
      </div>
      {isError && errorMessage ? (
        <span className={css.ui_input__error} id={errorId} role="alert">
          {errorMessage}
        </span>
      ) : null}
    </div>
  );
}
