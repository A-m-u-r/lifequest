import { expect, it } from "vitest";
import { challengeStanding } from "./index";
const player = (name: string, score: number, accepted = true) => ({
  id: name,
  name,
  score,
  accepted,
});
const group = {
  mode: "race" as const,
  days: 7,
  finished: true,
  total: 4,
  target: 4,
  members: [player("Аня", 2), player("Петя", 2), player("Вася", 3, false)],
};
it("делит первое место только между участниками", () => {
  expect(challengeStanding(group).label).toBe("Ничья · Аня, Петя");
  expect(
    challengeStanding({
      ...group,
      members: [player("Аня", 1), player("Петя", 2)],
    }).label,
  ).toBe("Победа · Петя");
  expect(
    challengeStanding({
      ...group,
      members: [player("Аня", 0), player("Петя", 0)],
    }).label,
  ).toBe("Нет отметок");
});
it("учитывает общую сумму для кооперативной цели", () => {
  expect(challengeStanding({ ...group, mode: "coop" }).label).toBe(
    "Общая цель достигнута",
  );
  expect(challengeStanding({ ...group, mode: "coop", total: 3 }).label).toBe(
    "Цель не достигнута",
  );
});
