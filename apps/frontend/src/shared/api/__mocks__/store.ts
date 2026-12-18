import type {
  Exchange,
  Goal,
  Notifications,
  RewardInput,
  TaskInput,
  User,
} from "../contracts";

export interface StoredTask extends TaskInput {
  id: string;
}
export interface Entry {
  xp: number;
  coins: number;
  date: string;
  sphereId?: string;
}
export interface Account {
  user: User;
  passwordHash: string;
  verificationCode: string;
  resetCode?: string;
  spheres: string[];
  tasks: StoredTask[];
  goals: Goal[];
  rewards: (RewardInput & { id: string })[];
  exchanges: Exchange[];
  ledger: Record<string, Entry>;
  celebrated: string[];
  frozen: string[];
  vacationFrom?: string;
  vacationUntil?: string;
  vacations?: { from: string; until: string }[];
  returnSeen?: string;
  reducedLoad?: boolean;
  notifications: Notifications;
}
export interface Store {
  party?: import("./party").PartyData;
  accounts: Account[];
  session?: string;
}

const key = "lifequest.demo.v1";

/** Состояние локального демосервера между перезагрузками. */
export function readStore(): Store {
  const serialized = localStorage.getItem(key);
  return serialized ? (JSON.parse(serialized) as Store) : { accounts: [] };
}

/** Сохраняет одну завершённую операцию. */
export function saveStore(store: Store) {
  localStorage.setItem(key, JSON.stringify(store));
}

export function createAccount(
  user: User,
  passwordHash: string,
  verificationCode: string,
): Account {
  return {
    user,
    passwordHash,
    verificationCode,
    spheres: [],
    tasks: [],
    goals: [],
    rewards: [],
    exchanges: [],
    ledger: {},
    celebrated: [],
    frozen: [],
    notifications: {
      morning: true,
      morningTime: "09:00",
      evening: false,
      eveningTime: "21:00",
    },
  };
}

export class DemoError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

export function requireItem<Item>(item: Item | undefined): Item {
  if (!item) throw new DemoError(404, "Запись не найдена.");
  return item;
}
