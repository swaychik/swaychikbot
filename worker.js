const START_TEXT = "Створення профілю\nЯк тебе називати?";

// /start: text only (no photo) with two ways to get acquainted.
// Telegram buttons hold one plain line, so the description is shown after the choice.
const START_MENU_TEXT = [
  "<b>Привіт! Радий тебе бачити</b>",
  "",
  "Тут ти можеш знайти нових друзів, познайомитися з цікавими людьми та поспілкуватися з тими, хто тебе розуміє.",
  "",
  "<b>Як ти хочеш знайомитися?</b>",
].join("\n");

const START_MENU_KEYBOARD = { inline_keyboard: [
  [{ text: "🤝 Мені складно знайомитися", callback_data: "mode:shy" }],
  [{ text: "👥 Я відкритий до знайомств", callback_data: "mode:open" }],
] };

const WELCOME_TEXT = "<b>То з чого почнемо?</b>";

const MODE_TEXT = {
  shy: "🤝 <b>Мені складно знайомитися</b>\nДля сором'язливих і несоціальних людей, яким потрібен комфортний початок спілкування.",
  open: "👥 <b>Я відкритий до знайомств</b>\nДля тих, хто легко знайомиться та хоче розширити своє коло спілкування.",
};

// Lucide "heart-handshake" and "users-round" (ISC license) as a custom emoji
// pack: Telegram buttons can show only custom emoji as icons. Telegram allows
// that only if the bot owner has Premium, otherwise the plain emoji stay.
const ICONS = [
  { emoji: "🤝", png: "iVBORw0KGgoAAAANSUhEUgAAAGQAAABkCAYAAABw4pVUAAAACXBIWXMAAAsTAAALEwEAmpwYAAAIg0lEQVR42u1daWxVRRS+xcpWBKllkUVAUAR31mA1RkBRsSIRWUQxoJKiGFRArWIiSghUUUQxgDFYMWJRSFQIWhCrIFhQrLaIYAvUBWRfVBZBxjPhkDyay5tz5s7cd1+Zk3wJP8rMmfnufTNnvZ7nxIkTJ06cOHHixIkTJ06cOHHixImTU0QIURPQHpAFGAV4EjACMBxwP6A7oFEC9GoM6IE6SF1Gom6PAm4HXCp1ryoE3AyYDigDHBc02QVYBhgDaG1BrzaAJwCFgN1EnaTu5biWW5KKIFC2E+B9wN/CjBTjE1s3gE71ADmAHwzpJNeWD+gcZSKuBXzCeBO4cgAwCVCfodM5SOYeYU9WyJ/hKBHRDPCpCE/2ArIBKXF0SsHzaW+Iesk9aJZoMu5i/A6bls8ATXx0agj4OEE67ZMXg0QQUQvwgUi87JAXhxi9bgXsjIBecm9qhUVGHcASER05BrgXMADwb4T0+lJeJmyT0Qiw1tABXY741cBGHkMEkSOATTF67TewzrXWbCt8M37UUOo/wGrAs4BM+RvvM/bZaIDJpzzP8q0o1t6ZDegPaCd18NGrAeAawDhAEa6FK/KqnWaajBSNM+MfwKuAFhrzSYL6Ar6zQMRqtMBTNfS6ADBVw8aaF+9WqEPI04zJpR0yE5Bh6EGQm7fFABGbAb0N7UcGrpFjc+WYIqMb41X9HdDLws+ltLTfCUDG7CCWfhy9euGaqT/d3YJOWA3wLXHCEj+7wPAGjGISIZ/gkZZ1agIoJeqzRu5pkMkeJE70DSA9hCv3ZObNa1hIpkA6HvoUGaY7SV00vFRS4XdzsnCpeJlrm4RsLDfEK7xK/pQ+Np0JHiIMfgjQMQQyXmOQcRQwKEGupI6AgwQds3UG/54w8DjLC5Rn2AwGGdLA7Jdg/944isHIHbQrYdBym4EaJOMtpqXdNwLe7xqAjQR9O3EGnU4YcJDFRZ3FvOYeNmVjGNJ/MEHn1zkDrlMMth1Q3SIZcxlkHLRh+xh4S1QXolLOFU5lgeZaXMwUpnumh+ZFoRMmMryEb2MeRiQfAVxmYB0vEgzFdMpAWYSNyLRExhAGGX8Brtcw4qR/bSthfOmumahrX2FIWyW9KQONJ1x1a1hyj+wikrGf81BgQG0SvlE6IeMcrjMSs24OK8Z+jjLQTFVQ39LbMZ6xQV0Z4zZFD29QKeAkWODcKxVjzqAMMl8xyFxLV9xthE3Zzbkuwt9eAfjDoOteXmdbMebPV4z3IWWQQmPXNbrinYlkXMUY80pL8fUKKikE86GQMkixYpAJFggZTdiIrAiQwSJF7pVinGLKYr5SDDLNAiEqx+GGCJERewtrpdDlFcUYKykLWqAY5D0LhMxRzPmRRTI2Yh7XQnzyjZGCgbF4soiyqFmKQZZbIOSNoE+SBhmrAF18xunOCDjFJYVwHr9L2ZwXwrZDMCNF5VK/0CAZ8+KtAXOClwYhBW+OBxT/byJlc+4gKHCdYUIo3oGv/QI7GIPgkJFPMfLQmFyiSwr8uwPh/9xJzahQ+bKmGCakNjGwU4ZJ1F2k2wT9RQdNkxGAlM0nE+Okv4/w9y2pipQQksxqGiYl3/KtKF8zF4tLygoMf6sM0q0cJaYRJh5imJD2BtJBjZIRgJT1hL+Zyo0Nq2SThcN9RtTICECKSrpyFVhDGHS0Z74usShqZFQiZakBvTawU0uJOVn7dHJ3Cd7ZDQYWnWeSDMOkDNWZOI0YyFkWKBvPf+5zhX6ZnDyHxoRQsLRGU79yv0x705mLYy3F1h8gJp+dlKVhVcbi1VtH7gu6KaXE5LQbLda7D8bEhx0+cen1GBfP9LzQkxm2M8n4PHBZAmZ4C2K8onVI9Y0tAOfLBybB2SWbmQkZbUxNPIs46S9yozwvabtPyEKh+pSnGMv7OBVVD5suZysT9LKE85KMiAy8lR3CNexEh2dqAA+11ZCFh7V21OLMIq0M78SQkRbnnCyo/MbjmcYpiygxXmMYo8wIhiJfhFarHWxNYwmZkQvQWZiH5QRU2UZ2IAZYwEyGQots5HAZXk+BsNebpUMYC6jOtFQXR/lNQcPWtMgEuZvCXEQdDIFy7t9pESVkvGEy5DnbJxELqc/sP7XcRiWsofrA34S5Nh/9E7mYRkxHYBE3HTOkdbQ30D1ibyRqVMSJ7gYVzP4fGREkJVsE62nSNkqLuZiZQ1uSiIaXhHPxKJOInwADTXu7TTaXrGCGOZtGbA2qcMM6LO6RTTTbJYPV2xL9/VQpMx3gCqB7KiGDZbjnJZ+DrhnzoN9i2kuMttJATNbIpVRawd/cJkxUPEWUlMaEwlFRqWlNW4MdFfyarM05XaQO03YomSLNvSR2ZTcglDZU9vuYKLZcrIgoXuSTYUPRs9Tzkr+7dToz9izd3lcHmK+VoLVJWospPZy3+BnPqxo93+thXi5V9vhlpRPn6mnJUbg/igZt0Dt+IXMDMjXmucQSIaM9r+p9HaE209Ut69Bv0JhnlWEyChMdu7f9xYSFwmLbDDRQTXXb/jnZwtG6NsJ8wYstZDHnGGCADPmmNfC8M+PjLqnMBjNHSMUtp1YvbRX68YwJUY902ur687bgdYq722Jodg9mkrT0vDP3M0jVmDH6Y9REZcJVuxhdK4/Jy4N2vm0VJCUFO/QIRv/bbEI0U9X45Sm3+/E3MVfw+vGOCtgRr5/bdTUpzzN/9yfHZrSgrZNLPLjruR2nkZKjEctejF/c2Uf8PwVup3mkPG7x42JSerpd1mvkbIOUJW53g7VbNVkqvdtYjcYZTMo9hr4tdVSng6kTf1J6MA7s0yU+93E7aZaUy5mBLhHziaO2bgftWfWDxIlun8cVhuNq/I5Vitu5cMhpDhiGxqQspHlTnOj1NVRY/tKPEydOnDhx4sSJEydOnFQl+R8krmklIxILPwAAAABJRU5ErkJggg==" },
  { emoji: "👥", png: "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" },
];

async function getIconIds(env, userId) {
  const saved = await env.PROFILES.get("icon_ids", "json");
  if (saved) return saved;
  const token = env.SWAYCHIK_BOT || env.TELEGRAM_BOT_TOKEN;
  const me = await telegram(env, "getMe", {});
  const name = `lucide_icons_by_${me.result.username}`;
  let set;
  try {
    set = await telegram(env, "getStickerSet", { name });
  } catch {
    const form = new FormData();
    form.set("user_id", String(userId));
    form.set("name", name);
    form.set("title", "Lucide icons");
    form.set("sticker_type", "custom_emoji");
    form.set("needs_repainting", "true"); // follows the button text color
    form.set("stickers", JSON.stringify(ICONS.map((icon, i) => ({ sticker: `attach://icon${i}`, format: "static", emoji_list: [icon.emoji] }))));
    ICONS.forEach((icon, i) => form.set(`icon${i}`, new Blob([Uint8Array.from(atob(icon.png), (c) => c.charCodeAt(0))], { type: "image/png" }), `icon${i}.png`));
    const response = await fetch(`https://api.telegram.org/bot${token}/createNewStickerSet`, { method: "POST", body: form });
    if (!response.ok) throw new Error(`createNewStickerSet failed ${await response.text()}`);
    set = await telegram(env, "getStickerSet", { name });
  }
  const ids = set.result.stickers.map((sticker) => sticker.custom_emoji_id);
  await env.PROFILES.put("icon_ids", JSON.stringify(ids));
  return ids;
}

async function sendStartMenu(env, chatId, userId) {
  const options = { parse_mode: "HTML", reply_markup: START_MENU_KEYBOARD };
  try {
    const ids = await getIconIds(env, userId);
    const reply_markup = { inline_keyboard: START_MENU_KEYBOARD.inline_keyboard.map(([button], i) => (
      [{ ...button, text: button.text.replace(`${ICONS[i].emoji} `, ""), icon_custom_emoji_id: ids[i] }]
    )) };
    const sent = await deliverText(env, chatId, null, START_MENU_TEXT, { ...options, reply_markup });
    // Telegram may drop the icons silently: put the emoji back then.
    if (!sent?.reply_markup?.inline_keyboard?.[0]?.[0]?.icon_custom_emoji_id) {
      await telegram(env, "editMessageReplyMarkup", { chat_id: chatId, message_id: sent.message_id, reply_markup: START_MENU_KEYBOARD });
    }
    return sent;
  } catch (error) {
    console.error("custom icons unavailable:", error.message);
    return deliverText(env, chatId, null, START_MENU_TEXT, options);
  }
}

