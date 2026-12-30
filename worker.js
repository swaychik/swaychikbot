const START_TEXT = "Створення профілю\nЯк тебе називати?";

// /start: text only, one button that opens the main menu.
const START_MENU_TEXT = [
  "<b>Привіт!</b>",
  "",
  "Це Свайчик — бот для знайомств, де можна знайти нових друзів, цікавих співрозмовників та людей, з якими є про що поговорити.",
  "",
  "Створи свою анкету, переглядай інших користувачів та знаходь тих, з ким захочеться познайомитися.",
  "",
  "Керувати ботом можна за допомогою кнопок або команд, що починаються зі знака /.",
].join("\n");

const START_MENU_KEYBOARD = { inline_keyboard: [
  [{ text: "Знайомитися", callback_data: "welcome_back" }],
] };

const WELCOME_TEXT = [
  "<b>Знайомства у своєму темпі</b>",
  "",
  "Тут можна познайомитися з людьми, знайти співрозмовника або просто почати спілкування без зайвих очікувань.",
  "",
  "<b>То з чого почнемо?</b>",
].join("\n");

async function sendStartMenu(env, chatId, source = null) {
  return deliverText(env, chatId, source, START_MENU_TEXT, { parse_mode: "HTML", reply_markup: START_MENU_KEYBOARD });
}

// "Зареєструватися" is shown only to users who have no profile yet.
function welcomeKeyboard(hasProfile) {
  const rows = [];
  if (hasProfile) rows.push([{ text: "Мій профіль", callback_data: "show_profile" }]);
  else rows.push([{ text: "Зареєструватися", callback_data: "welcome_register" }]);
  rows.push([{ text: "За інтересами", callback_data: "search_interests" }]);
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
  const state = { step: "name", profile: { telegram_user_id: userId } };
  await env.PROFILES.put(`state:${userId}`, JSON.stringify(state));
  const sent = await telegram(env, "sendMessage", { chat_id: chatId, text: START_TEXT, reply_markup: MAIN_MENU });
  if (sent.result?.message_id) { state.promptMessageId = sent.result.message_id; state.promptHasPhoto = false; await env.PROFILES.put(`state:${userId}`, JSON.stringify(state)); }
}
// No bottom reply keyboard at all. The old panel is removed with
// ReplyKeyboardRemove, and "Мій профіль" lives only in
// the "Меню" button next to the input field as /profile
// commands (registered via setMyCommands below). Nothing pops up
// automatically; the user opens the menu themselves.
const MAIN_MENU = { remove_keyboard: true };

