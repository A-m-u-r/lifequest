import type {
  Difficulty,
  HeroOption,
  Plan,
  Sphere,
  Template,
} from "../contracts";

export const heroes: HeroOption[] = [
  {
    id: "NOIR",
    name: "Нуар",
    icon: "cat",
    description: "Спокойно ведёт к цели небольшими шагами.",
  },
  {
    id: "OWL",
    name: "Сова",
    icon: "bird",
    description: "Помогает выстроить план и держать курс.",
  },
  {
    id: "ZEFIR",
    name: "Зефир",
    icon: "rabbit",
    description: "Подбадривает и радуется каждому успеху.",
  },
];
export const spheres: Sphere[] = [
  { id: "health", name: "Здоровье", icon: "heart-pulse" },
  { id: "study", name: "Учёба", icon: "book-open" },
  { id: "work", name: "Работа", icon: "briefcase-business" },
  { id: "finance", name: "Финансы", icon: "wallet" },
  { id: "rest", name: "Отдых", icon: "coffee" },
  { id: "growth", name: "Саморазвитие", icon: "sprout" },
];
export const templates: Template[] = [
  {
    id: "walk",
    title: "Прогуляться 20 минут",
    sphereId: "health",
    difficulty: "easy",
  },
  {
    id: "reading",
    title: "Прочитать 10 страниц",
    sphereId: "study",
    difficulty: "medium",
  },
  {
    id: "work-plan",
    title: "Составить план на день",
    sphereId: "work",
    difficulty: "easy",
  },
  {
    id: "budget",
    title: "Записать расходы за день",
    sphereId: "finance",
    difficulty: "easy",
  },
];
export const plans: Plan[] = [
  { id: "monthly", title: "1 месяц", price: 399 },
  { id: "annual", title: "12 месяцев", price: 2490 },
];
// Порог уровня 100 XP. Базовые дела: легкое 20 XP, среднее 40 XP, сложное 50 XP;
// монеты всегда половина от XP (дело даёт +20 XP и +5 монет в макетах дизайнера).
export const taskXp: Record<Difficulty, number> = {
  easy: 20,
  medium: 40,
  hard: 50,
};
export const levelSize = 100;
