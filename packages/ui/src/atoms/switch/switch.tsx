import type { ComponentPropsWithRef } from "react";
import { classNames } from "../../libs/class-names";
import css from "./switch.module.css";

export type SwitchProps = Omit<
  ComponentPropsWithRef<"input">,
  "type" | "role" | "aria-checked" | "children"
>;

export function Switch({ className, ...props }: SwitchProps) {
  return (
    <input
      {...props}
      type="checkbox"
      role="switch"
      className={classNames(css.control, {}, [className])}
    />
  );
}
