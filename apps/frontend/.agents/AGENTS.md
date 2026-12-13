# AGENTS.md — LifeQuest Frontend (`apps/frontend`)

> **Локальный источник правил для `apps/frontend`.** Корневой [`../../AGENTS.md`](../../AGENTS.md)
> содержит только managed-блок Turborepo — правил приложения там нет.
> Детали FSD — в [`./rules/02-fsd-and-aliases.md`](./rules/02-fsd-and-aliases.md),
> code-style — в [`./rules/05-code-style.md`](./rules/05-code-style.md).
> При конфликте — самый локальный файл.

---

## Назначение

LifeQuest — геймифицированный планировщик: герой-спутник (Нуар / Зефир / Сова),
дела на день, привычки, цели с подзадачами, XP/монеты/уровни, магазин личных наград,
прогресс и достижения. Продуктовая логика и роли — в [`docs/idea/`](../../docs/idea):

- `front-routes.md` — карта маршрутов и доступы (PUBLIC / USER_FREE / USER_PRO / onboarding);
- `user-story-map.csv` — user story map (MVP-истории M00–M26, backlog B05–B20);
- `business/1.md` — правила доступа, роли, подписка, MVP/Backlog;
- `business/2.md` — три героя, единый прогресс аккаунта, награды и пропуски;
- `business/3.md` — FSM героя (idle/happy/level_up/support/sleep), FREE/PRO-границы.

Фронт — SPA на React Router: публичные маршруты, защищённые маршруты по роли
(`ProtectedRoute`), lazy-страницы. Онбординг: `select-hero → setup-spheres →
first-quests → /today`.

---

## Стек

- React 19.2, TypeScript ~6.0 strict (`tsconfig.app.json`: `strict`, `noUnusedLocals`,
  `noUnusedParameters`, `noFallthroughCasesInSwitch`, `verbatimModuleSyntax`,
  `moduleResolution: bundler`), Vite 8, `@vitejs/plugin-react`
- react-router 7 (`BrowserRouter`, `Route`/`Routes`, `lazy`)
- **@tanstack/react-query** — серверное состояние (`queryClient` в
  `src/shared/config/query-client`); **никакого MobX/Redux/Jotai/Zustand**
- react-hook-form — формы; **axios** — только внутри `src/shared/api`
- UI-кит — workspace-пакет **`packages/ui`** (импортируется как `@repo/ui`; см. «Замечание об именах пакетов»):
  atoms/molecules/organisms/layouts/hocs/hooks/libs + CSS-токены
- 3D-герой: `@react-three/fiber` + `three` через `@repo/ui/organisms/scene`
  (пакет `ui` — peer-зависимости; в `apps/frontend` ещё не добавлены)
- Иконки — **`lucide-react`** (+ проектные SVG-иконки `packages/ui/src/atoms/icon/custom/*`,
  подключены через vite-plugin-svgr)
- CSS Modules (`*.module.css`) + дизайн-токены `packages/ui/src/tokens.css`
- Prettier (конфиг `.prettierrc.json` в корне), husky

Пакетный менеджер: **pnpm only** (workspace: `apps/*`, `packages/*`; pnpm 10.x,
Node 20.19+ / 22.12+). Сборка/задачи — Turborepo (`turbo run build|lint|check-types|dev`).

---

## Команды

Из корня монорепо:

```bash
pnpm i               # установка
pnpm dev             # turbo dev → frontend http://localhost:3001 (порт из VITE_PORT, proxy /api → LIFEQUEST_GATEWAY_URL)
pnpm build           # turbo run build
pnpm lint            # turbo run lint
pnpm check-types     # turbo run check-types
pnpm format          # prettier --write
```

Из `apps/frontend` (pnpm filter эквивалент — `pnpm --filter frontend ...`):

```bash
pnpm dev              # vite dev server
pnpm build            # tsc -b && vite build → dist/
pnpm check-types      # tsc -b --noEmit
pnpm lint             # eslint . --max-warnings 0
pnpm format           # prettier --write src/**
pnpm preview          # preview сборки
```

