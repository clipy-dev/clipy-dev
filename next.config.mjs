// Import env here to validate during build. Using jsconfig.mjs style.
import "./src/env.mjs";
import createNextIntlPlugin from "next-intl/plugin";

// Point next-intl at our cookie-based request config (no URL locale prefix, so
// it never collides with the tenant subdomain rewrite in src/middleware.ts).
const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // These are server-only; keep them external to the bundle.
  serverExternalPackages: ["adm-zip", "@libsql/client"],
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "avatars.githubusercontent.com" },
    ],
  },
};

export default withNextIntl(nextConfig);
