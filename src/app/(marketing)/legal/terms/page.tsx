export const metadata = {
  title: "Terms of Service",
  description: "The terms that govern your use of Clipy.dev.",
};

export default function TermsPage() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-16">
      <h1 className="text-4xl font-bold tracking-tight">Terms of Service</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Last updated: {new Date().getFullYear()}
      </p>

      <div className="mt-8 space-y-6 text-muted-foreground [&_h2]:mt-8 [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:text-foreground">
        <p>
          By using Clipy.dev you agree to these terms. This is a template for a
          demo application.
        </p>

        <h2>Acceptable use</h2>
        <p>
          You may not use the platform to host malware, phishing content, or
          anything illegal. You are responsible for the content you deploy and
          for securing your own credentials.
        </p>

        <h2>Accounts</h2>
        <p>
          You are responsible for activity under your account. Keep your sign-in
          method secure and notify us of any unauthorized use.
        </p>

        <h2>Service availability</h2>
        <p>
          We aim for high availability but provide the service &quot;as is&quot;
          without warranties. Paid plans may include a separate SLA.
        </p>

        <h2>Termination</h2>
        <p>
          We may suspend accounts that violate these terms. You can stop using
          the service and delete your account at any time.
        </p>

        <h2>Changes</h2>
        <p>
          We may update these terms; continued use after changes constitutes
          acceptance.
        </p>
      </div>
    </main>
  );
}
