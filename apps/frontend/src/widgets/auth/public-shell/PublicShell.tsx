import type { ReactNode } from "react";
import scenes from "./art/noir-scenes.png";
import css from "./PublicShell.module.css";

export function PublicShell({ children }: { children: ReactNode }) {
  return <main className={css.page}>{children}</main>;
}

// На листе пять кадров шириной 256 px. Подписи находятся ниже ряда.
const frames = { verify: 0, forgot: 1, reset: 2, terms: 3, privacy: 4 };

export function Companion({ scene }: { scene: keyof typeof frames }) {
  const left = 32 + frames[scene] * 256;
  return (
    <svg
      aria-hidden="true"
      className={css.companion}
      data-scene={scene}
      viewBox={`${left} 228 256 300`}
    >
      <image href={scenes} width="1344" height="756" />
    </svg>
  );
}
