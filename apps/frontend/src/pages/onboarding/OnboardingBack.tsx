import { Link } from "react-router";
import { Icon } from "@repo/ui/atoms/icon";
import css from "./Onboarding.module.css";

export function OnboardingBack({
  to,
  onBack,
}: {
  to: string;
  onBack?: () => void;
}) {
  return (
    <Link className={css.back} to={to} onClick={onBack}>
      <Icon name="arrow-left" size={20} />
      Назад
    </Link>
  );
}
