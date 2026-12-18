import type { ReactNode } from "react";
import { ScreenHeading, screenCss } from "@/shared/ui/screen";
import css from "./GoalsPage.module.css";

export function GoalsIntro({ children }: { children: ReactNode }) {
  return (
    <div className={`${screenCss.listIntro} ${css.intro}`}>
      <ScreenHeading
        title="Цели"
        description="То, к чему ты хочешь прийти. ИИ поможет составить план."
      />
      {children}
    </div>
  );
}
