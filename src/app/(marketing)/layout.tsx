import type { Metadata } from 'next';
import Link from 'next/link';

import { Button } from '@/components/ui/button';
import { auth } from '@/lib/auth';

export const metadata: Metadata = {
  alternates: { canonical: '/' },
};

export default async function MarketingLayout({ children }: { children: React.ReactNode }) {
  let hasSession = false;
  try {
    const session = await auth();
    hasSession = Boolean(session?.user);
  } catch {
    // Auth 未設定（缺少 AUTH_SECRET 等），行銷頁面仍可正常顯示。
  }

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader hasSession={hasSession} />
      <main className="flex-1">{children}</main>
      <SiteFooter />
    </div>
  );
}

function SiteHeader({ hasSession }: { hasSession: boolean }) {
  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur-md">
      <div className="container flex h-14 items-center justify-between">
        <Link href="/" className="inline-flex items-center gap-2">
          <ClipyMark className="size-5" />
          <span className="text-sm font-semibold tracking-tight">Clipy.dev</span>
        </Link>
        <nav className="hidden items-center gap-6 text-sm text-muted-foreground md:flex">
          <Link href="/#features" className="transition-colors hover:text-foreground">特色</Link>
          <Link href="/pricing" className="transition-colors hover:text-foreground">定價</Link>
          <Link href="/docs" className="transition-colors hover:text-foreground">文件</Link>
          <Link href="https://github.com" className="transition-colors hover:text-foreground">GitHub</Link>
        </nav>
        <div className="flex items-center gap-2">
          {hasSession ? (
            <Button asChild size="sm">
              <Link href="/dashboard">前往控制台</Link>
            </Button>
          ) : (
            <>
              <Button asChild variant="ghost" size="sm">
                <Link href="/login">登入</Link>
              </Button>
              <Button asChild size="sm">
                <Link href="/login">開始使用</Link>
              </Button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

function SiteFooter() {
  return (
    <footer className="border-t border-border/60">
      <div className="container grid gap-10 py-14 text-sm md:grid-cols-4">
        <div className="space-y-3">
          <div className="inline-flex items-center gap-2">
            <ClipyMark className="size-5" />
            <span className="font-semibold tracking-tight">Clipy.dev</span>
          </div>
          <p className="text-muted-foreground">下一代的極速網站託管平台。</p>
        </div>
        <div className="space-y-3">
          <div className="text-xs uppercase tracking-widest text-muted-foreground">產品</div>
          <ul className="space-y-2 text-muted-foreground">
            <li><Link href="/pricing" className="hover:text-foreground">定價</Link></li>
            <li><Link href="/docs" className="hover:text-foreground">文件</Link></li>
            <li><Link href="/#features" className="hover:text-foreground">特色</Link></li>
          </ul>
        </div>
        <div className="space-y-3">
          <div className="text-xs uppercase tracking-widest text-muted-foreground">公司</div>
          <ul className="space-y-2 text-muted-foreground">
            <li><Link href="/privacy" className="hover:text-foreground">隱私權政策</Link></li>
            <li><Link href="/terms" className="hover:text-foreground">服務條款</Link></li>
          </ul>
        </div>
        <div className="space-y-3">
          <div className="text-xs uppercase tracking-widest text-muted-foreground">狀態</div>
          <p className="text-muted-foreground">所有系統運作正常。</p>
          <p className="text-xs text-muted-foreground">
            © {new Date().getFullYear()} Clipy.dev. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}

function ClipyMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      aria-hidden
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M4 7l4-3h8l4 3v10l-4 3H8l-4-3V7z" />
      <path d="M8 10l4 2 4-2" />
      <path d="M12 12v6" />
    </svg>
  );
}
