import { db, users, ledgerEntries, rewardExchanges } from "@repo/database";
import { eq, sql } from "drizzle-orm";
import { ConflictError, NotFoundError } from "@error";

export type Connection = Pick<
  typeof db,
  "select" | "insert" | "update" | "delete"
>;

// Все изменения журнала и обмены берут одну и ту же блокировку до чтения баланса.
export function withAccount<T>(
  userId: string,
  action: (tx: Connection) => Promise<T>,
) {
  return db.transaction(async (tx) => {
    const [user] = await tx
      .select({ id: users.id })
      .from(users)
      .where(eq(users.id, userId))
      .for("update");
    if (!user) throw new NotFoundError("Пользователь не найден");
    return action(tx);
  });
}
export async function balance(userId: string, conn: Connection = db) {
  const [row] = await conn
    .select({
      coins: sql<number>`
 (select coalesce(sum(coins),0) from ${ledgerEntries} where user_id=${userId}) -
 (select coalesce(sum(cost),0) from ${rewardExchanges} where user_id=${userId})`.mapWith(
        Number,
      ),
    })
    .from(users)
    .where(eq(users.id, userId));
  return { coins: row?.coins ?? 0 };
}
export async function checkBalance(userId: string, tx: Connection) {
  if ((await balance(userId, tx)).coins < 0)
    throw new ConflictError(
      "Монеты уже потрачены. Накопи недостающую сумму перед отменой.",
    );
}
