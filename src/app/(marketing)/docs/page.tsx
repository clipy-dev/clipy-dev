import Link from "next/link";
import { UploadCloud, Github, Globe, Terminal } from "lucide-react";

export const metadata = {
  title: "Docs",
  description: "Learn how to deploy static sites and dynamic apps on Clipy.dev.",
};

export default function DocsPage() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-16">
      <h1 className="text-4xl font-bold tracking-tight">Documentation</h1>
      <p className="mt-3 text-lg text-muted-foreground">
        Everything you need to ship your first site on Clipy.dev.
      </p>

      <Section
        icon={<UploadCloud className="size-5" />}
        title="1. Deploy with a ZIP upload"
      >
        <p>
          The fastest way to go live. Create a project in your{" "}
          <Link href="/dashboard" className="underline">
            dashboard
          </Link>
          , then drag-and-drop a <code>.zip</code> of your built site. We extract
          it, upload every file to edge storage and serve it instantly at{" "}
          <code>your-project.clipy.dev</code>.
        </p>
        <ul className="ml-5 list-disc space-y-1">
          <li>
            Your archive must contain an <code>index.html</code> (static sites)
            or a <code>package.json</code> (apps) at its root.
          </li>
          <li>Up to 100&nbsp;MB per upload.</li>
        </ul>
      </Section>

      <Section
        icon={<Github className="size-5" />}
        title="2. Automatic GitHub deploys"
      >
        <p>
          Connect a repository and add a webhook pointing at{" "}
          <code>/api/webhooks/github</code>. Every push to your production branch
          triggers a signed, verified deployment — no CI config required.
        </p>
      </Section>

      <Section
        icon={<Globe className="size-5" />}
        title="3. Domains & HTTPS"
      >
        <p>
          Every project gets a free <code>*.clipy.dev</code> subdomain with
          automatic HTTPS. Attach your own custom domain from the project
          settings at any time.
        </p>
      </Section>

      <Section
        icon={<Terminal className="size-5" />}
        title="4. Environment variables"
      >
        <p>
          Store secrets per environment (production, preview, development). All
          values are encrypted with AES-256-GCM before they touch the database
          and are only decrypted at build time.
        </p>
      </Section>

      <div className="mt-12 rounded-lg border border-border p-6">
        <p className="text-sm text-muted-foreground">
          Ready to try it?{" "}
          <Link href="/login" className="font-medium text-foreground underline">
            Sign in
          </Link>{" "}
          and deploy your first site in under a minute.
        </p>
      </div>
    </main>
  );
}

function Section({
  icon,
  title,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="mt-10">
      <h2 className="flex items-center gap-2 text-xl font-semibold">
        <span className="inline-flex rounded-md bg-secondary p-1.5">{icon}</span>
        {title}
      </h2>
      <div className="mt-3 space-y-3 text-muted-foreground [&_code]:rounded [&_code]:bg-secondary [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:text-sm [&_code]:text-foreground">
        {children}
      </div>
    </section>
  );
}
