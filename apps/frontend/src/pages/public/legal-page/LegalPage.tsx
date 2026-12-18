import { destinationLink, returnDestination } from "@/shared/lib/navigation";
import { useQuery } from "@tanstack/react-query";
import { Link, useLocation, useSearchParams } from "react-router";
import { Icon } from "@repo/ui/atoms/icon";
import { isDemo } from "@/shared/api/api-instance";
import { settingsService } from "@/shared/api";
import { Skeleton } from "@repo/ui/atoms/skeleton";
import { QueryState } from "@/shared/ui/query-state";
import { Companion, PublicShell, publicCss } from "@/widgets/auth/public-shell";
import css from "./LegalPage.module.css";

/** Загружает опубликованные условия и политику конфиденциальности. */
export default function LegalPage() {
  const { pathname } = useLocation();
  const [params] = useSearchParams();
  const backTo = returnDestination(
    params,
    "/welcome",
    "/settings",
    "/login",
    "/register",
  );
  const backLabel = {
    "/settings": "Вернуться в настройки",
    "/login": "Вернуться ко входу",
    "/register": "Вернуться к регистрации",
    "/welcome": "На главную",
  }[backTo];
  const kind = pathname === "/terms" ? "terms" : "privacy";
  const legal = useQuery({
    queryKey: ["legal", kind],
    queryFn: () => settingsService.legal(kind),
  });
  return (
    <PublicShell>
      <div className={css.layout} data-kind={kind}>
        <article className={publicCss.card}>
          <QueryState
            query={legal}
            loading={
              <div
                role="status"
                aria-label="Загружаем документ"
                className={css.loading}
              >
                <Skeleton width="64%" height={38} />
                {[1, 2, 3].map((i) => (
                  <Skeleton key={i} height={68} />
                ))}
              </div>
            }
          >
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
          <Link
            className={publicCss.primary}
            to={destinationLink(backTo, params.get("redirect"))}
            replace={backTo !== "/welcome"}
          >
            {(backTo !== "/welcome" || kind === "terms") && (
              <Icon name="arrow-left" />
            )}
            {backLabel}
          </Link>
        </article>
      </div>
    </PublicShell>
  );
}