Storybook UI-кита — из корня: `pnpm sb` (http://localhost:6006), `pnpm build-sb`
(статика `packages/ui/storybook-static`).

---

## Архитектура: FSD + `packages/ui`

```
src/
  app/        — main.tsx (вход), AppRouter, providers/ (QueryClientProvider, Toasts, AppLoader)
  entities/   — домены (герой, задачи, награды, ...) — пока почти пусто
  features/   — фичи (login, register, logout, onboarding-draft): model/ + ui/ + index.ts
  pages/      — страницы (public/, onboarding/, errors/)
  widgets/    — композиция (auth/login-content, auth/register-content)
  shared/     — api, config (router, can, query-client), lib, ui
```

Слои, barrel-правила, границы импортов, алиасы — [`./rules/02-fsd-and-aliases.md`](./rules/02-fsd-and-aliases.md).

Алиас: **`@` → `src`** (`@/shared/...`, `@/pages/...`). Других алиасов нет
(`@entities/*`, `@core` — не существуют; импортируй `@/entities/...` или относительный путь внутри слайса).

UI-кит — отдельный workspace-пакет, не часть FSD-слоёв приложения. Импорты строго по
публичным путям `package.json#exports`: `@repo/ui/atoms/button`, `@repo/ui/layouts/v-stack`,
`@repo/ui/tokens.css` и т.д. Глубокие пути (`@repo/ui/src/...`) — запрещены.

---

## Ключевые правила (HARD)

✅ **Всегда:**

- HTTP — только через `api` из `src/shared/api` (`api-instance.ts`): axios-инстанс с
  `baseURL: VITE_API_URL || "/api/v1"`, `withCredentials`. Сервисы — `api/modules/*`
  (например `authService`). UI и фичи не создают своих axios/fetch.
- Серверное состояние — TanStack Query (`useQuery`/`useMutation` + `queryClient`).
  Клиентское состояние — локальный `useState`/контекст. Глобальных сторов нет.
- Формы — react-hook-form (`useForm`, `FormProvider`, поля-контекст в `ui/fields/`).
- UI — компоненты из `@repo/ui` (atoms → molecules → organisms → layouts → hocs);
  новые компоненты кита добавляем в `packages/ui`,stories — рядом (`*.stories.tsx`).
- Цвета/отступы/типографика — только CSS-переменные из `packages/ui/src/tokens.css`
  (`--color-*`, `--surface-*`, `--text-*`, `--sp-*`, `--layer-*`, ...). Точнее — Tailwind,
  в репо нет.
- Иконки — `lucide-react`; проектные SVG — `@repo/ui/atoms/icon` (lucide-иконки
  подключаются через vite-plugin-svgr).
- Компоненты — `export default` (pages/widgets) или именованный экспорт по соседнему
  стилю слайса; JSDoc на русском для экспортируемого; barrel `index.ts` — public API слайса.
- Типы — `import type` / `export type` (`verbatimModuleSyntax`).
- Доступы — `ProtectedRoute` + `TRole` (`USER_FREE`/`USER_PRO`) + `can()`
  (`src/shared/config/can.ts`); проверки прав обязательны и на клиенте, и на сервере
  (`business/1.md` §01–02).

🚫 **Никогда:**

- MobX, Redux, Jotai, Zustand и любые другие стейт-менеджеры.
- Прямой `axios`/`fetch`/`new WebSocket` вне `src/shared/api`.
- `import * as React`; namespace-импорты где не нужно.
- Однобуквенные переменные вне циклов; имена `data` для переменных/полей (см.
  [`./rules/05-code-style.md`](./rules/05-code-style.md)).
- Ручная правка токенов `packages/ui/src/tokens.css` под одну страницу — токены общие;
  изменение требует явного решения (см. «Границы действий»).
- Хардкод hex-цветов в CSS-модулях приложения — только `var(--*)`.
- Использовать `npm`/`yarn` вместо `pnpm`.
- Трогать git (коммиты/пуш/ветки) без явной просьбы.

---

## Провайдеры и вход

`src/main.tsx`: `createRoot(...).render(<StrictMode><AppProvider><AppRouter/></AppProvider></StrictMode>)`,
до рендера — импорт `@repo/ui/tokens.css` и `./index.css` (reset + базовая типографика).

`AppProvider` (`app/providers/app-provider.tsx`): `QueryClientProvider` → `ToastsProvider`
→ `AppLoader` (задел под инициализацию сессии — сейчас passthrough).

`AppRouter` (`app/app-router.tsx`): `BrowserRouter` + `Suspense` → `Routes`:
public-маршруты, затем `<Route element={<ProtectedRoute isAllowed={Boolean(role)} />}>`
с `roleRoutes[role]` (заполняется по авторизации), `/403`, `*` → 404.

Тосты: `useToast()` из `@/shared/lib/contexts/toasts-context` → `getToast({message, type})`
(рендер через `Toast` + `withPortal` из UI-кита). Никаких сторонних toast-либ.

Онбординг-черновик (до входа) — `@/features/onboarding-draft` (чтение/запись,
ключи — sessionStorage, см. слайс). Сохранение в аккаунт — после входа.

---

## Роуты и доступы

Единый реестр: `src/shared/config/router/router-configs/routes-data/` —
`public-routes.tsx` (с `publicRoutesFullPaths`), `user-free-routes.tsx`, `user-pro-routes.tsx`
(с `roleRoutes`), `role-home.ts`. Страницы ленивые: `pages/**` экспортируют
`XxxPageAsync` (`lazy(() => import("./XxxPage"))`) через barrel.

Полную карту маршрутов и переходов бери из [`docs/idea/front-routes.md`](../../docs/idea/front-routes.md).
Единое написание `/onboarding/*`; `/tasks`, `/goals`, `/habits`, `/rewards`, `/hero`,
`/today`, `/party` и PRO-маршруты добавляем по мере реализации MVP
(`user-story-map.csv`, `business/1.md` §04).

---

## UI-политика (`packages/ui`)

Слои кита: `atoms` (button, text, input, icon, chip, checkbox, radio, radio-card,
toggle, select, textarea, skeleton, spinner, block, avatar, progress-bar, progress-circle)
→ `molecules` (toast, tabs, segment, tooltip, help-tip, empty-state, drop-zone,
copy-field) → `organisms` (modal, **scene** — 3D-сцена героя через R3F) →
`layouts` (flex, h-stack, v-stack) → `hocs` (with-portal) → `hooks`
(use-overlay, use-disclosure, use-click-outside, use-event-listener) → `libs`
(class-names, react: createStrictContext/useStrictContext).

- Новый UI-примитив — в `packages/ui`, со stories и CSS-модулем; экспорт через
  `packages/ui/src/<layer>/<name>/index.ts` и path-exports в `package.json#exports`.
- Токены — `tokens.css` (`--color-primary`, `--surface-*`, `--text-*`, `--sp-*`,
  `--layer-*`, шрифты `--font-*` и т.д.). Компоненты приложения не объявляют свои палитры.
- Проектные иконки: `packages/ui/src/atoms/icon/custom/lq-*-icon.tsx` (SVGR);
  lucide-иконки — напрямую из `lucide-react`.
- Storybook: `pnpm sb` (порт 6006) — визуальная проверка компонентов кита.

---

## API

`src/shared/api/api-instance.ts` — единственный axios-инстанс
(`baseURL: VITE_API_URL || "/api/v1"`, `withCredentials: true`, JSON). Сервисы —
`src/shared/api/modules/*` (`authService` и далее по домену); barrel — `api/index.ts`.
Коды/тексты ошибок — `api/error-codes.ts`. Мутации — через `useMutation` +
`queryClient.invalidateQueries`; тосты об ошибках — `useToast`.

Dev-прокси: `/api` → `LIFEQUEST_GATEWAY_URL` (default `http://localhost:3000`).
Env — только `VITE_*`; типы в `src/vite-env.d.ts`.

---

## Env

- `VITE_PORT` — порт dev-сервера (default 3001), `vite.config.ts`.
- `VITE_API_URL` — base URL API (default `/api/v1`).
- `LIFEQUEST_GATEWAY_URL` — dev-прокси `/api` (default `http://localhost:3000`).
- `.env*`-файлов в репо нет; локальные env — gitignored. Новые `VITE_*` объявлять
  в `src/vite-env.d.ts`.

---

## Замечание об именах пакетов (актуально с 13.12.2026)

Workspace-пакеты называются `@repo/ui`, `@repo/eslint-config`,
`@repo/typescript-config` (`packages/*/package.json#name`). Раньше `apps/frontend`
ошибочно ссылался на несуществующие `@lifequest/*`, из-за чего `pnpm install` падал
(`ERR_PNPM_WORKSPACE_PKG_NOT_FOUND`); ссылки исправлены на `@repo/*` во всех
манифестах, tsconfig'ах, eslint-конфиге и src-импортах. **Правило:** новый код
использует импорты `@repo/*`; алиас `@lifequest/*` в репо больше не существует.

---

## Границы действий агента

✅ **Без вопросов:** новые фичи/сущности/страницы по FSD; маршруты в `routes-data`;
новые компоненты приложения в `pages/`/`widgets/`/`features/`; сервисы в `api/modules`;
новые компоненты в `packages/ui` со stories; правки CSS-модулей на токенах.

⚠️ **Спросить:** цепочка провайдеров (`main.tsx`, `AppProvider`, `AppRouter`,
`AppLoader`); новые зависимости (`pnpm add`, особенно тяжёлые — three/R3F уже
заявлены в UI-ките); `vite.config.ts` (plugins/aliases/proxy); `tsconfig*.json`;
`eslint.config.js` / конфиги `packages/eslint-config`; токены `packages/ui/tokens.css`;
path-exports `packages/ui/package.json`; корневой `turbo.json`.

🚫 **Никогда:** стейт-менеджеры кроме TanStack Query; прямой axios/fetch вне `api/`;
hex-цвета вне токенов; `npm`/`yarn`; git без явной просьбы; нарушение FSD-границ;
удаление/переименование чужих публичных API без согласования.

---

## Workflow

1. Понять задачу → `Read`/`Grep` по связанным слайсам и `docs/idea` (маршруты, роли, MVP-истории).
2. Минимальный surface, по FSD и конвенциям кита.
3. `pnpm check-types` (или `pnpm exec tsc -b --noEmit`) — типы зелёные.
4. `pnpm test` (`--filter frontend` / `turbo run test`) — Vitest зелёный;
   для новой логики добавить/обновить тесты рядом со слайсом.
5. `pnpm build` — сборка зелёная; для правок в `packages/ui` затронуты и потребители.
6. `pnpm lint` — без warn'ов (`--max-warnings 0`).
7. Резюме со ссылками на файлы.

Тесты: Vitest 3 + jsdom + Testing Library в `apps/frontend` (конфиг `vitest.config.ts`,
setup `src/test/setup.ts`); верификация UI-кита дополнительно — Storybook.

---

## Reference

- **Бэкенд:** gateway `LIFEQUEST_GATEWAY_URL`, API по префиксу `/api/v1`
  (`VITE_API_URL`, объявлен в `src/vite-env.d.ts`); сессия — cookies
  (`withCredentials: true` в `api-instance.ts`), токенов в localStorage нет.
- **UI-кит:** `packages/ui` (`@repo/ui`), Storybook, R3F `Scene` для 3D-героя.
- **Продуктовые docs:** [`docs/idea/`](../../docs/idea) — routes, USM, правила доступа,
  герои и подписка.
- **Общие конфиги:** `packages/eslint-config` (`@repo/eslint-config`),
  `packages/typescript-config` (`@repo/typescript-config`) — из e-soft-final
  (см. `README.md` корня).

---

## Документация агентов

- [`./rules/02-fsd-and-aliases.md`](./rules/02-fsd-and-aliases.md) — слои FSD,
  barrel-правила, границы импортов, алиасы.
- [`./rules/05-code-style.md`](./rules/05-code-style.md) — экспорт, именование,
  форматирование, ESLint.
