# LifeQuest — запуск через Docker

Всё поднимается одной командой из корня репозитория.

## Что нужно

- Docker с compose v2
- Node.js ≥ 22.12.0 (для локальной разработки без Docker)
- Свободные порты: 5434 (Postgres), 3000 (backend), 3001 (frontend), 1026/8026 (mailpit), 11434 (локальный ИИ)
- Для модели Qwen3:4b — около 2,5 ГБ свободного места и достаточный запас оперативной памяти

## Запуск

```sh
docker compose up -d --build
docker compose exec ai ollama pull qwen3:4b
```

Вторая команда один раз скачивает модель для составления планов и оценки дел.
Модель хранится в Docker-томе и используется локально; запросы к ней не
отправляются в облачный сервис. До загрузки модели приложение работает, но
создание планов с ИИ недоступно и в формах предлагается ручной вариант.
Генерация на процессоре может занять около минуты.

Что стартует (порядок):

1. **postgres** — PostgreSQL 17, порт `localhost:5434`
2. **migrations** — применяет drizzle-миграции (одноразово, завершается)
3. **seed** — загружает справочники: герои, сферы, шаблоны, тарифы, документы (идемпотентен)
4. **mailpit** — SMTP `localhost:1026`, веб-UI `http://localhost:8026` (письма с кодами)
5. **ai** — локальный Ollama, `http://127.0.0.1:11434`, модель Qwen3:4b
6. **backend** — Fastify API, `http://localhost:3000`, документация `http://localhost:3000/docs`
7. **frontend** — React + Caddy, `http://localhost:3001`, проксирует `/api/v1` → backend

Проверка:

```sh
curl http://localhost:3000/api/v1/health        # {"status":"ok"}
curl http://localhost:3001/api/v1/catalog/heroes
```

Открыть `http://localhost:3001`, зарегистрироваться, код подтверждения — в mailpit (`http://localhost:8026`).

## Переменные окружения (все опциональны, есть дефолты)

| Переменная | Дефолт | Что значит |
|---|---|---|
| `POSTGRES_USER` / `POSTGRES_PASSWORD` / `POSTGRES_DB` | lifequest / lifequest_dev / lifequest | учётка БД |
| `POSTGRES_PORT` | 5434 | порт Postgres на хосте |
| `BACKEND_PORT` | 3000 | порт API на хосте |
| `BACKEND_JWT_SECRET` | lifequest-change-me | **обязательно поменять вне локальной машины** |
| `FRONTEND_PORT` | 3001 | порт фронтенда на хосте |
| `MAILPIT_SMTP_PORT` / `MAILPIT_UI_PORT` | 1026 / 8026 | порты mailpit |
| `CORS_ORIGIN` | http://localhost:3001 | разрешённые origin фронтенда |
| `MAIL_FROM` | LifeQuest \<noreply@lifequest.dev\> | отправитель писем |
| `APP_ENV` / `LOG_LEVEL` | production / info | режим и уровень логов backend |
| `AI_MODEL` | qwen3:4b | название предварительно скачанной модели Ollama |

Пример с другими портами:

```sh
POSTGRES_PORT=65432 BACKEND_PORT=4000 FRONTEND_PORT=4001 docker compose up -d --build
```

## Остановка

```sh
docker compose down        # остановить, данные сохранить
docker compose down -v     # остановить и удалить данные БД, писем и скачанную модель
```

## Структура

```
docker-compose.yml              # корень: подключает конфиги ниже
configs/
  docker-compose.postgres.yml   # PostgreSQL
  docker-compose.migrations.yml # drizzle migrate + seed (одноразовые job-сервисы)
  docker-compose.mailpit.yml    # SMTP-ловушка для писем
  docker-compose.ai.yml         # локальный Ollama и том для модели
  docker-compose.backend.yml    # Fastify API
  docker-compose.frontend.yml   # React + Caddy (прокси /api → backend)
  docker/
    backend/Dockerfile          # node:22 + pnpm, собирает backend (tsup)
    frontend/Dockerfile         # сборка Vite + раздача через Caddy
    frontend/Caddyfile          # статика + reverse_proxy /api → backend:3000
```

## Локальная разработка без Docker

Инфраструктуру можно поднять контейнерами, а приложения запустить из исходников:

```sh
docker run -d --name lifequest-db -e POSTGRES_USER=lifequest -e POSTGRES_PASSWORD=lifequest_dev -e POSTGRES_DB=lifequest -p 5434:5432 postgres:17-alpine
docker run -d --name lifequest-mailpit -p 1026:1025 -p 8026:8025 axllent/mailpit

pnpm --filter @repo/database db:migrate   # миграции
pnpm --filter @repo/database db:seed      # справочники
pnpm --filter backend dev                 # API на :3000
pnpm --filter frontend dev                # фронт на :3001 по умолчанию, порт задаёт VITE_PORT (проксирует /api → :3000)
```

Коды подтверждения — в mailpit: `http://localhost:8026`.
Для ИИ в локальном backend укажи `AI_BASE_URL=http://127.0.0.1:11434` и запусти
сервис `ai` из Docker Compose; сначала скачай модель командой выше.
## Watch-режим (разработка в Docker)

Чтобы контейнеры пересобирались и перезапускались при изменении кода:

```sh
docker compose watch backend frontend
```

Команда работает в foreground: отслеживает `apps/backend`, `packages/database`,
`packages/schemas` (для backend) и `apps/frontend`, `packages/ui` (для frontend);
при изменении — пересобирает multistage-образ (зависимости кэшируются слоем,
перебирается только код) и пересоздаёт контейнер. Остановка — Ctrl+C.

Dockerfiles разнесены на два этапа (build → runtime): в рантайм-образ попадают
только собранный `dist` и прод-зависимости, без исходников и dev-инструментов.
