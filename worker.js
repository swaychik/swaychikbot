const START_TEXT = "Створення профілю\nЯк тебе називати?";
const MAIN_MENU = {
  keyboard: [[{ text: "Мій профіль" }, { text: "Моя анкета" }]],
  resize_keyboard: true,
  is_persistent: true,
};
const MIN_AGE = 18;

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

// ---------- Firebase ----------
let firebaseTokenCache = { token: "", expiresAt: 0 };

function base64Url(bytes) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
}

function serviceAccountOf(env) {
  const account = JSON.parse(env.FIREBASE_SERVICE_ACCOUNT || "{}");
  if (account.project_id !== "swaychikbot-2b048" || !account.private_key) {
    throw new Error("Firebase service account secret is missing or invalid");
  }
  return account;
}

async function getFirebaseAccessToken(account) {
  if (firebaseTokenCache.token && firebaseTokenCache.expiresAt > Date.now() + 60000) return firebaseTokenCache.token;
  const now = Math.floor(Date.now() / 1000);
  const enc = new TextEncoder();
  const header = base64Url(enc.encode(JSON.stringify({ alg: "RS256", typ: "JWT" })));
  const claim = base64Url(enc.encode(JSON.stringify({
    iss: account.client_email,
    scope: "https://www.googleapis.com/auth/datastore",
    aud: account.token_uri,
    iat: now,
    exp: now + 3600,
  })));
  const unsigned = `${header}.${claim}`;
  const pem = account.private_key.replace(/-----BEGIN PRIVATE KEY-----|-----END PRIVATE KEY-----|\s/g, "");
  const keyBytes = Uint8Array.from(atob(pem), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey("pkcs8", keyBytes, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"]);
  const signature = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, enc.encode(unsigned));
  const response = await fetch(account.token_uri, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: `${unsigned}.${base64Url(new Uint8Array(signature))}`,
    }),
  });
  if (!response.ok) throw new Error("Firebase service-account token exchange failed");
  const data = await response.json();
  firebaseTokenCache = { token: data.access_token, expiresAt: Date.now() + data.expires_in * 1000 };
  return data.access_token;
}

function firestoreValue(value) {
  if (value === null || value === undefined) return { nullValue: null };
  if (typeof value === "boolean") return { booleanValue: value };
  if (typeof value === "number") return Number.isInteger(value) ? { integerValue: String(value) } : { doubleValue: value };
  if (typeof value === "string") return { stringValue: value };
  if (Array.isArray(value)) return { arrayValue: { values: value.map(firestoreValue) } };
  if (typeof value === "object") return { mapValue: { fields: firestoreFields(value) } };
  return { stringValue: String(value) };
}

function firestoreFields(object) {
  return Object.fromEntries(Object.entries(object).map(([k, v]) => [k, firestoreValue(v)]));
}

async function firestoreRequest(env, userId, method, profile) {
  const account = serviceAccountOf(env);
  const token = await getFirebaseAccessToken(account);
  const name = `projects/${account.project_id}/databases/(default)/documents/profiles/${userId}`;
  const response = await fetch(`https://firestore.googleapis.com/v1/${name}`, {
    method,
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: profile ? JSON.stringify({ fields: firestoreFields(profile) }) : undefined,
  });
  if (!response.ok) throw new Error(`Firestore ${method} failed`);
}

// ---------- Telegram і Cloudinary ----------
function botToken(env) {
  const token = env.SWAYCHIK_BOT || env.TELEGRAM_BOT_TOKEN;
  if (!token) throw new Error("Bot token secret is not configured");
  return token;
}

async function telegram(env, method, payload) {
  const response = await fetch(`https://api.telegram.org/bot${botToken(env)}/${method}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!response.ok) throw new Error(`Telegram API ${method} failed: ${await response.text()}`);
  return response.json();
}

function send(env, chatId, text, replyMarkup, extra = {}) {
  return telegram(env, "sendMessage", { chat_id: chatId, text, reply_markup: replyMarkup, ...extra });
}

async function cloudinaryCall(env, action, params, file) {
  if (!env.CLOUDINARY_URL) throw new Error("Cloudinary secret is not configured");
  const url = new URL(env.CLOUDINARY_URL);
  const apiKey = decodeURIComponent(url.username);
  const apiSecret = decodeURIComponent(url.password);
  const signed = { ...params, timestamp: String(Math.floor(Date.now() / 1000)) };
  const base = Object.keys(signed).sort().map((k) => `${k}=${signed[k]}`).join("&");
  const digest = await crypto.subtle.digest("SHA-1", new TextEncoder().encode(base + apiSecret));
  const signature = Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
  const form = new FormData();
  for (const [k, v] of Object.entries(signed)) form.set(k, v);
  form.set("api_key", apiKey);
  form.set("signature", signature);
  if (file) form.set("file", file.blob, file.name);
  const response = await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(url.hostname)}/image/${action}`, { method: "POST", body: form });
  if (!response.ok) throw new Error(`Cloudinary ${action} failed`);
  return response.json();
}

