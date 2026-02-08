```txt
npm install
npm run dev
```

```txt
npm run deploy
```

[For generating/synchronizing types based on your Worker configuration run](https://developers.cloudflare.com/workers/wrangler/commands/#types):

```txt
npm run cf-typegen
```

Pass the `CloudflareBindings` as generics when instantiation `Hono`:

```ts
// src/index.ts
const app = new Hono<{ Bindings: CloudflareBindings }>()
```

## Environment variables

Set these in your Cloudflare Worker environment and local `.dev.vars`:

- `GEMINI_API_KEY`: Google Gemini API key.
- `BOT_TOKEN`: Telegram bot token used to validate `initData`.
- `WEB_ORIGIN`: Allowed Web App origin (e.g. `https://your-app.pages.dev`).
- `SKIP_INITDATA_VALIDATION`: Set to `true` locally to bypass validation and allow localhost CORS.

## Cloudflare Rate Limiting

Create rate limiting rules in the Cloudflare dashboard (Security → WAF → Rate limiting):

- Target: HTTP requests where path is `/auth` or `/predict` and method is `POST`.
- Threshold: start with a conservative limit (e.g. 10 requests per 10 seconds per IP) and tune based on usage.
