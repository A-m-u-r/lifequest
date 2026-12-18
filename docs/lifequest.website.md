# LifeQuest на lifequest.website

## Какие записи добавить в Timeweb

Убедитесь, что регистрация домена завершена и домен делегирован на DNS-серверы Timeweb. Если используются другие NS, вносите записи у соответствующего DNS-провайдера. [Инструкция Timeweb](https://timeweb.com/ru/docs/domeny/resursnye-zapisi-domena-dns-zapisi/nastrojka-dns-zapisej/).

Имена в таблице указаны относительно зоны `lifequest.website`. Знак `@` означает сам домен. Если панель уже показывает суффикс зоны, вводите только имя слева от суффикса. TTL можно оставить по умолчанию. Значения TXT вставляйте одной строкой без внешних кавычек.

| Тип | Имя | Значение | Приоритет MX |
| --- | --- | --- | --- |
| A | `@` | `45.12.74.201` | — |
| CNAME | `www` | `lifequest.website` | — |
| TXT | `resend._domainkey` | `p=MIGfMA0GCSqGSIb3DQEBAQUAA4GNADCBiQKBgQDnUlyZh8leShz/8eWNKun25OPuHdczwUp5de4tl+nustiQ2mVRQEwPcAZu30/woh7HeC8i1SqnB0+uTHlRrkdrST/Sk41A/VHFGgVVA4PCsUAl64K+1TVY3qGmmKKfl5q+H5QuzlaDKiT0/Cxpmi3trgeAXQiBdG0Ujf+/KiOdXwIDAQAB` | — |
| MX | `send` | `feedback-smtp.us-east-1.amazonses.com` | 10 |
| TXT | `send` | `v=spf1 include:amazonses.com ~all` | — |
| CNAME | `rsend` | `send.forge.rmta.net` | — |

Замените парковочную A-запись, если она есть. Уберите устаревшую AAAA для сайта, если она ведёт на другой сервер. CNAME для www не может сосуществовать с A или AAAA с таким же именем. MX добавляется только на `send.lifequest.website`, существующие MX корня не затрагиваются. Имена `send` и `rsend` разные.

Почтовые записи получены из Resend именно для этого домена. Если удалить домен из Resend и добавить повторно, нужно заново сверить ключ DKIM.

## Что настроено на VPS

- Caddy обслуживает `lifequest.website` и резервный `lfquest.duckdns.org`. Для `www.lifequest.website` включено перенаправление на основной домен с сохранением пути. Сертификаты выпускаются автоматически после появления DNS. Конфигурация находится в `/opt/lifequest/Caddyfile`.
- Серверный файл `/root/lifequest/apps/backend/.env` ссылается на `/etc/lifequest/api.env`. Пароль SMTP уже задан. Не копируйте секреты в Git или во frontend.
- Сайт использует относительный адрес API `/api/v1`. Сборку фронтенда при смене домена обновлять не нужно.

Параметры API после подтверждения домена

```dotenv
BACKEND_PUBLIC_URL=https://lifequest.website
VITE_URL=https://lifequest.website
CORS_ORIGIN=https://lifequest.website,https://lfquest.duckdns.org
MAIL_HOST=smtp.resend.com
MAIL_PORT=465
MAIL_SECURE=true
MAIL_USER=resend
MAIL_FROM="LifeQuest <noreply@lifequest.website>"
```

До подтверждения работает тестовый отправитель Resend. Таймер `lifequest-verify-mail.timer` каждые пять минут проверяет A-запись сайта и почтовые записи. Когда они совпадут, служба запросит проверку в Resend. После статуса `verified` она заменит MAIL_FROM, перезапустит только API, проверит доступность каталога и отключит таймер. Проверка DNS не подтверждает доставку конкретного письма.

## Проверка на VPS

```sh
dig +short lifequest.website NS
dig +short lifequest.website A
dig +short www.lifequest.website CNAME
dig +short resend._domainkey.lifequest.website TXT
dig +short send.lifequest.website MX
dig +short send.lifequest.website TXT
dig +short rsend.lifequest.website CNAME
curl -fsS https://lifequest.website/api/v1/catalog/heroes
systemctl list-timers --all lifequest-verify-mail.timer
journalctl -u lifequest-verify-mail.service -n 15 --no-pager
```
