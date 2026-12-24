const START_TEXT = "Створення профілю\nЯк тебе називати?";
const MAIN_MENU = {
  keyboard: [
    [{ text: "Мій профіль" }],
    [{ text: "Скинути профіль" }, { text: "Скинути анкету" }],
  ],
  resize_keyboard: true,
};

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
  if (!response.ok) throw new Error(`Telegram API ${method} failed`);
  return response.json();
}

async function showProfile(env, chatId, userId) {
  const savedProfile = await env.PROFILES.get(`profile:${userId}`, "json");
  const state = await env.PROFILES.get(`state:${userId}`, "json");
  const profile = savedProfile || state?.profile;
  if (!profile) {
    await telegram(env, "sendMessage", { chat_id: chatId, text: "Профіль ще не створено. Надішли /start, щоб почати.", reply_markup: MAIN_MENU });
    return;
  }
  const clean = (value) => String(value ?? "—").replace(/[\r\u0000-\u0008]/g, "");
  const answers = Array.isArray(profile.survey) ? profile.survey : [];
  const lines = [
    "Мій профіль",
    `Ім’я: ${clean(profile.name)}`,
    `Вік: ${clean(profile.age)}`,
    `Стать: ${clean(profile.gender)}`,
    `Звідки: ${clean(profile.location)}`,
    `Фото: ${profile.photo_url || "не додано"}`,
    `Анкета: ${answers.length}/${SURVEY.length} відповідей`,
    ...answers.map((item, index) => `${index + 1}. ${clean(item.question)}\nВаріант ${clean(item.choice)}: ${clean(item.answer)}`),
  ];
  let chunk = "";
  for (const line of lines) {
    const next = chunk ? `${chunk}\n\n${line}` : line;
    if (next.length > 3500 && chunk) {
      await telegram(env, "sendMessage", { chat_id: chatId, text: chunk, reply_markup: MAIN_MENU });
      chunk = line;
    } else {
      chunk = next;
    }
  }
  if (chunk) await telegram(env, "sendMessage", { chat_id: chatId, text: chunk, reply_markup: MAIN_MENU });
}

async function requestResetConfirmation(env, chatId, kind) {
  const isProfile = kind === "profile";
  await telegram(env, "sendMessage", {
    chat_id: chatId,
    text: isProfile
      ? "Скинути профіль і видалити його дані та фото? Цю дію не можна скасувати."
      : "Скинути відповіді анкети та почати її заново? Дані профілю залишаться.",
    reply_markup: { inline_keyboard: [[
      { text: isProfile ? "Так, видалити профіль" : "Так, почати анкету заново", callback_data: `confirm_reset_${kind}` },
      { text: "Скасувати", callback_data: "cancel_reset" },
    ]] },
  });
}

function question(step) {
  if (step === "name") return "Як тебе називати?";
  if (step === "age") return "Скільки тобі років?";
  if (step === "gender") return "Твоя стать?";
  if (step === "location") return "Звідки ти? (необов'язково)";
  if (step === "photo") return "Додати фото? (необов'язково)";
  return "";
}

async function sendQuestion(env, chatId, step) {
  const payload = { chat_id: chatId, text: question(step) };
  if (step === "gender") {
    payload.reply_markup = { inline_keyboard: [[
      { text: "Хлопець", callback_data: "gender:Хлопець" },
      { text: "Дівчина", callback_data: "gender:Дівчина" },
    ]] };
  } else if (step === "location" || step === "photo") {
    payload.reply_markup = { inline_keyboard: [[{ text: "Пропустити", callback_data: `skip:${step}` }]] };
  }
  return telegram(env, "sendMessage", payload);
}

async function sendSurveyQuestion(env, chatId, index) {
  const item = SURVEY[index];
  const buttons = item.a.map((answer, choice) => ({
    text: answer,
    callback_data: `survey:${index}:${choice}`,
  }));
  return telegram(env, "sendMessage", {
    chat_id: chatId,
    text: `Анкета знайомств\n${index + 1}. ${item.q}`,
    reply_markup: { inline_keyboard: buttons.map((button) => [button]) },
  });
}

async function saveAndAsk(env, chatId, userId, state, key, value, nextStep) {
  state.profile[key] = value;
  state.step = nextStep;
  await env.PROFILES.put(`state:${userId}`, JSON.stringify(state));
  return sendQuestion(env, chatId, nextStep);
}

