import { and, eq, gte, lt } from "drizzle-orm";
import { db, ledgerEntries, streakStates, userSettings } from "@repo/database";
import { BadRequestError, ConflictError } from "@error";
import { localDate, shiftDate, startOfWeek } from "@utils/date";
import { withAccount, type Connection } from "../account-transaction";
import type { StreakResponse } from "@repo/schemas";

type DayState = "done" | "freeze" | "rest" | "empty";

const FREEZE_LIMIT_PER_WEEK = 2;

/** Календарь ритма: стрик, заморозки, отпуск и мягкое возвращение. */
export class StreakService {
  async get(userId: string, conn: Connection = db): Promise<StreakResponse> {
    const date = localDate();
    const entries = await conn
      .select({ date: ledgerEntries.date })
      .from(ledgerEntries)
      .where(eq(ledgerEntries.userId, userId));
    const completed = new Set(entries.map((entry) => entry.date));

    const [settings] = await conn
      .select()
      .from(userSettings)
      .where(eq(userSettings.userId, userId))
      .limit(1);
    const states = await conn
      .select()
      .from(streakStates)
      .where(eq(streakStates.userId, userId));

    const frozen = new Set(
      states.filter((row) => row.kind === "frozen").map((row) => row.date),
    );
    const vacations = states.filter((row) => row.kind === "vacation");
    const vacationUntil = vacations
      .filter(
        (row) =>
          row.date &&
          row.date <= date &&
          row.vacationUntil &&
          row.vacationUntil >= date,
      )
      .map((row) => row.vacationUntil!)
      .sort()
      .at(-1);

    const dayState = (day: string): DayState => {
      if (completed.has(day)) return "done";
      if (frozen.has(day)) return "freeze";
      if (
        vacations.some(
          (row) =>
            row.date &&
            row.vacationUntil &&
            day >= row.date &&
            day <= row.vacationUntil,
        )
      )
        return "rest";
      return "empty";
    };

    let length = 0;
    let cursor = dayState(date) === "empty" ? shiftDate(date, -1) : date;
    while (dayState(cursor) !== "empty") {
      if (dayState(cursor) === "done") length++;
      cursor = shiftDate(cursor, -1);
    }

    const weekStart = startOfWeek(date);
    const yesterday = shiftDate(date, -1);
    // Пропуск можно защитить, если до него была серия, включая дни отдыха.
    let previous = shiftDate(yesterday, -1);
    while (dayState(previous) === "rest" || dayState(previous) === "freeze") {
      previous = shiftDate(previous, -1);
    }

    const remaining = (on: string) => {
      const start = startOfWeek(on);
      const end = shiftDate(start, 7);
      return Math.max(
        0,
        FREEZE_LIMIT_PER_WEEK -
          [...frozen].filter((day) => day !== null && day >= start && day < end)
            .length,
      );
    };
    return {
      days: Array.from({ length: 7 }, (_, offset) => {
        const day = shiftDate(weekStart, offset) as string;
        return { date: day, state: dayState(day) };
      }),
      length,
      freezesLeft: remaining(date),
      canFreeze:
        dayState(yesterday) === "empty" &&
        remaining(yesterday) > 0 &&
        dayState(previous) === "done",
      yesterday: {
        date: yesterday,
        state: dayState(yesterday),
        freezesLeft: remaining(yesterday),
      },
      vacationUntil,
      softReturn:
        dayState(yesterday) === "empty" &&
        entries.some((entry) => entry.date < yesterday) &&
        settings?.returnSeenDate !== date,
      reducedLoad: settings?.reducedLoad,
    };
  }

  async freeze(userId: string): Promise<StreakResponse> {
    return withAccount(userId, async (tx) => {
      const current = await this.get(userId, tx);
      const { yesterday } = current;
      if (yesterday.state !== "empty") return current;
      if (!yesterday.freezesLeft)
        throw new ConflictError("Заморозки закончились.");
      if (!current.canFreeze) return current;
      await tx
        .insert(streakStates)
        .values({ userId, kind: "frozen", date: yesterday.date });
      return this.get(userId, tx);
    });
  }

  async vacation(userId: string, days: number): Promise<StreakResponse> {
    if (!Number.isInteger(days) || days < 1 || days > 14)
      throw new BadRequestError("Выберите от 1 до 14 дней.");
    const date = localDate();
    await this.endVacation(userId);
    await db.insert(streakStates).values({
      userId,
      kind: "vacation",
      date,
      vacationUntil: shiftDate(date, days - 1),
    });
    return this.get(userId);
  }

  async endVacation(userId: string): Promise<StreakResponse> {
    const date = localDate();
    await db.transaction(async (tx) => {
      await tx
        .delete(streakStates)
        .where(
          and(
            eq(streakStates.userId, userId),
            eq(streakStates.kind, "vacation"),
            eq(streakStates.date, date),
            gte(streakStates.vacationUntil, date),
          ),
        );
      await tx
        .update(streakStates)
        .set({ vacationUntil: shiftDate(date, -1) })
        .where(
          and(
            eq(streakStates.userId, userId),
            eq(streakStates.kind, "vacation"),
            lt(streakStates.date, date),
            gte(streakStates.vacationUntil, date),
          ),
        );
    });
    return this.get(userId);
  }

  async setReducedLoad(userId: string, reduced: boolean) {
    const [settings] = await db
      .select()
      .from(userSettings)
      .where(eq(userSettings.userId, userId))
      .limit(1);
    if (!settings) throw new ConflictError("Настройки не найдены");
    await db
      .update(userSettings)
      .set({ reducedLoad: reduced })
      .where(eq(userSettings.id, settings.id));
  }

  async acknowledgeReturn(userId: string) {
    const [settings] = await db
      .select()
      .from(userSettings)
      .where(eq(userSettings.userId, userId))
      .limit(1);
    if (!settings) throw new ConflictError("Настройки не найдены");
    await db
      .update(userSettings)
      .set({ returnSeenDate: localDate() })
      .where(eq(userSettings.id, settings.id));
  }
}
