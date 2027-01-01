import type { Metadata } from "next";
import type { ReactNode } from "react";
import { ThemeProvider } from "@/components/theme-toggle";
import "./globals.css";

export const metadata: Metadata = {
  title: "行政管理工作台 · 用印管理",
  description: "用印申請、審批流程轉化、逾期監控與行政待辦的一站式儀表板",
};

const THEME_BOOTSTRAP = `(function(){try{var v=localStorage.getItem('admin-theme-v1')||'system';var d=v==='dark'||(v==='system'&&window.matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.classList.toggle('dark',d);document.documentElement.style.colorScheme=d?'dark':'light';}catch(e){}})();`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="zh-Hant" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOTSTRAP }} />
      </head>
      <body className="antialiased">
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
