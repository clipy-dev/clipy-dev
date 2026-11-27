export const metadata = {
  title: "Privacy Policy",
  description: "How Clipy.dev handles your data.",
};

export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-16">
      <h1 className="text-4xl font-bold tracking-tight">Privacy Policy</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Last updated: {new Date().getFullYear()}
      </p>

      <div className="mt-8 space-y-6 text-muted-foreground [&_h2]:mt-8 [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:text-foreground">
        <p>
          This Privacy Policy explains how Clipy.dev (&quot;we&quot;, &quot;us&quot;)
          collects, uses and protects information when you use our hosting
          platform. This is a template for a demo application.
        </p>

        <h2>Information we collect</h2>
        <p>
          We collect your email address and, if you sign in with GitHub, your
          public profile and the repositories you choose to connect. We also
          store the content you deploy and metadata about your deployments.
        </p>

        <h2>How we use information</h2>
        <p>
          We use your information to operate the service: building and serving
          your sites, authenticating you, and sending transactional emails such
          as magic sign-in links.
        </p>

        <h2>Data security</h2>
        <p>
          Secrets such as environment variables and access tokens are encrypted
          at rest using AES-256-GCM. We never expose server-side keys to the
          browser.
        </p>

        <h2>Data retention</h2>
        <p>
          You can delete your projects and account at any time. Deleting a
          project removes its deployments and stored artifacts.
        </p>

        <h2>Contact</h2>
        <p>
          Questions about this policy can be sent to{" "}
          <span className="text-foreground">privacy@clipy.dev</span>.
        </p>
      </div>
    </main>
  );
}
