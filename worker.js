import { REGIONS, RAIONS, HROMADAS, SETTLEMENTS } from "./katottg.js";
import { PAGE_HTML } from "./page.js";


// /start: text only, one button that opens the main menu.
const startMenuText = () => [
  "<b>Swaychik — знайомства без зайвих меж</b>",
  "Твій наступний знайомий може бути зовсім поруч.",
].join("\n\n");

// Buttons under the post open the info page served by this Worker (/page#tab).
const PAGE_BUTTONS = [["Правила", "rules"], ["Відгуки", "reviews"], ["Інформація", "info"]];
const startMenuKeyboard = (origin) => ({ inline_keyboard: [
  [{ text: "Знайомитися", callback_data: "welcome_back" }],
  ...(origin ? [PAGE_BUTTONS.map(([text, tab]) => ({ text, url: `${origin}/page#${tab}` }))] : []),
] });

const WELCOME_TEXT = [
  "<b>Знайомства у своєму темпі</b>",
  "",
  "Тут можна познайомитися з людьми, знайти співрозмовника або просто почати спілкування без зайвих очікувань.",
  "",
  "<b>То з чого почнемо?</b>",
].join("\n");

async function sendStartMenu(env, chatId, source = null) {
  const origin = await env.PROFILES.get("public_origin");
  return deliverText(env, chatId, source, startMenuText(), { parse_mode: "HTML", reply_markup: startMenuKeyboard(origin) });
}

// "Зареєструватися" is shown only to users who have no profile yet.
function welcomeKeyboard(hasProfile) {
  const rows = [];
  if (hasProfile) rows.push([{ text: "Мій профіль", callback_data: "show_profile" }]);
  else rows.push([{ text: "Зареєструватися", callback_data: "welcome_register" }]);
  rows.push([{ text: "Сумісність", callback_data: "search_match" }]);
  rows.push([{ text: "Недалеко від мене", callback_data: "search_city" }]);
  rows.push([{ text: "Зодіак", callback_data: "search_zodiac" }]);
  rows.push([{ text: "Випадково", callback_data: "search_random" }]);
  rows.push([{ text: "Назад", callback_data: "start_menu" }]);
  return { inline_keyboard: rows };
}

async function sendWelcome(env, chatId, userId, source = null) {
  const profile = await getProfile(env, userId);
  const reply_markup = welcomeKeyboard(!!profile);
  await deliverText(env, chatId, source, WELCOME_TEXT, { parse_mode: "HTML", reply_markup });
}

async function startRegistration(env, chatId, userId) {
  const state = { step: "name", profile: { id: crypto.randomUUID(), telegram_user_id: userId, status: "onboarding" } };
  await env.PROFILES.put(`state:${userId}`, JSON.stringify(state));
  const sent = await telegram(env, "sendMessage", { chat_id: chatId, text: question("name"), parse_mode: "HTML", reply_markup: MAIN_MENU });
  if (sent.result?.message_id) { state.promptMessageId = sent.result.message_id; state.promptHasPhoto = false; await env.PROFILES.put(`state:${userId}`, JSON.stringify(state)); }
}
// No bottom reply keyboard at all. The old panel is removed with
// ReplyKeyboardRemove, and "Мій профіль" lives only in
// the "Меню" button next to the input field as /profile
// commands (registered via setMyCommands below). Nothing pops up
// automatically; the user opens the menu themselves.
const MAIN_MENU = { remove_keyboard: true };

