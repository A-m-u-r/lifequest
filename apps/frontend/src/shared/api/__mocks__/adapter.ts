import { demoParty } from "./party";
import { AxiosError } from "axios";
import type { InternalAxiosRequestConfig } from "axios";
import { localDate, shiftDate } from "@/shared/lib/calendar";
import type {
  Completion,
  AiGoalPlan,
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
    const goal = payload.goalId
      ? requireItem(account.goals.find((item) => item.id === payload.goalId))
      : undefined;
    const task = {
      ...payload,
      sphereId: payload.sphereId || goal?.sphereId,
      id: crypto.randomUUID(),
    };
    account.tasks.push(task);
    return presentTask(account, task, date);
  }
  const task = requireItem(account.tasks.find((task) => task.id === id));
  if (config.method === "get") return presentTask(account, task, date);
  if (config.method === "delete") {
    account.tasks = account.tasks.filter((task) => task.id !== id);
    return null;
  }
  if (action !== "done") {
    if (
      task.kind !== payload.kind &&
      Object.keys(account.ledger).some(
        (key) => key === "task:" + id || key.startsWith("task:" + id + ":"),
      )
    )
      throw new DemoError(409, "Нельзя менять тип дела с историей выполнений.");
    const goalId = payload.goalId === undefined ? task.goalId : payload.goalId;
    const goal = goalId
      ? requireItem(account.goals.find((item) => item.id === goalId))
      : undefined;
    Object.assign(task, payload);
    task.goalId = goalId;
    task.sphereId = payload.sphereId || goal?.sphereId;
    for (const [key, entry] of Object.entries(account.ledger)) {
      if (key === `task:${id}` || key.startsWith(`task:${id}:`))
        entry.sphereId = task.sphereId;
    }
    return presentTask(account, task, date);
  }
  const previous = hero(account);
  const key = taskKey(task, date);
  const newlyDone = payload.done && !account.ledger[key];
  const xp = task.xpReward ?? taskXp[task.difficulty];
  const coins = Math.floor(xp / 2);
  if (
    newlyDone &&
    (date > localDate() ||
      (task.kind === "habit"
        ? !task.weekdays?.includes(new Date(date + "T12:00:00").getDay())
        : task.date && task.date > date))
  )
    throw new DemoError(
      409,
      "Выбери запланированный день не позднее сегодняшнего.",
    );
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
    earned: newlyDone ? { xp, coins } : undefined,
    hero: leveled ? hero(account, "level_up") : current,
    levelUp: leveled ? { level: current.level, xp, coins } : undefined,
    dayComplete,
    coinsToReward: pinned
      ? Math.max(0, pinned.cost - balance.coins)
      : undefined,
  } satisfies Completion;
}

function progress(steps: { done: boolean }[]) {
  const done = steps.filter((s) => s.done).length;
  return !steps.length
    ? 0
    : done === steps.length
      ? 100
      : Math.min(99, Math.round((100 * done) / steps.length));
}

