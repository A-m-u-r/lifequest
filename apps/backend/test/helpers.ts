import { beforeEach, afterEach } from "vitest";
import { randomUUID } from "node:crypto";
import { db, users, userSettings } from "@repo/database";

/** Удаляет тестовых пользователей; каскадно чистит все их таблицы. */
async function cleanupTestUsers() {
  await db.execute(
    "delete from users where email like 'test-%@lifequest.test'",
  );
}

/** Уникальный email тестового пользователя. */
export const testEmail = () => `test-${randomUUID()}@lifequest.test`;

/** Создаёт пользователя с настройками (герой — NOIR по умолчанию). */
export async function createUser(options?: {
  email?: string;
  passwordHash?: string;
  onboardingCompleted?: boolean;
  heroId?: "NOIR" | "ZEFIR" | "OWL" | null;
}): Promise<{ id: string; email: string }> {
  const email = options?.email ?? testEmail();
  const [row] = await db
    .insert(users)
    .values({
      email,
      name: "Тест",
      passwordHash: options?.passwordHash ?? "not-a-real-hash",
      heroId: options?.heroId ?? null,
      onboardingCompleted: options?.onboardingCompleted ?? false,
    })
    .returning({ id: users.id });
  if (!row) throw new Error("Не удалось создать пользователя");
  await db.insert(userSettings).values({ userId: row.id });
  return { id: row.id, email };
}

export const testHooks = () => {
  beforeEach(async () => {
    await cleanupTestUsers();
  });
  afterEach(async () => {
    await cleanupTestUsers();
  });
};
