import { afterEach, expect, it, vi } from "vitest";
import { AiService } from "@modules/ai/ai.service";

afterEach(() => vi.unstubAllGlobals());

it("проверяет ответ модели, ограничивает награды и убирает повторы", async () => {
  const fetchMock = vi.fn().mockResolvedValue(
    new Response(
      JSON.stringify({
        message: {
          content: JSON.stringify({
            sphereId: "health",
            steps: [
              { title: "Пройти курс", difficulty: "easy", xpReward: 90 },
              { title: "Сдать тест", difficulty: "medium", xpReward: 40 },
            ],
            habits: [
              {
                title: "Пройти курс",
                difficulty: "easy",
                xpReward: 20,
                frequency: "daily",
              },
            ],
          }),
        },
      }),
      { status: 200 },
    ),
  );
  vi.stubGlobal("fetch", fetchMock);
  const plan = await new AiService().plan({
    title: "Выучить Python",
    sphereId: "study",
  });
  expect(plan.sphereId).toBe("study");
  expect(plan.steps[0]?.xpReward).toBe(25);
  expect(plan.habits).toEqual([]);
  const request = JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body));
  expect(request.stream).toBe(false);
  expect(request.format.properties.steps.type).toBe("array");
});

it("не подменяет ошибку модели выдуманным планом", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue(new Response("{}", { status: 503 })),
  );
  await expect(
    new AiService().plan({ title: "Выучить Python" }),
  ).rejects.toThrow("ИИ сейчас недоступен");
});
