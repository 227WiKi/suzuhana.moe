import type { Metadata } from "next";
import "@/generated/misans.css";
import "./globals.css";
import FloatingActions from "@/components/FloatingActions";
import AppProviders from "@/components/AppProviders";
import { SITE_ORIGIN } from "@/lib/site";

const themeScriptCompatibility = `
  globalThis.__name ||= ((target, value) =>
    Object.defineProperty(target, "name", { value, configurable: true }));
`;

export const metadata: Metadata = {
  metadataBase: new URL(SITE_ORIGIN),
  title: "Suzuhana Moe 存档",
  description: "收录 22/7 成员在 X、Instagram、TikTok 和小红书发布的内容。",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN" suppressHydrationWarning>
      <head>
        {/* Next 16 can emit this helper reference in next-themes' inline
            bootstrap after the Workers production transform. */}
        <script dangerouslySetInnerHTML={{ __html: themeScriptCompatibility }} />
      </head>
      <body className="font-sans antialiased bg-background dark:bg-black text-foreground">
        <AppProviders>
          {children}
          <FloatingActions />
        </AppProviders>
      </body>
    </html>
  );
}
