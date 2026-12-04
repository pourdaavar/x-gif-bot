import { afterEach, describe, expect, it, vi } from "vitest";
import worker from "../src/index";

const env = { TELEGRAM_BOT_TOKEN: "123:test", TELEGRAM_WEBHOOK_SECRET: "test-secret" };
const gif = "https://video.twimg.com/tweet_video/example.mp4";

function deliver(text: string, secret = env.TELEGRAM_WEBHOOK_SECRET) {
	const request = new Request("https://bot.example/webhook", {
		method: "POST",
		headers: { "X-Telegram-Bot-Api-Secret-Token": secret },
		body: JSON.stringify({
			update_id: 1,
			message: { message_id: 2, date: 1, chat: { id: 3, type: "private" }, text },
		}),
	});
	return worker.fetch(request, env);
}

function mockApis(videos: { type: string; url: string }[]) {
	const calls = vi.fn(async (url: string) => {
		if (url === "https://api.fxtwitter.com/2/status/123") {
			return Response.json({ code: 200, status: { type: "status", media: { videos } } });
		}
		switch (url) {
			case "https://api.telegram.org/bot123:test/getMe":
				return Response.json({ ok: true, result: { id: 123, is_bot: true, username: "test_bot" } });
			case "https://api.telegram.org/bot123:test/sendMessage":
			case "https://api.telegram.org/bot123:test/sendAnimation":
				return Response.json({ ok: true, result: { message_id: 4 } });
			default:
				throw new Error("Unexpected fetch");
		}
	});
	vi.stubGlobal("fetch", calls);
	return calls;
}

afterEach(() => vi.unstubAllGlobals());

describe("Telegram webhook", () => {
	it("replies to the shared post with its GIF", async () => {
		const calls = mockApis([{ type: "gif", url: gif }, { type: "video", url: gif }]);
		expect((await deliver("https://x.com/example/status/123?s=20")).status).toBe(200);
		expect(calls).toHaveBeenCalledTimes(3);
		expect(calls).toHaveBeenCalledWith("https://api.telegram.org/bot123:test/sendAnimation",
			expect.objectContaining({ body: JSON.stringify({ chat_id: 3, animation: gif, reply_parameters: { message_id: 2 } }) }));
	});

	it.each([
		["https://twitter.com/example/status/123", "No GIF found in this post."],
		["https://example.org/status/123", "Please send a valid X.com post URL."],
	])("handles %s", async (url, reply) => {
		const calls = mockApis([]);
		expect((await deliver(url)).status).toBe(200);
		expect(calls).toHaveBeenCalledWith("https://api.telegram.org/bot123:test/sendMessage",
			expect.objectContaining({ body: JSON.stringify({ chat_id: 3, text: reply }) }));
	});

	it("rejects unsigned updates before contacting either service", async () => {
		const calls = mockApis([]);
		expect((await deliver("test", "")).status).toBe(401);
		expect(calls).not.toHaveBeenCalled();
	});
});
