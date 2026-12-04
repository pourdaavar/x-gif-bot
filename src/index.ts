import { webhookCallback } from "grammy/web";

import { createBot } from "./bot";
import type { Env } from "./env";

export default {
  async fetch(
    request: Request,
    env: Env,
  ): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname !== "/webhook") {
      return new Response("Not Found", { status: 404 });
    }

    if (request.method !== "POST") {
      return new Response("Method Not Allowed", {
        status: 405,
      });
    }

    if (
      !env.TELEGRAM_WEBHOOK_SECRET ||
      request.headers.get(
        "X-Telegram-Bot-Api-Secret-Token",
      ) !== env.TELEGRAM_WEBHOOK_SECRET
    ) {
      return new Response("Unauthorized", { status: 401 });
    }

    const bot = createBot(env);

    return webhookCallback(bot, "cloudflare-mod", {
      timeoutMilliseconds: 25000,
      onTimeout: "throw",
    })(request);
  },
} satisfies ExportedHandler<Env>;
