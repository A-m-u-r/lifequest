# LifeQuest Frontend — спецификация

Дата: 13.12.2026 · Версия: 1 (черновик на ревью)

Документ отвечает на вопрос «ЧТО нужно написать», чтобы из макетов
(`docs/layouts`, 21 экран + 7 плакатов) получилось работающее приложение.

Читается вместе с:

- `apps/frontend/.agents/AGENTS.md` — стек, команды, HARD-правила;
- `docs/idea/front-routes.md` — карта роутов и доступы;
- `docs/idea/business/1–3.md` — бизнес-правила (MVP M00–M26);
- `docs/code-style` — стиль кода приложения.

---

## 1. Источники и решения по расхождениям

Макеты местами устарели относительно business-доков. Фиксируем, что берём за истину.

| #   | Тема                    | Макеты говорят                                  | Business-док говорит                                                                               | РЕШЕНИЕ для первой версии                                                                                                                    |
| --- | ----------------------- | ----------------------------------------------- | -------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| R1  | Число героев            | 6 спутников (+Рико, Тибо, Пикс) — Vision legacy | Ровно 3 героя: Нуар, Сова, Зефир; все FREE, общий прогресс (обсуждение 24.11.2026)                 | **3 героя.** Каталог в онбординге показываем только их; экран 5 переписываем под 3 карточки                                                  |
| R2  | Вход                    | VK ID / Яндекс / Гость                          | M00 «вход» без провайдеров; гость не роль (front-routes)                                           | **Email + пароль** (страницы уже есть). Кнопки VK/Яндекс — не пишем; «Гость» = регистрация без входа → позже                                 |
| R3  | Фокус-таймер            | Экран 8 «Режим фокуса 14:52»                    | B07, вне MVP                                                                                       | Не делаем страницу таймера; кнопка «Начать квест» пока просто отмечает дело выполненным                                                      |
| R4  | Гардероб / косметика    | Экран 14 (аксессуары за монеты)                 | B11/B14, вне MVP                                                                                   | Не делаем. На `/hero` блок «гардероб» скрыт                                                                                                  |
| R5  | Статистика и достижения | Экраны 13–15 (RPG-статы, ачивки, графики)       | M21 характеристики + M22 прогресс — В MVP; глубокая аналитика B16 — нет; `/achievements` помечен * | Делаем: XP-профиль героя со статистиками (M21), базовый недельный прогресс (M22). Ачивки и график XP — **backlog-заглушки** (секция «скоро») |
| R6  | Level Up модалка        | Экран 9QUEST COMPLETE                           | Механика начисления XP/уровней — M08–M11, в MVP                                                    | **Делаем**: модалка.level-up триггерится ответом сервера после отметки дела                                                                  |
| R7  | Друзья / пати           | Экран 19                                        | M20/M25 есть в перечне, но раздел помечен добровольным/backlog в USM                               | Строим минимально: страница-заглушка `/party` («скоро»). Полноценный party — 2-й этап                                                        |
| R8  | PRO-подписка            | Экран 21, тарифы 399₽/2490₽, пробный период     | Роли USER_FREE/USER_PRO уже заложены в router                                                      | Пишем `/sub` как витрину тарифов **без оплаты** (кнопка «попробовать» → тост «скоро»). Управление подпиской — отдельный этап                 |

Неутверждённые числами правила (пороги XP, условия серии, FSM героя) НЕ закодированы
в константах фронта наугад — всё приходит с сервера, фронт показывает то, что отдал API.
Единственная локальная константа первой версии — допустимые иконки-эмодзи для награды.

---

## 2. Объём: 4 волны

Приоритет = состав MVP из `business/3.md §05`:
M00 вход, M26 герой, M01–M07/M18 задачи+привычки, M08–M11 XP/монеты/уровни,
M12–M15 награды, M21 характеристики, M22 прогресс, M23–M24 сохранение/возврат.

```
ВОЛНА 1 · каркас                ВОЛНА 2 · ядро MVP            ВОЛНА 3 · награды/PRO     ВОЛНА 4 · backlog UI
─────────────                   ────────────────              ───────────────      ───────────────
роутинг всех страниц            /today + create/toggle         /rewards shop        /party заглушка
app-shell (bottom-nav,          /tasks CRUD                    /rewards/new         /settings (напоминания
  top-bar с монетами)           /habits                        reward-claimed       /goals+/achievements
auth flow (login/register,      /goals + декомпозиция          гардероб скрыт       deep-аналитика
  me-gate, ProtectedRoute)      level-up + quest-complete                       (после готовности API)
                                стрик/freeze/soft-return
                                /hero профиль (M21/M22)
```

