import { eq } from "drizzle-orm";
import { withAccount } from "../account-transaction";
import { tasks, templates, userSpheres, users } from "@repo/database";
import { BadRequestError, NotFoundError } from "@error";
import { localDate } from "@utils/date";
import type { Onboarding } from "@repo/schemas";
import type { AuthService } from "../auth/auth.service";

/** Онбординг: герой, сферы и создание дел из выбранных шаблонов. */
export class OnboardingService {
  constructor(private authService: AuthService) {}

  async complete(userId: string, payload: Onboarding) {
    return withAccount(userId, async (db) => {
      const [user] = await db
        .select()
        .from(users)
        .where(eq(users.id, userId))
        .limit(1);
      if (!user) throw new NotFoundError("Пользователь не найден");
      if (user.onboardingCompleted) return this.authService.toResponse(user);

      const templateRows = await db.select().from(templates);
      const selected = templateRows.filter(
        (template) =>
          payload.templateIds.includes(template.id) &&
          payload.spheres.includes(template.sphereId),
      );

      if (selected.length !== new Set(payload.templateIds).size)
        throw new BadRequestError("Обнови выбор стартовых дел");
      await db
        .update(users)
        .set({ heroId: payload.heroId, onboardingCompleted: true })
        .where(eq(users.id, userId));

      await db.delete(userSpheres).where(eq(userSpheres.userId, userId));
      if (payload.spheres.length)
        await db.insert(userSpheres).values(
          [...new Set(payload.spheres)].map((sphereId) => ({
            userId,
            sphereId,
          })),
        );

      if (selected.length)
        await db.insert(tasks).values(
          selected.map((template) => ({
            userId,
            title: template.title,
            kind: "quest" as const,
            difficulty: template.difficulty,
            sphereId: template.sphereId,
            templateId: template.id,
            date: localDate(),
          })),
        );

      const [updated] = await db
        .select()
        .from(users)
        .where(eq(users.id, userId))
        .limit(1);
      if (!updated) throw new BadRequestError("Не удалось сохранить онбординг");
      return this.authService.toResponse(updated);
    });
  }
}