// "Зареєструватися" is shown only to users who have no profile yet.
function welcomeKeyboard(hasProfile) {
  const rows = [];
  if (hasProfile) rows.push([{ text: "Мій профіль", callback_data: "show_profile" }]);
  else rows.push([{ text: "Зареєструватися", callback_data: "welcome_register" }]);
  rows.push([{ text: "За інтересами", callback_data: "search_interests" }]);
  rows.push([{ text: "За анкетою", callback_data: "search_survey" }]);
  rows.push([{ text: "Рандом", callback_data: "search_random" }]);
  return { inline_keyboard: rows };
}

async function sendWelcome(env, chatId, userId, source = null) {
  const mode = await env.PROFILES.get(`mode:${userId}`);
  const text = MODE_TEXT[mode] ? `${MODE_TEXT[mode]}\n\n${WELCOME_TEXT}` : WELCOME_TEXT;
  const profile = await getProfile(env, userId);
  const reply_markup = welcomeKeyboard(!!profile);
  await deliverText(env, chatId, source, text, { parse_mode: "HTML", reply_markup });
}

async function startRegistration(env, chatId, userId) {
  const state = { step: "name", profile: { telegram_user_id: userId } };
  await env.PROFILES.put(`state:${userId}`, JSON.stringify(state));
  const sent = await telegram(env, "sendMessage", { chat_id: chatId, text: START_TEXT, reply_markup: MAIN_MENU });
  if (sent.result?.message_id) { state.promptMessageId = sent.result.message_id; state.promptHasPhoto = false; await env.PROFILES.put(`state:${userId}`, JSON.stringify(state)); }
}
// No bottom reply keyboard at all. The old panel is removed with
// ReplyKeyboardRemove, and "Мій профіль" / "Моя анкета" live only in
// the "Меню" button next to the input field as /profile and /survey
// commands (registered via setMyCommands below). Nothing pops up
// automatically; the user opens the menu themselves.
const MAIN_MENU = { remove_keyboard: true };

const BOT_COMMANDS = [
  { command: "start", description: "Почати або створити профіль" },
  { command: "profile", description: "Мій профіль" },
  { command: "survey", description: "Моя анкета" },
  { command: "stop", description: "Завершити чат" },
];

// Sends a message with ReplyKeyboardRemove, which clears any bottom
// reply keyboard the client currently shows (including the old
// "Скинути профіль" / "Скинути анкету" buttons).
async function sendMainMenu(env, chatId, text) {
  await telegram(env, "sendMessage", { chat_id: chatId, text, reply_markup: MAIN_MENU });
}

// Bump this whenever the bottom keyboard layout or the command list
// changes. Existing users are migrated automatically (see
// ensureMainMenu) without /start.
const BOT_VERSION = "menu-v11-commands-always"; // bump to force migration; also shown in /menu reply

// Registers the current bot commands (no /menu) for the "Меню" button
// and, once per user per BOT_VERSION, removes the old bottom reply
// keyboard. Commands are registered on EVERY interaction: Telegram
// keeps the last registered list per bot, and a stale KV flag must
// never leave an outdated list (with /menu) in the client.
async function registerBotCommands(env) {
  try {
    await telegram(env, "setMyCommands", { commands: BOT_COMMANDS });
  } catch (error) {
    console.error("setMyCommands failed:", error);
  }
}

async function ensureMainMenu(env, chatId, userId) {
  try {
    await registerBotCommands(env);
    const seen = await env.PROFILES.get(`menu:${userId}`);
    if (seen === BOT_VERSION) return;
    await sendMainMenu(env, chatId, "Старе нижнє меню прибрано. Тепер «Мій профіль» і «Моя анкета» відкриваються кнопкою «Меню» біля поля повідомлення.");
    await env.PROFILES.put(`menu:${userId}`, BOT_VERSION);
  } catch (error) {
    console.error("ensureMainMenu failed:", error);
  }
}

// Inline buttons shown right under the profile card.
// "Моя анкета" is not duplicated here: it is in the "Меню" button
// next to the input field as the /survey command.
const PROFILE_BUTTONS = {
  inline_keyboard: [
    [{ text: "Редагувати профіль", callback_data: "edit_profile_menu" }],
    [{ text: "Видалити профіль", callback_data: "delete_profile_request" }],
    [{ text: "Назад", callback_data: "welcome_back" }],
  ],
};

// Inline buttons under the survey view: edit the survey, or go back
// to the profile. Deleting the profile belongs to the profile.
const SURVEY_BUTTONS = {
  inline_keyboard: [
    [{ text: "Редагувати анкету", callback_data: "edit_survey_menu" }],
    [{ text: "Назад", callback_data: "show_profile" }],
  ],
};

function escapeHtml(value) {
  return String(value ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function parseBirthdate(value) {
  const text = String(value || "").trim();
  let day; let month; let year;
  const dotted = text.match(/^(\d{2})\.(\d{2})\.(\d{4})$/);
  const dashed = text.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (dotted) { day = Number(dotted[1]); month = Number(dotted[2]); year = Number(dotted[3]); }
  else if (dashed) { year = Number(dashed[1]); month = Number(dashed[2]); day = Number(dashed[3]); }
  else return null;
  if (year < 1920) return null;
  const date = new Date(year, month - 1, day);
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return null;
  if (date > new Date()) return null;
  return { day, month, year };
}

function formatBirthdate(parsed) {
  return `${String(parsed.day).padStart(2, "0")}.${String(parsed.month).padStart(2, "0")}.${parsed.year}`;
}

function calcAge(parsed) {
  const now = new Date();
  let age = now.getFullYear() - parsed.year;
  const monthDiff = now.getMonth() + 1 - parsed.month;
  if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < parsed.day)) age -= 1;
  return age;
}

function ageWord(age) {
  const n = Math.abs(age) % 100;
  const d = n % 10;
  if (n > 10 && n < 20) return "років";
  if (d > 1 && d < 5) return "роки";
  if (d === 1) return "рік";
  return "років";
}

function birthdateAgeText(value) {
  if (!value) return "";
  const parsed = parseBirthdate(value);
  if (!parsed) return String(value);
  const age = calcAge(parsed);
  return `${formatBirthdate(parsed)} (${age} ${ageWord(age)})`;
}

function setBio(profile, value) {
  profile.bio = value;
  profile.description = value;
}

// Interests offered in the profile (no emojis). Each category has a
// short id used in callback_data ("interest:<categoryId>:<index>").
const INTEREST_CATEGORIES = [
  { id: "games", title: "Ігри та технології", items: ["Мобільні ігри", "Комп’ютерні ігри", "PlayStation", "Xbox", "Minecraft", "Roblox", "PUBG", "Call of Duty", "Standoff 2", "Genshin Impact", "Кіберспорт", "Програмування", "Розробка ботів", "Штучний інтелект", "Технології"] },
  { id: "movies", title: "Кіно та розваги", items: ["Фільми", "Серіали", "Аніме", "Мультфільми", "Комедії", "Романтика", "Фантастика", "Детективи", "Дорами", "Netflix", "Marvel", "DC", "Документалістика", "Кінокритика", "Відеоблоги"] },
  { id: "travel", title: "Подорожі та світ", items: ["Подорожі", "Іноземні мови", "Європа", "Азія", "Японія", "Південна Корея", "Америка", "Моря та океани", "Гори", "Природа", "Міські прогулянки", "Кемпінг"] },
  { id: "creative", title: "Творчість", items: ["Фотографія", "Відеомонтаж", "Дизайн", "Малювання", "Графіка", "Анімація", "3D-моделювання", "Створення контенту", "Письменництво", "Поезія", "Архітектура", "Мода"] },
  { id: "sport", title: "Спорт та активність", items: ["Фітнес", "Тренажерний зал", "Футбол", "Баскетбол", "Волейбол", "Плавання", "Велосипед", "Мотоцикли", "Автомобілі", "Прогулянки", "Біг", "Єдиноборства", "Екстремальний спорт"] },
  { id: "animals", title: "Тварини та природа", items: ["Коти", "Собаки", "Коні", "Птахи", "Акваріуми", "Домашні тварини", "Ліс", "Садівництво", "Квіти", "Догляд за рослинами"] },
  { id: "food", title: "Їжа та кулінарія", items: ["Приготування їжі", "Випічка", "Піца", "Суші", "Солодощі", "Кава", "Чай", "Дегустації", "Ресторани", "Національні кухні"] },
  { id: "social", title: "Спілкування та характер", items: ["Щирі розмови", "Гумор", "Меми", "Флірт", "Романтика", "Ніжність", "Довгі переписки", "Нічні розмови", "Психологія", "Саморозвиток", "Філософія", "Нові знайомства", "Глибокі розмови", "Спільні прогулянки", "Домашній затишок"] },
  { id: "study", title: "Навчання та розвиток", items: ["Історія", "Наука", "Астрономія", "Географія", "Підприємництво", "Бізнес", "Фінанси", "Читання", "Освіта", "Вивчення мов"] },
];

const INTEREST_LIMIT = 20;
const LOOKING_FOR = ["Друга", "Подругу", "Дівчину", "Хлопця", "Спілкування"];

function profileLookingFor(profile) {
  return Array.isArray(profile?.looking_for) ? LOOKING_FOR.filter((item) => profile.looking_for.includes(item)) : [];
}

function lookingForKeyboard(profile, extraRow) {
  const selected = profileLookingFor(profile);
  const rows = LOOKING_FOR.map((item, i) => [{ text: selected.includes(item) ? `+ ${item}` : item, callback_data: `lf:${i}` }]);
  rows.push([{ text: "Готово", callback_data: "lf_done" }]);
  if (extraRow) rows.push(extraRow);
  return { inline_keyboard: rows };
}

function profileInterests(profile) {
  return Array.isArray(profile?.interests) ? profile.interests.filter((item) => typeof item === "string" && item.trim()) : [];
}

function interestCategory(id) {
  return INTEREST_CATEGORIES.find((category) => category.id === id) || null;
}

