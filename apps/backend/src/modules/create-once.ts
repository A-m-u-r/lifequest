import { createHash } from "node:crypto";
import { creationRequests } from "@repo/database";
import { and, eq } from "drizzle-orm";
import { ConflictError } from "@error";
import { withAccount, type Connection } from "./account-transaction";

// Ключ и результат попадают в БД в одной транзакции с самой записью.
export function createOnce(
  userId: string,
  requestId: string | undefined,
  kind: string,
  payload: unknown,
  insert: (tx: Connection) => Promise<string>,
) {
  return withAccount(userId, async (tx) => {
    if (!requestId) return insert(tx);
    const fingerprint = createHash("sha256")
      .update(JSON.stringify([kind, payload]))
      .digest("hex");
    const [saved] = await tx
      .select()
      .from(creationRequests)
      .where(
        and(
          eq(creationRequests.userId, userId),
          eq(creationRequests.requestId, requestId),
        ),
      );
    if (saved) {
      if (saved.fingerprint !== fingerprint)
        throw new ConflictError("Ключ уже использован с другими данными");
      return saved.resultId;
    }
    const resultId = await insert(tx);
    await tx
      .insert(creationRequests)
      .values({ userId, requestId, fingerprint, resultId });
    return resultId;
  });
}