const BOT_COMMANDS = [
  { command: "start", description: "Головна: почати або створити профіль" },
  { command: "profile", description: "Мій профіль: переглянути й змінити" },
  { command: "stop", description: "Завершити поточний чат" },
  { command: "delete", description: "Видалити акаунт назавжди" },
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
const BOT_VERSION = "menu-v12-no-survey"; // bump to force migration; also shown in /menu reply

// Registers the current bot commands (no /menu) for the "Меню" button
// and, once per user per BOT_VERSION, removes the old bottom reply
// keyboard. Commands are registered on EVERY interaction: Telegram
// keeps the last registered list per bot, and a stale KV flag must
// never leave an outdated list (with /menu) in the client.
async function registerBotCommands(env) {
  // Commands are registered so that typing "/" shows the list of commands.
  // Telegram shows the round "Меню" button whenever a command list exists.
  try {
    await telegram(env, "setMyCommands", { commands: BOT_COMMANDS });
    await telegram(env, "setChatMenuButton", { menu_button: { type: "commands" } });
  } catch (error) {
    console.error("registering commands failed:", error);
  }
}

async function ensureMainMenu(env, chatId, userId) {
  try {
    // Drop a chat with yourself left over from the removed test mode.
    if ((await env.PROFILES.get(`chat:${userId}`)) === String(userId)) await env.PROFILES.delete(`chat:${userId}`);
    await registerBotCommands(env);
    const seen = await env.PROFILES.get(`menu:${userId}`);
    if (seen === BOT_VERSION) return;
    await sendMainMenu(env, chatId, "Старе нижнє меню прибрано. Тепер «Мій профіль» відкривається кнопкою «Меню» біля поля повідомлення.");
    await env.PROFILES.put(`menu:${userId}`, BOT_VERSION);
  } catch (error) {
    console.error("ensureMainMenu failed:", error);
  }
}

// Inline buttons shown right under the profile card.
const PROFILE_BUTTONS = {
  inline_keyboard: [
    [{ text: "Редагувати профіль", callback_data: "edit_profile_menu" }],
    [{ text: "Видалити профіль", callback_data: "delete_profile_request" }],
    [{ text: "Назад", callback_data: "welcome_back" }],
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

// Zodiac sign from day + month. Per month: [cut-off day, sign before it, sign from it].
const ZODIAC = [
  [20, "Козеріг ♑️", "Водолій ♒️"],   // січень
  [19, "Водолій ♒️", "Риби ♓️"],      // лютий
  [21, "Риби ♓️", "Овен ♈️"],         // березень
  [20, "Овен ♈️", "Телець ♉️"],       // квітень
  [21, "Телець ♉️", "Близнюки ♊️"],   // травень
  [21, "Близнюки ♊️", "Рак ♋️"],      // червень
  [23, "Рак ♋️", "Лев ♌️"],           // липень
  [23, "Лев ♌️", "Діва ♍️"],          // серпень
  [23, "Діва ♍️", "Терези ♎️"],       // вересень
  [23, "Терези ♎️", "Скорпіон ♏️"],   // жовтень
  [22, "Скорпіон ♏️", "Стрілець ♐️"], // листопад
  [22, "Стрілець ♐️", "Козеріг ♑️"],  // грудень
];
function zodiacSign(parsed) {
  if (!parsed) return "";
  const [cut, before, from] = ZODIAC[parsed.month - 1];
  return parsed.day >= cut ? from : before;
}

// Flat list of the 12 signs (Jan..Dec order of ZODIAC) for the zodiac search.
const ZODIAC_SIGNS = ["Козеріг ♑️", "Водолій ♒️", "Риби ♓️", "Овен ♈️", "Телець ♉️", "Близнюки ♊️", "Рак ♋️", "Лев ♌️", "Діва ♍️", "Терези ♎️", "Скорпіон ♏️", "Стрілець ♐️"];
const ZODIAC_ORDER = ["Овен ♈️", "Телець ♉️", "Близнюки ♊️", "Рак ♋️", "Лев ♌️", "Діва ♍️", "Терези ♎️", "Скорпіон ♏️", "Стрілець ♐️", "Козеріг ♑️", "Водолій ♒️", "Риби ♓️"];
function zodiacKeyboard() {
  const rows = [];
  for (let i = 0; i < ZODIAC_ORDER.length; i += 3) {
    rows.push(ZODIAC_ORDER.slice(i, i + 3).map((sign, j) => ({ text: sign, callback_data: `zod:${i + j}` })));
  }
  rows.push([{ text: "Назад", callback_data: "welcome_back" }]);
  return { inline_keyboard: rows };
}
function zodiacOfProfile(profile) {
  const parsed = profile?.birthdate ? parseBirthdate(profile.birthdate) : null;
  return parsed ? zodiacSign(parsed) : "";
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
const CHARACTER_UNKNOWN = "Не знаю, як себе описати";
const CHARACTERS = ["Сором'язливий", "Спокійний", "Товариський", "Відкритий", "Веселий", "Серйозний", "Доброзичливий", "Чутливий", "Емоційний", "Скромний", "Впертий", "Турботливий", "Замкнутий", "Допитливий", "Іронічний", CHARACTER_UNKNOWN];
const CHARACTER_LIMIT = 5;
const CHARACTER_TEXT = `<b>Характер</b>\n\nОбери риси, які найкраще тебе описують, <b>до ${CHARACTER_LIMIT}</b>. Натисни ще раз, щоб прибрати.\n\nКоли закінчиш, натисни «Готово».`;

function profileCharacter(profile) {
  return Array.isArray(profile?.character) ? CHARACTERS.filter((item) => profile.character.includes(item)) : [];
}

// "I don't know" excludes the traits and the other way round.
function toggleCharacter(current, item) {
  if (current.includes(item)) return current.filter((value) => value !== item);
  if (item === CHARACTER_UNKNOWN) return [item];
  const traits = current.filter((value) => value !== CHARACTER_UNKNOWN);
  return traits.length < CHARACTER_LIMIT ? [...traits, item] : traits;
}

function characterKeyboard(profile, extraRow) {
  const selected = profileCharacter(profile);
  const button = (item) => ({ text: selected.includes(item) ? `+ ${item}` : item, callback_data: `ch:${CHARACTERS.indexOf(item)}` });
  const traits = CHARACTERS.filter((item) => item !== CHARACTER_UNKNOWN);
  const rows = [];
  for (let i = 0; i < traits.length; i += 2) rows.push(traits.slice(i, i + 2).map(button));
  rows.push([button(CHARACTER_UNKNOWN)]);
  rows.push([{ text: "Готово", callback_data: "ch_done" }]);
  if (extraRow) rows.push(extraRow);
  return { inline_keyboard: rows };
}

const LOOKING_FOR = ["Друга", "Подругу", "Дівчину", "Хлопця", "Спілкування"];

function profileLookingFor(profile) {
  return Array.isArray(profile?.looking_for) ? LOOKING_FOR.filter((item) => profile.looking_for.includes(item)).slice(0, 1) : [];
}

function lookingForKeyboard(profile, extraRow) {
  const selected = profileLookingFor(profile);
  const rows = LOOKING_FOR.map((item, i) => [{ text: selected.includes(item) ? `+ ${item}` : item, callback_data: `lf:${i}` }]);
  if (extraRow) rows.push(extraRow);
  return { inline_keyboard: rows };
}

function profileInterests(profile) {
  return Array.isArray(profile?.interests) ? profile.interests.filter((item) => typeof item === "string" && item.trim()) : [];
}

function interestCategory(id) {
  return INTEREST_CATEGORIES.find((category) => category.id === id) || null;
}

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
  const { parse_mode, reply_markup, link_preview_options } = options;
  const payload = { chat_id: chatId, text };
  if (link_preview_options) payload.link_preview_options = link_preview_options;
  if (parse_mode) payload.parse_mode = parse_mode;
  if (reply_markup) payload.reply_markup = reply_markup;
  if (source?.message_id && !reply_markup?.remove_keyboard) {
    // A photo message can't turn into a text one (editing its caption would
    // keep the avatar on the next screen): send anew and delete the photo.
    if (!source.hasPhoto && await tryEdit(env, "editMessageText", { ...payload, message_id: source.message_id })) {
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
  delete profile.survey;
  delete profile.category;
  await env.PROFILES.put(`profile:${userId}`, JSON.stringify(profile), { metadata: { geo: geoOf(profile) || 0 } });
  try {
    await saveProfileToFirebase(env, profile);
  } catch (error) {
    console.error("Firestore save failed (KV kept):", error);
  }
  await env.PROFILES.delete(`state:${userId}`);
}

// --- Location: country first, then any settlement ---------------------
const COUNTRIES = ["Україна"];
const LOWER_PARTS = ["на", "над", "під", "у", "де", "am", "an", "der", "de", "upon"];

// "с. велика   білина" -> "Велика Білина"; null if it is not a place name.
function cleanPlaceName(value) {
  const name = String(value || "")
    .replace(/[’`ʼ]/g, "'")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^(селище міського типу |с-ще |смт\.? ?|селище |місто |село |м\. ?|с\. ?|м |с )/i, "")
    .trim();
  if (name.length < 2 || name.length > 60 || !/^\p{L}[\p{L}\p{M}' .-]*$/u.test(name)) return null;
  return name.split(/([ -])/).map((part, i) => {
    if (i && LOWER_PARTS.includes(part.toLowerCase())) return part.toLowerCase();
    // keep "США" and "McAllen" as typed, fix "київ" and "КИЇВ"
    const rest = part.slice(1);
    const tidy = part === part.toUpperCase() && part.length > 3 ? rest.toLowerCase() : rest;
    return part.charAt(0).toUpperCase() + tidy;
  }).join("");
}

// --- Ukrainian geography (KATOTTG) -------------------------------------
const UKRAINE = COUNTRIES[0];
const PLACE_TYPES = ["city", "village"];
const PAGE_SIZE = 30;
const TYPE_PREFIX = { M: "м.", C: "с.", X: "с-ще" };
const TYPE_CODE = { M: "city", C: "village", X: "selyshche" };
const isCityRegion = (index) => REGIONS[index][2] === "K";
const regionTitle = (index) => isCityRegion(index) ? `м. ${REGIONS[index][1]}` : index === 0 ? REGIONS[index][1] : `${REGIONS[index][1]} обл.`;
const regionIndex = (id) => REGIONS.findIndex((item) => item[0] === id);
const raionIndex = (id) => RAIONS.findIndex((item) => item[0] === id);
const geoNorm = (value) => String(value || "").replace(/[’`ʼ]/g, "'").toLowerCase().replace(/[-.\s]+/g, " ").trim();

function parseSettlement(line, region) {
  const [id, name, type, raion, hromada] = line.split("|");
  return { id, name, type, region, raion: raion === "" ? -1 : Number(raion), hromada: hromada === "" ? "" : HROMADAS[Number(hromada)] };
}

// Only one oblast's list is scanned, which keeps the Worker fast.
function findById(id) {
  if (!/^\d{17}$/.test(id || "")) return null;
  const region = REGIONS.findIndex((item) => item[0].slice(0, 2) === id.slice(0, 2));
  const block = SETTLEMENTS[region] || "";
  const start = block.indexOf(`\n${id}|`);
  return start < 0 ? null : parseSettlement(block.slice(start + 1, block.indexOf("\n", start + 1)), region);
}

// Exact name; if there is none, names that start with the typed text.
function findByName(region, name) {
  const wanted = geoNorm(name);
  const all = (SETTLEMENTS[region] || "").split("\n").filter(Boolean);
  const names = all.map((line) => geoNorm(line.split("|")[1]));
  let found = all.filter((_, i) => names[i] === wanted);
  if (!found.length && wanted.length >= 3) found = all.filter((_, i) => names[i].startsWith(wanted));
  const rank = { M: 0, X: 1, C: 2 };
  return found.map((line) => parseSettlement(line, region)).sort((a, b) => rank[a.type] - rank[b.type] || a.name.localeCompare(b.name, "uk"));
}

// Geographic IDs of a profile. Profiles saved before IDs existed are matched
// by their names, and only when that match is unambiguous.
function geoOf(profile) {
  if (!profile?.country) return null;
  if (profile.country !== UKRAINE) return profile.city ? { key: geoNorm(`${profile.country}|${profile.city}`) } : null;
  if (profile.loc_level) return { level: profile.loc_level, r: profile.region_id || "", d: profile.district_id || "", s: profile.settlement_id || "" };
  if (!profile.city) return null;
  let region = REGIONS.findIndex((item) => item[1] === (profile.region || profile.city));
  if (!profile.region && region < 0) {
    // a plain text search over the blocks: much cheaper than parsing them all
    const hits = REGIONS.map((_, i) => i).filter((i) => (SETTLEMENTS[i] || "").includes(`|${profile.city}|M|`));
    if (hits.length !== 1) return null;
    region = hits[0];
  }
  if (region < 0) return null;
  let found = findByName(region, profile.city).filter((item) => geoNorm(item.name) === geoNorm(profile.city));
  if (profile.district) found = found.filter((item) => RAIONS[item.raion]?.[2] === profile.district);
  if (profile.settlement_type === "city") found = found.filter((item) => item.type === "M");
  const one = found.length === 1 ? found[0] : null;
  const raion = one ? RAIONS[one.raion] : RAIONS.find((item) => item[1] === region && item[2] === profile.district);
  return { level: "settlement", r: REGIONS[region][0], d: raion?.[0] || "", s: one?.id || "" };
}

// The searcher's own level decides how wide the search is.
function sameArea(mine, theirs) {
  if (!mine || !theirs) return false;
  if (mine.key) return mine.key === theirs.key;
  const field = { district: "d", region: "r", settlement: "s" }[mine.level];
  return !!mine[field] && mine[field] === theirs[field];
}

// Ukraine: "I live in a city / raion / village", then a list. Cities and raions
// are listed for the whole country; villages (~28 000) by oblast and raion.
function locationStage(state) {
  if (!state.locCountry) return "country";
  if (state.locCountry !== UKRAINE) return "name";
  if (!PLACE_TYPES.includes(state.locType)) return "type";
  if (state.locType !== "village") return state.locType;
  if (regionIndex(state.locRegion) < 0) return "region";
  return state.locRaion === undefined ? "raion" : "village";
}

const byName = (a, b) => a.name.localeCompare(b.name, "uk");
let cityCache = null;

function allCities() {
  cityCache ||= REGIONS.flatMap((_, i) => ((SETTLEMENTS[i] || "").match(/^[^|\n]*\|[^|\n]*\|M\|.*$/gm) || []).map((line) => parseSettlement(line, i))).sort(byName);
  return cityCache;
}

// Buttons of the list the user is on, as { name, text, data }.
function placeItems(state) {
  const stage = locationStage(state);
  if (stage === "city") {
    const cities = allCities();
    return cities.map((item) => {
      const twin = cities.some((other) => other !== item && other.name === item.name);
      return { name: item.name, text: twin ? `${item.name} (${regionTitle(item.region)})` : item.name, data: `loc_s:${item.id}` };
    });
  }
  const region = regionIndex(state.locRegion);
  const villages = (SETTLEMENTS[region] || "").split("\n").filter(Boolean).map((line) => parseSettlement(line, region))
    .filter((item) => item.raion === state.locRaion && item.type !== "M").sort(byName);
  const count = (key) => villages.reduce((map, item) => map.set(key(item), (map.get(key(item)) || 0) + 1), new Map());
  const full = (item) => `${item.name}|${item.hromada}`;
  const names = count((item) => item.name);
  const fulls = count(full);
  return villages.map((item) => {
    const hromada = names.get(item.name) > 1 && item.hromada ? `, ${item.hromada} гр.` : "";
    const code = fulls.get(full(item)) > 1 ? ` (код …${item.id.slice(-5)})` : "";
    return { name: item.name, text: `${TYPE_PREFIX[item.type]} ${item.name}${hromada}${code}`, data: `loc_s:${item.id}` };
  });
}

// Typed text narrows the list: names starting with it, otherwise containing it.
function filterItems(items, query) {
  const wanted = geoNorm(query);
  if (!wanted) return items;
  const starts = items.filter((item) => geoNorm(item.name).startsWith(wanted));
  return starts.length ? starts : items.filter((item) => geoNorm(item.name).includes(wanted));
}

function listButtons(items, page) {
  const pages = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
  const current = Math.min(Math.max(page || 0, 0), pages - 1);
  const rows = [];
  let row = [];
  for (const item of items.slice(current * PAGE_SIZE, (current + 1) * PAGE_SIZE)) {
    const button = { text: item.text, callback_data: item.data };
    // long labels get a row of their own so they are not cut off
    if (item.text.length > 18) { if (row.length) rows.push(row); rows.push([button]); row = []; continue; }
    row.push(button);
    if (row.length === 2) { rows.push(row); row = []; }
  }
  if (row.length) rows.push(row);
  if (pages > 1) rows.push([
    { text: "◀", callback_data: `loc_p:${(current + pages - 1) % pages}` },
    { text: `${current + 1} / ${pages}`, callback_data: `loc_p:` },
    { text: "▶", callback_data: `loc_p:${(current + 1) % pages}` },
  ]);
  return rows;
}

function locationPrompt(state) {
  const head = state.step === "edit" ? "<b>Звідки ти?</b>\n\n" : stepTitle(4, "Звідки ти?");
  const extra = state.step === "edit"
    ? [[{ text: "Очистити", callback_data: "edit_clear" }, { text: "Скасувати", callback_data: "edit_cancel" }]]
    : [[{ text: "Пропустити", callback_data: "skip:location" }]];
  const grid = (entries, prefix) => {
    const rows = [];
    for (let i = 0; i < entries.length; i += 2) rows.push(entries.slice(i, i + 2).map(([value, text]) => ({ text, callback_data: `${prefix}:${value}` })));
    return rows;
  };
  const stage = locationStage(state);
  if (stage === "country") {
    return { text: `${head}Обери країну та своє місце проживання. Так буде легше знаходити людей поблизу.\n\nНатисни «Україна».`, keyboard: [...grid(COUNTRIES.map((name, i) => [i, name]), "loc_c"), ...extra] };
  }
  const region = state.locType === "village" ? regionIndex(state.locRegion) : -1;
  const chosen = [state.locCountry, region >= 0 && regionTitle(region), state.locRaion !== undefined && `${RAIONS[state.locRaion][2]} р-н`].filter(Boolean).map(escapeHtml).join(", ");
  let ask = "Напиши повідомленням назву свого міста чи села.";
  let buttons = [];
  if (stage === "type") {
    ask = "Де ти живеш? Натисни кнопку.";
    buttons = [
      [{ text: "Я живу в місті", callback_data: "loc_l:city" }],
      [{ text: "Я живу в селі", callback_data: "loc_l:village" }],
    ];
  } else if (stage === "region") {
    ask = "Натисни на область, де твоє село.";
    buttons = grid(REGIONS.map((item, i) => [i, i === 0 ? "АР Крим" : item[1]]).filter(([i]) => !isCityRegion(i)), "loc_o");
  } else if (stage === "raion") {
    ask = "Тепер натисни на район.";
    buttons = grid(RAIONS.map((item, i) => [i, item[2], item[1]]).filter((item) => item[2] === region), "loc_r");
  } else if (stage !== "name") {
    ask = `Натисни на своє ${stage === "city" ? "місто" : "село чи селище"}.\n\nЩоб не гортати, напиши назву або перші літери.`;
    const items = placeItems(state);
    const found = filterItems(items, state.locQuery);
    if (!found.length) ask = `Не знайшов «${escapeHtml(state.locQuery)}». Напиши інакше або знайди у списку.`;
    buttons = listButtons(found.length ? found : items, state.locPage);
  }
  return { text: `${head}${chosen}\n\n${ask}`, keyboard: [...buttons, [{ text: "Назад", callback_data: "loc_back" }], ...extra] };
}

// One step back.
function locationBack(state) {
  if (state.locQuery) delete state.locQuery;
  else if (state.locRaion !== undefined) delete state.locRaion;
  else if (state.locRegion !== undefined) delete state.locRegion;
  else if (state.locType) delete state.locType;
  else delete state.locCountry;
  delete state.locPage;
}

async function sendLocationPrompt(env, chatId, userId, state, source = null, notice = "") {
  const { text, keyboard } = locationPrompt(state);
  const sent = await deliverText(env, chatId, source || sourceFromState(state), notice + text, { parse_mode: "HTML", reply_markup: { inline_keyboard: keyboard } });
  if (sent?.message_id) { state.promptMessageId = sent.message_id; state.promptHasPhoto = false; }
  await env.PROFILES.put(`state:${userId}`, JSON.stringify(state));
}

const GEO_FIELDS = ["country", "loc_level", "region_id", "district_id", "settlement_id", "region", "district", "settlement_type", "city"];

// place = { region, raion } as indexes, or a settlement, or { city } abroad.
// Parents (raion, oblast) are filled in from the chosen item.
async function saveLocation(env, chatId, userId, state, place, source = null) {
  const { profile } = state;
  const country = state.locCountry;
  const level = "settlement";
  for (const key of GEO_FIELDS) delete profile[key];
  profile.country = country;
  const parts = [country];
  if (country !== UKRAINE) {
    profile.city = place.city;
    parts.push(place.city);
  } else {
    const raion = RAIONS[place.raion];
    profile.loc_level = level;
    profile.region_id = REGIONS[place.region][0];
    profile.region = REGIONS[place.region][1];
    // Kyiv and Sevastopol are both the region and the settlement.
    if (!(level === "settlement" && isCityRegion(place.region))) parts.push(regionTitle(place.region));
    if (raion) {
      profile.district_id = raion[0];
      profile.district = raion[2];
      parts.push(`${raion[2]} р-н`);
    }
    if (level === "settlement") {
      profile.settlement_id = place.id;
      profile.settlement_type = TYPE_CODE[place.type];
      profile.city = place.name;
      parts.push(`${TYPE_PREFIX[place.type]} ${place.name}`);
    }
  }
  for (const key of ["locCountry", "locLevel", "locRegion", "locRaion", "locQuery", "locType", "locDistrict", "locPage"]) delete state[key];
  const location = parts.join(", ");
  if (state.step === "edit") {
    profile.location = location;
    await persistProfile(env, userId, profile);
    await showProfile(env, chatId, userId, source || sourceFromState(state), profile);
  } else {
    await saveAndAsk(env, chatId, userId, state, "location", location, source);
  }
}

async function handleLocationText(env, chatId, userId, state, text) {
  const name = text.startsWith("/") ? null : cleanPlaceName(text);
  if (!name) return sendLocationPrompt(env, chatId, userId, state, null, "Напиши лише назву, без цифр і ком.\n\n");
  const stage = locationStage(state);
  if (stage === "name") return saveLocation(env, chatId, userId, state, { city: name });
  if (!["city", "village"].includes(stage)) return sendLocationPrompt(env, chatId, userId, state, null, "Обери кнопкою нижче.\n\n");
  state.locQuery = name;
  delete state.locPage;
  return sendLocationPrompt(env, chatId, userId, state);
}

// Title + divider block: the pad applies ONLY to the title (centering
// is simulated with invisible braille blanks); the divider has a fixed
// length and starts at the left edge, so it never shifts with the pad.
function titleBlock(text, padCount = 6, lineLength = 14) {
  const pad = "\u2800".repeat(padCount);
  return `${pad}<b>${escapeHtml(text)}</b>\n${"━".repeat(lineLength)}`;
}

function profileCaption(profile, forOthers = false) {
  const clean = (value) => escapeHtml(String(value ?? "—").replace(/[\r\u0000-\u0008]/g, ""));
  const birth = birthdateAgeText(profile.birthdate);
  const parsedBirth = birth ? parseBirthdate(profile.birthdate) : null;
  const ageLine = forOthers && profile.hide_birthdate
    ? `<b>Вік:</b> ${clean(parsedBirth ? calcAge(parsedBirth) : profile.age)}`
    : birth
    ? `<b>Дата народження:</b> <b>${clean(birth)}</b>${profile.hide_birthdate ? " <i>(інші бачать лише вік)</i>" : ""}`
    : `<b>Вік:</b> ${clean(profile.age)}`;
  const bio = profile.bio || profile.description || "";
  const interests = profileInterests(profile);
  const lookingFor = profileLookingFor(profile);
  const character = profileCharacter(profile);
  return [
    titleBlock("Мій профіль"),
    `<b>Ім’я:</b> ${clean(profile.name)}`,
    ageLine,
    ...(parsedBirth ? [`<b>Зодіак:</b> ${zodiacSign(parsedBirth)}`] : []),
    `<b>Стать:</b> ${clean(profile.gender)}`,
    `<b>Звідки:</b> ${clean(profile.location)}`,
    `<b>Кого шукаю:</b> ${lookingFor.length ? clean(lookingFor.join(", ")) : "—"}`,
    `<b>Характер:</b> ${character.length ? clean(character.join(", ")) : "—"}`,
    `<b>Інтереси:</b> ${interests.length ? clean(interests.join(", ")) : "—"}`,
    `<b>Про себе:</b> ${bio ? clean(bio) : "—"}`,
  ].join("\n");
}

// The last step of registration: the card as others will see it.
async function showPreview(env, chatId, source, profile) {
  const caption = `<b>Ось як тебе бачитимуть інші. Усе ок?</b>\n\n${profileCaption(profile, true).replace(/^[^\n]*\n[━]+\n/, "")}`;
  const keyboard = { inline_keyboard: [[
    { text: "Так, зберегти", callback_data: "onboard_ok" },
    { text: "Змінити", callback_data: "edit_profile_menu" },
  ]] };
  const photo = profile.photo_file_id || profile.photo_url;
  if (photo) {
    try { return await deliverPhoto(env, chatId, source, photo, caption, keyboard); } catch (error) { console.error("preview photo failed:", error); }
  }
  return deliverText(env, chatId, source, caption, { parse_mode: "HTML", reply_markup: keyboard });
}

async function showProfile(env, chatId, userId, source = null, saved = null) {
  const profile = saved || await getProfile(env, userId);
  if (profile?.status === "onboarding") {
    if (saved || (await env.PROFILES.get(`profile:${userId}`))) return showPreview(env, chatId, source, profile);
    // still answering: "Мій профіль" repeats the current question
    const draft = await env.PROFILES.get(`state:${userId}`, "json");
    return sendQuestion(env, chatId, draft.step);
  }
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

async function sendProfileEditMenu(env, chatId, source = null, saved = null) {
  const profile = saved || await getProfile(env, chatId);
  return deliverText(env, chatId, source, "<b>Редагувати профіль</b>\nОбери, що хочеш змінити:", {
    parse_mode: "HTML",
    reply_markup: { inline_keyboard: [
      [{ text: "Ім’я", callback_data: "edit:name" }, { text: "Дата народження", callback_data: "edit:birthdate" }],
      [{ text: "Стать", callback_data: "edit:gender" }],
      [{ text: "Звідки", callback_data: "edit:location" }, { text: "Кого шукаю", callback_data: "edit:looking_for" }],
      [{ text: "Характер", callback_data: "edit:character" }, { text: "Інтереси", callback_data: "edit:interests" }],
      [{ text: "Про себе", callback_data: "edit:bio" }],
      [{ text: "Фото", callback_data: "edit:photo" }],
      [{ text: `Показувати дату народження: ${profile?.hide_birthdate ? "ні" : "так"}`, callback_data: "toggle_birthdate" }],
      [{ text: "Видалити профіль", callback_data: "delete_profile_request" }],
      [{ text: "Назад до профілю", callback_data: "show_profile" }],
    ] },
  });
}

async function deleteAccount(env, userId) {
  const profile = (await env.PROFILES.get(`profile:${userId}`, "json"))
    || (await env.PROFILES.get(`state:${userId}`, "json"))?.profile;
  try { await endChat(env, userId); } catch (error) { console.error("delete: end chat failed:", error); }
  const keys = ["profile", "state", "rnd_seen", "rnd_view", "rnd_mode"].map((prefix) => `${prefix}:${userId}`);
  if (profile?.id) keys.push(`uid:${profile.id}`);
  for (const key of keys) await env.PROFILES.delete(key);
  try { await deleteCloudinaryPhoto(env, profile?.photo_public_id); } catch (error) { console.error("delete: photo failed:", profile?.photo_public_id, error); }
  try { await deleteProfileFromFirebase(env, userId); } catch (error) { console.error("delete: Firestore failed:", userId, error); }
}

// Other users only ever get this random id (in button data), never the Telegram id.
async function publicRef(env, userId) {
  const profile = await getProfile(env, userId);
  if (!profile) return String(userId);
  if (!profile.id) {
    profile.id = crypto.randomUUID();
    await env.PROFILES.put(`profile:${userId}`, JSON.stringify(profile), { metadata: { geo: geoOf(profile) || 0 } });
  }
  await env.PROFILES.put(`uid:${profile.id}`, String(userId));
  return profile.id;
}

// Buttons on older messages still carry the number.
async function resolveRef(env, ref) {
  return /^\d+$/.test(ref) ? ref : (await env.PROFILES.get(`uid:${ref}`)) || "0";
}

async function sendDeleteProfileConfirmation(env, chatId, source = null) {
  return deliverText(env, chatId, source, "<b>Видалити профіль?</b>\nПрофіль і фото будуть видалені безповоротно.", {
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
  return deliverText(env, chatId, source, `${intro}<b>Інтереси</b>\n\nВідкрий категорію й познач своє, до ${INTEREST_LIMIT} пунктів. Коли закінчиш, натисни «Готово».\n\n${escapeHtml(interestsSummary(profile))}`, {
    parse_mode: "HTML",
    reply_markup: interestCategoriesKeyboard(profile),
  });
}

async function sendInterestCategory(env, chatId, profile, category, source = null) {
  return deliverText(env, chatId, source, `<b>${escapeHtml(category.title)}</b>\n\nНатисни, щоб обрати або прибрати. Обране позначене «+».\n\n${escapeHtml(interestsSummary(profile))}`, {
    parse_mode: "HTML",
    reply_markup: interestItemsKeyboard(profile, category),
  });
}

async function sendEditPrompt(env, chatId, field, profile, source = null) {
  const cancelRow = [{ text: "Скасувати", callback_data: "edit_cancel" }];
  const send = (text, keyboard) => deliverText(env, chatId, source, text, { parse_mode: "HTML", reply_markup: keyboard });
  const post = (title, how, ...rows) => send(`<b>${title}</b>\n\n${how}`, { inline_keyboard: [...rows, cancelRow] });
  if (field === "name") return post("Нове ім’я", "Напиши його повідомленням.");
  if (field === "birthdate") return post("Дата народження", "Напиши дату так: <b>15.06.2002</b>", [{ text: "Очистити дату", callback_data: "edit_clear" }]);
  if (field === "age") return post("Вік", "Напиши число від 1 до 120.");
  if (field === "gender") return post("Стать", "Натисни кнопку нижче.", [{ text: "Хлопець", callback_data: "edit_gender:Хлопець" }, { text: "Дівчина", callback_data: "edit_gender:Дівчина" }]);
  if (field === "character") return send(CHARACTER_TEXT, characterKeyboard(profile, cancelRow));
  if (field === "looking_for") return send(LOOKING_TEXT, lookingForKeyboard(profile, cancelRow));
  if (field === "location") {
    const { text, keyboard } = locationPrompt({ step: "edit", profile });
    return send(text, { inline_keyboard: keyboard });
  }
  if (field === "bio") return post("Про себе", "Напиши кілька речень, до 400 символів.", [{ text: "Очистити", callback_data: "edit_clear" }]);
  if (field === "photo") return post("Фото", "Надішли нове фото в цей чат.", [{ text: "Видалити фото", callback_data: "edit_remove_photo" }]);
}

const LOOKING_TEXT = "<b>Кого шукаєш?</b>\n\nНатисни один варіант.";

// Step number and title are left-aligned (Telegram cannot centre text reliably).
const centerLine = (text) => text;
const stepTitle = (number, title) => `${REGISTER_INTRO}\n\n${centerLine(`Крок ${number} з 9`)}\n${centerLine(`<b>${title}</b>`)}\n\n`;

const REGISTER_INTRO = [
  "<b>Привіт! Це Свайчик</b> — місце, де можна знайти нових друзів та цікавих співрозмовників.",
  "",
  "Створи власний профіль, щоб інші могли дізнатися про тебе, а Свайчик міг знаходити людей зі схожими інтересами, характером та поглядами.",
  "",
  "Твій профіль створюється окремо всередині бота та не використовує твій особистий акаунт Telegram.",
  "",
  "Готовий познайомитися? Тоді почнімо!",
].join("\n");

function question(step) {
  if (step === "name") return stepTitle(1, "Як тебе називати?") + "Напиши своє справжнє ім’я або псевдонім. Обирай сам, як хочеш представитися іншим.";
  if (step === "birthdate") return stepTitle(2, "Коли ти народився?") + "Вкажи дату народження у форматі ДД.ММ.РРРР.\nНаприклад: <b>00.00.2000</b>\nТвій вік визначиться автоматично.";
  if (step === "gender") return stepTitle(3, "Твоя стать?") + "Обери варіант, який тобі підходить.";
  if (step === "location") return locationPrompt({ profile: {} }).text;
  if (step === "looking_for") return stepTitle(5, "Кого хочеш знайти?") + "Обери, з ким хотів би познайомитися.";
  if (step === "character") return stepTitle(6, "Який у тебе характер?") + `Обери до <b>${CHARACTER_LIMIT}</b> рис, які найкраще тебе описують. Не поспішай, обирай те, що справді тобі підходить.\nКоли закінчиш, натисни «Готово».`;
  if (step === "interests") return stepTitle(7, "Чим цікавишся?") + "Обери те, що тобі подобається. Можливо, саме спільні захоплення допоможуть знайти близьку за духом людину.\nКоли закінчиш, натисни «Готово».";
  if (step === "bio") return stepTitle(8, "Розкажи трохи про себе") + "Що варто знати про тебе? Чим займаєшся, що любиш і як проводиш вільний час?\nМожеш написати кілька речень або пропустити цей крок.";
  if (step === "photo") return stepTitle(9, "Твоє фото") + "Додай фотографію до профілю, щоб інші могли краще тебе впізнати.\nНадішли фото або натисни «Без фото».";
  return "";
}

async function sendQuestion(env, chatId, step, source = null) {
  const text = question(step);
  let reply_markup;
  if (step === "gender") {
    reply_markup = { inline_keyboard: [[
      { text: "Хлопець", callback_data: "gender:Хлопець" },
      { text: "Дівчина", callback_data: "gender:Дівчина" },
    ]] };
  } else if (step === "character") {
    reply_markup = characterKeyboard({});
  } else if (step === "looking_for") {
    reply_markup = lookingForKeyboard({}, [{ text: "Пропустити", callback_data: "skip:looking_for" }]);
  } else if (step === "interests") {
    const profile = { interests: [] };
    reply_markup = interestCategoriesKeyboard(profile);
  } else if (step === "location") {
    reply_markup = { inline_keyboard: locationPrompt({ profile: {} }).keyboard };
  } else if (["photo", "bio"].includes(step)) {
    reply_markup = { inline_keyboard: [[{ text: step === "photo" ? "Без фото" : "Пропустити", callback_data: `skip:${step}` }]] };
  }
  return deliverText(env, chatId, source, text, { parse_mode: "HTML", reply_markup });
}

// Steps after gender, in profile order. Answered ones are skipped, so a
// registration started under the old order neither repeats nor loses a step.
const LATER_STEPS = ["location", "looking_for", "character", "interests", "bio", "photo"];

async function saveAndAsk(env, chatId, userId, state, key, value, source = null) {
  state.profile[key] = value;
  let nextStep = { name: "birthdate", birthdate: "gender", age: "gender" }[key];
  if (!nextStep) {
    const p = state.profile;
    const answered = {
      location: "location" in p, looking_for: "looking_for" in p, character: "character" in p,
      // the old flow stored an empty list on entering the interests step
      interests: "interests" in p, photo: "photo_file_id" in p, bio: "bio" in p || "description" in p,
    };
    nextStep = LATER_STEPS.find((step) => !answered[step]);
  }
  if (!nextStep) {
    await persistProfile(env, userId, state.profile);
    return showProfile(env, chatId, userId, source || sourceFromState(state));
  }
  state.step = nextStep;
  await env.PROFILES.put(`state:${userId}`, JSON.stringify(state));
  // every step is its own message: close the previous prompt (drop its
  // buttons) and send the next question as a new message
  const previous = source || sourceFromState(state);
  if (previous?.message_id) {
    try { await telegram(env, "editMessageReplyMarkup", { chat_id: chatId, message_id: previous.message_id, reply_markup: { inline_keyboard: [] } }); } catch {}
  }
  const sent = await sendQuestion(env, chatId, nextStep, null);
  if (sent?.message_id) {
    state.promptMessageId = sent.message_id;
    state.promptHasPhoto = false;
    await env.PROFILES.put(`state:${userId}`, JSON.stringify(state));
  }
  return sent;
}

function profileAge(profile) {
  const born = profile?.birthdate ? parseBirthdate(profile.birthdate) : null;
  return Number(born ? calcAge(born) : profile?.age) || 0;
}

function commonTraits(a, b) {
  const theirs = new Set([...profileInterests(b), ...profileCharacter(b)]);
  return [...profileInterests(a), ...profileCharacter(a)].filter((item) => item !== CHARACTER_UNKNOWN && theirs.has(item));
}

// Adults and minors never see or message each other.
function sameAgeGroup(a, b) {
  const x = profileAge(a), y = profileAge(b);
  return Boolean(x && y) && (x < 18) === (y < 18) && b.status !== "onboarding";
}

async function hiddenIds(env, userId) {
  return (await env.PROFILES.get(`hidden:${userId}`, "json")) || [];
}

// Whether userId may see or contact targetId (age group and reports).
async function canMeet(env, userId, targetId) {
  if ((await hiddenIds(env, userId)).includes(String(targetId))) return false;
  const me = await getProfile(env, userId);
  return me?.status !== "onboarding" && sameAgeGroup(me, await getProfile(env, targetId));
}

function isCompatible(a, b) {
  if (!sameAgeGroup(a, b)) return false;
  return commonTraits(a, b).length > 0;
}

// Compatibility in percent: overlap (Jaccard) of interests + character traits,
// 0 when nothing is shared, capped at 99 so that it never looks "perfect".
function compatibilityPercent(a, b) {
  const pick = (p) => new Set([...profileInterests(p), ...profileCharacter(p)].filter((item) => item !== CHARACTER_UNKNOWN));
  const x = pick(a), y = pick(b);
  const shared = [...x].filter((item) => y.has(item)).length;
  if (!shared) return 0;
  const union = new Set([...x, ...y]).size;
  let score = shared / union;
  // mutual "looking for" match gives a small bonus
  const wantA = new Set(profileLookingFor(a)), wantB = new Set(profileLookingFor(b));
  if ([...wantA].some((item) => wantB.has(item))) score = Math.min(1, score + 0.1);
  return Math.max(1, Math.min(99, Math.round(score * 100)));
}

function randomCaption(profile, mode = "all", me = null) {
  const base = profileCaption(profile, true).replace(/^[^\n]*\n[━]+\n/, "");
  const zodiacIdx = /^z\d+$/.test(mode) ? Number(mode.slice(1)) : -1;
  const title = titleBlock(zodiacIdx >= 0 && ZODIAC_ORDER[zodiacIdx] ? `Зодіак: ${ZODIAC_ORDER[zodiacIdx]}` : ({ city: "Недалеко від мене", match: "Сумісність" }[mode] || "Випадковий профіль"), 6, 14);
  let note = "";
  if (mode === "match" && me) {
    note = isCompatible(me, profile)
      ? `\n\n<b>Сумісність:</b> ${compatibilityPercent(me, profile)}%\n<b>Спільне:</b> ${escapeHtml(commonTraits(me, profile).slice(0, 6).join(", "))}`
      : "\n\n<i>Схожих людей поки немає, тому це випадковий користувач.</i>";
  }
  return `${title}\n${base}${note}`;
}

const REPORT_REASONS = ["Спам або реклама", "Образи чи погрози", "Неприйнятне фото або текст", "Фейкова анкета", "Неправдивий вік", "Інше"];

function reportKeyboard(targetId) {
  return { inline_keyboard: [
    ...REPORT_REASONS.map((reason, i) => [{ text: reason, callback_data: `rep:${i}:${targetId}` }]),
    [{ text: "Скасувати", callback_data: `rep_no:${targetId}` }],
  ] };
}

// Saves the report, hides both users from each other and tells the admin.
async function saveReport(env, userId, targetId, reason) {
  await env.PROFILES.put(`report:${targetId}:${userId}`, JSON.stringify({ reason, at: new Date().toISOString() }));
  for (const [owner, other] of [[userId, targetId], [targetId, userId]]) {
    const hidden = await hiddenIds(env, owner);
    if (!hidden.includes(String(other))) await env.PROFILES.put(`hidden:${owner}`, JSON.stringify([...hidden, String(other)]));
  }
  if (!env.ADMIN_ID) return;
  const target = await getProfile(env, targetId);
  try {
    await telegram(env, "sendMessage", { chat_id: Number(env.ADMIN_ID), text: `Скарга: ${reason}\nНа кого: ${target?.name || "—"} (ID ${targetId})\nВід кого: ID ${userId}` });
  } catch (error) { console.error("report notify failed:", error); }
}

function randomKeyboard(targetId) {
  return {
    inline_keyboard: [
      [{ text: "Спілкуватися", callback_data: `rnd_chat:${targetId}` }],
      [{ text: "Назад", callback_data: "rnd_back" }, { text: "Далі", callback_data: "rnd_next" }],
      [{ text: "Поскаржитись", callback_data: `rnd_report:${targetId}` }],
    ],
  };
}

async function listProfiles(env) {
  const profiles = [];
  let cursor;
  do {
    const page = await env.PROFILES.list({ prefix: "profile:", cursor });
    for (const key of page.keys) profiles.push({ id: key.name.slice("profile:".length), geo: key.metadata?.geo });
    cursor = page.list_complete ? undefined : page.cursor;
  } while (cursor);
  return profiles;
}

async function showRandomProfile(env, chatId, userId, source = null, mode = null) {
  const me = await getProfile(env, userId);
  if (!me) {
    await telegram(env, "sendMessage", { chat_id: chatId, text: "Спочатку створи профіль. Натисни «Зареєструватися» або надішли /start." });
    return;
  }
  if (await env.PROFILES.get(`chat:${userId}`)) {
    await telegram(env, "sendMessage", { chat_id: chatId, text: "Ти зараз у чаті. Заверши його командою /stop, щоб шукати далі." });
    return;
  }
  const previousMode = (await env.PROFILES.get(`rnd_mode:${userId}`)) || "all";
  mode = mode || previousMode;
  const myGeo = mode === "city" ? geoOf(me) : null;
  if (mode === "city" && !sameArea(myGeo, myGeo)) {
    await deliverText(env, chatId, source, "Щоб шукати поруч, спочатку заново вкажи, звідки ти.", { reply_markup: { inline_keyboard: [[{ text: "Вказати, звідки я", callback_data: "edit:location" }], [{ text: "Назад", callback_data: "welcome_back" }]] } });
    return;
  }
  if (me.status === "onboarding") { await showProfile(env, chatId, userId, source); return; }
  if (!profileAge(me)) {
    await deliverText(env, chatId, source, "Щоб бачити інших користувачів, спочатку вкажи дату народження.", { reply_markup: { inline_keyboard: [[{ text: "Вказати дату народження", callback_data: "edit:birthdate" }], [{ text: "Назад", callback_data: "welcome_back" }]] } });
    return;
  }
  await env.PROFILES.put(`rnd_mode:${userId}`, mode);
  // each kind of search has its own history
  let seen = mode !== previousMode ? [] : (await env.PROFILES.get(`rnd_seen:${userId}`, "json")) || [];
  const hidden = await hiddenIds(env, userId);
  let others = (await listProfiles(env)).filter((item) => item.id !== String(userId) && !hidden.includes(item.id));
  if (mode === "city") {
    // profiles saved before the geo metadata are read once to get their place
    const matches = await Promise.all(others.map(async (item) =>
      sameArea(myGeo, item.geo === undefined ? geoOf(await env.PROFILES.get(`profile:${item.id}`, "json")) : item.geo)));
    others = others.filter((_, i) => matches[i]);
  }
  const loaded = await Promise.all(others.map(async (item) => [item, await env.PROFILES.get(`profile:${item.id}`, "json")]));
  const zSign = /^z\d+$/.test(mode) ? ZODIAC_ORDER[Number(mode.slice(1))] : null;
  const allowed = loaded.filter(([, profile]) => sameAgeGroup(me, profile) && (!zSign || zodiacOfProfile(profile) === zSign));
  const similar = mode === "match" ? allowed.filter(([, profile]) => isCompatible(me, profile)) : [];
  others = (zSign ? allowed : (similar.length ? similar : allowed)).map(([item]) => item);
  const all = others.map((item) => item.id);
  let pool = all.filter((id) => !seen.includes(id));
  if (!pool.length && all.length) { seen = []; pool = all; } // коло завершено, починаємо заново
  let target = null;
  let targetId = null;
  while (!target && pool.length) {
    [targetId] = pool.splice(Math.floor(Math.random() * pool.length), 1);
    target = await env.PROFILES.get(`profile:${targetId}`, "json");
    if (mode === "city" && !sameArea(myGeo, geoOf(target))) target = null;
    if (target && !sameAgeGroup(me, target)) target = null;
    if (target && zSign && zodiacOfProfile(target) !== zSign) target = null;
  }
  if (!target && zSign) {
    await deliverText(env, chatId, source, `Поки що немає людей зі знаком ${zSign}. Обери інший знак.`, { reply_markup: zodiacKeyboard() });
    return;
  }
  if (!target) {
    const back = [{ text: "Назад", callback_data: "welcome_back" }];
    await deliverText(env, chatId, source,
      mode === "city" ? `Поки що недалеко від тебе (${me.location}) немає інших користувачів. Спробуй пізніше.` : "Поки що немає інших користувачів. Спробуй пізніше.",
      { reply_markup: { inline_keyboard: mode === "city" ? [[{ text: "Випадково", callback_data: "search_random" }], back] : [back] } });
    return;
  }
  seen.push(targetId);
  await env.PROFILES.put(`rnd_seen:${userId}`, JSON.stringify(seen.slice(-200)));
  await env.PROFILES.put(`rnd_view:${userId}`, targetId);
  const caption = randomCaption(target, mode, me);
  const keyboard = randomKeyboard(await publicRef(env, targetId));
  const photo = target.photo_file_id || target.photo_url;
  if (photo) {
    try { await deliverPhoto(env, chatId, source, photo, caption, keyboard); return; } catch (error) { console.error("random photo failed:", error); }
  }
  await deliverText(env, chatId, source, caption, { parse_mode: "HTML", reply_markup: keyboard });
}

async function sendChatInvite(env, chatId, userId, targetId) {
  const ref = await publicRef(env, userId);
  const me = await getProfile(env, userId);
  if (!me) return;
  if (String(targetId) === String(userId)) return;
  if (!(await canMeet(env, userId, targetId))) {
    await telegram(env, "sendMessage", { chat_id: chatId, text: "Ця анкета недоступна." });
    return;
  }
  if (await env.PROFILES.get(`chat:${targetId}`)) {
    await telegram(env, "sendMessage", { chat_id: chatId, text: "Ця людина зараз спілкується з кимось іншим. Спробуй іншу." });
    return;
  }
  await env.PROFILES.put(`invite:${userId}:${targetId}`, "1", { expirationTtl: 86400 });
  const name = escapeHtml(me.name || "Хтось");
  const born = me.birthdate ? parseBirthdate(me.birthdate) : null;
  const age = born ? calcAge(born) : me.age;
  const bio = age ? `, ${escapeHtml(age)}` : "";
  try {
    await telegram(env, "sendMessage", {
      chat_id: Number(targetId),
      text: `<b>${name}${bio}</b> побачив(ла) твій профіль і хоче з тобою поспілкуватися.\n\nПриймаєш?`,
      parse_mode: "HTML",
      reply_markup: { inline_keyboard: [[
        { text: "Приймаю", callback_data: `inv_yes:${ref}` },
        { text: "Відхиляю", callback_data: `inv_no:${ref}` },
      ]] },
    });
    await telegram(env, "sendMessage", { chat_id: chatId, text: "Запрошення надіслано. Чекаємо на відповідь." });
  } catch (error) {
    console.error("invite failed:", error);
    await telegram(env, "sendMessage", { chat_id: chatId, text: "Не вдалося надіслати запрошення: людина могла заблокувати бота." });
  }
}

async function startChat(env, aId, bId) {
  await env.PROFILES.put(`chat:${aId}`, String(bId));
  await env.PROFILES.put(`chat:${bId}`, String(aId));
  const text = "Чат розпочато\n\nПросто пиши сюди, я передам повідомлення співрозмовнику.\n\nЩоб завершити розмову, надішли /stop.";
  for (const id of [aId, bId]) {
    try { await telegram(env, "sendMessage", { chat_id: Number(id), text }); } catch (error) { console.error("startChat notify failed:", error); }
  }
}

async function endChat(env, userId) {
  const peer = await env.PROFILES.get(`chat:${userId}`);
  if (!peer) return false;
  await env.PROFILES.delete(`chat:${userId}`);
  await env.PROFILES.delete(`chat:${peer}`);
  const farewell = (who) =>
    `Чат завершено.\n\n${who} Дякуємо за розмову.\nХочеш знайти когось ще? Натискай «Випадково».`;
  const again = { inline_keyboard: [[{ text: "Випадково", callback_data: "search_random" }]] };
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
  // "search_interests" is the old name of the button on earlier messages
  if (data === "search_random" || data === "search_city" || data === "search_match" || data === "search_interests" || data === "rnd_next") {
    const mode = { search_random: "all", search_city: "city", search_match: "match", search_interests: "match" }[data] || null;
    await showRandomProfile(env, chatId, userId, source, mode);
    return true;
  }
  if (data === "search_zodiac") {
    await deliverText(env, chatId, source, "<b>Зодіак</b>\nОбери знак, і я покажу людей цього знаку:", { parse_mode: "HTML", reply_markup: zodiacKeyboard() });
    return true;
  }
  if (/^zod:\d+$/.test(data)) {
    const idx = Number(data.slice(4));
    if (idx >= 0 && idx < ZODIAC_ORDER.length) await showRandomProfile(env, chatId, userId, source, `z${idx}`);
    return true;
  }
  if (data.startsWith("rnd_report:") || data.startsWith("rep_no:")) {
    const targetId = data.split(":")[1]; // passed on to the buttons as is
    const keyboard = data.startsWith("rnd_report:") ? reportKeyboard(targetId) : randomKeyboard(targetId);
    await tryEdit(env, "editMessageReplyMarkup", { chat_id: chatId, message_id: source?.message_id, reply_markup: keyboard });
    return true;
  }
  if (data.startsWith("rep:")) {
    const [, index, ref] = data.split(":");
    const targetId = await resolveRef(env, ref);
    const reason = REPORT_REASONS[Number(index)];
    if (!reason || targetId === String(userId) || !(await getProfile(env, targetId))) return true;
    await saveReport(env, userId, targetId, reason);
    await telegram(env, "sendMessage", { chat_id: chatId, text: "Дякую, скаргу прийнято. Цю анкету ти більше не побачиш." });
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
    if (!prev || !(await canMeet(env, userId, prevId))) { await sendWelcome(env, chatId, userId, source); return true; }
    await env.PROFILES.put(`rnd_seen:${userId}`, JSON.stringify(seen.slice(0, idx)));
    await env.PROFILES.put(`rnd_view:${userId}`, prevId);
    const keyboard = randomKeyboard(await publicRef(env, prevId));
    const photo = prev.photo_file_id || prev.photo_url;
    const caption = randomCaption(prev, (await env.PROFILES.get(`rnd_mode:${userId}`)) || "all", await getProfile(env, userId));
    if (photo) {
      try { await deliverPhoto(env, chatId, source, photo, caption, keyboard); return true; } catch {}
    }
    await deliverText(env, chatId, source, caption, { parse_mode: "HTML", reply_markup: keyboard });
    return true;
  }
  if (data.startsWith("rnd_chat:")) {
    await sendChatInvite(env, chatId, userId, await resolveRef(env, data.split(":")[1]));
    return true;
  }
  if (data.startsWith("inv_yes:") || data.startsWith("inv_no:")) {
    const fromId = await resolveRef(env, data.split(":")[1]);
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
    if (!(await canMeet(env, userId, fromId))) {
      await deliverText(env, chatId, source, "Це запрошення вже неактуальне.");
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
  if (data === "chat_end") { // button on messages sent before it was removed
    await telegram(env, "sendMessage", { chat_id: chatId, text: "Щоб завершити чат, надішли /stop." });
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
    if (request.method === "GET" && url.pathname === "/page") {
      return new Response(PAGE_HTML, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "public, max-age=300" } });
    }
    if (env.PROFILES && request.method === "POST" && url.pathname === "/webhook") {
      // the links in /start need this Worker's public address
      if ((await env.PROFILES.get("public_origin")) !== url.origin) await env.PROFILES.put("public_origin", url.origin);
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
        if (data === "start_menu") {
          await sendStartMenu(env, chatId, source);
          return new Response("ok");
        }
        if (data === "welcome_back" || data.startsWith("mode:")) {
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
        if (data === "cancel_reset") {
          await deliverText(env, chatId, source, "Дію скасовано.", { reply_markup: MAIN_MENU });
          return new Response("ok");
        }
        if (data === "confirm_reset_profile") {
          await deleteAccount(env, userId);
          await deliverText(env, chatId, source, "Акаунт видалено. Щоб створити новий, надішли /start.", { reply_markup: MAIN_MENU });
          return new Response("ok");
        }
        if (data === "onboard_ok") {
          const p = await env.PROFILES.get(`profile:${userId}`, "json");
          if (p) {
            p.status = "active";
            await persistProfile(env, userId, p);
            await sendWelcome(env, chatId, userId, source);
          }
          return new Response("ok");
        }
        if (data === "show_profile") { await showProfile(env, chatId, userId, source); return new Response("ok"); }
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
          await showProfile(env, chatId, userId, source);
          return new Response("ok");
        }
        if (data.startsWith("edit:")) {
          const field = data.slice("edit:".length);
          if (["name", "birthdate", "gender", "character", "looking_for", "location", "bio", "photo", "interests"].includes(field)) {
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
          // "lf_done" comes from the old multi-choice message.
          if (data !== "lf_done") {
            const item = LOOKING_FOR[Number(data.slice("lf:".length))];
            if (!item) return new Response("ok");
            st.profile.looking_for = [item];
          }
          if (inEdit) {
            await persistProfile(env, userId, st.profile);
            await showProfile(env, chatId, userId, source);
          } else {
            await saveAndAsk(env, chatId, userId, st, "looking_for", profileLookingFor(st.profile), source);
          }
          return new Response("ok");
        }
        if (data.startsWith("loc_")) {
          const st = await env.PROFILES.get(`state:${userId}`, "json");
          if (st?.step !== "location" && !(st?.step === "edit" && st.editField === "location")) return new Response("ok");
          const [action, value] = data.split(":");
          const stage = locationStage(st);
          const region = regionIndex(st.locRegion);
          const number = Number(value);
          let place = null;
          if (action === "loc_back") locationBack(st);
          else if (action === "loc_c" && stage === "country" && COUNTRIES[number]) st.locCountry = COUNTRIES[number];
          else if (action === "loc_l" && stage === "type" && PLACE_TYPES.includes(value)) st.locType = value;
          else if (action === "loc_o" && stage === "region" && REGIONS[number] && !isCityRegion(number)) st.locRegion = REGIONS[number][0];
          else if (action === "loc_r" && stage === "raion" && RAIONS[number]?.[1] === region) st.locRaion = number;
          else if (action === "loc_p" && Number.isInteger(number)) st.locPage = number;
          else if (action === "loc_s" && ["city", "village"].includes(stage)) {
            const found = findById(value);
            if (found && (stage === "city" ? found.type === "M" : found.region === region)) place = found;
          }
          // anything else is a button from an older message: show the current step again
          if (place) await saveLocation(env, chatId, userId, st, place, source);
          else await sendLocationPrompt(env, chatId, userId, st, source);
          return new Response("ok");
        }
        if (data === "toggle_birthdate") {
          const p = await getProfile(env, userId);
          if (p) {
            p.hide_birthdate = !p.hide_birthdate;
            await persistProfile(env, userId, p);
            await sendProfileEditMenu(env, chatId, source, p);
          }
          return new Response("ok");
        }
        if (data.startsWith("ch:") || data === "ch_done") {
          const st = await env.PROFILES.get(`state:${userId}`, "json");
          const inCreate = st?.step === "character";
          const inEdit = st?.step === "edit" && st.editField === "character";
          if (!inCreate && !inEdit) return new Response("ok");
          if (data === "ch_done") {
            if (inEdit) {
              await persistProfile(env, userId, st.profile);
              await showProfile(env, chatId, userId, source);
            } else {
              await saveAndAsk(env, chatId, userId, st, "character", profileCharacter(st.profile), source);
            }
            return new Response("ok");
          }
          const item = CHARACTERS[Number(data.slice("ch:".length))];
          if (!item) return new Response("ok");
          st.profile.character = toggleCharacter(profileCharacter(st.profile), item);
          await env.PROFILES.put(`state:${userId}`, JSON.stringify(st));
          const cancelRow = inEdit ? [{ text: "Скасувати", callback_data: "edit_cancel" }] : null;
          await deliverText(env, chatId, source, inEdit ? CHARACTER_TEXT : question("character"), { parse_mode: "HTML", reply_markup: characterKeyboard(st.profile, cancelRow) });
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
            if (st.editField === "location") { st.profile.location = ""; for (const key of GEO_FIELDS) delete st.profile[key]; }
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
              await saveAndAsk(env, chatId, userId, st, "interests", profile.interests, source);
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
        const state = await env.PROFILES.get(`state:${userId}`, "json");
        if (!state) {
          await deliverText(env, chatId, source, "Почни створення профілю командою /start.");
          return new Response("ok");
        }

        if (data.startsWith("gender:") && state.step === "gender") {
          const gender = data.slice("gender:".length);
          if (["Хлопець", "Дівчина"].includes(gender)) await saveAndAsk(env, chatId, userId, state, "gender", gender, source);
        } else if (data.startsWith("skip:") && state.step === data.slice("skip:".length)) {
          const skipped = data.slice("skip:".length);
          if (skipped === "location") await saveAndAsk(env, chatId, userId, state, "location", "", source);
          if (skipped === "looking_for") await saveAndAsk(env, chatId, userId, state, "looking_for", [], source);
          if (skipped === "bio") { state.profile.description = ""; await saveAndAsk(env, chatId, userId, state, "bio", "", source); }
          if (skipped === "photo") await saveAndAsk(env, chatId, userId, state, "photo_file_id", "", source);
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

      const unfinished = await env.PROFILES.get(`state:${userId}`, "json");
      if (unfinished?.step?.startsWith("survey")) await persistProfile(env, userId, unfinished.profile);

      if (unfinished?.step === "category") {
        unfinished.step = "looking_for";
        await env.PROFILES.put(`state:${userId}`, JSON.stringify(unfinished));
        if (!text.startsWith("/")) { await sendQuestion(env, chatId, "looking_for"); return new Response("ok"); }
      }

      if (/^\/myid(?:@\w+)?(?:\s|$)/i.test(text)) {
        await telegram(env, "sendMessage", { chat_id: chatId, text: `Твій ID: ${userId}` });
        return new Response("ok");
      }

      if (/^\/start(?:@\w+)?(?:\s|$)/i.test(text)) {
        await registerBotCommands(env);
        const existing = await env.PROFILES.get(`profile:${userId}`, "json");
        const draft = await env.PROFILES.get(`state:${userId}`, "json");
        if (existing) {
          await env.PROFILES.delete(`state:${userId}`);
          if (existing.status === "onboarding") await showProfile(env, chatId, userId);
          else await sendWelcome(env, chatId, userId);
        } else if (draft?.profile && draft.step !== "edit") {
          const sent = await sendQuestion(env, chatId, draft.step);
          if (sent?.message_id) {
            draft.promptMessageId = sent.message_id;
            draft.promptHasPhoto = false;
            await env.PROFILES.put(`state:${userId}`, JSON.stringify(draft));
          }
        } else {
          await sendStartMenu(env, chatId);
          await startRegistration(env, chatId, userId);
        }
        return new Response("ok");
      }
      if (/^\/delete(?:@\w+)?(?:\s|$)/i.test(text)) {
        await sendDeleteProfileConfirmation(env, chatId);
        return new Response("ok");
      }

      // Menu commands/buttons: open the card/survey directly, with no
      // extra pop-up messages. Old bottom-button texts still work.
      if (text === "Мій профіль" || /^\/profile(?:@\w+)?(?:\s|$)/i.test(text)) {
        await showProfile(env, chatId, userId);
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
          await relayChatMessage(env, message, peerId);
          return new Response("ok");
        }
      }

      const state = await env.PROFILES.get(`state:${userId}`, "json");
      if (!state) return new Response("ok");

      if (state.step === "edit") {
        const field = state.editField;
        if (field === "location") {
          await handleLocationText(env, chatId, userId, state, text);
          await deleteMessageQuiet(env, chatId, message.message_id);
          return new Response("ok");
        }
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
        } else if (field === "gender" || field === "character" || field === "looking_for") {
          await sendEditPrompt(env, chatId, field, state.profile, sourceFromState(state));
          return new Response("ok");
        } else if (field === "bio") setBio(state.profile, text.slice(0, 400));
        await persistProfile(env, userId, state.profile);
        await showProfile(env, chatId, userId, sourceFromState(state));
        await deleteMessageQuiet(env, chatId, message.message_id);
        return new Response("ok");
      }

      if (state.step === "name") {
        if (!text || text.startsWith("/")) {
          await deliverText(env, chatId, sourceFromState(state), "Напиши, як тебе називати.");
          return new Response("ok");
        }
        await saveAndAsk(env, chatId, userId, state, "name", text.slice(0, 100));
await deleteMessageQuiet(env, chatId, message.message_id);
      } else if (state.step === "birthdate") {
        const parsed = parseBirthdate(text);
        if (!parsed) {
          await deliverText(env, chatId, sourceFromState(state), "Неправильний формат дати. Введи дату як ДД.ММ.РРРР, наприклад 15.06.2002.");
          return new Response("ok");
        }
        state.profile.age = calcAge(parsed);
        await saveAndAsk(env, chatId, userId, state, "birthdate", formatBirthdate(parsed));
await deleteMessageQuiet(env, chatId, message.message_id);
      } else if (state.step === "age") {
        const age = Number(text);
        if (!Number.isInteger(age) || age < 1 || age > 120) {
          await deliverText(env, chatId, sourceFromState(state), "Введи вік числом від 1 до 120.");
          return new Response("ok");
        }
        await saveAndAsk(env, chatId, userId, state, "age", age);
await deleteMessageQuiet(env, chatId, message.message_id);
      } else if (state.step === "gender") {
        await sendQuestion(env, chatId, "gender", sourceFromState(state));
      } else if (state.step === "character") {
        await sendQuestion(env, chatId, "character", sourceFromState(state));
      } else if (state.step === "looking_for") {
        await sendQuestion(env, chatId, "looking_for", sourceFromState(state));
      } else if (state.step === "location") {
        await handleLocationText(env, chatId, userId, state, text);
await deleteMessageQuiet(env, chatId, message.message_id);
      } else if (state.step === "bio") {
        const bio = text.slice(0, 400);
        state.profile.description = bio;
        await saveAndAsk(env, chatId, userId, state, "bio", bio);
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
        await saveAndAsk(env, chatId, userId, state, "photo_file_id", photo);
      }
      return new Response("ok");
    } catch (error) {
      console.error("Update failed:", error);
      const chatId = update.message?.chat?.id || update.callback_query?.message?.chat?.id;
      try { if (chatId) await telegram(env, "sendMessage", { chat_id: chatId, text: "Щось пішло не так. Спробуй ще раз або надішли /start." }); } catch {}
      return new Response("ok");
    }
  },
};
