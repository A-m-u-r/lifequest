import type { ReactNode } from "react";
import { Avatar } from "@repo/ui/atoms/avatar";
import css from "./PartyPage.module.css";
export function Person({
  name,
  children,
}: {
  name: string;
  children?: ReactNode;
}) {
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();
  return (
    <div className={css.row}>
      <div className={css.person}>
        <Avatar aria-hidden person={{ name, initials }} size={34} />
        <strong>{name}</strong>
      </div>
      {children}
    </div>
  );
}
