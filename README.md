# Clipy.dev

A modern website hosting platform (à la Vercel / Netlify) for **static sites**
and **dynamic apps**. Supports manual ZIP uploads and automatic GitHub-webhook
deployments, with **Turso (edge SQLite)** as the data core.

> This repository covers **Phase 1 (foundation & database)** and **Phase 2
> (deployment engine, webhooks & subdomain routing)**.

---

## Tech stack

| Area            | Choice                                              |
| --------------- | --------------------------------------------------- |
| Framework       | Next.js 15 (App Router), React 19, TypeScript (strict) |
| Styling / UI    | Tailwind CSS, shadcn/ui, Lucide icons               |
| Database / ORM  | Turso (libSQL) + Drizzle ORM + drizzle-zod          |
| Auth            | Auth.js (NextAuth v5) — GitHub OAuth + Email magic link |
| Env validation  | `@t3-oss/env-nextjs` + Zod                          |
| Object storage  | S3-compatible (`@aws-sdk/client-s3`) — AWS S3 or Cloudflare R2 |

---

## 1. Install

```bash
pnpm install \
  next@15.1.2 react@19.0.0 react-dom@19.0.0 \
  drizzle-orm @libsql/client drizzle-zod \
  next-auth@beta @auth/drizzle-adapter nodemailer \
  @t3-oss/env-nextjs zod \
  @aws-sdk/client-s3 adm-zip \
  class-variance-authority clsx tailwind-merge tailwindcss-animate lucide-react

pnpm install -D \
  typescript @types/node @types/react @types/react-dom @types/adm-zip @types/nodemailer \
  drizzle-kit tailwindcss postcss autoprefixer eslint eslint-config-next
```

(Or simply `pnpm install` — every pin is already in `package.json`.)

## 2. Configure environment

```bash
cp .env.example .env.local
# then fill in the values. Generate secrets with:
openssl rand -base64 32   # AUTH_SECRET
openssl rand -hex 32      # ENCRYPTION_KEY (AES-256-GCM, 32 bytes)
```

## 3. Database migrations

```bash
pnpm db:generate   # emit SQL from the Drizzle schema into src/db/migrations
pnpm db:migrate    # apply to Turso (or a local file: DB)
# pnpm db:studio   # browse the data
```

For local development you can point `TURSO_DATABASE_URL` at `file:./local.db`
and leave `TURSO_AUTH_TOKEN` empty.

## 4. Run

```bash
pnpm dev
```

---

## Project structure

```text
src/
├── app/
│   ├── (auth)/login/            # Sign-in (GitHub + magic link)
│   ├── (dashboard)/dashboard/   # Projects, deployments, ZIP upload
│   ├── (marketing)/             # Landing page
│   ├── [domain]/[[...path]]/    # Tenant file server (middleware rewrite target)
│   └── api/
│       ├── auth/[...nextauth]/  # Auth.js handler
│       ├── deploy/upload/       # ZIP upload deployment
│       └── webhooks/github/     # Signed GitHub push webhook
├── components/{ui,forms,layout}/
├── db/
│   ├── schema/                  # users/accounts/sessions/… projects/deployments/env_variables
│   └── index.ts                 # Turso client + Drizzle instance
├── lib/
│   ├── auth.ts                  # Auth.js config
│   ├── crypto.ts                # AES-256-GCM encrypt/decrypt + HMAC compare
│   ├── storage.ts               # S3/R2 upload/get/delete utilities
│   ├── deployment.ts            # Deployment lifecycle engine (+ mock build)
│   └── utils.ts
├── middleware.ts                # Hostname → tenant rewrite
└── env.mjs                      # Validated env vars
```

## How routing works

1. `src/middleware.ts` inspects the `Host` header on every request.
2. Root domain (`clipy.dev`, `www.`, `localhost`) → served normally.
3. `*.clipy.dev` or a custom domain → `NextResponse.rewrite` to
   `/[domain]/[[...path]]`.
4. That route resolves the host → project → current deployment and streams the
   matching object out of S3/R2 with correct `Content-Type` + `Cache-Control`.

## Security notes

- `env_variables.value` and `users.github_token` are stored **encrypted**
  (AES-256-GCM, `src/lib/crypto.ts`). Encrypt before writing; decrypt only in
  memory when needed.
- GitHub webhooks are verified via `X-Hub-Signature-256` HMAC using a
  constant-time comparison.
- ZIP extraction is **zip-slip** guarded (entry paths are validated before
  writing to disk).
```
