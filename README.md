# X GIF Telegram bot

Send the bot a public X or Twitter post link in a private chat. It looks up the post through FxTwitter and replies with each attached GIF as a looping Telegram animation. The media stays on X's CDN until Telegram fetches it.

## Deploy and connect Telegram

Create a Telegram bot with `/newbot` in [BotFather](https://t.me/BotFather). In Bash, run the following from this directory. The prompts keep the bot token out of shell history.

```bash
pnpm install --frozen-lockfile
pnpm exec wrangler login
read -rsp 'BotFather token: ' TELEGRAM_BOT_TOKEN && echo
TELEGRAM_WEBHOOK_SECRET=$(openssl rand -hex 32)
pnpm run deploy
printf '%s' "$TELEGRAM_BOT_TOKEN" | pnpm exec wrangler secret put TELEGRAM_BOT_TOKEN
printf '%s' "$TELEGRAM_WEBHOOK_SECRET" | pnpm exec wrangler secret put TELEGRAM_WEBHOOK_SECRET
```

In the same shell, paste the HTTPS Worker URL printed by Wrangler at the prompt. This registers the Worker as the bot's webhook.

```bash
read -rp 'Worker URL: ' WORKER_URL
curl --fail-with-body -sS "https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/setWebhook" \
  --data-urlencode "url=${WORKER_URL%/}/webhook" \
  --data-urlencode "secret_token=${TELEGRAM_WEBHOOK_SECRET}" \
  --data-urlencode 'allowed_updates=["message"]'
unset TELEGRAM_BOT_TOKEN TELEGRAM_WEBHOOK_SECRET
```

After Telegram returns `"ok":true`, open the bot, tap **Start**, and send an X post containing a GIF.
>>>>>>> 3363d09 (Add initial wrangler configuration for x-gif-bot project)
