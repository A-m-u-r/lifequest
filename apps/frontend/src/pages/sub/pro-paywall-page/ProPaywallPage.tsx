import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useSearchParams } from "react-router";
import { Button } from "@repo/ui/atoms/button";
import { Icon } from "@repo/ui/atoms/icon";
import { Segment } from "@repo/ui/molecules/segment";
import { subscriptionService } from "@/shared/api";
import { useToast } from "@/shared/lib/contexts/toasts-context";
import { safeDestination } from "@/shared/lib/navigation";
import { Skeleton } from "@repo/ui/atoms/skeleton";
import { QueryState } from "@/shared/ui/query-state";
import {
  IconLink,
  Panel,
  Screen,
  ScreenHeading,
  screenCss as css,
} from "@/shared/ui/screen";

const benefits = [
  { icon: "shirt", label: "Косметика, темы и новые эмоции" },
  { icon: "chart-no-axes-combined", label: "Подробная аналитика прогресса" },
  { icon: "book-open", label: "Расширенная коллекция шаблонов" },
];

/** Витрина будущего тарифа и пробного периода. */
export default function ProPaywallPage() {
  const [params] = useSearchParams();
  const [selected, setSelected] = useState<string>();
  const plans = useQuery({
    queryKey: ["plans"],
    queryFn: subscriptionService.plans,
  });
  const { getToast } = useToast();
  const destination = safeDestination(params.get("returnTo"));
  return (
    <Screen>
      <IconLink
        to={
          destination.startsWith("/hero/") || destination.startsWith("/quests/")
            ? "/hero"
            : destination
        }
        icon="arrow-left"
      >
        Назад
      </IconLink>
      <ScreenHeading
        title="LifeQuest PRO"
        description="Дополнительные возможности для твоих приключений"
      />
      <Panel tone="gold">
        <h2>В планах PRO</h2>
        {benefits.map(({ icon, label }) => (
          <div className={css.actions} key={icon}>
            <Icon name={icon} />
            {label}
          </div>
        ))}
      </Panel>
      <QueryState
        query={plans}
        loading={
          <Panel>
            <Skeleton width={116} height={26} />
            <Skeleton height={44} />
            <Skeleton width="55%" height={20} />
            <Skeleton width="55%" height={44} />
          </Panel>
        }
      >
        {(items) => (
          <Panel>
            <h2>Тарифы</h2>
            {items.length ? (
              <Segment
                aria-label="Тариф подписки"
                selectedKey={selected ?? items[0].id}
                onSelectionChange={(key) => setSelected(String(key))}
              >
                {items.map(({ id, title, price }) => (
                  <Segment.Item key={id} id={id} data-testid={`pro-plan-${id}`}>
                    {`${title} · ${price.toLocaleString("ru-RU")} ₽`}
                  </Segment.Item>
                ))}
              </Segment>
            ) : (
              <p>Тарифы пока недоступны.</p>
            )}
            <p>Пробный период · 7 дней</p>
            <Button
              data-testid="pro-trial-button"
              onClick={() =>
                getToast({
                  type: "info",
                  message: "Пробный период появится позже",
                })
              }
            >
              Попробовать 7 дней
            </Button>
          </Panel>
        )}
      </QueryState>
    </Screen>
  );
}