const SURVEY = [
  { q: "Який відпочинок тобі найбільше подобається?", a: ["Спокійний вечір удома.", "Прогулянки та подорожі.", "Зустрічі з друзями.", "Нові враження та пригоди.", "Інше."] },
  { q: "Що для тебе найважливіше в людині?", a: ["Чесність.", "Доброта.", "Почуття гумору.", "Розуміння та підтримка.", "Інше."] },
  { q: "Як ти зазвичай знайомишся з новими людьми?", a: ["Пишу першим (першою).", "Чекаю, поки напишуть мені.", "Легко знайомлюся наживо.", "Спочатку соромлюся, але потім відкриваюся.", "Інше."] },
  { q: "Що найбільше псує спілкування?", a: ["Брехня.", "Ігнорування.", "Зарозумілість.", "Постійні конфлікти.", "Інше."] },
  { q: "Яке спілкування тобі ближче?", a: ["Глибокі розмови про життя.", "Жарти та дуркування.", "Розмови про все потроху.", "Спокійне спілкування без зайвих слів.", "Інше."] },
  { q: "Що ти робиш, коли маєш поганий настрій?", a: ["Хочу побути наодинці.", "Шукаю людину для розмови.", "Відволікаюся на улюблені заняття.", "Роблю вигляд, що все добре.", "Інше."] },
  { q: "Що для тебе означає справжня дружба?", a: ["Бути поруч у складні моменти.", "Довіряти одне одному.", "Розуміти без зайвих пояснень.", "Проводити час разом і радіти життю.", "Інше."] },
  { q: "Як ти ставишся до нових знайомств?", a: ["Люблю знайомитися.", "Мені цікаво, але я сором'язливий (сором'язлива).", "Залежить від людини.", "Не дуже люблю нові знайомства.", "Інше."] },
  { q: "Що ти найбільше цінуєш у стосунках?", a: ["Вірність.", "Взаємну увагу.", "Довіру.", "Особистий простір.", "Інше."] },
  { q: "Яка риса найбільше схожа на тебе?", a: ["Спокійний (спокійна).", "Енергійний (енергійна).", "Чутливий (чутлива).", "Веселий (весела).", "Інше."] },
  { q: "Як ти реагуєш на чужу думку, яка відрізняється від твоєї?", a: ["Спокійно вислуховую.", "Намагаюся зрозуміти.", "Відстоюю свою позицію.", "Не люблю такі дискусії.", "Інше."] },
  { q: "Що тобі ближче в людях?", a: ["Відкритість.", "Скромність.", "Впевненість.", "Щирість.", "Інше."] },
  { q: "Як часто тобі хочеться спілкуватися з близькими людьми?", a: ["Щодня.", "Кілька разів на тиждень.", "Коли є спільні теми.", "Не люблю постійного спілкування.", "Інше."] },
  { q: "Що ти найбільше хочеш знайти тут?", other: false, a: ["Нових друзів.", "Людину для душевних розмов.", "Романтичні стосунки.", "Компанію для спільних інтересів.", "Поки просто хочу познайомитися."] },
  { q: "Яке ставлення до тебе тобі найбільше подобається?", a: ["Коли мене слухають.", "Коли проявляють ініціативу.", "Коли приймають таким (такою), яким (якою) я є.", "Коли не тиснуть і поважають мої межі.", "Інше."] },
];

let firebaseTokenCache = { token: "", expiresAt: 0 };

function base64Url(bytes) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
}

async function getFirebaseAccessToken(env, serviceAccount) {
  if (firebaseTokenCache.token && firebaseTokenCache.expiresAt > Date.now() + 60000) {
    return firebaseTokenCache.token;
  }
  const now = Math.floor(Date.now() / 1000);
  const enc = new TextEncoder();
  const header = base64Url(enc.encode(JSON.stringify({ alg: "RS256", typ: "JWT" })));
  const claim = base64Url(enc.encode(JSON.stringify({
    iss: serviceAccount.client_email,
    scope: "https://www.googleapis.com/auth/datastore",
    aud: serviceAccount.token_uri,
    iat: now,
    exp: now + 3600,
  })));
  const unsigned = `${header}.${claim}`;
  const pem = serviceAccount.private_key.replace(/-----BEGIN PRIVATE KEY-----|-----END PRIVATE KEY-----|\s/g, "");
  const keyBytes = Uint8Array.from(atob(pem), (char) => char.charCodeAt(0));
  const key = await crypto.subtle.importKey("pkcs8", keyBytes, {
    name: "RSASSA-PKCS1-v1_5", hash: "SHA-256",
  }, false, ["sign"]);
  const signature = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, enc.encode(unsigned));
  const assertion = `${unsigned}.${base64Url(new Uint8Array(signature))}`;
  const tokenResponse = await fetch(serviceAccount.token_uri, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion,
    }),
  });
  if (!tokenResponse.ok) throw new Error("Firebase service-account token exchange failed");
  const tokenData = await tokenResponse.json();
  firebaseTokenCache = { token: tokenData.access_token, expiresAt: Date.now() + tokenData.expires_in * 1000 };
  return firebaseTokenCache.token;
}

function firestoreValue(value) {
  if (value === null || value === undefined) return { nullValue: null };
  if (typeof value === "boolean") return { booleanValue: value };
  if (typeof value === "number") return Number.isInteger(value)
    ? { integerValue: String(value) }
    : { doubleValue: value };
  if (typeof value === "string") return { stringValue: value };
  if (Array.isArray(value)) return { arrayValue: { values: value.map(firestoreValue) } };
  if (typeof value === "object") {
    const fields = {};
    for (const [key, item] of Object.entries(value)) fields[key] = firestoreValue(item);
    return { mapValue: { fields } };
  }
  return { stringValue: String(value) };
}

async function saveProfileToFirebase(env, profile) {
  const serviceAccount = JSON.parse(env.FIREBASE_SERVICE_ACCOUNT || "{}");
  if (serviceAccount.project_id !== "swaychikbot-2b048" || !serviceAccount.private_key) {
    throw new Error("Firebase service account secret is missing or invalid");
  }
  const accessToken = await getFirebaseAccessToken(env, serviceAccount);
  const documentName = `projects/${serviceAccount.project_id}/databases/(default)/documents/profiles/${profile.telegram_user_id}`;
  const response = await fetch(`https://firestore.googleapis.com/v1/${documentName}`, {
    method: "PATCH",
    headers: {
      authorization: `Bearer ${accessToken}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({ fields: Object.fromEntries(
      Object.entries(profile).map(([key, value]) => [key, firestoreValue(value)]),
    ) }),
  });
  if (!response.ok) throw new Error("Firestore profile write failed");
}

async function deleteProfileFromFirebase(env, userId) {
  const serviceAccount = JSON.parse(env.FIREBASE_SERVICE_ACCOUNT || "{}");
  if (serviceAccount.project_id !== "swaychikbot-2b048" || !serviceAccount.private_key) {
    throw new Error("Firebase service account secret is missing or invalid");
  }
  const accessToken = await getFirebaseAccessToken(env, serviceAccount);
  const documentName = `projects/${serviceAccount.project_id}/databases/(default)/documents/profiles/${userId}`;
  const response = await fetch(`https://firestore.googleapis.com/v1/${documentName}`, {
    method: "DELETE",
    headers: { authorization: `Bearer ${accessToken}` },
  });
  if (!response.ok) throw new Error("Firestore profile delete failed");
}

async function uploadProfilePhoto(env, fileId, userId) {
  const cloudinaryUrl = env.CLOUDINARY_URL;
  if (!cloudinaryUrl) throw new Error("Cloudinary secret is not configured");
  const cloudinary = new URL(cloudinaryUrl);
  const cloudName = cloudinary.hostname;
  const apiKey = decodeURIComponent(cloudinary.username);
  const apiSecret = decodeURIComponent(cloudinary.password);
  if (!cloudName || !apiKey || !apiSecret) throw new Error("Cloudinary secret is invalid");

  const fileInfo = await telegram(env, "getFile", { file_id: fileId });
  const filePath = fileInfo.result?.file_path;
  if (!filePath) throw new Error("Telegram photo file path is missing");
  if (fileInfo.result.file_size > 15 * 1024 * 1024) throw new Error("Telegram photo exceeds the supported upload size");

  const botToken = env.SWAYCHIK_BOT || env.TELEGRAM_BOT_TOKEN;
  const telegramFile = await fetch(`https://api.telegram.org/file/bot${botToken}/${filePath}`);
  if (!telegramFile.ok) throw new Error("Telegram photo download failed");
  const photoBlob = await telegramFile.blob();

  const timestamp = Math.floor(Date.now() / 1000);
  const encoder = new TextEncoder();
  const signatureBytes = await crypto.subtle.digest("SHA-1", encoder.encode(`timestamp=${timestamp}${apiSecret}`));
  const signature = Array.from(new Uint8Array(signatureBytes), (byte) => byte.toString(16).padStart(2, "0")).join("");
  const form = new FormData();
  form.set("file", photoBlob, `profile-${userId}.jpg`);
  form.set("api_key", apiKey);
  form.set("timestamp", String(timestamp));
  form.set("signature", signature);

  const uploadResponse = await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`, {
    method: "POST",
    body: form,
  });
  if (!uploadResponse.ok) throw new Error("Cloudinary photo upload failed");
  const uploaded = await uploadResponse.json();
  return { photo_url: uploaded.secure_url, photo_public_id: uploaded.public_id };
}

async function deleteCloudinaryPhoto(env, publicId) {
  if (!publicId || !env.CLOUDINARY_URL) return;
  const cloudinary = new URL(env.CLOUDINARY_URL);
  const cloudName = cloudinary.hostname;
  const apiKey = decodeURIComponent(cloudinary.username);
  const apiSecret = decodeURIComponent(cloudinary.password);
  const timestamp = Math.floor(Date.now() / 1000);
  const signatureBytes = await crypto.subtle.digest(
    "SHA-1",
    new TextEncoder().encode(`public_id=${publicId}&timestamp=${timestamp}${apiSecret}`),
  );
  const signature = Array.from(new Uint8Array(signatureBytes), (byte) => byte.toString(16).padStart(2, "0")).join("");
  const form = new FormData();
  form.set("public_id", publicId);
  form.set("timestamp", String(timestamp));
  form.set("api_key", apiKey);
  form.set("signature", signature);
  const response = await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/destroy`, {
    method: "POST",
    body: form,
  });
  if (!response.ok) throw new Error("Cloudinary photo delete failed");
}

async function telegram(env, method, payload) {
  const token = env.SWAYCHIK_BOT || env.TELEGRAM_BOT_TOKEN;
  if (!token) throw new Error("Bot token secret is not configured");
  const response = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    let details = "";
    try { details = (await response.clone().json())?.description || ""; } catch {}
    throw new Error(`Telegram API ${method} failed ${details}`.trim());
  }
  return response.json();
}

// --- Edit-in-place delivery -------------------------------------------
// Callback-driven screens edit the message the user tapped on instead
// of sending a new one, so the chat does not fill up with stale posts.
// If editing is impossible (old message, text->photo conversion, text
// too long for a caption, ...), fall back to sending a fresh message
// and deleting the tapped one.
function sourceFromMessage(message) {
  if (!message?.message_id) return null;
  return { message_id: message.message_id, hasPhoto: Array.isArray(message.photo) && message.photo.length > 0 };
}

function sourceFromState(state) {
  if (!state?.promptMessageId) return null;
  return { message_id: state.promptMessageId, hasPhoto: !!state.promptHasPhoto };
}

async function deleteMessageQuiet(env, chatId, messageId) {
  if (!messageId) return;
  try { await telegram(env, "deleteMessage", { chat_id: chatId, message_id: messageId }); } catch {}
}

function isNotModified(error) {
  return String(error?.message || error).toLowerCase().includes("not modified");
}

async function tryEdit(env, method, payload) {
  try {
    await telegram(env, method, payload);
    return true;
  } catch (error) {
    if (isNotModified(error)) return true;
    console.error(`${method} failed, will send a new message:`, error);
    return false;
  }
}

