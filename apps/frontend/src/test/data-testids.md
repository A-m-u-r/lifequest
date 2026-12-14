# Реестр data-testid (для ручного тестирования приложения)

Правило: `<фича>-<сущность>-<действие>` (или `<фича>-<роль>`), kebab-case, уникально во всём приложении.
Префикс — имя фичи/раздела (task, auth, goals, reward, settings...), далее сущность и/или действие.
Атрибут проставляется на интерактивных элементах и ключевых состояниях.
В Playwright: `page.getByTestId("...")`; элементы с `{id}` — подстановка реального id из данных.

## Auth / онбординг

| ID                                    | Где                                        | Элемент                                              |
| ------------------------------------- | ------------------------------------------ | ---------------------------------------------------- |
| welcome-start-button                  | /welcome                                   | «Начать приключение»                                 |
| login-form                            | /login                                     | форма входа (`<form>`)                               |
| register-form                         | /register                                  | форма регистрации (`<form>`)                         |
| auth-submit                           | формы входа и регистрации                  | кнопка отправки                                      |
| auth-email-input                      | формы входа и регистрации                  | поле email                                           |
| auth-password-input                   | формы входа и регистрации                  | поле пароля                                          |
| auth-password-reveal                  | формы входа и регистрации, /reset-password | «глазик» показать/скрыть пароль                      |
| auth-name-input                       | форма регистрации                          | поле «Имя героя»                                     |
| auth-consent-checkbox                 | форма регистрации                          | чекбокс согласия                                     |
| account-access-form                   | /verify, /forgot-password, /reset-password | форма AccountAccessPage (`<form>`)                   |
| auth-email-input                      | AccountAccessPage                          | поле email (те же ID, что в login/register)          |
| auth-code-input                       | /verify, /forgot-password                  | «Код из письма»                                      |
| auth-password-input                   | /reset-password                            | «Новый пароль»                                       |
| auth-submit                           | AccountAccessPage                          | «Отправить код»/«Подтвердить»/«Сохранить пароль»     |
| onboarding-hero-card-{NOIR,ZEFIR,OWL} | /onboarding/select-hero                    | карточка спутника                                    |
| onboarding-hero-submit                | /onboarding/select-hero                    | «Выбрать спутника»                                   |
| onboarding-sphere-chip-{id}           | /onboarding/setup-spheres                  | чип сферы                                            |
| onboarding-spheres-next               | /onboarding/setup-spheres                  | «Готово» / «Создать аккаунт» (завершение онбординга) |
| onboarding-quest-toggle-{id}          | /onboarding/setup-spheres                  | зелёный чекбокс «Рекомендуемые первые квесты»        |

## Каркас

| ID                                    | Где       | Элемент                            |
| ------------------------------------- | --------- | ---------------------------------- |
| app-topbar                            | AppLayout | верхняя панель (`<header>`)        |
| app-coins-balance                     | topbar    | счётчик монет (ссылка на /rewards) |
| app-coins-retry                       | topbar    | повтор загрузки баланса при ошибке |
| app-demo-badge                        | topbar    | бейдж «Демо» (только VITE_DEMO)    |
| bottom-nav-{today,goals,hero,rewards} | BottomNav | пункты навигации                   |
| settings-link                         | topbar    | ссылка настроек                    |

## Сегодня / задачи

| ID                                 | Где                       | Элемент                                     |
| ---------------------------------- | ------------------------- | ------------------------------------------- |
| today-next-step                    | TodayDashboard            | панель «Твой следующий шаг»                 |
| today-create-task                  | TodayDashboard            | «Создать дело» → /tasks/new                 |
| today-all-tasks                    | TodayDashboard            | вкладка «Все дела» в панели дня             |
| today-start-quest                  | TodayDashboard            | «Начать квест»                              |
| today-task-item-{taskId}           | список дел дня            | строка дела (`<li>`)                        |
| today-task-toggle-{taskId}         | строка дела               | чекбокс выполнения                          |
| task-actions-button-{taskId}       | строка дела               | меню «⋯» действий                           |
| task-add-button-{quest,habit}      | «+ Добавить» / «Привычка» | открытие диалога создания                   |
| task-dialog-quest                  | модалка создания дела     | диалог                                      |
| task-dialog-habit                  | модалка создания привычки | диалог                                      |
| task-dialog-edit                   | модалка изменения дела    | диалог                                      |
| task-edit-button-{taskId}          | действия строки           | карандаш «Изменить»                         |
| task-delete-button-{taskId}        | действия строки           | корзина «Удалить»                           |
| task-delete-confirm                | диалог удаления дела      | кнопка «Удалить» (через проп confirmTestId) |
| task-form-title-input              | TaskForm                  | поле названия                               |
| task-difficulty-{easy,medium,hard} | TaskForm                  | сегмент сложности                           |
| task-card-done-button              | TaskCardPage              | «Выполнено» / «Отменить отметку»            |
| task-card-result                   | TaskCardPage              | панель «Результат» после выполнения (S04)   |
| task-template-button-{id}          | TaskForm                  | быстрый шаблон 1-клик                       |
| task-sphere-select                 | TaskForm                  | селект сферы                                |
| task-date-input                    | TaskForm (дело)           | дата выполнения                             |
| task-habit-weekday-{0..6}          | TaskForm (привычка)       | день повторa                                |
| task-submit                        | TaskForm                  | «Добавить»/«Сохранить»                      |
| completion-level-modal             | CompletionModal           | модалка level-up                            |
| completion-day-modal               | CompletionModal           | модалка конца дня                           |
| completion-continue                | CompletionModal           | «Продолжить»                                |

