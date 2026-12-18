import { Skeleton } from "@repo/ui/atoms/skeleton";
import { portraits } from "@/entities/mascot";
import css from "./SelectHeroPage.module.css";
export function HeroCatalogSkeleton() {
  return (
    <>
      <div className={css.cards} role="status" aria-label="Загружаем спутников">
        {Object.keys(portraits).map((id) => (
          <div key={id} className={css.cardContent}>
            <div className={css.heroImage}>
              <Skeleton width="100%" height="100%" border="50%" />
            </div>
            <div className={css.cardText} style={{ width: "100%" }}>
              <Skeleton width="54%" height={22} />
              <Skeleton width="90%" height={38} />
            </div>
          </div>
        ))}
      </div>
      <div className={css.actions}>
        <Skeleton className={css.submit} />
      </div>
    </>
  );
}
export function HeroSelectionSkeleton({ changing }: { changing: boolean }) {
  return (
    <div className={changing ? css.profile : css.page}>
      <section className={css.shell}>
        <div className={css.intro}>
          <h1>{changing ? "Сменить спутника" : "Выбери своего спутника"}</h1>
          <Skeleton height={22} />
        </div>
        <HeroCatalogSkeleton />
      </section>
    </div>
  );
}
