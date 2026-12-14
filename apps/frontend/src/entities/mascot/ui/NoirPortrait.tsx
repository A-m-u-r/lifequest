import { noir } from "../noir";
import css from "./NoirPortrait.module.css";

/** Статичный портрет нуара: та же картинка, но без слежения глаз. */
export function NoirPortrait() {
  return (
    <svg
      className={css.portraitImage}
      viewBox="0 0 1024 1024"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <image href={noir} width="1024" height="1024" />
    </svg>
  );
}
