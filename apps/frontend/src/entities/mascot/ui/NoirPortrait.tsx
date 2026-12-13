import { noir } from "../noir";
import css from "./NoirPortrait.module.css";

/** Статичный портрет нуара: та же картинка, но без слежения глаз. */
export function NoirPortrait() {
  return (
    <svg
      className={css.portraitImage}
      viewBox="0 0 2048 2048"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <image href={noir} width="2048" height="2048" />
    </svg>
  );
}
