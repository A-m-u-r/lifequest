import { db, closeDatabase } from "../src";
import { heroes, legalDocuments, plans, spheres, templates } from "../src/db";

const heroRows = [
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

const sphereRows = [
  { id: "health", name: "Здоровье", icon: "heart-pulse" },
  { id: "study", name: "Учёба", icon: "book-open" },
  { id: "work", name: "Работа", icon: "briefcase-business" },
  { id: "finance", name: "Финансы", icon: "wallet" },
  { id: "rest", name: "Отдых", icon: "coffee" },
  { id: "growth", name: "Саморазвитие", icon: "sprout" },
];

const templateRows: {
  id: string;
  title: string;
  sphereId: string;
  difficulty: "easy" | "medium" | "hard";
}[] = [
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
  {
    id: "rest-break",
    title: "Устроить час без экрана",
    sphereId: "rest",
    difficulty: "easy",
  },
  {
    id: "growth-lesson",
    title: "Пройти один урок нового навыка",
    sphereId: "growth",
    difficulty: "medium",
  },
];

const planRows = [
  { id: "monthly", title: "1 месяц", price: 399 },
  { id: "annual", title: "12 месяцев", price: 2490 },
];

const legalRows: { id: string; title: string; paragraphs: string[] }[] = [
  {
    id: "terms",
    title: "Условия использования",
    paragraphs: [
      "LifeQuest — планировщик-игра: дела, привычки, цели, опыт и награды. Используйте сервис в законных целях.",
      "Дело выполняет пользователь; начисления XP и монет производятся автоматически при подтверждении выполнения.",
      "Подписка PRO даёт расширенные возможности; отмена продления не удаляет аккаунт и сохраняет прогресс.",
      "Администрация может ограничить доступ при нарушении правил сервиса.",
    ],
  },
  {
    id: "privacy",
    title: "Конфиденциальность",
    paragraphs: [
      "Мы храним email, имя и игровые данные: дела, цели, награды, XP и монеты.",
      "Данные не передаются третьим лицам и используются только для работы сервиса.",
      "Копию данных можно скачать, а аккаунт — удалить в настройках; удаление необратимо.",
      "Для связи по вопросам данных используйте адрес поддержки, указанный на сайте.",
    ],
  },
];

try {
  await db.insert(heroes).values(heroRows).onConflictDoNothing();
  await db.insert(spheres).values(sphereRows).onConflictDoNothing();
  await db.insert(templates).values(templateRows).onConflictDoNothing();
  await db.insert(plans).values(planRows).onConflictDoNothing();
  for (const document of legalRows) {
    await db
      .insert(legalDocuments)
      .values(document)
      .onConflictDoUpdate({
        target: legalDocuments.id,
        set: { title: document.title, paragraphs: document.paragraphs },
      });
  }

  console.log("Справочники загружены");
} finally {
  await closeDatabase();
}
