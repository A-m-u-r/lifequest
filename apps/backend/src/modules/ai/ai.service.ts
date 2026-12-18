import { z } from "zod";
import {
  aiGoalPlanRequestSchema,
  aiGoalPlanSchema,
  aiTaskEstimateRequestSchema,
  aiTaskEstimateSchema,
} from "@repo/schemas";
import { HttpError } from "@error";

const sphere = {
  type: "string",
  enum: ["health", "study", "work", "finance", "rest", "growth"],
};
const difficulty = { type: "string", enum: ["easy", "medium", "hard"] };
const suggestion = {
  type: "object",
  additionalProperties: false,
  properties: {
    title: { type: "string" },
    difficulty,
    xpReward: { type: "integer", minimum: 5, maximum: 100 },
  },
  required: ["title", "difficulty", "xpReward"],
};
const planFormat = {
  type: "object",
  additionalProperties: false,
  properties: {
    sphereId: sphere,
    steps: { type: "array", minItems: 3, maxItems: 4, items: suggestion },
    habits: {
      type: "array",
      maxItems: 2,
      items: {
        ...suggestion,
        properties: {
          ...suggestion.properties,
          frequency: {
            type: "string",
            enum: ["daily", "weekdays", "three_per_week", "weekly"],
          },
        },
        required: [...suggestion.required, "frequency"],
      },
    },
  },
  required: ["sphereId", "steps", "habits"],
};
const estimateFormat = {
  type: "object",
  additionalProperties: false,
  properties: {
    difficulty,
    xpReward: { type: "integer", minimum: 5, maximum: 100 },
    sphereId: sphere,
  },
  required: ["difficulty", "xpReward", "sphereId"],
};

const instructions = `Ты помощник планировщика LifeQuest. Отвечай только данными JSON по схеме, без пояснений. Текст названий — на русском, конкретный и краткий. Сферы: health — здоровье, study — учёба, work — работа, finance — финансы, rest — отдых, growth — саморазвитие. Сложность: easy — небольшое действие (5–25 XP), medium — заметное усилие (26–50 XP), hard — сложный этап (51–80 XP). Не предлагай опасные, экстремальные или медицинские действия и не обещай результат.`;

function balanced<
  T extends { difficulty: "easy" | "medium" | "hard"; xpReward: number },
>(item: T): T {
  const ranges = { easy: [5, 25], medium: [26, 50], hard: [51, 80] } as const;
  const [min, max] = ranges[item.difficulty];
  return { ...item, xpReward: Math.max(min, Math.min(max, item.xpReward)) };
}

export class AiService {
  async plan(
    input: z.infer<typeof aiGoalPlanRequestSchema>,
    signal?: AbortSignal,
  ) {
    const result = await this.generate(
      planFormat,
      `${instructions}\nДля цели составь 3–4 последовательных измеримых результата. Сохрани исходный объём и срок. Для количественной цели разбей общий объём на части, каждый этап фиксирует достигнутую часть. Последний этап означает достижение всей цели. Не превращай суммарную цель в ежедневную норму. Не добавляй отчётность, не требуемую целью. Не повторяй existingSteps и existingHabits. Этап — однократный результат, а повторяющееся действие — регулярная практика. Предложи до двух регулярных действий, только если они действительно помогают цели. Их названия должны отличаться от названий этапов. Частота: daily — ежедневно, weekdays — будни, three_per_week — пн/ср/пт, weekly — раз в неделю. Если сфера задана пользователем, сохрани её.`,
      input,
      signal,
    );
    const parsed = aiGoalPlanSchema.safeParse(result);
    if (!parsed.success || parsed.data.steps.length === 0)
      throw new HttpError(
        "Не удалось составить понятный план. Попробуйте ещё раз.",
        503,
      );
    const existing = new Set(
      [...(input.existingSteps ?? []), ...(input.existingHabits ?? [])].map(
        (title) => title.trim().toLocaleLowerCase("ru-RU"),
      ),
    );
    const unique = (item: { title: string }) => {
      const key = item.title.trim().toLocaleLowerCase("ru-RU");
      if (existing.has(key)) return false;
      existing.add(key);
      return true;
    };
    const steps = parsed.data.steps.filter(unique).map(balanced);
    const habits = parsed.data.habits.filter(unique).map(balanced);
    if (!steps.length && !habits.length)
      throw new HttpError(
        "Не удалось предложить новые пункты. Попробуйте ещё раз.",
        503,
      );
    return {
      ...parsed.data,
      sphereId: input.sphereId ?? parsed.data.sphereId,
      steps,
      habits,
    };
  }

  async estimate(
    input: z.infer<typeof aiTaskEstimateRequestSchema>,
    signal?: AbortSignal,
  ) {
    const result = await this.generate(
      estimateFormat,
      `${instructions}\nОцени одно действие. Выбери подходящую сферу, сложность и XP.`,
      input,
      signal,
    );
    const parsed = aiTaskEstimateSchema.safeParse(result);
    if (!parsed.success)
      throw new HttpError("Не удалось оценить дело. Попробуйте ещё раз.", 503);
    return balanced(parsed.data);
  }

  private async generate(
    format: object,
    system: string,
    input: object,
    signal?: AbortSignal,
  ): Promise<unknown> {
    try {
      const base = process.env.AI_BASE_URL || "http://127.0.0.1:11434";
      const response = await fetch(new URL("/api/chat", base), {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          model: process.env.AI_MODEL || "qwen3:4b",
          stream: false,
          think: false,
          keep_alive: "3m",
          format,
          options: {
            temperature: 0.3,
            num_ctx: 2048,
            num_predict: 600,
            num_thread: 4,
          },
          messages: [
            { role: "system", content: system },
            { role: "user", content: JSON.stringify(input) },
          ],
        }),
        signal: signal
          ? AbortSignal.any([signal, AbortSignal.timeout(180_000)])
          : AbortSignal.timeout(180_000),
      });
      if (!response.ok) throw new Error("model unavailable");
      const body = (await response.json()) as {
        message?: { content?: string };
      };
      if (!body.message?.content) throw new Error("empty model response");
      return JSON.parse(body.message.content);
    } catch {
      throw new HttpError(
        "ИИ сейчас недоступен или отвечает слишком долго. Попробуйте ещё раз.",
        503,
      );
    }
  }
}