async function deliverText(env, chatId, source, text, options = {}) {
  const { parse_mode, reply_markup } = options;
  const payload = { chat_id: chatId, text };
  if (parse_mode) payload.parse_mode = parse_mode;
  if (reply_markup) payload.reply_markup = reply_markup;
  if (source?.message_id && !reply_markup?.remove_keyboard) {
    if (source.hasPhoto) {
      if (text.length <= 1024) {
        const captionPayload = { chat_id: chatId, message_id: source.message_id, caption: text };
        if (parse_mode) captionPayload.parse_mode = parse_mode;
        if (reply_markup) captionPayload.reply_markup = reply_markup;
        if (await tryEdit(env, "editMessageCaption", captionPayload)) return { message_id: source.message_id };
      }
    } else if (await tryEdit(env, "editMessageText", { ...payload, message_id: source.message_id })) {
      return { message_id: source.message_id };
    }
    const sent = await telegram(env, "sendMessage", payload);
    await deleteMessageQuiet(env, chatId, source.message_id);
    return sent.result;
  }
  const sent = await telegram(env, "sendMessage", payload);
  return sent.result;
}

async function deliverPhoto(env, chatId, source, photo, caption, reply_markup) {
  const cleanCaption = caption.length > 1024 ? caption.slice(0, 1021) + "..." : caption;
  if (source?.message_id) {
    const media = { type: "photo", photo, caption: cleanCaption, parse_mode: "HTML" };
    if (await tryEdit(env, "editMessageMedia", { chat_id: chatId, message_id: source.message_id, media, reply_markup })) {
      return { message_id: source.message_id };
    }
    const sent = await telegram(env, "sendPhoto", { chat_id: chatId, photo, caption: cleanCaption, parse_mode: "HTML", reply_markup });
    await deleteMessageQuiet(env, chatId, source.message_id);
    return sent.result;
  }
  const sent = await telegram(env, "sendPhoto", { chat_id: chatId, photo, caption: cleanCaption, parse_mode: "HTML", reply_markup });
  return sent.result;
}

async function getProfile(env, userId) {
  const savedProfile = await env.PROFILES.get(`profile:${userId}`, "json");
  const state = await env.PROFILES.get(`state:${userId}`, "json");
  return savedProfile || state?.profile || null;
}

async function persistProfile(env, userId, profile) {
  // KV is the source of truth for the bot UI: save there first, so a
  // Firestore failure can never silently break editing in Telegram.
  await env.PROFILES.put(`profile:${userId}`, JSON.stringify(profile));
  try {
    await saveProfileToFirebase(env, profile);
  } catch (error) {
    console.error("Firestore save failed (KV kept):", error);
  }
  await env.PROFILES.delete(`state:${userId}`);
}

// Title + divider block: the pad applies ONLY to the title (centering
// is simulated with invisible braille blanks); the divider has a fixed
// length and starts at the left edge, so it never shifts with the pad.
function titleBlock(text, padCount = 6, lineLength = 14) {
  const pad = "\u2800".repeat(padCount);
  return `${pad}<b>${escapeHtml(text)}</b>\n${"━".repeat(lineLength)}`;
}

function profileCaption(profile) {
  const clean = (value) => escapeHtml(String(value ?? "—").replace(/[\r\u0000-\u0008]/g, ""));
  const birth = birthdateAgeText(profile.birthdate);
  const ageLine = birth
    ? `<b>Дата народження:</b> <b>${clean(birth)}</b>`
    : `<b>Вік:</b> ${clean(profile.age)}`;
  const bio = profile.bio || profile.description || "";
  const interests = profileInterests(profile);
  const lookingFor = profileLookingFor(profile);
  return [
    titleBlock("Мій профіль"),
    `<b>Ім’я:</b> ${clean(profile.name)}`,
    ageLine,
    `<b>Стать:</b> ${clean(profile.gender)}`,
    `<b>Звідки:</b> ${clean(profile.location)}`,
    `<b>Кого шукаю:</b> ${lookingFor.length ? clean(lookingFor.join(", ")) : "—"}`,
    `<b>Про себе:</b> ${bio ? clean(bio) : "—"}`,
    `<b>Інтереси:</b> ${interests.length ? clean(interests.join(", ")) : "—"}`,
  ].join("\n");
}

async function showProfile(env, chatId, userId, source = null) {
  const profile = await getProfile(env, userId);
  if (!profile) {
    await deliverText(env, chatId, source, "Профіль ще не створено. Надішли /start, щоб почати.", { reply_markup: MAIN_MENU });
    return;
  }
  const photo = profile.photo_file_id || profile.photo_url;
  if (!photo) {
    await deliverText(env, chatId, source, profileCaption(profile), { parse_mode: "HTML", reply_markup: PROFILE_BUTTONS });
    return;
  }
  try {
    await deliverPhoto(env, chatId, source, photo, profileCaption(profile), PROFILE_BUTTONS);
  } catch (error) {
    if (!profile.photo_url || photo === profile.photo_url) {
      await deliverText(env, chatId, source, profileCaption(profile), { parse_mode: "HTML", reply_markup: PROFILE_BUTTONS });
      return;
    }
    try {
      await deliverPhoto(env, chatId, null, profile.photo_url, profileCaption(profile), PROFILE_BUTTONS);
    } catch {
      await deliverText(env, chatId, source, profileCaption(profile), { parse_mode: "HTML", reply_markup: PROFILE_BUTTONS });
    }
  }
}

async function showSurvey(env, chatId, userId, prefix = "", source = null) {
  const profile = await getProfile(env, userId);
  if (!profile) {
    await deliverText(env, chatId, source, "Профіль ще не створено. Надішли /start, щоб почати.", { reply_markup: MAIN_MENU });
    return;
  }
  const answers = Array.isArray(profile.survey) ? profile.survey : [];
  if (!answers.length) {
    await deliverText(env, chatId, source, `${prefix}${titleBlock("Моя анкета", 7, 15)}\n\nАнкета ще не заповнена.`, {
      parse_mode: "HTML",
      reply_markup: { inline_keyboard: [
        [{ text: "Заповнити анкету", callback_data: "survey_start" }],
        [{ text: "Назад", callback_data: "show_profile" }],
      ] },
    });
    return;
  }
  const header = `${prefix}${titleBlock("Моя анкета", 7, 15)}`;
  const blocks = answers.map((item, i) => `<b>${i + 1}. ${escapeHtml(item.question)}</b>\n${escapeHtml(item.answer)}`);
  await deliverText(env, chatId, source, [header, ...blocks].join("\n\n"), { parse_mode: "HTML", reply_markup: SURVEY_BUTTONS });
}

async function sendProfileEditMenu(env, chatId, source = null) {
  return deliverText(env, chatId, source, "<b>Редагувати профіль</b>\nОбери, що хочеш змінити:", {
    parse_mode: "HTML",
    reply_markup: { inline_keyboard: [
      [{ text: "Ім’я", callback_data: "edit:name" }, { text: "Дата народження", callback_data: "edit:birthdate" }],
      [{ text: "Вік", callback_data: "edit:age" }, { text: "Стать", callback_data: "edit:gender" }],
      [{ text: "Звідки", callback_data: "edit:location" }, { text: "Опис", callback_data: "edit:bio" }],
      [{ text: "Кого шукаю", callback_data: "edit:looking_for" }],
      [{ text: "Інтереси", callback_data: "edit:interests" }],
      [{ text: "Фото", callback_data: "edit:photo" }],
      [{ text: "Видалити профіль", callback_data: "delete_profile_request" }],
      [{ text: "Назад до профілю", callback_data: "show_profile" }],
    ] },
  });
}

async function sendDeleteProfileConfirmation(env, chatId, source = null) {
  return deliverText(env, chatId, source, "<b>Видалити профіль?</b>\nПрофіль, відповіді анкети та фото будуть видалені безповоротно.", {
    parse_mode: "HTML",
    reply_markup: { inline_keyboard: [[
      { text: "Так, видалити", callback_data: "confirm_reset_profile" },
      { text: "Скасувати", callback_data: "cancel_delete" },
    ]] },
  });
}

function interestsSummary(profile) {
  const interests = profileInterests(profile);
  return interests.length ? `Обрано (${interests.length}): ${interests.join(", ")}` : "Нічого не обрано.";
}

function interestCategoriesKeyboard(profile) {
  const rows = INTEREST_CATEGORIES.map((category) => {
    const count = category.items.filter((item) => profileInterests(profile).includes(item)).length;
    const label = count ? `${category.title} (${count})` : category.title;
    return [{ text: label, callback_data: `interest_cat:${category.id}` }];
  });
  rows.push([{ text: "Готово", callback_data: "interests_done" }]);
  rows.push([{ text: "Очистити все", callback_data: "interests_clear" }]);
  return { inline_keyboard: rows };
}

function interestItemsKeyboard(profile, category) {
  const selected = profileInterests(profile);
  const rows = category.items.map((item, index) => {
    const mark = selected.includes(item) ? "+ " : "";
    return [{ text: `${mark}${item}`, callback_data: `interest:${category.id}:${index}` }];
  });
  rows.push([{ text: "Назад до категорій", callback_data: "interests_menu" }]);
  rows.push([{ text: "Готово", callback_data: "interests_done" }]);
  return { inline_keyboard: rows };
}

async function sendInterestsMenu(env, chatId, profile, intro = "", source = null) {
  return deliverText(env, chatId, source, `${intro}<b>Інтереси</b>\nОбери категорію, а потім познач пункти кнопками. Можна обрати до ${INTEREST_LIMIT} інтересів.\n${escapeHtml(interestsSummary(profile))}`, {
    parse_mode: "HTML",
    reply_markup: interestCategoriesKeyboard(profile),
  });
}

async function sendInterestCategory(env, chatId, profile, category, source = null) {
  return deliverText(env, chatId, source, `<b>${escapeHtml(category.title)}</b>\nНатискай на пункти, щоб обрати або прибрати. Позначка «+» означає, що інтерес уже вибрано.\n${escapeHtml(interestsSummary(profile))}`, {
    parse_mode: "HTML",
    reply_markup: interestItemsKeyboard(profile, category),
  });
}