function dispatchGoals(
  account: Account,
  method: string | undefined,
  path: string[],
  payload: GoalInput &
    StepInput & { done: boolean; plan?: AiGoalPlan } & Partial<AiGoalPlan>,
) {
  const [resource, id] = path;
  const appendPlan = (goal: Account["goals"][number], plan: AiGoalPlan) => {
    for (const step of plan.steps)
      goal.steps.push({
        id: crypto.randomUUID(),
        title: step.title,
        xpReward: step.xpReward,
        done: false,
      });
    const schedules = {
      daily: [1, 2, 3, 4, 5, 6, 0],
      weekdays: [1, 2, 3, 4, 5],
      three_per_week: [1, 3, 5],
      weekly: [1],
    };
    for (const habit of plan.habits)
      account.tasks.push({
        id: crypto.randomUUID(),
        title: habit.title,
        kind: "habit",
        goalId: goal.id,
        sphereId: goal.sphereId,
        difficulty: habit.difficulty,
        xpReward: habit.xpReward,
        weekdays: schedules[habit.frequency],
      });
    goal.progress = progress(goal.steps);
    if (plan.steps.length) delete account.ledger[`goal:${goal.id}`];
  };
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
    goal.progress = progress(goal.steps);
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
  if (id === "with-plan" && method === "post") {
    const goal = {
      id: crypto.randomUUID(),
      title: payload.title,
      sphereId: payload.sphereId,
      deadline: payload.deadline,
      grandReward: payload.grandReward,
      steps: [],
      progress: 0,
    };
    account.goals.push(goal);
    appendPlan(goal, requireItem(payload.plan));
    return goal;
  }
  const goal = requireItem(account.goals.find((goal) => goal.id === id));
  if (method === "get") return goal;
  if (method === "post" && path[2] === "plan") {
    appendPlan(goal, payload as AiGoalPlan);
    return goal;
  }
  if (method === "patch") {
    goal.title = payload.title;
    goal.deadline = payload.deadline;
    goal.sphereId = payload.sphereId;
    goal.grandReward = payload.grandReward;
    for (const key of [
      `goal:${id}`,
      ...goal.steps.map((step) => `step:${step.id}`),
    ]) {
      if (account.ledger[key]) account.ledger[key].sphereId = payload.sphereId;
    }
    return goal;
  }
  if (method === "delete") {
    account.goals = account.goals.filter((item) => item.id !== id);
    for (const task of account.tasks)
      if (task.goalId === id) task.goalId = undefined;
    return null;
  }
  goal.steps.push({ ...payload, id: crypto.randomUUID(), done: false });
  goal.progress = progress(goal.steps);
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
  if (prior && prior.rewardId !== id)
    throw new DemoError(409, "Ключ уже использован для другой операции.");
  if (prior) return { coupon: prior, wallet: wallet(account) };
  const reward = requireItem(
    rewards(account).find((record) => record.id === id),
  );
  if (!reward.affordable)
    throw new DemoError(409, "Недостаточно монет для обмена.");
  const coupon = {
    id: payload.exchangeId,
    rewardId: id,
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
    case "party":
      return demoParty(store, account.user.id, payload);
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
    case "ai":
      throw new DemoError(503, "ИИ в деморежиме не подключён.");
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
        const { yesterday: previous, canFreeze } = streak(account, date);
        if (previous?.state === "empty") {
          if (!previous.freezesLeft)
            throw new DemoError(409, "Заморозки закончились.");
          if (canFreeze) account.frozen.push(yesterday);
        }
      }
      if (action === "vacation" && path[2] === "end") {
        if (
          account.vacationFrom &&
          account.vacationUntil &&
          account.vacationFrom < date &&
          account.vacationUntil >= date
        )
          (account.vacations ??= []).push({
            from: account.vacationFrom,
            until: shiftDate(date, -1),
          });
        if (account.vacationUntil && account.vacationUntil >= date) {
          delete account.vacationFrom;
          delete account.vacationUntil;
        }
      } else if (action === "vacation") {
        if (
          !Number.isInteger(payload.days) ||
          payload.days < 1 ||
          payload.days > 14
        )
          throw new DemoError(400, "Выберите от 1 до 14 дней.");
        if (
          account.vacationFrom &&
          account.vacationUntil &&
          account.vacationFrom < date
        )
          (account.vacations ??= []).push({
            from: account.vacationFrom,
            until:
              account.vacationUntil < date
                ? account.vacationUntil
                : shiftDate(date, -1),
          });
        account.vacationFrom = date;
        account.vacationUntil = shiftDate(date, payload.days - 1);
      }
      if (action === "restore-load") account.reducedLoad = false;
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
        if (store.party) {
          const id = account.user.id;
          store.party.links = store.party.links.filter(
            (link) => link.sender !== id && link.recipient !== id,
          );
          store.party.groups = store.party.groups.filter((g) => g.owner !== id);
          for (const g of store.party.groups)
            g.seats = g.seats.filter((s) => s.id !== id);
        }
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
      if (config.method !== "get") {
        const account = store.accounts.find((a) => a.user.id === store.session);
        if (
          account &&
          ["tasks", "steps", "goals", "party"].includes(
            config.url?.split("/")[1] ?? "",
          ) &&
          wallet(account).coins < 0
        )
          throw new DemoError(
            409,
            "Монеты уже потрачены. Накопи недостающую сумму перед отменой.",
          );
        saveStore(store);
      }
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
