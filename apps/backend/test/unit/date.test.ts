import { describe, expect, it } from "vitest";
import { localDate, shiftDate, startOfWeek, weekday } from "@utils/date";

describe("date utils", () => {
  it("localDate возвращает ISO-дату без времени", () => {
    expect(localDate(new Date("2026-12-13T15:04:05"))).toBe("2026-12-13");
  });

  it("shiftDate сдвигает дату на N дней", () => {
    expect(shiftDate("2026-12-13", -1)).toBe("2026-12-12");
    expect(shiftDate("2026-12-31", 1)).toBe("2027-01-01");
    expect(shiftDate("2026-03-01", -1)).toBe("2026-02-28");
  });

  it("weekday возвращает день недели (вс=0, пн=1)", () => {
    expect(weekday("2026-12-13")).toBe(0); // воскресенье
    expect(weekday("2026-12-14")).toBe(1); // понедельник
  });

  it("startOfWeek даёт понедельник недели, содержащей дату", () => {
    expect(startOfWeek("2026-12-13")).toBe("2026-12-07"); // вс -> пн предыдущей недели
    expect(startOfWeek("2026-12-14")).toBe("2026-12-14"); // пн -> сам пн
  });
});