Страницы пустые-заглушки (`EmptyState + «скоро»`) появляются в волне 1 сразу для всех
21 маршрута, чтобы навигация и ProtectedRoute были проверяемы с первого дня.

---

## 3. Целевое дерево FSD

Срез = папка kebab-case, barrel `index.ts`. Стиль Slice'а — как в референсе
(e-soft): `model/` (хуки+mutation+типы), `ui/` (компоненты+`*.module.css`), формы —
react-hook-form, серверный мутатор — TanStack Query, HTTP только через `shared/api`.

```
src/
├─ app/
│  ├─ layouts/app-layout/            ← НОВОЕ: top-bar(монеты)+<Outlet/>+bottom-nav
│  ├─ providers/                     (есть: query/toasts/loader)
│  └─ app-router.tsx                 ← правим: user-роуты обёрнуты в AppLayout
│
├─ entities/                         ← данные предметной области, БЕЗ фичевой логики
│  ├─ hero/        типы THeroId("NOIR"|"ZEFIR"|"OWL"), уровень, XP, статы(M21),
│  │               образ/sleep-fsm(только отображение), модель выбора героя
│  ├─ task/        тип ITask{kind:"quest"|"habit", xpReward, sphereId, ...}
│  ├─ goal/        цель, подзадачи, босс-цель, гранд-награда
│  ├─ reward/        магазин наград, купоны, история обменов, история обменов
│  ├─ wallet/      coins, баланс, транзакции (для топа и level-up)
│  ├─ streak/      серия, заморозка❄️, каникулы🏖️, мягкий возврат(M24)
│  └─ auth/        доработать существующий: User + role, useSession (me-gate)
│
├─ features/                         ← действия пользователя над сущностями
│  ├─ add-task/          модалка+форма: название, сложность(+XP), сфера, шаблон(1 клик)
│  ├─ toggle-task-done/  отметить/отменить выполнение + optimistic XP (M06/M07)
│  ├─ edit-task/         rename/delete дела (M02)
│  ├─ create-habit/      привычка с повтором по дням (M04)
│  ├─ focus-start/       [backlog] «▶ Начать квест» таймер (B07) — пока просто toggle
│  ├─ select-hero/       выбор/смена героя (M26) — использует существующую страницу
│  ├─ choose-spheres/    сферы жизни при онбординге (M16)
│  ├─ first-quests/      чеклист стартовых квестов из шаблонов
│  ├─ freeze-streak/     включить заморозку ❄️, режим каникул, снизить нагрузку
│  ├─ decompose-goal/    добавить шаг босс-цели, завершить шаг
│  ├─ claim-reward/      обмен монет → купон + оптимистичное списание (M13–M15)
│  ├─ create-reward/     форма личной награды (название, иконка, цена)
│  ├─ try-pro/           кнопка пробного периода → тост «скоро» (R8)
│  └─ (auth login/register/logout уже есть — доработать под email/password)
│
├─ pages/                            ← только композиция виджетов, lazy + XxxPageAsync
│  ├─ public/    welcome✓ login✓ register reuse verify forgot reset terms privacy
│  ├─ onboarding/ select-hero✓ setup-spheres✓ first-quests-page ← НОВОЕ
│  ├─ today/     today-page                      (экраны 01–03)
│  ├─ tasks/     tasks-list-page, new-task-page, task-card-page
│  ├─ habits/    habits-page
│  ├─ goals/     goals-page, new-goal-page, goal-details-page   (экраны 10–12)
│  ├─ hero/      hero-page✓profile, hero-select✓, customize→[backlog-заглушка]
│  ├─ rewards/   rewards-shop-page, new-reward-page, history(reuse placeholder)
│  ├─ party/     party-page                      (заглушка, R7)
│  ├─ sub/       pro-paywall-page                (экран 21, R8)
│  ├─ settings/  settings-account, settings-notifications, settings-general
│  └─ errors/ ✓  + achievements→placeholder
│
├─ widgets/                          ← крупные самодостаточные блоки страниц
│  ├─ auth/ ✓ (LoginForm…)
│  ├─ bottom-nav/            Сегодня·Цели·Герой·Награды (lucide: CalendarDays,
│  │                         Target, Cat, Gift) + активный puntct
│  ├─ coins-balance/         топбар «180 🪙» — читает wallet
│  ├─ next-step-card/        «Твой следующий шаг»: герой-аватар, уровень,
│  │                         XP-кольцо (ProgressCircle), % , кнопка «Начать квест»
│  ├─ quests-day-list/       список дел дня + счётчик «1 из 3» + «+ Добавить»
│  ├─ quest-item/            строка дела: чекбокс, текст, +N XP (toggle внутри)
│  ├─ hero-goal-progress/    «Вечер кино 180/250 · 72%» — закрепленная награда
│  ├─ weekly-stats/          M22: «24 квеста · 86% регулярность · +840 XP»
│  └─ rhythm-calendar/       календарь Пн–Вс: ✓ / ❄️ / • (мягкий возврат, M24)
│
└─ shared/
   ├─ api/modules/   tasks-service, goals-service, rewards-service, streak-service,
   │                 hero-service, wallet-service, subscription-service (+auth ✓)
   ├─ lib/utils/     формат XP/монет, даты недели
   └─ config/router/ routes-data: заполнить userFreeRoutesFullPaths/userPro*
```

