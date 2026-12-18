import { act, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useQuery } from "@tanstack/react-query";
import { heroQuery, takeReaction } from "@/entities/hero";
import { todayQuery } from "@/entities/task";
import { useToggleTaskDone } from "@/features/toggle-task-done";
import { tasksService } from "@/shared/api";
import type { Task, Today, User } from "@/shared/api";
import {
  createAccount,
  readStore,
  saveStore,
} from "@/shared/api/__mocks__/store";
import { localDate } from "@/shared/lib/calendar";
import { renderHookWithProviders } from "./utils";

const user: User = {
  id: "account",
  email: "demo@example.test",
  name: "Демо",
  role: "USER_FREE",
  heroId: "NOIR",
  onboardingCompleted: true,
};

const date = localDate();

beforeEach(() => {
  const account = createAccount(user, "unused", "");
  account.tasks.push({
    id: "study",
    kind: "quest",
    title: "Прочитать книгу",
    difficulty: "medium",
    sphereId: "study",
    date,
  });
  // Прошлые занятия: до level-up (100 XP) остаётся мало.
  account.ledger.prior = { xp: 90, coins: 100, date };
  saveStore({ accounts: [account], session: user.id });
});

function setup() {
  return renderHookWithProviders(() => {
    const hook = useToggleTaskDone(date);
    const today = useQuery(todayQuery(date));
    return { hook, task: today.data?.items[0] };
  });
}

describe("useToggleTaskDone", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("применяет серверный прогресс и открывает level-up модалку", async () => {
    const { result, client } = setup();
    await waitFor(() => expect(result.current.task).toBeDefined());

    act(() => result.current.hook.toggle(result.current.task as Task));

    await waitFor(() => expect(result.current.hook.showModal).toBe("level"));
    const hero = client.getQueryData(heroQuery.queryKey);
    expect(hero?.level).toBe(2);
    expect(takeReaction(client)).toBe("LevelUp");
    expect(hero?.xp).toBeLessThan(100);
  });

  it("откатывает оптимистичное изменение при ошибке сервера", async () => {
    vi.spyOn(tasksService, "done").mockRejectedValueOnce(new Error("offline"));

    const { result, client } = setup();
    await waitFor(() => expect(result.current.task).toBeDefined());

    act(() => result.current.hook.toggle(result.current.task as Task));

    await waitFor(() => {
      const today = client.getQueryData(todayQuery(date).queryKey) as
        Today | undefined;
      expect(today?.items[0]?.done).toBe(false);
      expect(today?.doneCount).toBe(0);
    });
    const ledger = readStore().accounts[0]?.ledger;
    expect(ledger?.prior).toBeDefined();
    expect(ledger?.["task:study"]).toBeUndefined();
  });
});
