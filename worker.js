const START_TEXT = "Створення профілю\nЯк тебе називати?";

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
    payload.reply_markup = {
      inline_keyboard: [[
        { text: "Хлопець", callback_data: "gender:Хлопець" },
        { text: "Дівчина", callback_data: "gender:Дівчина" },
      ]],
    };
  } else if (step === "location") {
    payload.reply_markup = { inline_keyboard: [[{ text: "Пропустити", callback_data: "skip:location" }]] };
  } else if (step === "photo") {
    payload.reply_markup = { inline_keyboard: [[{ text: "Пропустити", callback_data: "skip:photo" }]] };
  }
  return telegram(env, "sendMessage", payload);
}

async function saveAndAsk(env, chatId, userId, state, key, value, nextStep) {
  state.profile[key] = value;
  state.step = nextStep;
  await env.PROFILES.put(`state:${userId}`, JSON.stringify(state));
  return sendQuestion(env, chatId, nextStep);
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
        const state = await env.PROFILES.get(`state:${userId}`, "json");
        if (!state) {
          await telegram(env, "sendMessage", { chat_id: chatId, text: "Почни створення профілю командою /start." });
          return new Response("ok");
        }

        if (data.startsWith("gender:") && state.step === "gender") {
          const gender = data.slice("gender:".length);
          if (!["Хлопець", "Дівчина"].includes(gender)) return new Response("ok");
          await saveAndAsk(env, chatId, userId, state, "gender", gender, "location");
        } else if (data === "skip:location" && state.step === "location") {
          await saveAndAsk(env, chatId, userId, state, "location", "", "photo");
        } else if (data === "skip:photo" && state.step === "photo") {
          await saveAndAsk(env, chatId, userId, state, "photo_file_id", "", "done");
          await env.PROFILES.put(`profile:${userId}`, JSON.stringify(state.profile));
          await env.PROFILES.delete(`state:${userId}`);
          await telegram(env, "sendMessage", { chat_id: chatId, text: "Профіль створено." });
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
        await telegram(env, "sendMessage", { chat_id: chatId, text: START_TEXT });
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
        state.step = "done";
        await env.PROFILES.put(`profile:${userId}`, JSON.stringify(state.profile));
        await env.PROFILES.delete(`state:${userId}`);
        await telegram(env, "sendMessage", { chat_id: chatId, text: "Профіль створено." });
      }
      return new Response("ok");
    } catch {
      return new Response("Temporary processing error", { status: 500 });
    }
  },
};