Импорт сверху вниз: `app → widgets → pages(features/entities) → entities → shared`.
Между собой slices одного уровня НЕ импортируют друг друга; общие данные — вверх.

---

## 4. Маршруты → страницы → фичи (что реально пишем)

Обозначения: ✅ уже есть · 🟡 доработать · 🔴 написать · ⚪ заглушка «скоро».

### PUBLIC

| Роут                           | Страница                                          | Что на ней (макет)                                                       | Зависит от            |
| ------------------------------ | ------------------------------------------------- | ------------------------------------------------------------------------ | --------------------- |
| `/welcome` ✅                  | WelcomePage                                       | экран 04: benefits (🌱🛡️🎁), CTA «Начать приключение», дисклеймер 152-ФЗ | —                     |
| `/login`,`/register` ✅        | LoginPage (регистрация = тот же компонент, режим) | email+пароль (R2)                                                        | features/auth         |
| `/verify`… `/privacy`          | —                                                 | 🟡 простые формы/тексты, react-hook-form где есть ввод                   | shared/api auth       |
| `/onboarding/select-hero` ✅   | SelectHeroPage                                    | экран 05, но 3 героя (R1); RadioCard ×3                                  | entities/hero         |
| `/onboarding/setup-spheres` ✅ | SetupSpheresPage                                  | экран 06 верх: чипы 6 сфер                                               | —                     |
| `/onboarding/first-quests` 🔴  | FirstQuestsPage                                   | экран 06 низ: чеклист первых квестов, CTA «→ /today»                     | features/first-quests |

### USER (FREE и PRO одинаково — R1)

| Роут                                      | Макет | Основное содержимое                                                                              | Features/Entities              |
| ----------------------------------------- | ----- | ------------------------------------------------------------------------------------------------ | ------------------------------ |
| `/today` ⭐                               | 01–03 | NextStepCard (герой/уровень/XP-кольцо), QuestsDayList, HeroGoalProgress, BottomNav, CoinsBalance | task, hero, wallet, reward     |
| `/tasks` `/tasks/new` `/tasks/:id(/edit)` | 07    | список, форма создания (шаблоны 1-клик, сложность Легко/Средне/Сложно +20/+40/+50 XP — значения из API), карточка  | task, add-task, edit-task      |
| `/habits`                                 | 04    | привычки с повтором по дням, неделимые серии                                                     | task(kind=habit), create-habit |
| `/goals`                                  | 10    | сферы+%, карточка freeze-streak «Включить ❄️»                                                    | goal, streak, freeze-streak    |
| `/goals/new` `/goals/:id`                 | 11    | босс-цель: дедлайн, шаги +XP, гранд-награда                                                      | goal, decompose-goal           |
| `/hero`                                   | 13    | аватар, «Уровень N», цитата, статы Интеллект/Концентрация/Саморазвитие (ProgressBar), M22-блок   | hero                           |
| `/hero/select` ✅                         | —     | смена героя без потери достижений                                                                | select-hero                    |
| `/hero/customize`                         | 14    | ⚪ заглушка (R4)                                                                                 | —                              |
| `/rewards`                                | 16    | главная цель недели (прогресс-бар), список наград: Забрать / «Ещё N»                             | reward, wallet, claim-reward   |
| `/rewards/new`                            | 17    | форма: название, эмодзи-иконка, цена 100/250/500, «закрепить на главной»                         | create-reward                  |
| `/rewards/history`                        | —     | ⚪ список обменов                                                                                | reward                         |
| `/party`                                  | 19    | ⚪ заглушка (R7)                                                                                 | —                              |
| `/sub`                                    | 21    | тарифная витрина, «пробный период 7 дней» → тост (R8)                                            | try-pro, subscription-api      |
| `/settings/*`                             | 20    | напоминания 09:00/21:00 (переключатели), PWA-строка, экспорт JSON, удалить аккаунт               | settings-api                   |
| `/achievements`                           | 15    | ⚪ секция «8/20 достижений» в `/hero`; riêng — заглушка                                          | —                              |