async function uploadProfilePhoto(env, fileId, userId) {
  const info = await telegram(env, "getFile", { file_id: fileId });
  const path = info.result?.file_path;
  if (!path) throw new Error("Telegram photo file path is missing");
  if (info.result.file_size > 15 * 1024 * 1024) throw new Error("Telegram photo is too large");
  const file = await fetch(`https://api.telegram.org/file/bot${botToken(env)}/${path}`);
  if (!file.ok) throw new Error("Telegram photo download failed");
  const uploaded = await cloudinaryCall(env, "upload", {}, { blob: await file.blob(), name: `profile-${userId}.jpg` });
  return { photo_file_id: fileId, photo_url: uploaded.secure_url, photo_public_id: uploaded.public_id };
}

// ---------- Дата народження ----------
function ageFrom(birthDate) {
  const [d, m, y] = birthDate.split(".").map(Number);
  const now = new Date();
  const month = now.getUTCMonth() + 1;
  const before = month < m || (month === m && now.getUTCDate() < d);
  return now.getUTCFullYear() - y - (before ? 1 : 0);
}

function parseBirthDate(text) {
  const match = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec(text);
  if (!match) return { error: "Напиши дату у форматі ДД.ММ.РРРР, наприклад 05.03.2000." };
  const [d, m, y] = match.slice(1).map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d) return { error: "Такої дати не існує. Спробуй ще раз." };
  const value = `${String(d).padStart(2, "0")}.${String(m).padStart(2, "0")}.${y}`;
  const age = ageFrom(value);
  if (age < MIN_AGE) return { error: `Бот знайомств доступний лише з ${MIN_AGE} років.` };
  if (age > 100) return { error: "Перевір рік народження." };
  return { value, age };
}

