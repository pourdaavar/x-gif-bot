import { Bot } from "grammy/web";

import {
  extractPostId,
  resolveGifs,
} from "./services/x-media.service";

import type { Env } from "./env";

/**
 * Creates and configures a webhook-based Telegram bot.
 *
 * @param env - Runtime configuration and secrets.
 * @returns Configured grammY bot instance.
 */
export function createBot(env: Env): Bot {
  const bot = new Bot(env.TELEGRAM_BOT_TOKEN);

  const privateChat = bot.chatType("private");

  privateChat.command(["start", "help"], async (ctx) => {
    await ctx.reply(
      "Send me an X.com or Twitter post URL containing a GIF.",
    );
  });

  privateChat.on("message:text", async (ctx) => {
    const postId = extractPostId(ctx.message.text);

    if (!postId) {
      await ctx.reply("Please send a valid X.com post URL.");
      return;
    }

    console.info({
      message: "X link received",
      postUrl: `https://x.com/i/web/status/${postId}`,
      updateId: ctx.update.update_id,
    });

    try {
      const animations = await resolveGifs(postId);

      if (animations.length === 0) {
        await ctx.reply("No GIF found in this post.");
        return;
      }

      for (const animation of animations) {
        await ctx.replyWithAnimation(animation, {
          reply_parameters: {
            message_id: ctx.message.message_id,
          },
        });
      }
    } catch (error) {
      console.error("Media processing failed", {
        updateId: ctx.update.update_id,
        postId,
        errorType: error instanceof Error
          ? error.name
          : "UnknownError",
      });

      await ctx.reply(
        "Unable to download the GIF. Please try again later.",
      );
    }
  });

  return bot;
}