Каждая страница оборачивается в `<ProtectedRoute>` через уже готовый механизм
`roleRoutes` + `AppLayout` (user-ветка). Гость видит только PUBLIC.

---

## 5. Модалки и feature-кнопки (главный стиль-референс)

Паттерн ровно как в e-soft (`features/create-lead`):

```
feature/ui/XxxModal.tsx      ← тонкая обёртка над <Modal> (@repo/ui/organisms/modal)
feature/ui/XxxForm.tsx       ← react-hook-form, поля из ./fields/*.tsx
feature/model/useXxx.ts      ← useMutation + invalidate queries + useToast
открывающий компонент        ← useDisclosure() из @repo/ui/hooks/use-disclosure
```

Пример контракта (как `CreateLeadModalProps`):

```ts
export type AddTaskModalProps = Pick<ModalProps, "isOpen" | "onClose">;
export function AddTaskModal(props: AddTaskModalProps) { … }
```

### Перечень модалок

| Модалка                  | Где открывается                               | Содержимое                                       | Мутация после submit           |
| ------------------------ | --------------------------------------------- | ------------------------------------------------ | ------------------------------ |
| `AddTaskModal`           | «+ Добавить» на `/today` и `/tasks`           | форма + сегменты сложности + выбор шаблона       | invalidate tasks+todays list   |
| `EditTaskModal`          | контекст строки дела                          | предзаполненная форма                            | invalidate tasks               |
| `ConfirmDeleteTaskModal` | там же                                        | предупреждение, «XP пересчитается» (M07)         | invalidate                     |
| `CreateHabitModal`       | `/habits`                                     | название, дни повторa                            | invalidate habits              |
| `CreateGoalModal`        | `/goals` «Новая цель»                         | название, дедлайн, сфера, первая награда         | invalidate goals               |
| `AddGoalStepModal`       | `/goals/:id` «+ Добавить шаг»                 | название, +XP                                    | invalidate goal                |
| `CreateRewardModal`      | `/rewards` (или страница `/rewards/new`)      | название, эмодзи, цена                           | invalidate rewards+wallet      |
| `ClaimRewardModal`       | «Забрать» в магазине                          | подтверждение списания, итог баланса             | invalidate reward+wallet, тост |
| `LevelUpModal`           | авто при `levelUp: true` в ответе toggle-task | «LVL 8 ↑», +XP/+🪙, «до награды осталось N»      | только показ                   |
| `QuestCompleteModal`     | auto при первом выполнении 3/3 дел дня        | «Нуар гордится тобой!», награда дня              | только показ                   |
| `VacationModeModal`      | `/goals` «Режим каникул»                      | 1–14 дней паузы серий                            | invalidate streak              |
| `SoftReturnModal`        | первый вход после пропуска (M24)              | «Пропустил день? Всё в порядке» + ритм-календарь | read-only                      |
| `FreezeStreakModal`      | `/goals` «Включить ❄️»                        | объяснение, счётчик заморозок                    | invalidate streak              |

Авто-модалки (level-up/quest-complete) управляются не disclosure, а состоянием
ответа мутации `toggle-task-done` — один хук возвращает `{ result, showModal }`.

---

## 6. Дизайн-система mapping: макет → компоненты `@repo/ui`

| Элемент макета                                    | Компонент                                                | Примечание                             |
| ------------------------------------------------- | -------------------------------------------------------- | -------------------------------------- |
| Кнопки (Начать квест, Забрать…)                   | `atoms/button`                                           | варианты primary/secondary/ghost       |
| Сегменты «Разовое/Привычка/Босс», сложность, цена | `molecules/segment`                                      | controlled value                       |
| Чипы сфер, «Интеллект/Дисциплина/Энергия»         | `atoms/chip`                                             | toggle-вариант для сфер                |
| Карточки выбора героя                             | `atoms/radio-card` (RadioCards)                          | 3 шт (R1)                              |
| XP-кольцо героя 64%                               | `atoms/progress-circle`                                  | уже есть                               |
| Статы 78/100, прогресс цели 180/250               | `atoms/progress-bar`                                     | color-by-token                         |
| Поля форм (название задачи, email)                | `atoms/input` + RHF Controller                           | ошибки снизу                           |
| Текст описания награды                            | `atoms/textarea`                                         |                                        |
| Настройки (напоминания, заморозка)                | `atoms/toggle`                                           |                                        |
| Все модалки                                       | `organisms/modal` (Modal.Body/Footer)                    | паттерн §5                             |
| 3D-герой Нуар/Сова/Зефир                          | `organisms/scene`                                        | fallback: CSS-аватар, если ассетов нет |
| Bottom nav, top bar                               | `layouts/v-stack`, `h-stack` + свои module.css           | lucide-react иконки                    |
| Toast «Награда активирована»                      | `shared/lib/contexts` toasts-context + `molecules/toast` |                                        |
| Пустые состояния заглушек                         | `molecules/empty-state`                                  | «Раздел скоро откроется»               |
| Спиннер загрузки страниц                          | `atoms/spinner` + Suspense fallback                      |                                        |

