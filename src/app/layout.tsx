import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Clipy.dev — Ship static & dynamic sites in seconds",
    template: "%s · Clipy.dev",
  },
  description:
    "Clipy.dev is a modern hosting platform for static sites and dynamic apps. Deploy via drag-and-drop ZIP or automatic GitHub pushes.",
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",
  ),
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