async function startSurvey(env, chatId, userId, state) {
  state.step = "survey";
  state.surveyIndex = 0;
  state.profile.survey = [];
  await env.PROFILES.put(`state:${userId}`, JSON.stringify(state));
  await telegram(env, "sendMessage", { chat_id: chatId, text: "Профіль створено. Тепер заповни анкету знайомств." });
  return sendSurveyQuestion(env, chatId, 0);
}

async function saveSurveyAnswer(env, chatId, userId, state, choice, customAnswer = "") {
  const index = state.surveyIndex;
  state.profile.survey[index] = {
    question: SURVEY[index].q,
    choice: ["А", "Б", "В", "Г", "Д"][choice],
    answer: choice === 4 && SURVEY[index].other !== false ? customAnswer : SURVEY[index].a[choice],
  };
  state.surveyIndex += 1;
  if (state.surveyIndex >= SURVEY.length) {
    await env.PROFILES.put(`profile:${userId}`, JSON.stringify(state.profile));
    await saveProfileToFirebase(env, state.profile);
    await env.PROFILES.delete(`state:${userId}`);
    await telegram(env, "sendMessage", {
      chat_id: chatId,
      text: "Дякую, анкету знайомств заповнено. Меню доступне внизу екрана.",
      reply_markup: MAIN_MENU,
    });
    return;
  }
  state.step = "survey";
  await env.PROFILES.put(`state:${userId}`, JSON.stringify(state));
  await sendSurveyQuestion(env, chatId, state.surveyIndex);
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
        await telegram(env, "answerCallbackQuery", { callback_query_id: callback.id });

        if (data === "cancel_reset") {
          await telegram(env, "sendMessage", { chat_id: chatId, text: "Дію скасовано.", reply_markup: MAIN_MENU });
          return new Response("ok");
        }
        if (data === "confirm_reset_profile") {
          const savedProfile = await env.PROFILES.get(`profile:${userId}`, "json");
          const currentState = await env.PROFILES.get(`state:${userId}`, "json");
          const profile = savedProfile || currentState?.profile;
          if (!profile) {
            await telegram(env, "sendMessage", { chat_id: chatId, text: "Профіль не знайдено.", reply_markup: MAIN_MENU });
            return new Response("ok");
          }
          if (profile.photo_public_id) {
            try { await deleteCloudinaryPhoto(env, profile.photo_public_id); } catch {}
          }
          await deleteProfileFromFirebase(env, userId);
          await env.PROFILES.delete(`profile:${userId}`);
          await env.PROFILES.delete(`state:${userId}`);
          await telegram(env, "sendMessage", {
            chat_id: chatId,
            text: "Профіль, відповіді анкети та фото видалено. Надішли /start, щоб створити новий профіль.",
            reply_markup: MAIN_MENU,
          });
          return new Response("ok");
        }
        if (data === "confirm_reset_survey") {
          const savedProfile = await env.PROFILES.get(`profile:${userId}`, "json");
          const currentState = await env.PROFILES.get(`state:${userId}`, "json");
          const activeSurvey = currentState && ["survey", "survey_other"].includes(currentState.step)
            ? currentState.profile
            : savedProfile;
          if (!activeSurvey) {
            await telegram(env, "sendMessage", { chat_id: chatId, text: "Спочатку створи профіль командою /start.", reply_markup: MAIN_MENU });
            return new Response("ok");
          }
          activeSurvey.survey = [];
          await saveProfileToFirebase(env, activeSurvey);
          await env.PROFILES.put(`profile:${userId}`, JSON.stringify(activeSurvey));
          await env.PROFILES.put(`state:${userId}`, JSON.stringify({ step: "survey", surveyIndex: 0, profile: activeSurvey }));
          await telegram(env, "sendMessage", {
            chat_id: chatId,
            text: "Відповіді скинуто. Починаємо анкету заново.",
            reply_markup: MAIN_MENU,
          });
          await sendSurveyQuestion(env, chatId, 0);
          return new Response("ok");
        }
        const state = await env.PROFILES.get(`state:${userId}`, "json");
        if (!state) {
          await telegram(env, "sendMessage", { chat_id: chatId, text: "Почни створення профілю командою /start." });
          return new Response("ok");
        }

        if (data.startsWith("gender:") && state.step === "gender") {
          const gender = data.slice("gender:".length);
          if (["Хлопець", "Дівчина"].includes(gender)) await saveAndAsk(env, chatId, userId, state, "gender", gender, "location");
        } else if (data.startsWith("skip:") && state.step === data.slice("skip:".length)) {
          const skipped = data.slice("skip:".length);
          if (skipped === "location") await saveAndAsk(env, chatId, userId, state, "location", "", "photo");
          if (skipped === "photo") await startSurvey(env, chatId, userId, state);
        } else if (data.startsWith("survey:") && state.step === "survey") {
          const [, indexText, choiceText] = data.split(":");
          const index = Number(indexText);
          const choice = Number(choiceText);
          if (index === state.surveyIndex && Number.isInteger(choice) && choice >= 0 && choice <= 4) {
            if (choice === 4 && SURVEY[index].other !== false) {
              state.step = "survey_other";
              state.pendingChoice = choice;
              await env.PROFILES.put(`state:${userId}`, JSON.stringify(state));
              await telegram(env, "sendMessage", { chat_id: chatId, text: "Напиши свій варіант відповіді." });
            } else {
              await saveSurveyAnswer(env, chatId, userId, state, choice);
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

      if (/^\/start(?:@\w+)?(?:\s|$)/i.test(text)) {
        const state = { step: "name", profile: { telegram_user_id: userId } };
        await env.PROFILES.put(`state:${userId}`, JSON.stringify(state));
        await telegram(env, "sendMessage", { chat_id: chatId, text: START_TEXT, reply_markup: MAIN_MENU });
        return new Response("ok");
      }

      if (text === "Мій профіль" || /^\/profile(?:@\w+)?(?:\s|$)/i.test(text)) {
        await showProfile(env, chatId, userId);
        return new Response("ok");
      }
      if (text === "Скинути профіль" || /^\/reset_profile(?:@\w+)?(?:\s|$)/i.test(text)) {
        await requestResetConfirmation(env, chatId, "profile");
        return new Response("ok");
      }
      if (text === "Скинути анкету" || /^\/reset_survey(?:@\w+)?(?:\s|$)/i.test(text)) {
        await requestResetConfirmation(env, chatId, "survey");
        return new Response("ok");
      }

      const state = await env.PROFILES.get(`state:${userId}`, "json");
      if (!state) return new Response("ok");

      if (state.step === "name") {
        if (!text || text.startsWith("/")) {
          await telegram(env, "sendMessage", { chat_id: chatId, text: "Напиши, як тебе називати." });
          return new Response("ok");
        }
        await saveAndAsk(env, chatId, userId, state, "name", text.slice(0, 100), "age");
      } else if (state.step === "age") {
        const age = Number(text);
        if (!Number.isInteger(age) || age < 1 || age > 120) {
          await telegram(env, "sendMessage", { chat_id: chatId, text: "Введи вік числом від 1 до 120." });
          return new Response("ok");
        }
        await saveAndAsk(env, chatId, userId, state, "age", age, "gender");
      } else if (state.step === "gender") {
        await sendQuestion(env, chatId, "gender");
      } else if (state.step === "location") {
        await saveAndAsk(env, chatId, userId, state, "location", text.slice(0, 120), "photo");
      } else if (state.step === "photo") {
        const photo = message.photo?.at(-1)?.file_id;
        if (!photo) {
          await sendQuestion(env, chatId, "photo");
          return new Response("ok");
        }
        state.profile.photo_file_id = photo;
        const storedPhoto = await uploadProfilePhoto(env, photo, userId);
        state.profile.photo_url = storedPhoto.photo_url;
        state.profile.photo_public_id = storedPhoto.photo_public_id;
        await startSurvey(env, chatId, userId, state);
      } else if (state.step === "survey_other") {
        if (!text) {
          await telegram(env, "sendMessage", { chat_id: chatId, text: "Напиши свій варіант відповіді текстом." });
          return new Response("ok");
        }
        await saveSurveyAnswer(env, chatId, userId, state, state.pendingChoice, text.slice(0, 500));
      } else if (state.step === "survey") {
        await sendSurveyQuestion(env, chatId, state.surveyIndex);
      }
      return new Response("ok");
    } catch {
      return new Response("Temporary processing error", { status: 500 });
    }
  },
};
