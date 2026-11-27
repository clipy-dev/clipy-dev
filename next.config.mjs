// Import env here to validate during build. Using jsconfig.mjs style.
import "./src/env.mjs";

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

export default nextConfig;
