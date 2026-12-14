import { beforeEach, describe, expect, it } from "vitest";
import { db } from "@repo/database";
import { eq } from "drizzle-orm";
import { SettingsService } from "@modules/settings/settings.service";
import { OnboardingService } from "@modules/hero/onboarding.service";
import { AuthService } from "@modules/auth/auth.service";
import { LegalService } from "@modules/legal/legal.service";
import { SubscriptionService } from "@modules/subscription/subscription.service";
import { CatalogService } from "@modules/catalog/catalog.service";
import { createUser, testHooks } from "../helpers";
import { users, userSettings } from "@repo/database";

testHooks();

describe("settings / onboarding / catalog / legal / subscription", () => {
  let userId: string;

  beforeEach(async () => {
    const user = await createUser();
    userId = user.id;
  });

  it("notifications: get + save", async () => {
    const service = new SettingsService(
      new (await import("@modules/hero/hero.service")).HeroService(),
      new (await import("@modules/task/task.service")).TaskService(
        new (await import("@modules/hero/hero.service")).HeroService(),
      ),
    );
    const current = await service.notifications(userId);
    expect(current.morning).toBe(false);
    expect(current.morningTime).toBe("08:00");

    await service.saveNotifications(userId, {
      morning: true,
      morningTime: "07:30",
      evening: true,
      eveningTime: "22:00",
    });
    const updated = await service.notifications(userId);
    expect(updated).toEqual({
      morning: true,
      morningTime: "07:30",
      evening: true,
      eveningTime: "22:00",
    });
  });

  it("export собирает все данные пользователя", async () => {
    const service = new SettingsService(
      new (await import("@modules/hero/hero.service")).HeroService(),
      new (await import("@modules/task/task.service")).TaskService(
        new (await import("@modules/hero/hero.service")).HeroService(),
      ),
    );
    const data = await service.export(userId);
    expect(data.user.id).toBe(userId);
    expect(data.user.email).toContain("@lifequest.test");
    expect(data.tasks).toEqual([]);
    expect(data.wallet.coins).toBe(0);
    expect(data.notifications).toBeDefined();
    expect(data.hero.level).toBe(1);
  });

  it("deleteAccount удаляет пользователя каскадно", async () => {
    const service = new SettingsService(
      new (await import("@modules/hero/hero.service")).HeroService(),
      new (await import("@modules/task/task.service")).TaskService(
        new (await import("@modules/hero/hero.service")).HeroService(),
      ),
    );
    await service.deleteAccount(userId);
    const [row] = await db
      .select()
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);
    expect(row).toBeUndefined();
    const [settings] = await db
      .select()
      .from(userSettings)
      .where(eq(userSettings.userId, userId))
      .limit(1);
    expect(settings).toBeUndefined();
  });

  it("onboarding completes user and creates tasks from selected templates", async () => {
    // Нужны записанные в БД шаблоны — используем реальные из seed.
    const templateRows = await db.execute<{ id: string; sphere_id: string }>(
      "select id, sphere_id from templates where sphere_id in ('health', 'study') limit 2",
    );
    const templateIds = (
      templateRows as unknown as { rows: { id: string }[] }
    ).rows.map((row) => row.id);
    expect(templateIds.length).toBeGreaterThanOrEqual(1);

    const service = new OnboardingService(new AuthService(db));
    const result = await service.complete(userId, {
      heroId: "OWL",
      spheres: ["health", "study"],
      templateIds,
    });
    expect(result.onboardingCompleted).toBe(true);
    expect(result.heroId).toBe("OWL");

    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);
    expect(user?.heroId).toBe("OWL");
    expect(user?.onboardingCompleted).toBe(true);

    // Дела создаются только из отмеченных чекбоксов шаблонов.
    const taskRows = await db.execute<{ count: string }>(
      `select count(*)::text as count from tasks where user_id = '${userId}'`,
    );
    const count = Number(
      (taskRows as unknown as { rows: { count: string }[] }).rows[0]?.count ??
        0,
    );
    expect(count).toBe(templateIds.length);

    // Повторный вызов идемпотентен.
    const again = await service.complete(userId, {
      heroId: "ZEFIR",
      spheres: ["work"],
      templateIds: [],
    });
    expect(again.heroId).toBe("OWL");
  });

  it("catalog отдаёт героев, сферы и шаблоны", async () => {
    const catalog = new CatalogService();
    const heroes = await catalog.heroOptions();
    expect(heroes.map((hero) => hero.id)).toEqual(
      expect.arrayContaining(["NOIR", "ZEFIR", "OWL"]),
    );
    const spheres = await catalog.sphereList();
    expect(spheres.length).toBeGreaterThanOrEqual(5);
    const templates = await catalog.templateList();
    expect(templates.length).toBeGreaterThanOrEqual(1);
  });

  it("legal отдаёт terms и privacy", async () => {
    const legal = new LegalService();
    const terms = await legal.document("terms");
    expect(terms.title).toBeTruthy();
    expect(terms.paragraphs.length).toBeGreaterThan(0);
    const privacy = await legal.document("privacy");
    expect(privacy.title).toBeTruthy();
  });

  it("subscription отдаёт тарифы", async () => {
    const plans = await new SubscriptionService().listPlans();
    expect(plans.length).toBeGreaterThanOrEqual(2);
    expect(plans.map((plan) => plan.id)).toEqual(
      expect.arrayContaining(["monthly", "annual"]),
    );
  });
});
