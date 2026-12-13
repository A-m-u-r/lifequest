import { AxiosError } from "axios";
import type { InternalAxiosRequestConfig } from "axios";
import { localDate, shiftDate } from "@/shared/lib/calendar";
import type {
  Completion,
  GoalInput,
  Notifications,
  Onboarding,
  Registration,
  RewardInput,
  StepInput,
  TaskInput,
} from "../contracts";
import { authRequest } from "./auth";
import { heroes, plans, spheres, templates, taskXp } from "./fixtures";
import {
  hero,
  presentTask,
  rewards,
  streak,
  taskKey,
  todayTasks,
  wallet,
} from "./progress";
import { DemoError, readStore, requireItem, saveStore } from "./store";
import type { Account, Store } from "./store";

function dispatchTasks(
  account: Account,
  config: InternalAxiosRequestConfig,
  path: string[],
  payload: TaskInput & { done: boolean },
) {
  const date: string = config.params?.date ?? payload?.date ?? localDate();
  const [, id, action] = path;
  if (id === "today") {
    const items = todayTasks(account, date);
    return {
      items,
      doneCount: items.filter((item) => item.done).length,
      total: items.length,
      goalOfTheWeek: rewards(account).find((reward) => reward.pinned),
      dailyTarget: account.reducedLoad ? 1 : undefined,
    };
  }
  if (!id) {
    if (config.method === "get")
      return account.tasks
        .filter(
          (task) => !config.params?.kind || task.kind === config.params.kind,
        )
        .map((task) => presentTask(account, task, date));
    const task = { ...payload, id: crypto.randomUUID() };
    account.tasks.push(task);
    return presentTask(account, task, date);
  }
  const task = requireItem(account.tasks.find((task) => task.id === id));
  if (config.method === "get") return presentTask(account, task, date);
  if (config.method === "delete") {
    account.tasks = account.tasks.filter((task) => task.id !== id);
    for (const key of Object.keys(account.ledger)) {
      if (key === `task:${id}` || key.startsWith(`task:${id}:`))
        delete account.ledger[key];
    }
    return null;
  }
  if (action !== "done") {
    Object.assign(task, payload);
    return presentTask(account, task, date);
  }
  const previous = hero(account);
  const key = taskKey(task, date);
  const newlyDone = payload.done && !account.ledger[key];
  const xp = taskXp[task.difficulty];
  const coins = xp / 2;
  if (newlyDone)
    account.ledger[key] = { xp, coins, date, sphereId: task.sphereId };
  if (!payload.done) delete account.ledger[key];

  const current = hero(account, newlyDone ? "happy" : undefined);
  const leveled = newlyDone && current.level > previous.level;
  const items = todayTasks(account, date);
  const dayComplete =
    newlyDone &&
    items.length >= 3 &&
    items.every((item) => item.done) &&
    !account.celebrated.includes(date);
  if (dayComplete) account.celebrated.push(date);
  const balance = wallet(account);
  const pinned = rewards(account).find((reward) => reward.pinned);
  return {
    task: presentTask(account, task, date),
    wallet: balance,
    hero: leveled ? hero(account, "level_up") : current,
    levelUp: leveled ? { level: current.level, xp, coins } : undefined,
    dayComplete,
    coinsToReward: pinned
      ? Math.max(0, pinned.cost - balance.coins)
      : undefined,
  } satisfies Completion;
}

function dispatchGoals(
  account: Account,
  method: string | undefined,
  path: string[],
  payload: GoalInput & StepInput & { done: boolean },
) {
  const [resource, id] = path;
  if (resource === "steps") {
    const goal = requireItem(
      account.goals.find((goal) => goal.steps.some((step) => step.id === id)),
    );
    const step = requireItem(goal.steps.find((step) => step.id === id));
    step.done = payload.done;
    const date = localDate();
    const key = `step:${id}`;
    if (payload.done)
      account.ledger[key] ??= {
        xp: step.xpReward,
        coins: Math.floor(step.xpReward / 2),
        date,
        sphereId: goal.sphereId,
      };
    else delete account.ledger[key];
    goal.progress = Math.round(
      (goal.steps.filter((item) => item.done).length / goal.steps.length) * 100,
    );
    const goalKey = `goal:${goal.id}`;
    if (goal.progress === 100)
      account.ledger[goalKey] ??= {
        xp: 50,
        coins: 25,
        date,
        sphereId: goal.sphereId,
      };
    else delete account.ledger[goalKey];
    return goal;
  }
  if (!id) {
    if (method === "get") return account.goals;
    const goal = {
      ...payload,
      id: crypto.randomUUID(),
      steps: [],
      progress: 0,
    };
    account.goals.push(goal);
    return goal;
  }
  const goal = requireItem(account.goals.find((goal) => goal.id === id));
  if (method === "get") return goal;
  goal.steps.push({ ...payload, id: crypto.randomUUID(), done: false });
  goal.progress = Math.round(
    (goal.steps.filter((step) => step.done).length / goal.steps.length) * 100,
  );
  delete account.ledger[`goal:${id}`];
  return goal;
}

