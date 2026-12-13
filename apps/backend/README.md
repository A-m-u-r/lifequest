# LifeQuest Backend

Fastify 5 + Drizzle ORM бэкенд LifeQuest. Архитектура повторяет монолит
e-soft (autoload-плагины, модули controller/service, `@repo/database` +
`@repo/schemas`, envalid-конфиг, tsup-сборка), но аутентификация — cookie-сессии
(фронтенд использует `withCredentials`, а не bearer-токены).

## Запуск

```sh
# Требования: Node ≥ 22.12, PostgreSQL на localhost:5434 (docker: lifequest-db),
# SMTP-писемщик на localhost:1026 (docker: lifequest-mailpit).

pnpm --filter backend db:migrate   # миграции (если ещё не применены)
pnpm --filter @repo/database db:seed  # герои, сферы, шаблоны, тарифы, документы
pnpm --filter backend dev          # http://localhost:3000, логи в stdout
```

Конфигурация — `.env` (см. `.env.example`): порт, префикс API (`/api/v1`),
`DATABASE_URL`, cookie-настройки, CORS-origins, SMTP.

## Скрипты

| Скрипт          | Что делает                                     |
| --------------- | ---------------------------------------------- |
| `dev`           | tsx watch, порт 3000                           |
| `build`         | tsup → `dist/`, затем копирование ассетов      |
| `start`         | запуск собранного `dist/serve.js`              |
| `test`          | vitest (unit + integration против реальной БД) |
| `test:coverage` | то же с отчётом v8                             |
| `check-types`   | tsc для `src` и `test`                         |
| `lint`          | eslint, 0 warnings                             |

## Структура

```
src/
  serve.ts            # входная точка, graceful shutdown
  app.ts              # сборка Fastify (autoload плагинов и роутов)
  libs/
    config/           # envalid-конфиги (app, cors, mail)
    error/            # HttpError-иерархия (400/401/403/404/409/500)
    utils/            # logger, Hash (bcrypt), коды/токены, даты
    mail/             # nodemailer + шаблон письма с кодом
    plugins/app/      # error handler, authenticate/authorize
    plugins/externals/# cookie, cors, helmet, rate-limit, swagger
  modules/            # auth, hero, task, goal, reward, streak,
                      # settings, onboarding, catalog, subscription, legal
  routes/             # HTTP-роуты под префиксом /api/v1
test/
  unit/               # утилиты, ошибки, схемы
  integration/        # сервисы против реальной БД (docker lifequest-db)
```

## Контракт с фронтендом

- Ответы — «сырой» JSON без конверта; ошибки — `{ "message": string }`.
- Сессия — httpOnly cookie `lifequest_session` (7 дней), в БД хранится только
  sha256-хэш токена.
- Почта подтверждается 6-значным кодом (30 минут); восстановление пароля —
  тем же механизмом. Письма уходят в mailpit (UI: http://localhost:8026).
- Игровые правила (XP easy=20/medium=40/hard=50, монеты = XP/2,
  уровень = 100 XP, бонус цели +50 XP/+25 монет, день завершён при ≥3 делах,
  заморозки 2/неделю, отпуск 1–14 дней) синхронизирована с
  `apps/frontend/src/shared/api/__mocks__`.

## Проверка живости

```sh
curl http://localhost:3000/api/v1/health        # {"status":"ok"}
open http://localhost:3000/docs                 # Scalar UI
```

Фронтенд без демо-режима: `pnpm --filter frontend dev` (проксирует `/api`
на `http://localhost:3000`). Демо-режим (`VITE_DEMO=true`) работает на
моках и бэкенд не трогает.