const BOT_COMMANDS = [
  { command: "start", description: "Почати або створити профіль" },
  { command: "profile", description: "Мій профіль" },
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
const BOT_VERSION = "menu-v12-no-survey"; // bump to force migration; also shown in /menu reply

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
const CATEGORIES = { shy: "Мені складно знайомитися", normal: "Знайомлюся нормально" };

function categoryKeyboard(prefix, extraRow) {
  const rows = Object.entries(CATEGORIES).map(([id, title]) => [{ text: title, callback_data: `${prefix}:${id}` }]);
  if (extraRow) rows.push(extraRow);
  return { inline_keyboard: rows };
}

const CHARACTER_UNKNOWN = "Не знаю, як себе описати";
const CHARACTERS = ["Сором'язливий", "Спокійний", "Товариський", "Відкритий", "Веселий", "Серйозний", "Доброзичливий", "Чутливий", "Емоційний", "Скромний", "Впертий", "Турботливий", "Замкнутий", "Допитливий", "Іронічний", CHARACTER_UNKNOWN];
const CHARACTER_LIMIT = 5;
const CHARACTER_TEXT = `Характер\nОбери риси, які найкраще тебе описують (до ${CHARACTER_LIMIT}).`;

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
  const character = profileCharacter(profile);
  return [
    titleBlock("Мій профіль"),
    `<b>Ім’я:</b> ${clean(profile.name)}`,
    ageLine,
    `<b>Стать:</b> ${clean(profile.gender)}`,
    `<b>Звідки:</b> ${clean(profile.location)}`,
    `<b>Категорія:</b> ${CATEGORIES[profile.category] || "—"}`,
    `<b>Характер:</b> ${character.length ? clean(character.join(", ")) : "—"}`,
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

async function sendProfileEditMenu(env, chatId, source = null) {
  return deliverText(env, chatId, source, "<b>Редагувати профіль</b>\nОбери, що хочеш змінити:", {
    parse_mode: "HTML",
    reply_markup: { inline_keyboard: [
      [{ text: "Ім’я", callback_data: "edit:name" }, { text: "Дата народження", callback_data: "edit:birthdate" }],
      [{ text: "Вік", callback_data: "edit:age" }, { text: "Стать", callback_data: "edit:gender" }],
      [{ text: "Звідки", callback_data: "edit:location" }, { text: "Опис", callback_data: "edit:bio" }],
      [{ text: "Категорія", callback_data: "edit:category" }, { text: "Кого шукаю", callback_data: "edit:looking_for" }],
      [{ text: "Характер", callback_data: "edit:character" }, { text: "Інтереси", callback_data: "edit:interests" }],
      [{ text: "Фото", callback_data: "edit:photo" }],
      [{ text: "Видалити профіль", callback_data: "delete_profile_request" }],
      [{ text: "Назад до профілю", callback_data: "show_profile" }],
    ] },
  });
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
  } else if (field === "category") {
    return deliverText(env, chatId, source, "Обери свою категорію:", { reply_markup: categoryKeyboard("edit_category", cancelRow) });
  } else if (field === "character") {
    return deliverText(env, chatId, source, CHARACTER_TEXT, { reply_markup: characterKeyboard(profile, cancelRow) });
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

function question(step) {
  if (step === "name") return "Як тебе називати?";
  if (step === "birthdate") return "Коли твій день народження?\nВведи дату у форматі ДД.ММ.РРРР (наприклад, 15.06.2002).\nАбо натисни «Пропустити» і вкажи вік вручну.";
  if (step === "age") return "Скільки тобі років?";
  if (step === "gender") return "Твоя стать?";
  if (step === "category") return "Як тобі знайомитися? Обери категорію.";
  if (step === "character") return CHARACTER_TEXT;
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
  } else if (step === "category") {
    reply_markup = categoryKeyboard("category");
  } else if (step === "character") {
    reply_markup = characterKeyboard({});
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

function randomCaption(profile) {
  const base = profileCaption(profile).replace(/^[^\n]*\n[━]+\n/, "");
  const title = titleBlock("Випадковий профіль");
  return `${title}\n${base}`;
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
  if (!pool.length) {
    await deliverText(env, chatId, source, "Поки що немає інших профілів. Спробуй пізніше.", { reply_markup: { inline_keyboard: [[{ text: "Назад", callback_data: "welcome_back" }]] } });
    return;
  }
  const targetId = pool[Math.floor(Math.random() * pool.length)];
  const target = await env.PROFILES.get(`profile:${targetId}`, "json");
  if (!target) { await showRandomProfile(env, chatId, userId, source); return; }
  seen.push(targetId);
  await env.PROFILES.put(`rnd_seen:${userId}`, JSON.stringify(seen.slice(-200)));
  await env.PROFILES.put(`rnd_view:${userId}`, targetId);
  const caption = randomCaption(target);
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
  if (String(targetId) === String(userId)) return;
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

async function startChat(env, aId, bId) {
  await env.PROFILES.put(`chat:${aId}`, String(bId));
  await env.PROFILES.put(`chat:${bId}`, String(aId));
  const text = "Чат розпочато.\nПишіть повідомлення, бот передаватиме їх співрозмовнику.\nЩоб завершити розмову, надішли /stop.";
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
        if (data === "search_interests") {
          const existing = await getProfile(env, userId);
          if (!existing) {
            await telegram(env, "sendMessage", { chat_id: chatId, text: "Спочатку створи профіль. Натисни «Зареєструватися» або надішли /start." });
            return new Response("ok");
          }
          await telegram(env, "sendMessage", { chat_id: chatId, text: `Пошук за інтересами скоро з’явиться. Ми вже працюємо над цим.` });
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
          await deliverText(env, chatId, source, "Профіль і фото видалено. Надішли /start, щоб створити новий профіль.", { reply_markup: MAIN_MENU });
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
          if (["name", "birthdate", "age", "gender", "category", "character", "looking_for", "location", "bio", "photo", "interests"].includes(field)) {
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
              await saveAndAsk(env, chatId, userId, st, "looking_for", profileLookingFor(st.profile), "character", source);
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
        if (data.startsWith("edit_category:")) {
          const category = data.slice("edit_category:".length);
          const st = await env.PROFILES.get(`state:${userId}`, "json");
          if (st?.step === "edit" && st.editField === "category" && Object.hasOwn(CATEGORIES, category)) {
            st.profile.category = category;
            await persistProfile(env, userId, st.profile);
            await showProfile(env, chatId, userId, source);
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
              await saveAndAsk(env, chatId, userId, st, "character", profileCharacter(st.profile), "location", source);
            }
            return new Response("ok");
          }
          const item = CHARACTERS[Number(data.slice("ch:".length))];
          if (!item) return new Response("ok");
          st.profile.character = toggleCharacter(profileCharacter(st.profile), item);
          await env.PROFILES.put(`state:${userId}`, JSON.stringify(st));
          const cancelRow = inEdit ? [{ text: "Скасувати", callback_data: "edit_cancel" }] : null;
          await deliverText(env, chatId, source, CHARACTER_TEXT, { reply_markup: characterKeyboard(st.profile, cancelRow) });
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
              await persistProfile(env, userId, profile);
              await showProfile(env, chatId, userId, source);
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
          if (["Хлопець", "Дівчина"].includes(gender)) await saveAndAsk(env, chatId, userId, state, "gender", gender, "category", source);
        } else if (data.startsWith("category:") && state.step === "category") {
          const category = data.slice("category:".length);
          if (Object.hasOwn(CATEGORIES, category)) await saveAndAsk(env, chatId, userId, state, "category", category, "looking_for", source);
        } else if (data.startsWith("skip:") && state.step === data.slice("skip:".length)) {
          const skipped = data.slice("skip:".length);
          if (skipped === "birthdate") await saveAndAsk(env, chatId, userId, state, "birthdate", "", "age", source);
          if (skipped === "location") await saveAndAsk(env, chatId, userId, state, "location", "", "bio", source);
          if (skipped === "bio") { state.profile.description = ""; await saveAndAsk(env, chatId, userId, state, "bio", "", "photo", source); }
          if (skipped === "photo") {
            if (!Array.isArray(state.profile.interests)) state.profile.interests = [];
            await saveAndAsk(env, chatId, userId, state, "interests", state.profile.interests, "interests", source);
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

      const unfinished = await env.PROFILES.get(`state:${userId}`, "json");
      if (unfinished?.step?.startsWith("survey")) await persistProfile(env, userId, unfinished.profile);

      if (/^\/start(?:@\w+)?(?:\s|$)/i.test(text)) {
        await registerBotCommands(env);
        await sendStartMenu(env, chatId);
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
        } else if (field === "gender" || field === "category" || field === "character" || field === "looking_for") {
          await sendEditPrompt(env, chatId, field, state.profile, sourceFromState(state));
          return new Response("ok");
        } else if (field === "location") state.profile.location = text.slice(0, 120);
        else if (field === "bio") setBio(state.profile, text.slice(0, 400));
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
      } else if (state.step === "category") {
        await sendQuestion(env, chatId, "category", sourceFromState(state));
      } else if (state.step === "character") {
        await sendQuestion(env, chatId, "character", sourceFromState(state));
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
      }
      return new Response("ok");
    } catch {
      return new Response("Temporary processing error", { status: 500 });
    }
  },
};
