import { Link } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { Skeleton } from "@repo/ui/atoms/skeleton";
import { Icon } from "@repo/ui/atoms/icon";
import { Button } from "@repo/ui/atoms/button";
import { walletQuery } from "@/entities/wallet";
import css from "./CoinsBalance.module.css";

/** Баланс монет без перехода в магазин. */
export default function CoinsBalance({ golden = false }: { golden?: boolean }) {
  const wallet = useQuery(walletQuery);
  if (wallet.isError && !wallet.data)
    return (
      <Button
        size="sm"
        variant="ghost"
        aria-label="Повторить загрузку баланса"
        data-testid="app-coins-retry"
        onClick={() => void wallet.refetch()}
      >
        <Icon name="refresh-cw" />
      </Button>
    );
  return (
    <Link
      to="/rewards"
      data-testid="app-coins-balance"
      className={css.balance}
      aria-label={
        wallet.data
          ? `Магазин наград. Баланс: ${wallet.data.coins} монет`
          : "Баланс загружается"
      }
    >
      <Icon name={golden ? "lq-coin" : "coins"} size={golden ? 22 : 18} />
      {wallet.data?.coins.toLocaleString("ru-RU") ?? (
        <Skeleton width="3ch" height="1em" />
      )}
    </Link>
  );
}
