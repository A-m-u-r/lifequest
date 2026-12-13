# 02. FSD-структура и алиасы

## Слои

```
src/
  app/        — вход, AppRouter, providers (QueryClientProvider, Toasts, AppLoader)
  core/       — инфра (HTTP, ws) — в LifeQuest не создана; см. «Отклонения»
  entities/   — доменные модели + их UI
  features/   — пользовательские фичи
  pages/      — страницы (маршруты)
  widgets/    — композиция сущностей/фич в самодостаточные блоки
  shared/     — переиспользуемое без домена: api, config, consts, lib, ui
```

Отклонения от базовой схемы (текущие реалии):

- **`core/` нет.** HTTP-инфра живёт в `src/shared/api/` (axios-инстанс + `modules/*`);
  глобального `ais`/`backend` нет — импортируй `api` из `@/shared/api`.
- **Стор-классов нет.** Серверное состояние — TanStack Query; `features/*/model/` содержит
  хуки (`useLogin.ts`) и типы, а не MobX-сторы.
- **Мобикс не используется** — нигде; клиентское состояние — `useState`/контекст.

## Структура слайса

Канон для `entities/` и крупных `features/`/`widgets/`:

```
entity-name/
  model/        — хуки/логика (useXxx.ts), типы, payload-типы
  types/        — типы (index.ts)
  consts/       — константы, словари (index.ts)
  ui/           — презентационные компоненты
  index.ts      — barrel: public API слайса
```

## Barrel — единственный public API

- Слайсы импортируются **только через `index.ts`**: `import {LoginPage} from
'@/pages/public/login-page'`, не вглубь (`.../login-page/LoginPage`).
  Это стабилизирует внутреннюю структуру.
- В `index.ts` экспортируем публичное: UI-компоненты, хуки, типы (`export type {...}`),
  константы. Lazy-варианты (`XxxPageAsync` через `lazy(() => import('./XxxPage'))`) —
  основной способ импорта страниц. Внутренние детали не экспортируются.
- Cross-import между слайсами одного слоя — через barrel, не вглубь.

## Алиасы путей (`tsconfig.app.json` + `vite.config.ts`)

Единственный алиас: **`@` → `src`** (`paths: {"@/*": ["./src/*"]}` в
`tsconfig.app.json` и `resolve.alias` в `vite.config.ts`).

| Путь           | На что           |
| -------------- | ---------------- |
| `@/app`        | `src/app`        |
| `@/pages/*`    | `src/pages/*`    |
| `@/widgets/*`  | `src/widgets/*`  |
| `@/features/*` | `src/features/*` |
| `@/entities/*` | `src/entities/*` |
| `@/shared/*`   | `src/shared/*`   |

Других алиасов нет (`@core`, `@entities`, `@hooks` не существуют) — не добавляй их
импорты; срезы (`@/shared/consts`, `@/shared/lib`) пишутся через тот же `@`.

UI-кит — отдельный workspace-пакет: импорты только по path-exports
`@repo/ui/atoms/*`, `@repo/ui/layouts/*`, ... (см. `packages/ui/package.json`);
глубокие пути (`@repo/ui/src/...`) запрещены.

## Границы импортов (HARD)

- `shared/` **не импортирует** из `entities/`/`features/`/`pages/`/`widgets/`.
- `entities/` **не импортирует** из `features/`/`pages/`/`widgets/`. (Entity может импортировать
  другой entity через barrel — `@/entities/*` — если доменно связано.)
- `features/` **не импортирует** из `pages/`.
- `widgets/` собирает `entities/`/`features/`/`shared/`; `pages/` собирает `widgets/`+
  `features/`+`entities/`+`shared/`.
- `app/` — верхний слой композиции; импортирует всё.
- `core/` — изолирован; не зависит от FSD-слоёв (только от внешних либ и `shared/types` для
  глобальных деклараций).

## Типы в barrel

При `verbatimModuleSyntax` (включён) — экспорт типов строго через `export type {...}` и
импорт через `import type {...}`. Смешанный реэкспорт типа без `type` — ошибка сборки.

## Чего избегать

- Гигантских файлов: один файл — одна ответственность (один стор / один компонент).
- Глубоких относительных импортов (`../../../`) — использовать алиасы.
- Экспорта внутренностей слайса в обход `index.ts`.
- Бизнес-логики в `ui/` — она в `model/`; `ui/` только презентация (+ чтение observable).
