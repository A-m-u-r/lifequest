import { useLocation } from "react-router";
import { Soon } from "@/shared/ui/screen";

const titles: Record<string, string> = {
  "/party": "Друзья и пати",
  "/achievements": "Достижения",
  "/rewards/history": "История обменов",
  "/hero/customize": "Гардероб",
  "/hero/analytics/deep": "Расширенная аналитика",
  "/quests/templates/premium": "PRO-шаблоны",
};

/** Зарегистрированный маршрут запланированного раздела. */
export default function SoonPage() {
  const { pathname } = useLocation();
  return <Soon title={titles[pathname.replace(/\/$/, "")] ?? "Раздел"} />;
}
