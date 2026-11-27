import { DrizzleAdapter } from '@auth/drizzle-adapter';
import NextAuth, { type NextAuthConfig } from 'next-auth';
import type { Session } from 'next-auth';
import GitHub from 'next-auth/providers/github';
import Nodemailer from 'next-auth/providers/nodemailer';

import { db } from '@/db';
import { accounts, sessions, users, verificationTokens, type UserPlan } from '@/db/schema';
import { encryptSecret, githubTokenAad } from '@/lib/crypto';
import { eq } from 'drizzle-orm';

/**
 * 偵測 Auth.js 所需的核心環境變數是否齊全。
 * 若缺少 AUTH_SECRET，匯出安全的 no-op 替代品，
 * 讓行銷頁面（首頁、定價頁等）不用登入功能也能正常渲染。
 */
const AUTH_SECRET = process.env.AUTH_SECRET;
const IS_AUTH_CONFIGURED = Boolean(AUTH_SECRET && process.env.TURSO_DATABASE_URL);

/**
 * Auth.js (NextAuth v5) 設定。
 *
 * - Adapter：Drizzle + Turso，明確綁定我們自己的表格命名。
 * - Session 策略：`database`。Email provider（Magic Link）必須搭配
 *   資料庫 session，而且我們需要在 session 中帶出 `plan`，資料庫
 *   策略可以確保方案變更後立刻生效，不必等 JWT 過期。
 */
function buildAuthConfig(): NextAuthConfig {
  return {
    adapter: DrizzleAdapter(db, {
      usersTable: users,
      accountsTable: accounts,
      sessionsTable: sessions,
      verificationTokensTable: verificationTokens,
    }),

    session: {
      strategy: 'database',
      maxAge: 30 * 24 * 60 * 60, // 30 天
      updateAge: 24 * 60 * 60, // 每天最多刷新一次 expires
    },

    pages: {
      signIn: '/login',
      verifyRequest: '/login/verify',
      error: '/login',
    },

    trustHost: process.env.AUTH_TRUST_HOST === 'true' || process.env.NODE_ENV === 'development',

    providers: [
      ...(process.env.GITHUB_ID && process.env.GITHUB_SECRET
        ? [
            GitHub({
              clientId: process.env.GITHUB_ID,
              clientSecret: process.env.GITHUB_SECRET,
              authorization: {
                params: { scope: 'read:user user:email repo admin:repo_hook' },
              },
              allowDangerousEmailAccountLinking: false,
            }),
          ]
        : []),

      ...(process.env.EMAIL_SERVER_HOST && process.env.EMAIL_SERVER_PASSWORD
        ? [
            Nodemailer({
              server: {
                host: process.env.EMAIL_SERVER_HOST,
                port: Number(process.env.EMAIL_SERVER_PORT) || 587,
                auth: {
                  user: process.env.EMAIL_SERVER_USER || 'resend',
                  pass: process.env.EMAIL_SERVER_PASSWORD,
                },
              },
              from: process.env.EMAIL_FROM || 'noreply@clipy.dev',
              maxAge: 10 * 60,
            }),
          ]
        : []),
    ],

    callbacks: {
      async session({ session, user }) {
        if (!session.user) return session;

        session.user.id = user.id;
        session.user.plan = ((user as { plan?: UserPlan }).plan ?? 'hobby') satisfies UserPlan;

        if (!(user as { plan?: UserPlan }).plan) {
          try {
            const row = await db.query.users.findFirst({
              where: eq(users.id, user.id),
              columns: { plan: true },
            });
            if (row) session.user.plan = row.plan;
          } catch (error) {
            console.error('[auth] 補查使用者方案失敗，退回 hobby', { userId: user.id, error });
          }
        }

        return session;
      },

      async redirect({ url, baseUrl }) {
        try {
          if (url.startsWith('/')) return `${baseUrl}${url}`;
          if (new URL(url).origin === baseUrl) return url;
        } catch {
          // 無效的 URL 直接走預設值。
        }
        return `${baseUrl}/dashboard`;
      },
    },

    events: {
      async linkAccount({ user, account }) {
        if (account.provider !== 'github' || !account.access_token || !user.id) return;

        try {
          await db
            .update(users)
            .set({ githubToken: encryptSecret(account.access_token, githubTokenAad(user.id)) })
            .where(eq(users.id, user.id));
        } catch (error) {
          console.error('[auth] 儲存 GitHub token 失敗', { userId: user.id, error });
        }
      },

      async signIn({ user, isNewUser }) {
        if (isNewUser) {
          console.info('[auth] 新使用者註冊', { userId: user.id });
        }
      },
    },

    debug: process.env.NODE_ENV === 'development',
  };
}

/**
 * 當 AUTH_SECRET 與 DB 皆已設定時，使用真正的 NextAuth。
 * 否則匯出 no-op 替代品，讓行銷頁面可以正常渲染。
 */
const authResult = IS_AUTH_CONFIGURED
  ? NextAuth(buildAuthConfig())
  : {
      handlers: {
        GET: () => new Response('Auth not configured', { status: 503 }),
        POST: () => new Response('Auth not configured', { status: 503 }),
      },
      auth: (async () => null) as unknown as () => Promise<Session | null>,
      signIn: async () => { throw new Error('Auth not configured'); },
      signOut: async () => { throw new Error('Auth not configured'); },
    };

export const authConfig = IS_AUTH_CONFIGURED ? buildAuthConfig() : ({} as NextAuthConfig);
export const { handlers, auth, signIn, signOut } = authResult;

/**
 * 在 Server Component / Server Action 中取得已登入使用者，
 * 未登入則拋錯（呼叫端負責 redirect）。
 */
export async function requireSession() {
  const session = await auth();
  if (!session?.user?.id) {
    throw new UnauthenticatedError();
  }
  return session;
}

export class UnauthenticatedError extends Error {
  override readonly name = 'UnauthenticatedError';

  constructor() {
    super('尚未登入');
  }
}
