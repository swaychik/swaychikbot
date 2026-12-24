# swaychikbot

Cloudflare Worker webhook для Telegram-бота: на команду `/start` відповідає `Привіт`.

## Розгортання

1. Встановіть Wrangler і авторизуйте його у своєму Cloudflare-акаунті.
2. З каталогу репозиторію виконайте `npx wrangler deploy`.
3. Додайте токен бота як секрет Worker: `npx wrangler secret put TELEGRAM_BOT_TOKEN`.
4. (Рекомендовано) Задайте власний секрет webhook: `npx wrangler secret put WEBHOOK_SECRET`.
5. Встановіть webhook через Telegram Bot API, використавши адресу `https://swaychikbot.<ваш-піддомен>.workers.dev/webhook` та такий самий секрет у параметрі `secret_token`. Не публікуйте URL із токеном.

Worker перевіряє секрет заголовка Telegram, якщо `WEBHOOK_SECRET` задано. Кореневий URL `/` надає просту перевірку доступності. Конфігурація Wrangler міститься у `wrangler.toml`.
