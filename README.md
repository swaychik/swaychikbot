# swaychikbot

Cloudflare Worker webhook для Telegram-бота: на команду `/start` відповідає `Привіт`.

## Підключення репозиторію до Cloudflare

1. У Cloudflare Dashboard відкрийте **Workers & Pages** → **Create application** → **Connect to Git** і виберіть репозиторій `swaychik/swaychikbot`, гілку `main`.
2. Налаштуйте збірку: коренева директорія — `/`, команда збірки — `npx wrangler deploy`. Файл конфігурації `wrangler.toml` і Worker `worker.js` уже є в репозиторії.
3. Після першого успішного розгортання відкрийте Worker → **Settings** → **Variables and Secrets** → **Add** → **Secret**. Назва: `TELEGRAM_BOT_TOKEN`; значення — токен від BotFather. Збережіть і за потреби повторно розгорніть Worker. Не додавайте токен до GitHub.
4. Скопіюйте адресу Worker виду `https://<назва>.<піддомен>.workers.dev`.
5. Встановіть Telegram webhook на `https://<адреса-worker>/webhook` методом `setWebhook` у Telegram Bot API. Токен використовується лише як частина URL-запиту до Bot API; не публікуйте цей URL. Наприклад, із термінала: `curl -X POST "https://api.telegram.org/bot<TOKEN>/setWebhook" -d "url=https://<назва>.<піддомен>.workers.dev/webhook"`.

Worker використовує secret binding `TELEGRAM_BOT_TOKEN` для відповіді на `/start`. Опційно можна додати Worker Secret `WEBHOOK_SECRET`, а при встановленні webhook передати його Telegram параметром `secret_token`; Worker тоді перевірятиме заголовок `X-Telegram-Bot-Api-Secret-Token`. Кореневий URL `/` показує, що Worker працює.
