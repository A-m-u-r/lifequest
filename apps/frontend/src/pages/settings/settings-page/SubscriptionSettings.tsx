import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router";
import { Block } from "@repo/ui/atoms/block";
import { Button } from "@repo/ui/atoms/button";
import { Chip } from "@repo/ui/atoms/chip";
import { Icon } from "@repo/ui/atoms/icon";
import { RadioCards } from "@repo/ui/atoms/radio-card";
import { subscriptionService, type Plan } from "@/shared/api";
import { useToast } from "@/shared/lib/contexts/toasts-context";
import { Skeleton } from "@repo/ui/atoms/skeleton";
import { QueryState } from "@/shared/ui/query-state";
import css from "./SubscriptionSettings.module.css";

const benefits = [
  ["sparkles", "6 спутников и редкие костюмы"],
  ["chart-column-increasing", "Аналитика сфер жизни за год"],
  ["snowflake", "Безлимитная заморозка серий и каникулы"],
  ["book-open", "50+ шаблонов для учёбы, спорта, IT и бюджета"],
];

export function SubscriptionSettings({ pro }: { pro: boolean }) {
  const plans = useQuery({
    queryKey: ["plans"],
    queryFn: subscriptionService.plans,
    enabled: !pro,
  });
  return (
    <section className={css.page}>
      <Link className={css.back} to="/settings">
        <Icon name="arrow-left" size={16} />
        Настройки
      </Link>
      <header className={css.intro}>
        <Chip kind="status" tone="warning">
          <Icon name="crown" size={15} />
          LifeQuest PRO · Без рекламы
        </Chip>
        <h1>{pro ? "LifeQuest PRO активен" : "Раскрой весь потенциал"}</h1>
        <p>
          Базовые квесты бесплатны навсегда. Вот что планируем добавить в PRO.
        </p>
      </header>
      <Block radius="xl">
        <ul className={css.benefits}>
          {benefits.map(([icon, label]) => (
            <li key={icon}>
              <Icon name={icon} size={19} strokeWidth={2.3} />
              <span>{label}</span>
            </li>
          ))}
        </ul>
      </Block>
      {pro ? (
        <Block variant="success" className={css.note}>
          Управление подпиской появится позже.
        </Block>
      ) : (
        <QueryState
          query={plans}
          loading={
            <>
              <div className={css.plans}>
                {[0, 1].map((i) => (
                  <Skeleton key={i} height={108} />
                ))}
              </div>
              <Skeleton height={68} />
              <Skeleton height={44} />
            </>
          }
        >
          {(items) =>
            items.length ? (
              <Offer plans={items} />
            ) : (
              <Block role="status">Тарифы пока недоступны.</Block>
            )
          }
        </QueryState>
      )}
    </section>
  );
}

function Offer({ plans }: { plans: Plan[] }) {
  const [selected, setSelected] = useState("annual");
  const { getToast } = useToast();
  const monthly = plans.find((plan) => plan.id === "monthly");
  const current = plans.find((plan) => plan.id === selected) ?? plans[0];
  return (
    <>
      <RadioCards
        className={css.plans}
        aria-label="Срок подписки"
        value={current.id}
        onChange={setSelected}
      >
        {plans.map(({ id, title, price }) => {
          const annual = id === "annual";
          const savings =
            annual && monthly && monthly.price > 0
              ? Math.round((1 - price / (monthly.price * 12)) * 100)
              : 0;
          return (
            <RadioCards.Card
              key={id}
              value={id}
              data-testid={`pro-plan-${id}`}
              badge={savings > 0 ? `Выгода ${savings}%` : undefined}
            >
              <span className={css.term}>{title}</span>
              <strong className={css.price}>
                {price.toLocaleString("ru-RU")} ₽
              </strong>
              <span className={css.caption}>
                {annual
                  ? `${(price / 12).toLocaleString("ru-RU", { minimumFractionDigits: price % 12 ? 2 : 0, maximumFractionDigits: 2 })} ₽ / мес`
                  : "Гибкий старт"}
              </span>
            </RadioCards.Card>
          );
        })}
      </RadioCards>
      <Block variant="success" className={css.note}>
        <strong>
          <Icon name="bell" size={16} />
          Пробный период 7 дней — 0 ₽
        </strong>
        <p>Скоро в PRO. Напоминание за 2 дня до конца и отмена в один клик.</p>
      </Block>
      <Button
        fullWidth
        size="lg"
        data-testid="pro-trial-button"
        onClick={() =>
          getToast({ type: "info", message: "Пробный период появится позже" })
        }
      >
        Попробовать 7 дней бесплатно
      </Button>
    </>
  );
}