// ---------- Профіль ----------
const escapeHtml = (v) => String(v ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

async function loadData(env, userId) {
  const saved = await env.PROFILES.get(`profile:${userId}`, "json");
  const state = await env.PROFILES.get(`state:${userId}`, "json");
  return { saved, state, profile: saved || state?.profile };
}

// Зберігає зміни і в готовому профілі, і в незавершеній анкеті
async function updateProfile(env, userId, changes) {
  const { saved, state } = await loadData(env, userId);
  if (state?.profile) {
    Object.assign(state.profile, changes);
    await env.PROFILES.put(`state:${userId}`, JSON.stringify(state));
  }
  if (saved) {
    Object.assign(saved, changes);
    await env.PROFILES.put(`profile:${userId}`, JSON.stringify(saved));
    await firestoreRequest(env, userId, "PATCH", saved);
  }
}

const PROFILE_BUTTONS = {
  inline_keyboard: [
    [{ text: "✏️ Ім’я", callback_data: "edit:name" }, { text: "🎂 Дата народження", callback_data: "edit:birth" }],
    [{ text: "⚧ Стать", callback_data: "edit:gender" }, { text: "📍 Звідки", callback_data: "edit:location" }],
    [{ text: "📝 Опис", callback_data: "edit:about" }, { text: "📷 Фото", callback_data: "edit:photo" }],
    [{ text: "🗑 Видалити профіль", callback_data: "delete_profile", style: "danger" }],
  ],
};

async function showProfile(env, chatId, userId) {
  const { profile } = await loadData(env, userId);
  if (!profile?.name) return send(env, chatId, "Профіль ще не створено. Надішли /start, щоб почати.", MAIN_MENU);
  const age = profile.birth_date ? ageFrom(profile.birth_date) : profile.age;
  const caption = [
    `<b>${escapeHtml(profile.name)}</b>${age ? `, ${age}` : ""}`,
    "",
    `🎂 <b>Дата народження:</b> ${escapeHtml(profile.birth_date || "не вказано")}`,
    `👤 <b>Стать:</b> ${escapeHtml(profile.gender || "не вказано")}`,
    `📍 <b>Звідки:</b> ${escapeHtml(profile.location || "не вказано")}`,
    "",
    "📝 <b>Про себе</b>",
    `<blockquote>${escapeHtml(profile.about || "Опис ще не додано")}</blockquote>`,
  ].join("\n");
  const photo = profile.photo_file_id || profile.photo_url;
  if (!photo) return send(env, chatId, caption, PROFILE_BUTTONS, { parse_mode: "HTML" });
  const payload = { chat_id: chatId, photo, caption, parse_mode: "HTML", reply_markup: PROFILE_BUTTONS };
  try {
    await telegram(env, "sendPhoto", payload);
  } catch (error) {
    if (!profile.photo_url || photo === profile.photo_url) throw error;
    await telegram(env, "sendPhoto", { ...payload, photo: profile.photo_url });
  }
}

async function deleteProfile(env, chatId, userId) {
  const { profile } = await loadData(env, userId);
  if (!profile) return send(env, chatId, "Профіль не знайдено.", MAIN_MENU);
  if (profile.photo_public_id) await cloudinaryCall(env, "destroy", { public_id: profile.photo_public_id });
  await firestoreRequest(env, userId, "DELETE");
  for (const prefix of ["profile", "state", "edit"]) await env.PROFILES.delete(`${prefix}:${userId}`);
  return send(env, chatId, "Профіль, анкету та фото видалено. Надішли /start, щоб створити новий.", { remove_keyboard: true });
}

// ---------- Редагування профілю ----------
const CANCEL = [{ text: "Скасувати", callback_data: "cancel_edit" }];
const EDIT_PROMPTS = {
  name: "Напиши нове ім’я.",
  birth: "Напиши дату народження у форматі ДД.ММ.РРРР.",
  gender: "Обери стать.",
  location: "Звідки ти?",
  about: "Напиши кілька слів про себе (до 500 символів).",
  photo: "Надішли нове фото.",
};

async function startEdit(env, chatId, userId, field) {
  if (!EDIT_PROMPTS[field]) return;
  await env.PROFILES.put(`edit:${userId}`, JSON.stringify({ field }));
  const rows = [CANCEL];
  if (field === "gender") rows.unshift(["Хлопець", "Дівчина"].map((g) => ({ text: g, callback_data: `setgender:${g}` })));
  return send(env, chatId, EDIT_PROMPTS[field], { inline_keyboard: rows });
}

async function finishEdit(env, chatId, userId, changes) {
  await updateProfile(env, userId, changes);
  await env.PROFILES.delete(`edit:${userId}`);
  await send(env, chatId, "✅ Зміни збережено.", MAIN_MENU);
  return showProfile(env, chatId, userId);
}

async function handleEditMessage(env, chatId, userId, edit, message, text) {
  if (edit.field === "photo") {
    const fileId = message.photo?.at(-1)?.file_id;
    if (!fileId) return send(env, chatId, "Надішли саме фото.", { inline_keyboard: [CANCEL] });
    const { profile } = await loadData(env, userId);
    const oldId = profile?.photo_public_id;
    await finishEdit(env, chatId, userId, await uploadProfilePhoto(env, fileId, userId));
    if (oldId) await cloudinaryCall(env, "destroy", { public_id: oldId }).catch(console.error);
    return;
  }
  if (!text || text.startsWith("/")) return send(env, chatId, "Напиши відповідь текстом.", { inline_keyboard: [CANCEL] });
  if (edit.field === "survey") return setSurveyAnswer(env, chatId, userId, edit.index, 4, text.slice(0, 500));
  if (edit.field === "gender") return startEdit(env, chatId, userId, "gender");
  if (edit.field === "birth") {
    const birth = parseBirthDate(text);
    if (birth.error) return send(env, chatId, birth.error, { inline_keyboard: [CANCEL] });
    return finishEdit(env, chatId, userId, { birth_date: birth.value, age: birth.age });
  }
  const limit = { name: 100, location: 120, about: 500 }[edit.field];
  return finishEdit(env, chatId, userId, { [edit.field]: text.slice(0, limit) });
}

// ---------- Моя анкета ----------
function surveyEntry(index, choice, custom) {
  return {
    question: SURVEY[index].q,
    choice: ["А", "Б", "В", "Г", "Д"][choice],
    answer: choice === 4 && SURVEY[index].other !== false ? custom : SURVEY[index].a[choice],
  };
}

async function showSurvey(env, chatId, userId) {
  const { saved, state, profile } = await loadData(env, userId);
  if (!profile) return send(env, chatId, "Спочатку створи профіль командою /start.", MAIN_MENU);
  if (!saved && state.step !== "survey" && state.step !== "survey_other") {
    return send(env, chatId, "Спочатку заверши створення профілю.");
  }
  if (state?.step === "survey" || state?.step === "survey_other") {
    await send(env, chatId, "Анкета ще не заповнена. Продовжуємо:");
    state.step = "survey";
    await env.PROFILES.put(`state:${userId}`, JSON.stringify(state));
    return sendSurveyQuestion(env, chatId, state.surveyIndex);
  }
  const answers = profile.survey || [];
  const lines = SURVEY.map((item, i) => {
    const answer = String(answers[i]?.answer || "—");
    const short = answer.length > 120 ? `${answer.slice(0, 120)}…` : answer;
    return `<b>${i + 1}. ${escapeHtml(item.q)}</b>\n└ ${escapeHtml(short)}`;
  });
  const numbers = SURVEY.map((_, i) => ({ text: `✏️ ${i + 1}`, callback_data: `sedit:${i}` }));
  const rows = [];
  for (let i = 0; i < numbers.length; i += 5) rows.push(numbers.slice(i, i + 5));
  rows.push([{ text: "🔄 Заповнити заново", callback_data: "reset_survey" }]);
  return send(env, chatId, `📋 <b>Моя анкета</b>\n\n${lines.join("\n\n")}\n\nНатисни номер, щоб змінити відповідь.`, { inline_keyboard: rows }, { parse_mode: "HTML" });
}

function sendSurveyQuestion(env, chatId, index, prefix = "survey") {
  const item = SURVEY[index];
  const rows = item.a.map((answer, choice) => [{ text: answer, callback_data: `${prefix}:${index}:${choice}` }]);
  if (prefix === "sset") rows.push(CANCEL);
  return send(env, chatId, `Анкета знайомств\n${index + 1}. ${item.q}`, { inline_keyboard: rows });
}

async function setSurveyAnswer(env, chatId, userId, index, choice, custom = "") {
  const { profile } = await loadData(env, userId);
  if (!profile) return;
  const survey = [...(profile.survey || [])];
  survey[index] = surveyEntry(index, choice, custom);
  await updateProfile(env, userId, { survey });
  await env.PROFILES.delete(`edit:${userId}`);
  await send(env, chatId, "✅ Відповідь змінено.", MAIN_MENU);
  return showSurvey(env, chatId, userId);
}

async function startSurvey(env, chatId, userId, state) {
  state.step = "survey";
  state.surveyIndex = 0;
  state.profile.survey = [];
  await env.PROFILES.put(`state:${userId}`, JSON.stringify(state));
  await send(env, chatId, "Профіль створено. Тепер заповни анкету знайомств.", MAIN_MENU);
  return sendSurveyQuestion(env, chatId, 0);
}

async function saveSurveyAnswer(env, chatId, userId, state, choice, custom = "") {
  state.profile.survey[state.surveyIndex] = surveyEntry(state.surveyIndex, choice, custom);
  state.surveyIndex += 1;
  state.step = "survey";
  if (state.surveyIndex >= SURVEY.length) {
    await env.PROFILES.put(`profile:${userId}`, JSON.stringify(state.profile));
    await firestoreRequest(env, userId, "PATCH", state.profile);
    await env.PROFILES.delete(`state:${userId}`);
    return send(env, chatId, "Дякую, анкету заповнено. Меню доступне внизу екрана.", MAIN_MENU);
  }
  await env.PROFILES.put(`state:${userId}`, JSON.stringify(state));
  return sendSurveyQuestion(env, chatId, state.surveyIndex);
}

// ---------- Реєстрація ----------
const QUESTIONS = {
  name: "Як тебе називати?",
  birth: "Твоя дата народження? (ДД.ММ.РРРР)",
  gender: "Твоя стать?",
  location: "Звідки ти? (необов’язково)",
  photo: "Додати фото? (необов’язково)",
  about: "Напиши кілька слів про себе (необов’язково)",
};

function sendQuestion(env, chatId, step) {
  let markup;
  if (step === "gender") {
    markup = { inline_keyboard: [["Хлопець", "Дівчина"].map((g) => ({ text: g, callback_data: `gender:${g}` }))] };
  } else if (["location", "photo", "about"].includes(step)) {
    markup = { inline_keyboard: [[{ text: "Пропустити", callback_data: `skip:${step}` }]] };
  }
  return send(env, chatId, QUESTIONS[step], markup);
}

async function saveAndAsk(env, chatId, userId, state, changes, nextStep) {
  Object.assign(state.profile, changes);
  state.step = nextStep;
  await env.PROFILES.put(`state:${userId}`, JSON.stringify(state));
  return sendQuestion(env, chatId, nextStep);
}

// ---------- Обробка оновлень ----------
async function handleCallback(env, callback) {
  const data = callback.data || "";
  const chatId = callback.message?.chat?.id;
  const userId = callback.from?.id;
  if (!chatId || !userId) return;
  await telegram(env, "answerCallbackQuery", { callback_query_id: callback.id });

  if (data === "cancel_edit" || data === "cancel_reset") {
    await env.PROFILES.delete(`edit:${userId}`);
    return send(env, chatId, "Дію скасовано.", MAIN_MENU);
  }
  if (data.startsWith("edit:")) {
    const { profile } = await loadData(env, userId);
    if (!profile) return send(env, chatId, "Почни з команди /start.");
    return startEdit(env, chatId, userId, data.slice(5));
  }
  if (data.startsWith("setgender:")) {
    const gender = data.slice(10);
    if (["Хлопець", "Дівчина"].includes(gender)) return finishEdit(env, chatId, userId, { gender });
    return;
  }
  if (data === "delete_profile") {
    return send(env, chatId, "Видалити профіль, анкету та фото? Цю дію не можна скасувати.", {
      inline_keyboard: [
        [{ text: "Так, видалити", callback_data: "confirm_reset_profile", style: "danger" }],
        [{ text: "Скасувати", callback_data: "cancel_reset" }],
      ],
    });
  }
  if (data === "confirm_reset_profile") return deleteProfile(env, chatId, userId);
  if (data === "reset_survey") {
    return send(env, chatId, "Стерти відповіді та заповнити анкету заново?", {
      inline_keyboard: [[
        { text: "Так, заново", callback_data: "confirm_reset_survey" },
        { text: "Скасувати", callback_data: "cancel_reset" },
      ]],
    });
  }
  if (data === "confirm_reset_survey") {
    const { profile } = await loadData(env, userId);
    if (!profile) return send(env, chatId, "Спочатку створи профіль командою /start.");
    profile.survey = [];
    await env.PROFILES.put(`profile:${userId}`, JSON.stringify(profile));
    await firestoreRequest(env, userId, "PATCH", profile);
    await env.PROFILES.put(`state:${userId}`, JSON.stringify({ step: "survey", surveyIndex: 0, profile }));
    return sendSurveyQuestion(env, chatId, 0);
  }
  if (data.startsWith("sedit:")) {
    const index = Number(data.slice(6));
    if (SURVEY[index]) return sendSurveyQuestion(env, chatId, index, "sset");
    return;
  }

  const [kind, ...rest] = data.split(":");
  if (kind === "sset" || kind === "survey") {
    const [index, choice] = rest.map(Number);
    if (!SURVEY[index] || ![0, 1, 2, 3, 4].includes(choice)) return;
    const custom = choice === 4 && SURVEY[index].other !== false;
    if (kind === "sset") {
      if (!custom) return setSurveyAnswer(env, chatId, userId, index, choice);
      await env.PROFILES.put(`edit:${userId}`, JSON.stringify({ field: "survey", index }));
      return send(env, chatId, "Напиши свій варіант відповіді.", { inline_keyboard: [CANCEL] });
    }
  }

  const state = await env.PROFILES.get(`state:${userId}`, "json");
  if (!state) return;
  if (kind === "gender" && state.step === "gender" && ["Хлопець", "Дівчина"].includes(rest[0])) {
    return saveAndAsk(env, chatId, userId, state, { gender: rest[0] }, "location");
  }
  if (kind === "skip" && state.step === rest[0]) {
    if (rest[0] === "location") return saveAndAsk(env, chatId, userId, state, { location: "" }, "photo");
    if (rest[0] === "photo") return saveAndAsk(env, chatId, userId, state, {}, "about");
    if (rest[0] === "about") return startSurvey(env, chatId, userId, state);
  }
  if (kind === "survey" && state.step === "survey") {
    const [index, choice] = rest.map(Number);
    if (index !== state.surveyIndex) return;
    await env.PROFILES.delete(`edit:${userId}`);
    if (choice === 4 && SURVEY[index].other !== false) {
      state.step = "survey_other";
      await env.PROFILES.put(`state:${userId}`, JSON.stringify(state));
      return send(env, chatId, "Напиши свій варіант відповіді.");
    }
    return saveSurveyAnswer(env, chatId, userId, state, choice);
  }
}

async function handleMessage(env, message) {
  if (!message?.chat?.id || !message?.from?.id) return;
  const chatId = message.chat.id;
  const userId = message.from.id;
  const text = message.text?.trim() || "";

  if (/^\/start(?:@\w+)?(?:\s|$)/i.test(text)) {
    await env.PROFILES.delete(`edit:${userId}`);
    const { saved } = await loadData(env, userId);
    if (saved) {
      await send(env, chatId, "З поверненням! 👋", MAIN_MENU);
      return showProfile(env, chatId, userId);
    }
    await env.PROFILES.put(`state:${userId}`, JSON.stringify({ step: "name", profile: { telegram_user_id: userId } }));
    return send(env, chatId, START_TEXT, { remove_keyboard: true });
  }
  if (text === "Мій профіль" || /^\/profile(?:@\w+)?(?:\s|$)/i.test(text)) {
    await env.PROFILES.delete(`edit:${userId}`);
    return showProfile(env, chatId, userId);
  }
  if (text === "Моя анкета" || /^\/survey(?:@\w+)?(?:\s|$)/i.test(text)) {
    await env.PROFILES.delete(`edit:${userId}`);
    return showSurvey(env, chatId, userId);
  }

  const edit = await env.PROFILES.get(`edit:${userId}`, "json");
  if (edit) return handleEditMessage(env, chatId, userId, edit, message, text);

  const state = await env.PROFILES.get(`state:${userId}`, "json");
  if (!state) return;
  const isText = text && !text.startsWith("/");

  switch (state.step) {
    case "name":
      if (!isText) return sendQuestion(env, chatId, "name");
      return saveAndAsk(env, chatId, userId, state, { name: text.slice(0, 100) }, "birth");
    case "age": // для тих, хто почав реєстрацію на старій версії
    case "birth": {
      const birth = parseBirthDate(text);
      if (birth.error) {
        state.step = "birth";
        await env.PROFILES.put(`state:${userId}`, JSON.stringify(state));
        return send(env, chatId, birth.error);
      }
      return saveAndAsk(env, chatId, userId, state, { birth_date: birth.value, age: birth.age }, "gender");
    }
    case "gender":
      return sendQuestion(env, chatId, "gender");
    case "location":
      if (!isText) return sendQuestion(env, chatId, "location");
      return saveAndAsk(env, chatId, userId, state, { location: text.slice(0, 120) }, "photo");
    case "photo": {
      const fileId = message.photo?.at(-1)?.file_id;
      if (!fileId) return sendQuestion(env, chatId, "photo");
      return saveAndAsk(env, chatId, userId, state, await uploadProfilePhoto(env, fileId, userId), "about");
    }
    case "about":
      if (!isText) return sendQuestion(env, chatId, "about");
      state.profile.about = text.slice(0, 500);
      return startSurvey(env, chatId, userId, state);
    case "survey_other":
      if (!isText) return send(env, chatId, "Напиши свій варіант відповіді текстом.");
      return saveSurveyAnswer(env, chatId, userId, state, 4, text.slice(0, 500));
    case "survey":
      return sendSurveyQuestion(env, chatId, state.surveyIndex);
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === "GET" && url.pathname === "/") return new Response("swaychikbot webhook is running");
    if (request.method !== "POST" || url.pathname !== "/webhook") return new Response("Not found", { status: 404 });
    if (env.WEBHOOK_SECRET && request.headers.get("X-Telegram-Bot-Api-Secret-Token") !== env.WEBHOOK_SECRET) {
      return new Response("Unauthorized", { status: 401 });
    }
    let update;
    try { update = await request.json(); } catch { return new Response("Bad Request", { status: 400 }); }
    try {
      if (update.callback_query) await handleCallback(env, update.callback_query);
      else await handleMessage(env, update.message);
      return new Response("ok");
    } catch (error) {
      console.error(error);
      return new Response("Temporary processing error", { status: 500 });
    }
  },
};
