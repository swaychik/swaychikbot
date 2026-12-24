export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (request.method === "GET" && url.pathname === "/") {
      return new Response("swaychikbot webhook is running", { status: 200 });
    }

    if (request.method !== "POST" || url.pathname !== "/webhook") {
      return new Response("Not found", { status: 404 });
    }

    // Optional shared secret configured in Telegram's webhook URL.
    if (env.WEBHOOK_SECRET) {
      const suppliedSecret = request.headers.get("X-Telegram-Bot-Api-Secret-Token");
      if (suppliedSecret !== env.WEBHOOK_SECRET) {
        return new Response("Unauthorized", { status: 401 });
      }
    }

    let update;
    try {
      update = await request.json();
    } catch {
      return new Response("Bad Request", { status: 400 });
    }

    const message = update.message;
    const text = message?.text?.trim();
    if (message?.chat?.id && text && /^\/start(?:@\w+)?(?:\s|$)/i.test(text)) {
      const botToken = env.SWAYCHIK_BOT || env.TELEGRAM_BOT_TOKEN;
      if (!botToken) {
        return new Response("Bot token secret is not configured", { status: 503 });
      }
      const telegramResponse = await fetch(
        `https://api.telegram.org/bot${botToken}/sendMessage`,
        {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ chat_id: message.chat.id, text: "Привіт" }),
        },
      );

      if (!telegramResponse.ok) {
        // Return a non-2xx response so Telegram retries the update.
        return new Response("Telegram API request failed", { status: 502 });
      }
    }

    return new Response("ok");
  },
};
