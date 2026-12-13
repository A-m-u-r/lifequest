import { useQuery } from "@tanstack/react-query";
import { Link, useLocation } from "react-router";
import { Icon } from "@repo/ui/atoms/icon";
import { isDemo } from "@/shared/api/api-instance";
import { settingsService } from "@/shared/api";
import { QueryState } from "@/shared/ui/query-state";
import { Companion, PublicShell, publicCss } from "@/widgets/auth/public-shell";
import css from "./LegalPage.module.css";

/** Загружает опубликованные условия и политику конфиденциальности. */
export default function LegalPage() {
  const kind = useLocation().pathname === "/terms" ? "terms" : "privacy";
  const legal = useQuery({
    queryKey: ["legal", kind],
    queryFn: () => settingsService.legal(kind),
  });
  return (
    <PublicShell>
      <div className={css.layout} data-kind={kind}>
        <article className={publicCss.card}>
          <QueryState query={legal}>
            {(document) => (
              <>
                <div className={css.heading}>
                  <Companion scene={kind} />
                  <h1>{document.title}</h1>
                </div>
                <div className={publicCss.mobilePanel}>
                  {document.paragraphs.map((paragraph, index) => (
                    <p key={index}>{paragraph}</p>
                  ))}
                  {isDemo && kind === "privacy" && (
                    <ul className={css.details}>
                      <li>Демоданные хранятся локально в браузере.</li>
                      <li>В настройках аккаунта можно скачать копию данных.</li>
                      <li>Там же можно удалить демоаккаунт.</li>
                    </ul>
                  )}
                </div>
              </>
            )}
          </QueryState>
          <Link className={publicCss.primary} to="/welcome">
            {kind === "terms" && <Icon name="arrow-left" />}На главную
          </Link>
        </article>
      </div>
    </PublicShell>
  );
}