async function sendEditPrompt(env, chatId, field, profile, source = null) {
  const cancelRow = [{ text: "Скасувати", callback_data: "edit_cancel" }];
  if (field === "name") {
    return deliverText(env, chatId, source, "Введи нове ім’я:", { reply_markup: { inline_keyboard: [cancelRow] } });
  } else if (field === "birthdate") {
    return deliverText(env, chatId, source, `Введи дату народження у форматі ДД.ММ.РРРР (наприклад, 15.06.2002).\nЗараз: ${birthdateAgeText(profile.birthdate) || "—"}`, { reply_markup: { inline_keyboard: [[{ text: "Очистити дату", callback_data: "edit_clear" }], cancelRow] } });
  } else if (field === "age") {
    return deliverText(env, chatId, source, `Введи свій вік числом від 1 до 120.\nЗараз: ${profile.age ?? "—"}`, { reply_markup: { inline_keyboard: [cancelRow] } });
  } else if (field === "gender") {
    return deliverText(env, chatId, source, "Обери стать:", { reply_markup: { inline_keyboard: [
        [{ text: "Хлопець", callback_data: "edit_gender:Хлопець" }, { text: "Дівчина", callback_data: "edit_gender:Дівчина" }],
        cancelRow,
      ] } });
  } else if (field === "looking_for") {
    return deliverText(env, chatId, source, "Кого шукаєш? Можна обрати кілька варіантів.", { reply_markup: lookingForKeyboard(profile, cancelRow) });
  } else if (field === "location") {
    return deliverText(env, chatId, source, `Введи, звідки ти.\nЗараз: ${profile.location || "—"}`, { reply_markup: { inline_keyboard: [[{ text: "Очистити", callback_data: "edit_clear" }], cancelRow] } });
  } else if (field === "bio") {
    return deliverText(env, chatId, source, `Введи новий опис про себе (до 400 символів).\nЗараз: ${profile.bio || profile.description || "—"}`, { reply_markup: { inline_keyboard: [[{ text: "Очистити опис", callback_data: "edit_clear" }], cancelRow] } });
  } else if (field === "photo") {
    return deliverText(env, chatId, source, "Надішли нове фото:", { reply_markup: { inline_keyboard: [[{ text: "Видалити фото", callback_data: "edit_remove_photo" }], cancelRow] } });
  }
}

async function sendSurveyEditMenu(env, chatId, source = null) {
  const rows = SURVEY.map((item, i) => [{ text: `${i + 1}. ${item.q.slice(0, 38)}`, callback_data: `survey_edit:${i}` }]);
  rows.push([{ text: "Заповнити анкету заново", callback_data: "survey_start" }]);
  rows.push([{ text: "Назад до анкети", callback_data: "show_survey" }]);
  return deliverText(env, chatId, source, "<b>Редагувати анкету</b>\nОбери питання, яке хочеш змінити:", {
    parse_mode: "HTML",
    reply_markup: { inline_keyboard: rows },
  });
}

async function sendSurveyEditQuestion(env, chatId, index, source = null) {
  const item = SURVEY[index];
  const buttons = item.a.map((answer, choice) => ({
    text: answer,
    callback_data: `survey_edit_answer:${index}:${choice}`,
  }));
  buttons.push({ text: "Скасувати", callback_data: "show_survey" });
  return deliverText(env, chatId, source, `<b>Редагувати анкету</b>\n${index + 1}. ${escapeHtml(item.q)}`, {
    parse_mode: "HTML",
    reply_markup: { inline_keyboard: buttons.map((button) => [button]) },
  });
}

async function startSurveyFromProfile(env, chatId, userId, profile, source = null) {
  const state = { step: "survey", surveyIndex: 0, profile: { ...profile, survey: [] } };
  await env.PROFILES.put(`state:${userId}`, JSON.stringify(state));
  const sent = await sendSurveyQuestion(env, chatId, 0, source);
  if (sent?.message_id) {
    state.promptMessageId = sent.message_id;
    state.promptHasPhoto = false;
    await env.PROFILES.put(`state:${userId}`, JSON.stringify(state));
  }
}

async function requestResetConfirmation(env, chatId, kind, source = null) {
  const isProfile = kind === "profile";
  return deliverText(env, chatId, source, isProfile
      ? "Скинути профіль і видалити його дані та фото? Цю дію не можна скасувати."
      : "Скинути відповіді анкети та почати її заново? Дані профілю залишаться.", {
    reply_markup: { inline_keyboard: [[
      { text: isProfile ? "Так, видалити профіль" : "Так, почати анкету заново", callback_data: `confirm_reset_${kind}` },
      { text: "Скасувати", callback_data: "cancel_reset" },
    ]] },
  });
}

function question(step) {
  if (step === "name") return "Як тебе називати?";
  if (step === "birthdate") return "Коли твій день народження?\nВведи дату у форматі ДД.ММ.РРРР (наприклад, 15.06.2002).\nАбо натисни «Пропустити» і вкажи вік вручну.";
  if (step === "age") return "Скільки тобі років?";
  if (step === "gender") return "Твоя стать?";
  if (step === "looking_for") return "Кого шукаєш? Можна обрати кілька варіантів. (необов'язково)";
  if (step === "location") return "Звідки ти? (необов'язково)";
  if (step === "bio") return "Розкажи трохи про себе\nКілька слів про свої інтереси та хобі — це буде твій опис у профілі. (необов'язково)";
  if (step === "photo") return "Додати фото? (необов'язково)";
  if (step === "interests") return "Обери свої інтереси кнопками нижче. (необов'язково)";
  return "";
}

async function sendQuestion(env, chatId, step, source = null) {
  let text = question(step);
  let reply_markup;
  if (step === "gender") {
    reply_markup = { inline_keyboard: [[
      { text: "Хлопець", callback_data: "gender:Хлопець" },
      { text: "Дівчина", callback_data: "gender:Дівчина" },
    ]] };
  } else if (step === "looking_for") {
    reply_markup = lookingForKeyboard({});
  } else if (step === "interests") {
    const profile = { interests: [] };
    text = `${question(step)}\n${interestsSummary(profile)}`;
    reply_markup = interestCategoriesKeyboard(profile);
  } else if (["location", "photo", "birthdate", "bio"].includes(step)) {
    reply_markup = { inline_keyboard: [[{ text: "Пропустити", callback_data: `skip:${step}` }]] };
  }
  return deliverText(env, chatId, source, text, { reply_markup });
}

async function sendSurveyQuestion(env, chatId, index, source = null) {
  const item = SURVEY[index];
  const buttons = item.a.map((answer, choice) => ({
    text: answer,
    callback_data: `survey:${index}:${choice}`,
  }));
  return deliverText(env, chatId, source, `Анкета знайомств\n${index + 1}. ${item.q}`, {
    reply_markup: { inline_keyboard: buttons.map((button) => [button]) },
  });
}

async function saveAndAsk(env, chatId, userId, state, key, value, nextStep, source = null) {
  state.profile[key] = value;
  state.step = nextStep;
  await env.PROFILES.put(`state:${userId}`, JSON.stringify(state));
  const sent = await sendQuestion(env, chatId, nextStep, source || sourceFromState(state));
  if (sent?.message_id) {
    state.promptMessageId = sent.message_id;
    state.promptHasPhoto = false;
    await env.PROFILES.put(`state:${userId}`, JSON.stringify(state));
  }
  return sent;
}

async function startSurvey(env, chatId, userId, state, source = null) {
  state.step = "survey";
  state.surveyIndex = 0;
  state.profile.survey = [];
  await env.PROFILES.put(`state:${userId}`, JSON.stringify(state));
  const sent = await sendSurveyQuestion(env, chatId, 0, source || sourceFromState(state));
  if (sent?.message_id) {
    state.promptMessageId = sent.message_id;
    state.promptHasPhoto = false;
    await env.PROFILES.put(`state:${userId}`, JSON.stringify(state));
  }
  return sent;
}

async function saveSurveyAnswer(env, chatId, userId, state, choice, customAnswer = "", source = null) {
  const src = source || sourceFromState(state);
  const index = state.surveyIndex;
  state.profile.survey[index] = {
    question: SURVEY[index].q,
    choice: ["А", "Б", "В", "Г", "Д"][choice],
    answer: choice === 4 && SURVEY[index].other !== false ? customAnswer : SURVEY[index].a[choice],
  };
  state.surveyIndex += 1;
  if (state.surveyIndex >= SURVEY.length) {
    await env.PROFILES.put(`profile:${userId}`, JSON.stringify(state.profile));
    try { await saveProfileToFirebase(env, state.profile); } catch (error) { console.error("Firestore save failed (KV kept):", error); }
    await env.PROFILES.delete(`state:${userId}`);
    await deliverText(env, chatId, src, "Дякую, анкету знайомств заповнено. Профіль і анкету відкривай кнопкою «Меню» біля поля повідомлення.", { reply_markup: MAIN_MENU });
    return;
  }
  state.step = "survey";
  await env.PROFILES.put(`state:${userId}`, JSON.stringify(state));
  const sent = await sendSurveyQuestion(env, chatId, state.surveyIndex, src);
  if (sent?.message_id) {
    state.promptMessageId = sent.message_id;
    state.promptHasPhoto = false;
    await env.PROFILES.put(`state:${userId}`, JSON.stringify(state));
  }
}


// ======================================================================
// Рандом-знайомства та анонімний чат через бота
// KV-ключі:
//   profile:<id>        профіль (вже існує)
//   rnd_seen:<id>       JSON-масив id, яких користувач уже бачив у рандомі
//   rnd_view:<id>       id профілю, який зараз показано в рандомі
//   chat:<id>           id співрозмовника, якщо чат активний
//   invite:<from>:<to>  "1", поки запрошення очікує відповіді (TTL 1 доба)
// ======================================================================
const RANDOM_TEST_MODE = true; // поки в боті один користувач: можна бачити власний профіль

function randomCaption(profile, testNote = false) {
  const base = profileCaption(profile).replace(/^[^\n]*\n[━]+\n/, "");
  const title = titleBlock("Рандомний профіль");
  return `${title}\n${base}${testNote ? "\n\n<i>Тестовий режим: ти бачиш власний профіль, бо інших користувачів ще немає.</i>" : ""}`;
}

function randomKeyboard(targetId) {
  return {
    inline_keyboard: [
      [{ text: "Спілкуватися", callback_data: `rnd_chat:${targetId}` }],
      [{ text: "Назад", callback_data: "rnd_back" }, { text: "Далі", callback_data: "rnd_next" }],
    ],
  };
}

async function listProfileIds(env) {
  const ids = [];
  let cursor;
  do {
    const page = await env.PROFILES.list({ prefix: "profile:", cursor });
    for (const key of page.keys) ids.push(key.name.slice("profile:".length));
    cursor = page.list_complete ? undefined : page.cursor;
  } while (cursor);
  return ids;
}

async function showRandomProfile(env, chatId, userId, source = null, { reset = false } = {}) {
  const me = await getProfile(env, userId);
  if (!me) {
    await telegram(env, "sendMessage", { chat_id: chatId, text: "Спочатку створи профіль. Натисни «Зареєструватися» або надішли /start." });
    return;
  }
  if (await env.PROFILES.get(`chat:${userId}`)) {
    await telegram(env, "sendMessage", { chat_id: chatId, text: "Ти зараз у чаті. Заверши його командою /stop, щоб шукати далі." });
    return;
  }
  let seen = reset ? [] : (await env.PROFILES.get(`rnd_seen:${userId}`, "json")) || [];
  const all = (await listProfileIds(env)).filter((id) => id !== String(userId));
  let pool = all.filter((id) => !seen.includes(id));
  if (!pool.length && all.length) { seen = []; pool = all; } // коло завершено, починаємо заново
  let testNote = false;
  if (!pool.length) {
    if (RANDOM_TEST_MODE) { pool = [String(userId)]; testNote = true; }
    else {
      await deliverText(env, chatId, source, "Поки що немає інших профілів. Спробуй пізніше.", { reply_markup: { inline_keyboard: [[{ text: "Назад", callback_data: "welcome_back" }]] } });
      return;
    }
  }
  const targetId = pool[Math.floor(Math.random() * pool.length)];
  const target = await env.PROFILES.get(`profile:${targetId}`, "json");
  if (!target) { await showRandomProfile(env, chatId, userId, source); return; }
  if (!testNote) seen.push(targetId);
  await env.PROFILES.put(`rnd_seen:${userId}`, JSON.stringify(seen.slice(-200)));
  await env.PROFILES.put(`rnd_view:${userId}`, targetId);
  const caption = randomCaption(target, testNote);
  const keyboard = randomKeyboard(targetId);
  const photo = target.photo_file_id || target.photo_url;
  if (photo) {
    try { await deliverPhoto(env, chatId, source, photo, caption, keyboard); return; } catch (error) { console.error("random photo failed:", error); }
  }
  await deliverText(env, chatId, source, caption, { parse_mode: "HTML", reply_markup: keyboard });
}

