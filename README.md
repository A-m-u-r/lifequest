# LifeQuest

Монорепозиторий на pnpm и Turborepo. Требуется Node.js 22.12+. Менеджер пакетов — pnpm 10.34.9.

## Структура

- `apps/frontend` — Vite + React + TypeScript.
- `packages/ui` — общий UI-пакет с компонентом Button.
- `packages/eslint-config` — общие ESLint-конфиги из e-soft-final.
- `packages/typescript-config` — общие TypeScript-конфиги из e-soft-final.

Frontend: `src/app` (включая `layouts` и `providers`), `pages`, `widgets`,
`features`, `entities`, `shared`, `assets`; статические файлы — `public`.

## Запуск

```sh
pnpm install
pnpm dev
```

Frontend доступен на http://localhost:3001.

Инструкции по запуску приложения и локальной модели ИИ в Docker находятся в
[configs/README.md](configs/README.md).

```sh
pnpm lint
pnpm check-types
pnpm build
```

Исходные общие конфиги: https://github.com/kyzne4ik/e-soft-final.

## Storybook

Из корня проекта:

```sh
pnpm sb
```

Открыть http://localhost:6006. Истории компонентов хранятся рядом с ними
в файлах `*.stories.tsx` (lowercase/kebab-case). Документация и controls
генерируются автоматически.

```sh
pnpm build-sb
```

Статическая сборка: `packages/ui/storybook-static`.

### Обновление существующей базы перед миграцией 0004

Сохраните резервную копию. На старой схеме проверьте журнал и расходы до запуска миграции.

```sql
SELECT user_id, entry_key, count(*) FROM ledger_entries
GROUP BY user_id, entry_key HAVING count(*) > 1;

SELECT u.id FROM users u
WHERE (SELECT coalesce(sum(coins), 0) FROM ledger_entries WHERE user_id=u.id)
    < (SELECT coalesce(sum(cost), 0) FROM reward_exchanges WHERE user_id=u.id);
```

Если получены строки, сначала сверьте исходные выполнения, бонусы и выданные купоны. Уникальное ограничение остановит миграцию на дублях. Автоматическое удаление старых начислений может лишить пользователя уже потраченных монет. На чистой БД используйте все миграции по порядку.

После обновления удаление дела или цели сохраняет заработанное. Отмена отметки снимает награду только при достаточном остатке. Для повтора POST создания передавайте прежний UUID в Idempotency-Key с теми же данными. Обмен использует отдельный exchangeId. Напоминания работают в активном приложении в часовом поясе браузера. Для отправки писем настройте MAIL_HOST, MAIL_PORT, MAIL_SECURE, MAIL_USER, MAIL_PASSWORD и MAIL_FROM в окружении API.
