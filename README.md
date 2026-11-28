# Clipy.dev

**Open-source, free-forever hosting & deploy platform for AI-built apps.**

Describe an app in your AI coding assistant, point it at Clipy, and go from
code to a running product — build, HTTPS, domain, logs and metrics, fully
automated. Clipy.dev is **permanently free** and **100% open source** (MIT).

🌐 Live: https://clipy.dev · 🌍 Bilingual UI (English / 中文)

---

## Features

- **One-line deploy** — from Claude Code, Cursor, Codex, a GitHub repo, or a ZIP upload
- **Framework detection** — static, Next.js, Node, Python, or a Dockerfile container
- **Automatic HTTPS & subdomains** — a free `*.clipy.app` for every project
- **GitHub auto-deploy** — signed, verified deploys on every push to your production branch
- **Usage dashboard** — real users, retention, cost and status; you operate the app, not the server
- **Discover** — publish live apps others can open, not just screenshots
- **Encrypted secrets** — per-environment env vars, AES-256-GCM at rest
- **i18n** — English and Traditional Chinese, switchable in the header

## Tech stack

| Area           | Choice                                                     |
| -------------- | ---------------------------------------------------------- |
| Framework      | Next.js 15 (App Router), React 19, TypeScript (strict)     |
| Styling / UI   | Tailwind CSS, Apple-inspired design tokens, Lucide icons   |
| i18n           | `next-intl` (cookie-based, no URL prefix)                  |
| Auth           | Auth.js (NextAuth v5) — GitHub OAuth + email magic link    |
| Database / ORM | Turso (libSQL) + Drizzle ORM + drizzle-zod                 |
| Object storage | Supabase Storage (S3-compatible REST)                      |
| Env validation | `@t3-oss/env-nextjs` + Zod                                 |
| Hosting        | Vercel                                                     |

---

## Getting started

```bash
git clone https://github.com/clipy-dev/clipy-dev.git
cd clipy-dev
npm install
cp .env.example .env.local   # then fill in the values
npm run dev                  # http://localhost:3000
```

### Secrets

```bash
openssl rand -base64 32   # AUTH_SECRET
openssl rand -hex 32      # ENCRYPTION_KEY (AES-256-GCM, 32 bytes)
```

See `src/env.mjs` for the full validated schema. You'll need a Turso database,
a GitHub OAuth app, an SMTP server for magic links, and a Supabase Storage
bucket. For local dev you can point `TURSO_DATABASE_URL` at `file:./local.db`
and leave `TURSO_AUTH_TOKEN` empty.

### Database migrations

```bash
npm run db:generate   # emit SQL from the Drizzle schema
npm run db:migrate    # apply to Turso (or a local file: DB)
```

---

## Internationalization

Copy lives in `messages/<locale>.json` (`en`, `zh`). The active locale is
resolved cookie-first, then from `Accept-Language` ("Auto"), in
`src/i18n/request.ts`. There is deliberately **no locale URL prefix**, so the
tenant-subdomain rewrite in `src/middleware.ts` is never affected. To add a
language, drop in a new `messages/<locale>.json` and extend `locales`.

## How routing works

1. `src/middleware.ts` inspects the `Host` header on every request.
2. Root domain (`clipy.dev`, `www.`, `localhost`, `*.vercel.app`) → served normally.
3. `*.clipy.dev` or a custom domain → `NextResponse.rewrite` to
   `/sites/[domain]/[[...path]]`.
4. That route resolves host → project → current deployment and streams the
   matching object out of storage with correct `Content-Type` + `Cache-Control`.

## Security notes

- `env_variables.value` and `users.github_token` are stored **encrypted**
  (AES-256-GCM, `src/lib/crypto.ts`). Encrypt before writing; decrypt only in
  memory when needed.
- GitHub webhooks are verified via `X-Hub-Signature-256` HMAC with a
  constant-time comparison.
- ZIP extraction is **zip-slip** guarded (entry paths validated before writing).

## Contributing

Issues and pull requests are welcome. The project is MIT-licensed — read it,
self-host it, fork it. No lock-in; the platform is yours.

## License

[MIT](./LICENSE) © Clipy.dev contributors