async function sendChatInvite(env, chatId, userId, targetId) {
  const me = await getProfile(env, userId);
  if (!me) return;
  if (String(targetId) === String(userId)) {
    // Тестовий режим: запрошення самому собі, щоб перевірити весь потік.
  }
  if (await env.PROFILES.get(`chat:${targetId}`)) {
    await telegram(env, "sendMessage", { chat_id: chatId, text: "Ця людина зараз спілкується з кимось іншим. Спробуй іншу." });
    return;
  }
  await env.PROFILES.put(`invite:${userId}:${targetId}`, "1", { expirationTtl: 86400 });
  const name = escapeHtml(me.name || "Хтось");
  const bio = me.age ? `, ${escapeHtml(me.age)}` : "";
  try {
    await telegram(env, "sendMessage", {
      chat_id: Number(targetId),
      text: `<b>${name}${bio}</b> побачив(ла) твій профіль і хоче з тобою поспілкуватися.\n\nПриймаєш?`,
      parse_mode: "HTML",
      reply_markup: { inline_keyboard: [[
        { text: "Приймаю", callback_data: `inv_yes:${userId}` },
        { text: "Відхиляю", callback_data: `inv_no:${userId}` },
      ]] },
    });
    await telegram(env, "sendMessage", { chat_id: chatId, text: "Запрошення надіслано. Чекаємо на відповідь." });
  } catch (error) {
    console.error("invite failed:", error);
    await telegram(env, "sendMessage", { chat_id: chatId, text: "Не вдалося надіслати запрошення: людина могла заблокувати бота." });
  }
}

const END_CHAT_KEYBOARD = { inline_keyboard: [[{ text: "Завершити чат", callback_data: "chat_end" }]] };

async function startChat(env, aId, bId) {
  await env.PROFILES.put(`chat:${aId}`, String(bId));
  await env.PROFILES.put(`chat:${bId}`, String(aId));
  const text = "Чат розпочато.\nПишіть повідомлення, бот передаватиме їх співрозмовнику.\nЩоб завершити розмову, натисни кнопку нижче або надішли /stop.";
  for (const id of [aId, bId]) {
    try { await telegram(env, "sendMessage", { chat_id: Number(id), text, reply_markup: END_CHAT_KEYBOARD }); } catch (error) { console.error("startChat notify failed:", error); }
  }
}

async function endChat(env, userId) {
  const peer = await env.PROFILES.get(`chat:${userId}`);
  if (!peer) return false;
  await env.PROFILES.delete(`chat:${userId}`);
  await env.PROFILES.delete(`chat:${peer}`);
  const farewell = (who) =>
    `Чат завершено.\n\n${who} Дякуємо за розмову.\nХочеш знайти когось ще? Натискай «Рандом».`;
  const again = { inline_keyboard: [[{ text: "Рандом", callback_data: "search_random" }]] };
  try { await telegram(env, "sendMessage", { chat_id: Number(userId), text: farewell("Ти завершив(ла) розмову."), reply_markup: again }); } catch {}
  if (String(peer) !== String(userId)) {
    try { await telegram(env, "sendMessage", { chat_id: Number(peer), text: farewell("Співрозмовник завершив розмову."), reply_markup: again }); } catch {}
  }
  return true;
}

// Пересилає повідомлення співрозмовнику (текст, фото, голосові, стікери тощо).
async function relayChatMessage(env, message, peerId) {
  try {
    await telegram(env, "copyMessage", { chat_id: Number(peerId), from_chat_id: message.chat.id, message_id: message.message_id });
  } catch (error) {
    console.error("relay failed:", error);
    await telegram(env, "sendMessage", { chat_id: message.chat.id, text: "Не вдалося доставити повідомлення. Можливо, співрозмовник вийшов із бота." });
  }
}

