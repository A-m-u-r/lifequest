# LifeQuest на nedra-utmn.ru

## Какие записи добавить в Timeweb

Убедитесь, что регистрация домена завершена и домен делегирован на DNS-серверы Timeweb. Если используются другие NS, вносите записи у соответствующего DNS-провайдера. [Инструкция Timeweb](https://timeweb.com/ru/docs/domeny/resursnye-zapisi-domena-dns-zapisi/nastrojka-dns-zapisej/).

Имена в таблице указаны относительно зоны `nedra-utmn.ru`. Знак `@` означает сам домен. Если панель уже показывает суффикс зоны, вводите только имя слева от суффикса. TTL можно оставить по умолчанию. Значения TXT вставляйте одной строкой без внешних кавычек.

| Тип | Имя | Значение | Приоритет MX |
| --- | --- | --- | --- |
| A | `@` | `45.12.74.201` | — |
| A | `www` | `45.12.74.201` | — |
| TXT | `resend._domainkey` | `p=MIGfMA0GCSqGSIb3DQEBAQUAA4GNADCBiQKBgQDlRVqozzazzCYbXNFbkohgLfOCzu4tpObXWVyKM9rV7aUkjhxzHF62bij253Oj/P2nHqMiJG+g8vLBJ3wrXTQnwCvwn5913kjFXsQjqpgKj2Rkf7O5eOeQ+Z4u+D2YLkIVsHOihNLpHZda29Lys5PVLItL1I8cd0lgPnFxKWCOxQIDAQAB` | — |
| MX | `send` | `feedback-smtp.us-east-1.amazonses.com` | 10 |
| TXT | `send` | `v=spf1 include:amazonses.com ~all` | — |
| CNAME | `rsend` | `send.forge.rmta.net` | — |

Замените прежний адрес `155.212.139.140` у корня и www. Это переключит трафик с прежнего сервера на LifeQuest. Если www наследует адрес корня, достаточно изменить корень и проверить www. Сохраните MX и SPF Timeweb в корне зоны. Уберите устаревшую AAAA для сайта, если она ведёт на другой сервер. CNAME для www не может сосуществовать с A или AAAA с таким же именем. MX добавляется только на `send.nedra-utmn.ru`, существующие MX корня не затрагиваются. Имена `send` и `rsend` разные.

Почтовые записи получены из Resend именно для этого домена. Если удалить домен из Resend и добавить повторно, нужно заново сверить ключ DKIM.

## Что настроено на VPS

- Caddy обслуживает `nedra-utmn.ru` и резервный `lfquest.duckdns.org`. Для `www.nedra-utmn.ru` включено перенаправление на основной домен с сохранением пути. Сертификаты выпускаются автоматически после появления DNS. Конфигурация находится в `/opt/lifequest/Caddyfile`.
- Серверный файл `/root/lifequest/apps/backend/.env` ссылается на `/etc/lifequest/api.env`. Пароль SMTP уже задан. Не копируйте секреты в Git или во frontend.
- Сайт использует относительный адрес API `/api/v1`. Сборку фронтенда при смене домена обновлять не нужно.

Параметры API после подтверждения домена

```dotenv
BACKEND_PUBLIC_URL=https://nedra-utmn.ru
VITE_URL=https://nedra-utmn.ru
CORS_ORIGIN=https://nedra-utmn.ru,https://lfquest.duckdns.org
MAIL_HOST=smtp.resend.com
MAIL_PORT=465
MAIL_SECURE=true
MAIL_USER=resend
MAIL_FROM="LifeQuest <noreply@nedra-utmn.ru>"
```

До подтверждения работает тестовый отправитель Resend. Таймер `lifequest-verify-mail.timer` каждые пять минут проверяет A-запись сайта и почтовые записи. Когда они совпадут, служба запросит проверку в Resend. После статуса `verified` она заменит MAIL_FROM, перезапустит только API, проверит доступность каталога и отключит таймер. Проверка DNS не подтверждает доставку конкретного письма.

## Проверка на VPS

```sh
dig +short nedra-utmn.ru NS
dig +short nedra-utmn.ru A
dig +short www.nedra-utmn.ru A
dig +short resend._domainkey.nedra-utmn.ru TXT
dig +short send.nedra-utmn.ru MX
dig +short send.nedra-utmn.ru TXT
dig +short rsend.nedra-utmn.ru CNAME
curl -fsS https://nedra-utmn.ru/api/v1/catalog/heroes
systemctl list-timers --all lifequest-verify-mail.timer
journalctl -u lifequest-verify-mail.service -n 15 --no-pager
```
