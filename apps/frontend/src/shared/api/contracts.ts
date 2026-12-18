export type THeroId = "NOIR" | "ZEFIR" | "OWL";
export type TRole = "USER_FREE" | "USER_PRO";
export type HeroState = "idle" | "happy" | "level_up" | "support" | "sleep";
export type Difficulty = "easy" | "medium" | "hard";
export type TaskKind = "quest" | "habit";

export interface User {
  id: string;
  email: string;
  name: string;
  role: TRole;
  heroId?: THeroId;
  onboardingCompleted: boolean;
}
export interface Credentials {
  email: string;
  password: string;
}
export interface Registration extends Credentials {
  name: string;
  consent: boolean;
}
export interface Onboarding {
  heroId: THeroId;
  spheres: string[];
  /** Пустой массив = завершить онбординг без стартовых дел. */
  templateIds: string[];
}

export interface Sphere {
  id: string;
  name: string;
  icon: string;
}
export interface Template {
  id: string;
  title: string;
  sphereId: string;
  difficulty: Difficulty;
}
export interface HeroOption {
  id: THeroId;
  name: string;
  icon: string;
  description: string;
}
export interface Hero extends HeroOption {
  level: number;
  xp: number;
  xpToNext: number;
  stats: { label: string; value: number; max: number }[];
  state: HeroState;
  quote: string;
  weekly: { completed: number; regularity: number; xp: number };
}
export interface Wallet {
  coins: number;
}

export interface TaskInput {
  title: string;
  kind: TaskKind;
  difficulty: Difficulty;
  xpReward?: number;
  sphereId?: string;
  goalId?: string | null;
  templateId?: string;
  date?: string;
  weekdays?: number[];
}
export interface Task extends TaskInput {
  id: string;
  done: boolean;
  xpReward: number;
}
export interface Today {
  items: Task[];
  doneCount: number;
  total: number;
  goalOfTheWeek?: Reward;
  dailyTarget?: number;
}
export interface Completion {
  earned?: { xp: number; coins: number };
  task: Task;
  wallet: Wallet;
  hero: Hero;
  levelUp?: { level: number; xp: number; coins: number };
  dayComplete?: boolean;
  coinsToReward?: number;
}

export interface GoalInput {
  title: string;
  deadline?: string;
  sphereId: string;
  grandReward?: string;
}
export interface GoalStep {
  id: string;
  title: string;
  xpReward: number;
  done: boolean;
}
export interface Goal extends GoalInput {
  id: string;
  progress: number;
  steps: GoalStep[];
}
export interface StepInput {
  title: string;
  xpReward: number;
}
export type AiSphere =
  "health" | "study" | "work" | "finance" | "rest" | "growth";
export type AiFrequency = "daily" | "weekdays" | "three_per_week" | "weekly";
export interface AiSuggestion {
  title: string;
  difficulty: Difficulty;
  xpReward: number;
}
export interface AiGoalPlan {
  sphereId: AiSphere;
  steps: AiSuggestion[];
  habits: (AiSuggestion & { frequency: AiFrequency })[];
}
export interface AiTaskEstimate {
  sphereId: AiSphere;
  difficulty: Difficulty;
  xpReward: number;
}

export interface RewardInput {
  title: string;
  icon: string;
  cost: number;
  pinned: boolean;
  description?: string;
}
export interface Reward extends RewardInput {
  id: string;
  affordable: boolean;
}
export interface Exchange {
  rewardId?: string;
  id: string;
  title: string;
  cost: number;
  date: string;
}
export interface Claim {
  coupon: Exchange;
  wallet: Wallet;
}

export interface Streak {
  days: { date: string; state: "done" | "freeze" | "rest" | "empty" }[];
  length: number;
  freezesLeft: number;
  canFreeze?: boolean;
  yesterday?: Streak["days"][number] & { freezesLeft: number };
  vacationUntil?: string;
  softReturn?: boolean;
  reducedLoad?: boolean;
}
export interface Notifications {
  morning: boolean;
  morningTime: string;
  evening: boolean;
  eveningTime: string;
}
export interface Plan {
  id: string;
  title: string;
  price: number;
}
export interface LegalDocument {
  title: string;
  paragraphs: string[];
}