// Обробка callback-кнопок рандому та чату. Повертає true, якщо оброблено.
async function handleRandomCallback(env, data, chatId, userId, source) {
  if (data === "search_random" || data === "rnd_next") {
    await showRandomProfile(env, chatId, userId, source);
    return true;
  }
  if (data === "rnd_back") {
    const seen = (await env.PROFILES.get(`rnd_seen:${userId}`, "json")) || [];
    const current = await env.PROFILES.get(`rnd_view:${userId}`);
    const idx = seen.lastIndexOf(current);
    const prevId = idx > 0 ? seen[idx - 1] : null;
    if (!prevId) { await sendWelcome(env, chatId, userId, source); return true; }
    const prev = await env.PROFILES.get(`profile:${prevId}`, "json");
    if (!prev) { await sendWelcome(env, chatId, userId, source); return true; }
    await env.PROFILES.put(`rnd_seen:${userId}`, JSON.stringify(seen.slice(0, idx)));
    await env.PROFILES.put(`rnd_view:${userId}`, prevId);
    const keyboard = randomKeyboard(prevId);
    const photo = prev.photo_file_id || prev.photo_url;
    const caption = randomCaption(prev);
    if (photo) {
      try { await deliverPhoto(env, chatId, source, photo, caption, keyboard); return true; } catch {}
    }
    await deliverText(env, chatId, source, caption, { parse_mode: "HTML", reply_markup: keyboard });
    return true;
  }
  if (data.startsWith("rnd_chat:")) {
    await sendChatInvite(env, chatId, userId, data.split(":")[1]);
    return true;
  }
  if (data.startsWith("inv_yes:") || data.startsWith("inv_no:")) {
    const fromId = data.split(":")[1];
    const pending = await env.PROFILES.get(`invite:${fromId}:${userId}`);
    if (!pending) {
      await deliverText(env, chatId, source, "Це запрошення вже неактуальне.");
      return true;
    }
    await env.PROFILES.delete(`invite:${fromId}:${userId}`);
    if (data.startsWith("inv_no:")) {
      await deliverText(env, chatId, source, "Ти відхилив(ла) запрошення.");
      try { await telegram(env, "sendMessage", { chat_id: Number(fromId), text: "На жаль, людина не готова зараз спілкуватися. Спробуй когось іншого." }); } catch {}
      return true;
    }
    if ((await env.PROFILES.get(`chat:${userId}`)) || (await env.PROFILES.get(`chat:${fromId}`))) {
      await deliverText(env, chatId, source, "Не вдалося почати чат: хтось із вас уже спілкується.");
      return true;
    }
    await deliverText(env, chatId, source, "Запрошення прийнято.");
    await startChat(env, String(fromId), String(userId));
    return true;
  }
  if (data === "chat_end") {
    const ended = await endChat(env, userId);
    if (!ended) await telegram(env, "sendMessage", { chat_id: chatId, text: "Активного чату немає." });
    return true;
  }
  return false;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === "GET" && url.pathname === "/") {
      return new Response("swaychikbot webhook is running");
    }
    if (request.method !== "POST" || url.pathname !== "/webhook") {
      return new Response("Not found", { status: 404 });
    }
    if (env.WEBHOOK_SECRET && request.headers.get("X-Telegram-Bot-Api-Secret-Token") !== env.WEBHOOK_SECRET) {
      return new Response("Unauthorized", { status: 401 });
    }

    let update;
    try { update = await request.json(); } catch { return new Response("Bad Request", { status: 400 }); }

    try {
      if (update.callback_query) {
        const callback = update.callback_query;
        const data = callback.data || "";
        const chatId = callback.message?.chat?.id;
        const userId = callback.from?.id;
        if (!chatId || !userId) return new Response("ok");
        const source = sourceFromMessage(callback.message);
        await telegram(env, "answerCallbackQuery", { callback_query_id: callback.id });
        // One-time migration: register bot commands and remove the old
        // bottom keyboard (with reset buttons).
        await ensureMainMenu(env, chatId, userId);

        if (await handleRandomCallback(env, data, chatId, userId, source)) return new Response("ok");
        if (data === "mode:shy" || data === "mode:open") {
          await env.PROFILES.put(`mode:${userId}`, data.slice("mode:".length));
          await sendWelcome(env, chatId, userId, source);
          return new Response("ok");
        }
        if (data === "welcome_back") {
          await sendWelcome(env, chatId, userId, source);
          return new Response("ok");
        }
        if (data === "welcome_register") {
          const existing = await getProfile(env, userId);
          if (existing) {
            await showProfile(env, chatId, userId);
            return new Response("ok");
          }
          await deleteMessageQuiet(env, chatId, callback.message?.message_id);
          await startRegistration(env, chatId, userId);
          return new Response("ok");
        }
        if (data === "search_interests" || data === "search_survey") {
          const existing = await getProfile(env, userId);
          if (!existing) {
            await telegram(env, "sendMessage", { chat_id: chatId, text: "Спочатку створи профіль. Натисни «Зареєструватися» або надішли /start." });
            return new Response("ok");
          }
          const label = data === "search_interests" ? "за інтересами" : "за анкетою";
          await telegram(env, "sendMessage", { chat_id: chatId, text: `Пошук ${label} скоро з’явиться. Ми вже працюємо над цим.` });
          return new Response("ok");
        }
        if (data === "cancel_reset") {
          await deliverText(env, chatId, source, "Дію скасовано.", { reply_markup: MAIN_MENU });
          return new Response("ok");
        }
        if (data === "confirm_reset_profile") {
          const savedProfile = await env.PROFILES.get(`profile:${userId}`, "json");
          const currentState = await env.PROFILES.get(`state:${userId}`, "json");
          const profile = savedProfile || currentState?.profile;
          if (!profile) {
            await deliverText(env, chatId, source, "Профіль не знайдено.", { reply_markup: MAIN_MENU });
            return new Response("ok");
          }
          if (profile.photo_public_id) {
            await deleteCloudinaryPhoto(env, profile.photo_public_id);
          }
          await deleteProfileFromFirebase(env, userId);
          await env.PROFILES.delete(`profile:${userId}`);
          await env.PROFILES.delete(`state:${userId}`);
          await deliverText(env, chatId, source, "Профіль, відповіді анкети та фото видалено. Надішли /start, щоб створити новий профіль.", { reply_markup: MAIN_MENU });
          return new Response("ok");
        }
        if (data === "confirm_reset_survey") {
          const savedProfile = await env.PROFILES.get(`profile:${userId}`, "json");
          const currentState = await env.PROFILES.get(`state:${userId}`, "json");
          const activeSurvey = currentState && ["survey", "survey_other"].includes(currentState.step)
            ? currentState.profile
            : savedProfile;
          if (!activeSurvey) {
            await deliverText(env, chatId, source, "Спочатку створи профіль командою /start.", { reply_markup: MAIN_MENU });
            return new Response("ok");
          }
          activeSurvey.survey = [];
          try { await saveProfileToFirebase(env, activeSurvey); } catch (error) { console.error("Firestore save failed (KV kept):", error); }
          await env.PROFILES.put(`profile:${userId}`, JSON.stringify(activeSurvey));
          const freshState = { step: "survey", surveyIndex: 0, profile: activeSurvey };
          await env.PROFILES.put(`state:${userId}`, JSON.stringify(freshState));
          const sent = await sendSurveyQuestion(env, chatId, 0, source);
          if (sent?.message_id) { freshState.promptMessageId = sent.message_id; freshState.promptHasPhoto = false; await env.PROFILES.put(`state:${userId}`, JSON.stringify(freshState)); }
          return new Response("ok");
        }
        if (data === "show_profile") { await showProfile(env, chatId, userId, source); return new Response("ok"); }
        if (data === "show_survey") { await showSurvey(env, chatId, userId, "", source); return new Response("ok"); }
        if (data === "edit_profile_menu") {
          const p = await getProfile(env, userId);
          if (!p) { await deliverText(env, chatId, source, "Профіль ще не створено. Надішли /start, щоб почати.", { reply_markup: MAIN_MENU }); return new Response("ok"); }
          await sendProfileEditMenu(env, chatId, source);
          return new Response("ok");
        }
        if (data === "delete_profile_request") { await sendDeleteProfileConfirmation(env, chatId, source); return new Response("ok"); }
        if (data === "cancel_delete") { await showProfile(env, chatId, userId, source); return new Response("ok"); }
        if (data === "edit_cancel") {
          const st = await env.PROFILES.get(`state:${userId}`, "json");
          await env.PROFILES.delete(`state:${userId}`);
          if (st?.step === "survey_edit_other") await showSurvey(env, chatId, userId, "", source);
          else await showProfile(env, chatId, userId, source);
          return new Response("ok");
        }
        if (data.startsWith("edit:")) {
          const field = data.slice("edit:".length);
          if (["name", "birthdate", "age", "gender", "looking_for", "location", "bio", "photo", "interests"].includes(field)) {
            const p = await getProfile(env, userId);
            if (!p) { await deliverText(env, chatId, source, "Профіль ще не створено. Надішли /start, щоб почати.", { reply_markup: MAIN_MENU }); return new Response("ok"); }
            const editState = { step: "edit", editField: field, profile: p };
            await env.PROFILES.put(`state:${userId}`, JSON.stringify(editState));
            const sent = field === "interests" ? await sendInterestsMenu(env, chatId, p, "", source) : await sendEditPrompt(env, chatId, field, p, source);
            if (sent?.message_id) { editState.promptMessageId = sent.message_id; editState.promptHasPhoto = false; await env.PROFILES.put(`state:${userId}`, JSON.stringify(editState)); }
          }
          return new Response("ok");
        }
        if (data.startsWith("edit_gender:")) {
          const gender = data.slice("edit_gender:".length);
          const st = await env.PROFILES.get(`state:${userId}`, "json");
          if (st?.step === "edit" && st.editField === "gender" && ["Хлопець", "Дівчина"].includes(gender)) {
            st.profile.gender = gender;
            await persistProfile(env, userId, st.profile);
            await showProfile(env, chatId, userId, source);
          }
          return new Response("ok");
        }
        if (data.startsWith("lf:") || data === "lf_done") {
          const st = await env.PROFILES.get(`state:${userId}`, "json");
          const inCreate = st?.step === "looking_for";
          const inEdit = st?.step === "edit" && st.editField === "looking_for";
          if (!inCreate && !inEdit) return new Response("ok");
          if (data === "lf_done") {
            if (inEdit) {
              await persistProfile(env, userId, st.profile);
              await showProfile(env, chatId, userId, source);
            } else {
              await saveAndAsk(env, chatId, userId, st, "looking_for", profileLookingFor(st.profile), "location", source);
            }
            return new Response("ok");
          }
          const item = LOOKING_FOR[Number(data.slice("lf:".length))];
          if (!item) return new Response("ok");
          const current = profileLookingFor(st.profile);
          st.profile.looking_for = current.includes(item) ? current.filter((value) => value !== item) : [...current, item];
          await env.PROFILES.put(`state:${userId}`, JSON.stringify(st));
          const cancelRow = inEdit ? [{ text: "Скасувати", callback_data: "edit_cancel" }] : null;
          await deliverText(env, chatId, source, "Кого шукаєш? Можна обрати кілька варіантів.", { reply_markup: lookingForKeyboard(st.profile, cancelRow) });
          return new Response("ok");
        }
        if (data === "edit_remove_photo") {
          const st = await env.PROFILES.get(`state:${userId}`, "json");
          if (st?.step === "edit" && st.editField === "photo") {
            if (st.profile.photo_public_id) { try { await deleteCloudinaryPhoto(env, st.profile.photo_public_id); } catch {} }
            delete st.profile.photo_file_id;
            delete st.profile.photo_url;
            delete st.profile.photo_public_id;
            await persistProfile(env, userId, st.profile);
            await showProfile(env, chatId, userId, source);
          }
          return new Response("ok");
        }
        if (data === "edit_clear") {
          const st = await env.PROFILES.get(`state:${userId}`, "json");
          if (st?.step === "edit") {
            if (st.editField === "location") st.profile.location = "";
            if (st.editField === "bio") setBio(st.profile, "");
            if (st.editField === "birthdate") st.profile.birthdate = "";
            await persistProfile(env, userId, st.profile);
            await showProfile(env, chatId, userId, source);
          }
          return new Response("ok");
        }
        if (data.startsWith("interest") || data === "interests_done" || data === "interests_clear" || data === "interests_menu") {
          const st = await env.PROFILES.get(`state:${userId}`, "json");
          const inCreate = st?.step === "interests";
          const inEdit = st?.step === "edit" && st.editField === "interests";
          if (!inCreate && !inEdit) return new Response("ok");
          const profile = st.profile;
          if (!Array.isArray(profile.interests)) profile.interests = [];
          if (data === "interests_done") {
            if (inEdit) {
              await persistProfile(env, userId, profile);
              await showProfile(env, chatId, userId, source);
            } else {
              await startSurvey(env, chatId, userId, st, source);
            }
            return new Response("ok");
          }
          if (data === "interests_clear") {
            profile.interests = [];
            if (inCreate) {
              st.step = "interests";
              await env.PROFILES.put(`state:${userId}`, JSON.stringify(st));
            } else {
              await env.PROFILES.put(`state:${userId}`, JSON.stringify(st));
            }
            const sent = await sendInterestsMenu(env, chatId, profile, "Інтереси очищено.\n", source);
            if (sent?.message_id) { st.promptMessageId = sent.message_id; st.promptHasPhoto = false; await env.PROFILES.put(`state:${userId}`, JSON.stringify(st)); }
            return new Response("ok");
          }
          if (data === "interests_menu") {
            const sent = await sendInterestsMenu(env, chatId, profile, "", source);
            if (sent?.message_id) { st.promptMessageId = sent.message_id; st.promptHasPhoto = false; await env.PROFILES.put(`state:${userId}`, JSON.stringify(st)); }
            return new Response("ok");
          }
          if (data.startsWith("interest_cat:")) {
            const category = interestCategory(data.slice("interest_cat:".length));
            if (category) {
              const sent = await sendInterestCategory(env, chatId, profile, category, source);
              if (sent?.message_id) { st.promptMessageId = sent.message_id; st.promptHasPhoto = false; await env.PROFILES.put(`state:${userId}`, JSON.stringify(st)); }
            }
            return new Response("ok");
          }
          if (data.startsWith("interest:")) {
            const [, categoryId, indexText] = data.split(":");
            const category = interestCategory(categoryId);
            const index = Number(indexText);
            if (category && Number.isInteger(index) && category.items[index]) {
              const item = category.items[index];
              const current = profileInterests(profile);
              if (current.includes(item)) {
                profile.interests = current.filter((value) => value !== item);
              } else if (current.length < INTEREST_LIMIT) {
                profile.interests = [...current, item];
              }
              await env.PROFILES.put(`state:${userId}`, JSON.stringify(st));
              const sent = await sendInterestCategory(env, chatId, profile, category, source);
              if (sent?.message_id) { st.promptMessageId = sent.message_id; st.promptHasPhoto = false; await env.PROFILES.put(`state:${userId}`, JSON.stringify(st)); }
            }
            return new Response("ok");
          }
          return new Response("ok");
        }
        if (data === "survey_start") {
          const p = await getProfile(env, userId);
          if (!p) { await deliverText(env, chatId, source, "Спочатку створи профіль командою /start.", { reply_markup: MAIN_MENU }); return new Response("ok"); }
          await startSurveyFromProfile(env, chatId, userId, p, source);
          return new Response("ok");
        }
        if (data === "edit_survey_menu") {
          const p = await getProfile(env, userId);
          if (!p) { await deliverText(env, chatId, source, "Профіль ще не створено. Надішли /start, щоб почати.", { reply_markup: MAIN_MENU }); return new Response("ok"); }
          await sendSurveyEditMenu(env, chatId, source);
          return new Response("ok");
        }
        if (data.startsWith("survey_edit_answer:")) {
          const [, indexText, choiceText] = data.split(":");
          const index = Number(indexText);
          const choice = Number(choiceText);
          if (Number.isInteger(index) && index >= 0 && index < SURVEY.length && Number.isInteger(choice) && choice >= 0 && choice <= 4) {
            const p = await getProfile(env, userId);
            if (!p) { await deliverText(env, chatId, source, "Профіль ще не створено. Надішли /start, щоб почати.", { reply_markup: MAIN_MENU }); return new Response("ok"); }
            if (choice === 4 && SURVEY[index].other !== false) {
              const editOtherState = { step: "survey_edit_other", editIndex: index, profile: p };
              await env.PROFILES.put(`state:${userId}`, JSON.stringify(editOtherState));
              const sent = await deliverText(env, chatId, source, "Напиши свій варіант відповіді.", { reply_markup: { inline_keyboard: [[{ text: "Скасувати", callback_data: "edit_cancel" }]] } });
              if (sent?.message_id) { editOtherState.promptMessageId = sent.message_id; editOtherState.promptHasPhoto = false; await env.PROFILES.put(`state:${userId}`, JSON.stringify(editOtherState)); }
            } else {
              if (!Array.isArray(p.survey)) p.survey = [];
              p.survey[index] = { question: SURVEY[index].q, choice: ["А", "Б", "В", "Г", "Д"][choice], answer: SURVEY[index].a[choice] };
              await persistProfile(env, userId, p);
              await showSurvey(env, chatId, userId, "Відповідь оновлено.\n", source);
            }
          }
          return new Response("ok");
        }
        if (data.startsWith("survey_edit:")) {
          const index = Number(data.slice("survey_edit:".length));
          if (Number.isInteger(index) && index >= 0 && index < SURVEY.length) await sendSurveyEditQuestion(env, chatId, index, source);
          return new Response("ok");
        }
        const state = await env.PROFILES.get(`state:${userId}`, "json");
        if (!state) {
          await deliverText(env, chatId, source, "Почни створення профілю командою /start.");
          return new Response("ok");
        }

        if (data.startsWith("gender:") && state.step === "gender") {
          const gender = data.slice("gender:".length);
          if (["Хлопець", "Дівчина"].includes(gender)) await saveAndAsk(env, chatId, userId, state, "gender", gender, "looking_for", source);
        } else if (data.startsWith("skip:") && state.step === data.slice("skip:".length)) {
          const skipped = data.slice("skip:".length);
          if (skipped === "birthdate") await saveAndAsk(env, chatId, userId, state, "birthdate", "", "age", source);
          if (skipped === "location") await saveAndAsk(env, chatId, userId, state, "location", "", "bio", source);
          if (skipped === "bio") { state.profile.description = ""; await saveAndAsk(env, chatId, userId, state, "bio", "", "photo", source); }
          if (skipped === "photo") {
            if (!Array.isArray(state.profile.interests)) state.profile.interests = [];
            await saveAndAsk(env, chatId, userId, state, "interests", state.profile.interests, "interests", source);
          }
        } else if (data.startsWith("survey:") && state.step === "survey") {
          const [, indexText, choiceText] = data.split(":");
          const index = Number(indexText);
          const choice = Number(choiceText);
          if (index === state.surveyIndex && Number.isInteger(choice) && choice >= 0 && choice <= 4) {
            if (choice === 4 && SURVEY[index].other !== false) {
              state.step = "survey_other";
              state.pendingChoice = choice;
              await env.PROFILES.put(`state:${userId}`, JSON.stringify(state));
              const sent = await deliverText(env, chatId, source, "Напиши свій варіант відповіді.");
              if (sent?.message_id) { state.promptMessageId = sent.message_id; state.promptHasPhoto = false; await env.PROFILES.put(`state:${userId}`, JSON.stringify(state)); }
            } else {
              await saveSurveyAnswer(env, chatId, userId, state, choice, "", source);
            }
          }
        }
        return new Response("ok");
      }

      const message = update.message;
      if (!message?.chat?.id || !message?.from?.id) return new Response("ok");
      const chatId = message.chat.id;
      const userId = message.from.id;
      const text = message.text?.trim() || "";
      // Register bot commands and remove old keyboards (with reset buttons).
      await ensureMainMenu(env, chatId, userId);

      if (/^\/start(?:@\w+)?(?:\s|$)/i.test(text)) {
        await registerBotCommands(env);
        await sendStartMenu(env, chatId, userId);
        return new Response("ok");
      }

      // Menu commands/buttons: open the card/survey directly, with no
      // extra pop-up messages. Old bottom-button texts still work.
      if (text === "Мій профіль" || /^\/profile(?:@\w+)?(?:\s|$)/i.test(text)) {
        await showProfile(env, chatId, userId);
        await deleteMessageQuiet(env, chatId, message.message_id);
        return new Response("ok");
      }
      if (text === "Моя анкета" || /^\/survey(?:@\w+)?(?:\s|$)/i.test(text)) {
        await showSurvey(env, chatId, userId);
        await deleteMessageQuiet(env, chatId, message.message_id);
        return new Response("ok");
      }
      // Old reset buttons from previous keyboards: do not open reset dialogs.
      // The keyboard was already replaced by ensureMainMenu above.
      if (text === "Скинути профіль" || text === "Скинути анкету" || /^\/reset_profile(?:@\w+)?(?:\s|$)/i.test(text) || /^\/reset_survey(?:@\w+)?(?:\s|$)/i.test(text)) {
        return new Response("ok");
      }

      if (/^\/stop(?:@\w+)?(?:\s|$)/i.test(text) || /^\/end(?:@\w+)?(?:\s|$)/i.test(text)) {
        const ended = await endChat(env, userId);
        if (!ended) await telegram(env, "sendMessage", { chat_id: chatId, text: "Активного чату немає." });
        return new Response("ok");
      }
      {
        const peerId = await env.PROFILES.get(`chat:${userId}`);
        if (peerId && !text.startsWith("/")) {
          if (String(peerId) === String(userId)) {
            await telegram(env, "sendMessage", { chat_id: chatId, text: `Тест: співрозмовник отримав би це повідомлення.\n\n${text || "[медіа]"}` });
          } else {
            await relayChatMessage(env, message, peerId);
          }
          return new Response("ok");
        }
      }

      const state = await env.PROFILES.get(`state:${userId}`, "json");
      if (!state) return new Response("ok");

      if (state.step === "edit") {
        const field = state.editField;
        if (field === "photo") {
          const photo = message.photo?.at(-1)?.file_id;
          if (!photo) { await sendEditPrompt(env, chatId, "photo", state.profile, sourceFromState(state)); return new Response("ok"); }
          const oldPublicId = state.profile.photo_public_id;
          const storedPhoto = await uploadProfilePhoto(env, photo, userId);
          if (oldPublicId && oldPublicId !== storedPhoto.photo_public_id) { try { await deleteCloudinaryPhoto(env, oldPublicId); } catch {} }
          state.profile.photo_file_id = photo;
          state.profile.photo_url = storedPhoto.photo_url;
          state.profile.photo_public_id = storedPhoto.photo_public_id;
          await persistProfile(env, userId, state.profile);
          await showProfile(env, chatId, userId, sourceFromState(state));
          return new Response("ok");
        }
        if (!text || text.startsWith("/")) { await sendEditPrompt(env, chatId, field, state.profile, sourceFromState(state)); return new Response("ok"); }
        if (field === "name") state.profile.name = text.slice(0, 100);
        else if (field === "birthdate") {
          const parsed = parseBirthdate(text);
          if (!parsed) {
            await deliverText(env, chatId, sourceFromState(state), "Неправильний формат дати. Введи дату як ДД.ММ.РРРР, наприклад 15.06.2002.", { reply_markup: { inline_keyboard: [[{ text: "Скасувати", callback_data: "edit_cancel" }]] } });
            return new Response("ok");
          }
          state.profile.birthdate = formatBirthdate(parsed);
          state.profile.age = calcAge(parsed);
        } else if (field === "age") {
          const age = Number(text);
          if (!Number.isInteger(age) || age < 1 || age > 120) {
            await deliverText(env, chatId, sourceFromState(state), "Введи вік числом від 1 до 120.", { reply_markup: { inline_keyboard: [[{ text: "Скасувати", callback_data: "edit_cancel" }]] } });
            return new Response("ok");
          }
          state.profile.age = age;
        } else if (field === "gender" || field === "looking_for") {
          await sendEditPrompt(env, chatId, field, state.profile, sourceFromState(state));
          return new Response("ok");
        } else if (field === "location") state.profile.location = text.slice(0, 120);
        else if (field === "bio") setBio(state.profile, text.slice(0, 400));
        await persistProfile(env, userId, state.profile);
        await showProfile(env, chatId, userId, sourceFromState(state));
        await deleteMessageQuiet(env, chatId, message.message_id);
        return new Response("ok");
      }

      if (state.step === "survey_edit_other") {
        if (!text) {
          await deliverText(env, chatId, sourceFromState(state), "Напиши свій варіант відповіді текстом.");
          return new Response("ok");
        }
        const idx = state.editIndex;
        if (!Array.isArray(state.profile.survey)) state.profile.survey = [];
        state.profile.survey[idx] = { question: SURVEY[idx].q, choice: "Д", answer: text.slice(0, 500) };
        await persistProfile(env, userId, state.profile);
        await showSurvey(env, chatId, userId, "Відповідь оновлено.\n", sourceFromState(state));
        await deleteMessageQuiet(env, chatId, message.message_id);
        return new Response("ok");
      }

      if (state.step === "name") {
        if (!text || text.startsWith("/")) {
          await deliverText(env, chatId, sourceFromState(state), "Напиши, як тебе називати.");
          return new Response("ok");
        }
        await saveAndAsk(env, chatId, userId, state, "name", text.slice(0, 100), "birthdate");
await deleteMessageQuiet(env, chatId, message.message_id);
      } else if (state.step === "birthdate") {
        const parsed = parseBirthdate(text);
        if (!parsed) {
          await deliverText(env, chatId, sourceFromState(state), "Неправильний формат дати. Введи дату як ДД.ММ.РРРР, наприклад 15.06.2002, або натисни «Пропустити».", { reply_markup: { inline_keyboard: [[{ text: "Пропустити", callback_data: "skip:birthdate" }]] } });
          return new Response("ok");
        }
        state.profile.age = calcAge(parsed);
        await saveAndAsk(env, chatId, userId, state, "birthdate", formatBirthdate(parsed), "gender");
await deleteMessageQuiet(env, chatId, message.message_id);
      } else if (state.step === "age") {
        const age = Number(text);
        if (!Number.isInteger(age) || age < 1 || age > 120) {
          await deliverText(env, chatId, sourceFromState(state), "Введи вік числом від 1 до 120.");
          return new Response("ok");
        }
        await saveAndAsk(env, chatId, userId, state, "age", age, "gender");
await deleteMessageQuiet(env, chatId, message.message_id);
      } else if (state.step === "gender") {
        await sendQuestion(env, chatId, "gender", sourceFromState(state));
      } else if (state.step === "looking_for") {
        await sendQuestion(env, chatId, "looking_for", sourceFromState(state));
      } else if (state.step === "location") {
        await saveAndAsk(env, chatId, userId, state, "location", text.slice(0, 120), "bio");
await deleteMessageQuiet(env, chatId, message.message_id);
      } else if (state.step === "bio") {
        const bio = text.slice(0, 400);
        state.profile.description = bio;
        await saveAndAsk(env, chatId, userId, state, "bio", bio, "photo");
await deleteMessageQuiet(env, chatId, message.message_id);
      } else if (state.step === "photo") {
        const photo = message.photo?.at(-1)?.file_id;
        if (!photo) {
          await sendQuestion(env, chatId, "photo", sourceFromState(state));
          return new Response("ok");
        }
        state.profile.photo_file_id = photo;
        const storedPhoto = await uploadProfilePhoto(env, photo, userId);
        state.profile.photo_url = storedPhoto.photo_url;
        state.profile.photo_public_id = storedPhoto.photo_public_id;
        if (!Array.isArray(state.profile.interests)) state.profile.interests = [];
        await saveAndAsk(env, chatId, userId, state, "interests", state.profile.interests, "interests");
      } else if (state.step === "survey_other") {
        if (!text) {
          await deliverText(env, chatId, sourceFromState(state), "Напиши свій варіант відповіді текстом.");
          return new Response("ok");
        }
        await saveSurveyAnswer(env, chatId, userId, state, state.pendingChoice, text.slice(0, 500));
await deleteMessageQuiet(env, chatId, message.message_id);
      } else if (state.step === "survey") {
        await sendSurveyQuestion(env, chatId, state.surveyIndex, sourceFromState(state));
      }
      return new Response("ok");
    } catch {
      return new Response("Temporary processing error", { status: 500 });
    }
  },
};
