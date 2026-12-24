# swaychikbot

Cloudflare Worker webhook для Telegram-бота. Команда `/start` запускає створення профілю українською: ім'я, вік, вибір статі кнопками «Хлопець» або «Дівчина», місто (необов'язково) та фото (необов'язково). Після профілю бот послідовно проводить 15-питальну анкету знайомств. Варіанти показуються на кнопках без літерних префіксів; у збережених даних код вибраного варіанта А–Д лишається для серверної обробки. У питаннях із варіантом «Інше» бот просить вписати власну відповідь. Анкета і прогрес діалогу зберігаються у Cloudflare KV.

## Підключення репозиторію до Cloudflare

1. У Cloudflare Dashboard відкрийте **Workers & Pages** → **Create application** → **Connect to Git** і виберіть репозиторій `swaychik/swaychikbot`, гілку `main`.
2. Налаштуйте збірку: коренева директорія — `/`, команда збірки — `npx wrangler deploy`. Файл конфігурації `wrangler.toml` і Worker `worker.js` уже є в репозиторії.
3. Відкрийте Worker → **Settings** → **Variables and Secrets** → **Add** → **Secret**. Назва: `SWAYCHIK_BOT`; значення — токен від BotFather. Збережіть і розгорніть Worker. Не додавайте токен до GitHub.
4. Скопіюйте адресу Worker виду `https://<назва>.<піддомен>.workers.dev`.
5. Встановіть Telegram webhook на `https://<адреса-worker>/webhook` методом `setWebhook` у Telegram Bot API. Токен використовується лише як частина URL-запиту до Bot API; не публікуйте цей URL. Наприклад, із термінала: `curl -X POST "https://api.telegram.org/bot<TOKEN>/setWebhook" -d "url=https://<назва>.<піддомен>.workers.dev/webhook"`.

Worker використовує secret binding `SWAYCHIK_BOT` для Telegram Bot API. Опційно можна додати Worker Secret `WEBHOOK_SECRET`, а при встановленні webhook передати його Telegram параметром `secret_token`; Worker тоді перевірятиме заголовок `X-Telegram-Bot-Api-Secret-Token`. Cloudflare KV namespace binding `PROFILES` зберігає стан анкети та зібрані профілі під ключами за Telegram user ID. Кореневий URL `/` показує, що Worker працює.
