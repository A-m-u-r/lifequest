import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router";
import { Icon } from "@repo/ui/atoms/icon";
import { Button } from "@repo/ui/atoms/button";
import { walletQuery } from "@/entities/wallet";
import { screenCss as css } from "@/shared/ui/screen";

/** Баланс и переход в магазин наград. */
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
      className={css.iconLink}
      aria-label={
        wallet.data
          ? `Баланс: ${wallet.data.coins} монет`
          : "Баланс загружается"
      }
    >
      <Icon name={golden ? "lq-coin" : "coins"} size={golden ? 22 : 18} />
      {wallet.data?.coins.toLocaleString("ru-RU") ?? "…"}
    </Link>
  );
}
