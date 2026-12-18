import {
  createContext,
  useContext,
  useRef,
  useState,
  type ComponentProps,
  type FormEvent,
  type BaseSyntheticEvent,
} from "react";
import { Button, type ButtonProps } from "@repo/ui/atoms/button";

export function submitValue(event?: BaseSyntheticEvent) {
  return (
    (event?.nativeEvent as SubmitEvent | undefined)?.submitter?.getAttribute(
      "value",
    ) ?? ""
  );
}

type State = { ready: boolean; pending: boolean };
const FormState = createContext<(State & { active: string }) | null>(null);

type Props = State &
  Omit<ComponentProps<"form">, "onSubmit"> & {
    onSubmit: (event: FormEvent<HTMLFormElement>) => void | Promise<unknown>;
  };

// Один и тот же запрет действует для кнопки, Enter и requestSubmit().
export function AsyncForm({
  ready,
  pending,
  children,
  onSubmit,
  ...props
}: Props) {
  const locked = useRef(false);
  const [active, setActive] = useState<string | null>(null);
  const busy = pending || active !== null;
  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!ready || busy || locked.current) return;
    locked.current = true;
    setActive(submitValue(event));
    try {
      await onSubmit(event);
    } finally {
      locked.current = false;
      setActive(null);
    }
  }
  return (
    <form {...props} aria-busy={busy} onSubmit={send}>
      <FormState.Provider
        value={{ ready, pending: busy, active: active ?? "" }}
      >
        <fieldset disabled={busy} style={{ display: "contents" }}>
          {children}
        </fieldset>
      </FormState.Provider>
    </form>
  );
}

export function SubmitButton(
  props: Omit<ButtonProps, "type" | "disabled" | "isPending">,
) {
  const state = useContext(FormState);
  if (!state) throw new Error("SubmitButton requires AsyncForm");
  return (
    <Button
      {...props}
      type="submit"
      disabled={!state.ready || state.pending}
      isPending={state.pending && state.active === (props.value ?? "")}
    />
  );
}