function dispatchRewards(
  account: Account,
  method: string | undefined,
  id: string | undefined,
  payload: RewardInput & { exchangeId: string },
) {
  if (id === "exchanges") return account.exchanges;
  if (!id) {
    if (method === "get") return rewards(account);
    if (payload.pinned)
      account.rewards.forEach((reward) => {
        reward.pinned = false;
      });
    account.rewards.push({ ...payload, id: crypto.randomUUID() });
    return null;
  }
  const prior = account.exchanges.find(
    (exchange) => exchange.id === payload.exchangeId,
  );
  if (prior) return { coupon: prior, wallet: wallet(account) };
  const reward = requireItem(
    rewards(account).find((record) => record.id === id),
  );
  if (!reward.affordable)
    throw new DemoError(409, "Недостаточно монет для обмена.");
  const coupon = {
    id: payload.exchangeId,
    title: reward.title,
    cost: reward.cost,
    date: localDate(),
  };
  account.exchanges.unshift(coupon);
  return { coupon, wallet: wallet(account) };
}

async function dispatch(store: Store, config: InternalAxiosRequestConfig) {
  const url = config.url ?? "";
  const payload =
    typeof config.data === "string" ? JSON.parse(config.data) : config.data;
  const path = url.split("/").filter(Boolean).map(decodeURIComponent);
  const [resource, action] = path;

  if (resource === "auth")
    return authRequest(store, url, payload as Registration & { code: string });
  switch (url) {
    case "/catalog/heroes":
      return heroes;
    case "/catalog/spheres":
      return spheres;
    case "/catalog/templates":
      return templates;
    case "/subscription/plans":
      return plans;
    case "/legal/terms":
      return {
        title: "Условия использования",
        paragraphs: [
          "Демоверсия LifeQuest предназначена для знакомства с планировщиком. Используйте тестовые данные.",
        ],
      };
    case "/legal/privacy":
      return {
        title: "Конфиденциальность",
        paragraphs: [
          "В деморежиме данные хранятся в этом браузере. Экспорт и удаление доступны в настройках аккаунта.",
        ],
      };
  }

  const account = store.accounts.find(({ user }) => user.id === store.session);
  if (!account) throw new DemoError(401, "Войдите в аккаунт.");
  const date = localDate();

  switch (resource) {
    case "onboarding": {
      const input = payload as Onboarding;
      if (account.user.onboardingCompleted) return account.user;
      account.user.heroId = requireItem(
        heroes.find(({ id }) => id === input.heroId),
      ).id;
      account.spheres = input.spheres;
      for (const template of templates.filter(
        ({ id, sphereId }) =>
          input.templateIds.includes(id) && input.spheres.includes(sphereId),
      )) {
        account.tasks.push({
          id: crypto.randomUUID(),
          kind: "quest",
          title: template.title,
          sphereId: template.sphereId,
          difficulty: template.difficulty,
          date,
          templateId: template.id,
        });
      }
      account.user.onboardingCompleted = true;
      return account.user;
    }
    case "hero":
      if (action === "select")
        account.user.heroId = requireItem(
          heroes.find(({ id }) => id === payload.heroId),
        ).id;
      return hero(account);
    case "wallet":
      return wallet(account);
    case "tasks":
      return dispatchTasks(account, config, path, payload);
    case "goals":
    case "steps":
      return dispatchGoals(account, config.method, path, payload);
    case "rewards":
      return dispatchRewards(account, config.method, action, payload);
    case "settings":
      if (config.method === "patch")
        account.notifications = payload as Notifications;
      return account.notifications;
    case "streak": {
      if (action === "freeze") {
        const yesterday = shiftDate(date, -1);
        if (!account.frozen.includes(yesterday)) {
          if (streak(account, date).freezesLeft === 0)
            throw new DemoError(409, "Заморозки закончились.");
          account.frozen.push(yesterday);
        }
      }
      if (action === "vacation") {
        if (
          !Number.isInteger(payload.days) ||
          payload.days < 1 ||
          payload.days > 14
        )
          throw new DemoError(400, "Выберите от 1 до 14 дней.");
        account.vacationFrom = date;
        account.vacationUntil = shiftDate(date, payload.days - 1);
      }
      if (action === "reduce-load") account.reducedLoad = true;
      if (action === "return") account.returnSeen = date;
      return streak(account, date);
    }
    case "users":
      if (url === "/users/me" && config.method === "patch") {
        const name =
          typeof payload?.name === "string" ? payload.name.trim() : "";
        if (name.length < 2 || name.length > 60)
          throw new DemoError(400, "Введите от 2 до 60 символов.");
        account.user.name = name;
        return {};
      }
      if (config.method === "delete") {
        store.accounts = store.accounts.filter((item) => item !== account);
        delete store.session;
        return null;
      }
      return {
        user: account.user,
        tasks: account.tasks,
        goals: account.goals,
        rewards: account.rewards,
        exchanges: account.exchanges,
        wallet: wallet(account),
        hero: hero(account),
        notifications: account.notifications,
      };
    default:
      throw new DemoError(404, "Маршрут не найден.");
  }
}

let pending: Promise<unknown> = Promise.resolve();

/** Адаптер Axios для локальной демонстрации REST без gateway. */
export function demoAdapter(config: InternalAxiosRequestConfig) {
  const execute = async () => {
    const store = readStore();
    try {
      const body = await dispatch(store, config);
      if (config.method !== "get") saveStore(store);
      return { data: body, config, headers: {}, status: 200, statusText: "OK" };
    } catch (error) {
      if (!(error instanceof DemoError)) throw error;
      throw new AxiosError(
        error.message,
        "ERR_BAD_REQUEST",
        config,
        undefined,
        {
          data: { message: error.message },
          config,
          headers: {},
          status: error.status,
          statusText: error.message,
        },
      );
    }
  };
  const request = pending.then(() =>
    navigator.locks
      ? navigator.locks.request("lifequest-demo", execute)
      : execute(),
  );
  pending = request.catch(() => undefined);
  return request;
}