Иконки везде — только **lucide-react** (CalendarDays, Target, Cat/Gift для табов,
Plus, Flame, Snowflake, Sparkles, Timer, Wallet…). Эмодзи допускаются ТОЛЬКО как
данные наград/сфер, пришедшие с сервера или выбранные в фиксированном списке.

Цвета — только токены `--color-*`, `--surface-*`, `--text-*`; отступы `--sp-*`;
lorem/hex запрещены (см. `.agents/rules`).

---

## 7. Данные: API-контракты (предложение, требует бэка)

Фронт проектируется под REST `/api/v1`. Ответы содержат уже посчитанные XP/уровни —
фрон НЕ считает пороги уровней сам (§1, последние абзацы).

```
GET  /hero/me                  → { id, name, level, xp, xpToNext, stats[], state }
POST /hero/select              → { heroId: "NOIR"|"ZEFIR"|"OWL" }
GET  /tasks/today              → { items[], doneCount, total, goalOfTheWeek? }
POST /tasks                    → ITask   (body: title, difficulty, sphereId?, templateId?)
PATCH /tasks/:id/done          → { task, walletΔ, levelUp?: {level, deltas}, dayComplete? }
PATCH /tasks/:id               → rename/reschedule     DELETE /tasks/:id
GET  /goals?sphere=…           → [{ id, progress, steps[], grandReward }]
POST /goals / POST /goals/:id/steps / PATCH /steps/:id/done
GET  /rewards                  → [{ id, title, icon, cost, affordable }]
POST /rewards                  → своя награда          GET /rewards/exchanges
POST /rewards/:id/claim        → { coupon, walletΔ }
GET  /streak                   → { days[], freezesLeft, vacationActive? }
POST /streak/freeze  POST /streak/vacation  POST /streak/reduce-load
GET  /subscription/plans       → тарифы (R8: оплата позже)
GET/PATCH /settings/notifications
GET  /users/me/export          → JSON (152-ФЗ)          DELETE /users/me
```

Все сервисы — объекты вида `tasksService.getToday()` в `shared/api/modules/*`,
мутации во features-хуках инвалидируют связанные запросы
через `useInvalidate*`-хуки из `entities/*/queries.ts` (паттерн `useInvalidateLeads`).

---

## 8. Определение готовности каждой страницы (DoD)

Страница считается готовой, когда:

1. Роут зарегистрирован в `routes-data` с lazy `XxxPageAsync`; доступ — нужная роль.
2. Все состоянияcovered: skeleton/spinner → данные → empty-state → ошибка(tost+retry).
3. Действия через features-хуки; никаких axios-вызовов и fetch внутри pages/widgets.
4. Формы на react-hook-form; валидация по правилам макета (пустое название и т.п.).
5. Вёрстка на токенах, иконки lucide, адаптив под ширину моб. макета (центрированная колонка).
6. `pnpm check-types && pnpm lint --max-warnings 0 && pnpm build` зелёные.
7. Ключевые интеракции проверены вручную (или Storybook для сложных контролов).

---

## 9. Открытые вопросы к владельцу продукта

1. **Backend**: есть ли живой API? До его готовности делаем mock-слой
   (msw или in-memory fixtures в `shared/api/__mocks__`) или строго против стубов?
2. **3D-герои**: какие ассеты/модели дадут для `Scene`? До этого — CSS-аватар-плейсхолдер?
3. **VK ID / Яндекс-вход** (R2): точно не в первой версии? Если да — убираем кнопки из вёрстки.
4. **Party** (R7): заглушка приемлема для демо?
5. Утверждённые пороги XP/цен наград появятся в API — фрону достаточно отдавать их
   готовыми числами, верно?
