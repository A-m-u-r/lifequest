# 05. Code-style

> База — `@repo/eslint-config` (`react-internal`: js.recommended + tseslint
> recommended + eslint-config-prettier + react/react-hooks/react-refresh/turbo,
> всё через `eslint-plugin-only-warn`; см. `apps/frontend/eslint.config.js`). Ниже —
> что важно помнить агенту. `pnpm lint` = `eslint . --max-warnings 0` — сборка падает
> на warn'ах.

## Экспорт

- **Страницы/виджеты** — `export default` + lazy-обёртка в barrel:
  ```tsx
  // LoginPage.tsx
  export default function LoginPage() { ... }
  // index.ts
  export { LoginPage } from "./LoginPageAsync"; // lazy(() => import("./LoginPage"))
  ```
- **Фичи/компоненты внутри слайса** — именованный экспорт по фактическому стилю слайса
  (`export function LoginForm`, `export function Email`); новые файлы — следи за соседями.
- **Хуки, утилиты, константы, типы** — именованный экспорт (`export const`, `export type`).

## Функции/компоненты

- React 19 + `jsx: react-jsx` — импортировать React-неймспейс **не нужно**. Импортировать
  конкретные API явно: `import {useEffect, useRef} from "react"`.
- **Не использовать** namespace-импорт `import * as React from "react"`.
- `import type {...}` для типов (обязательно при `verbatimModuleSyntax`).
- Функции — как в соседнем коде: `export function` для компонентов/хуков, стрелочные
  функции — для коротких утилит и колбэков.

## ESLint (HARD)

- `eslint-plugin-only-warn` — все правила переводятся в warn, но `--max-warnings 0`
  делает warn фатальным.
- `eslint-config-prettier` отключает конфликтующие форматтерные правила — формат решает
  Prettier, спорить с ним нельзя.
- `react-hooks/rules-of-hooks` и `react-hooks/exhaustive-deps` активны — следи за
  deps в `useEffect`/`useCallback`/`useMemo`.
- `react-refresh/only-export-components` — файл не должен смешивать компонент-экспорт
  с несвязанными экспортами (проверяется в UI-файлах кита; в приложении следи за тем же).
- `turbo/no-undeclared-env-vars` — новые `VITE_*`/env объявляй осознанно (default в
  `vite.config.ts` или `ImportMetaEnv` в `src/vite-env.d.ts`).
- `tseslint.configs.recommended` — запрет `any`-паттернов и т.п.; `any` — только в
  транспортном слое с обоснованием.

## Форматирование (Prettier)

- Конфиг `.prettierrc.json` в корне: `printWidth: 80`, `singleQuote: false` (двойные
  кавычки), `semi: true`, `trailingComma: "all"`, `tabWidth: 2`, `endOfLine: "lf"`.
- Команды: `pnpm format` (в `apps/frontend` — только `src/**`), корневой `pnpm format`
  по всему репо. `pnpm lint` формат не правит.
- Импорты сгруппированы: внешние → алиасы (`@/...`) → относительные.

## JSDoc и комментарии

- JSDoc на **русском** для экспортируемого (компоненты/хуки/helpers); в UI-ките —
  на английском (сложившийся стиль пакета).
- Комментарии объясняют **«почему»**, а не очевидное «что».
- TODO — с контекстом и ссылкой на задачу/историю (`TODO: connect the authentication API`).

## Именование

- Компоненты — PascalCase (`LoginForm`). Хуки — `useXxx` (`useLogin`). Сервисы —
  `xxxService` (`authService`). Константы/enum'ы — UPPER_SNAKE (`ErrorCodes`).
- Файлы: kebab-case для папок-слайсов и утилит (`login-content`, `local-storage.ts`),
  PascalCase для компонентов в `ui/` и страниц (`LoginForm.tsx`, `SelectHeroPage.tsx`),
  CSS-модули — `<Component>.module.css` рядом с компонентом.
- Слайсы — kebab-case (`select-hero-page`, `onboarding-draft`).

## Типы

- `strict` + `noUnusedLocals` + `noUnusedParameters` + `noFallthroughCasesInSwitch`
  - `verbatimModuleSyntax` + `isolatedModules`.
- Не использовать `any` без крайней нужды; предпочтение — конкретные типы/`unknown` с
  type-guard'ом. (В `authService` сейчас `any` — транспортный слой, не образец.)
- Для пропсов — `interface XxxProps` или `type Props = {...}` (в репо встречается оба;
  выбирай по соседнему коду слайса).
- Типы API-модели — в `features/*/model/types.ts` или `entities/*/types/`.

## Файлы

- Один файл — одна ответственность (антипаттерн: файл-гигант на 1000+ строк).
- Barrel `index.ts` — public API слайса; `*Async.tsx` — lazy-обёртки страниц/виджетов.
- Не оставлять мёртвый код и закомментированные блоки (кроме явных roadmap-TODO с
  пояснением).

## Тип-чек, тесты и сборка

```bash
pnpm check-types            # tsc -b --noEmit (в apps/frontend)
pnpm test                   # vitest run (src/**/*.{test,spec}.{ts,tsx})
pnpm build                  # tsc -b && vite build
pnpm lint                   # eslint . --max-warnings 0
```

Все четыре должны быть зелёными перед завершением задачи. Тесты: Vitest + jsdom +
Testing Library; новые файлы с логикой сопровождаются тестом рядом (`*.test.ts(x)`).