## Цели / серии

| ID                    | Где          | Элемент              |
| --------------------- | ------------ | -------------------- |
| goals-freeze-button   | /goals       | «Включить» заморозку |
| goals-vacation-button | /goals       | «Режим каникул»      |
| goals-vacation-modal  | /goals       | модалка каникул      |
| goals-reduce-button   | /goals       | «Снизить нагрузку»   |
| streak-calendar       | /goals       | календарь ритма      |
| goal-create-button    | список целей | «Новая цель»         |
| goal-form             | модалка цели | форма цели           |
| goal-step-add-button  | /goals/:id   | «Добавить шаг»       |
| goal-step-done-{id}   | шаг цели     | чекбокс выполнения   |

## Герой

| ID                 | Где                     | Элемент            |
| ------------------ | ----------------------- | ------------------ |
| hero-progress-ring | HeroProgress / HeroPage | кольцо XP          |
| hero-profile-card  | /hero                   | карточка спутника  |
| hero-select-change | /hero                   | «Сменить спутника» |

## Награды

| ID                       | Где           | Элемент                          |
| ------------------------ | ------------- | -------------------------------- |
| rewards-pinned-progress  | /rewards      | панель главной награды недели    |
| reward-card-{id}         | список наград | карточка награды (`<Panel>`)     |
| reward-claim-button-{id} | карточка      | «Забрать» / «Не хватает N монет» |
| reward-coupon            | после обмена  | модалка с купоном                |
| reward-create-button      | /rewards      | кнопка открытия модалки «Новая награда»  |
| reward-create-form       | /rewards (модалка) | форма новой награды              |
| reward-save-button       | /rewards (модалка) | кнопка «Сохранить» формы         |

## PRO / настройки

| ID                                | Где                      | Элемент                                        |
| --------------------------------- | ------------------------ | ---------------------------------------------- |
| pro-plan-{id}                     | /sub                     | вариант тарифа (Segment.Item)                  |
| pro-trial-button                  | /sub                     | «Попробовать 7 дней»                           |
| settings-{morning,evening}-toggle | /settings                | переключатели напоминаний                      |
| settings-export-button            | /settings                | «Экспорт JSON»                                 |
| settings-delete-button            | /settings                | «Удалить аккаунт»                              |
| account-delete-confirm            | диалог удаления аккаунта | кнопка «Удалить аккаунт» (через confirmTestId) |
| logout-button                     | /settings                | «Выйти»                                        |
| settings-logout-button            | /settings                | «Выйти из аккаунта»                            |

## Общие состояния

| ID                    | Где           | Элемент                                                                 |
| --------------------- | ------------- | ----------------------------------------------------------------------- |
| query-loading         | QueryState    | индикатор загрузки                                                      |
| query-skeleton        | QueryState    | скелетоны списка (L01/L05 «Загружаем…»)                                 |
| query-error           | QueryState    | контейнер ошибки                                                        |
| query-error-retry     | QueryState    | кнопка «Повторить»                                                      |
| action-dialog-confirm | ActionDialog  | кнопка подтверждения по умолчанию (проп `confirmTestId` переопределяет) |
| tasks-empty-state     | /tasks, Today | пустое состояние списка дел (EmptyState)                                |
| habits-empty-state    | /habits       | пустое состояние привычек (EmptyState)                                  |
| goals-empty-state     | /goals        | пустое состояние целей (EmptyState)                                     |
| rewards-empty-state   | /rewards      | пустое состояние магазина (EmptyState)                                  |

## Общие страницы

/onboarding/select-hero и /hero/select рендерят один и тот же SelectHeroPage — на нём одни и те же
`onboarding-hero-card-{id}` и `onboarding-hero-submit`; тестировать можно с любого из маршрутов.
