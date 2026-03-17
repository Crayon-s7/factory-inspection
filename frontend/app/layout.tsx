import type { Metadata } from "next";
import { Space_Grotesk, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { NavLinks } from "@/components/nav-links";

const displayFont = Space_Grotesk({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const monoFont = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = {
  title: "工厂质检系统",
  description: "基于百炼平台、FastAPI 与 Next.js 的智能工厂质检系统",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body
        className={`${displayFont.variable} ${monoFont.variable} antialiased`}
      >
        <div className="relative min-h-screen overflow-hidden">
          {/* 工业风背景层 */}
          <div className="bg-industrial" />
          <div className="bg-grid" />
          <div className="bg-noise" />

          {/* 装饰性光晕 */}
          <div
            className="pointer-events-none fixed left-0 top-0 z-0 h-[500px] w-[500px] opacity-30"
            style={{
              background: "radial-gradient(circle, rgba(200,90,40,0.15) 0%, transparent 70%)",
              filter: "blur(60px)",
            }}
          />
          <div
            className="pointer-events-none fixed bottom-0 right-0 z-0 h-[400px] w-[400px] opacity-20"
            style={{
              background: "radial-gradient(circle, rgba(5,156,141,0.15) 0%, transparent 70%)",
              filter: "blur(50px)",
            }}
          />

          {/* 主内容区 */}
          <div className="relative z-10 mx-auto flex min-h-screen max-w-7xl flex-col px-4 py-6 sm:px-6 lg:px-10">
            {/* 头部区域 */}
            <header className="animate-in mb-8 flex flex-col gap-6 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)]/95 px-6 py-6 shadow-[var(--shadow-lg)] backdrop-blur-md lg:flex-row lg:items-end lg:justify-between">
              {/* 标题区域 */}
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <span className="status-indicator pulse text-[0.7rem] font-mono uppercase tracking-[0.2em] text-[var(--color-accent)]">
                    System Online
                  </span>
                  <span className="h-px w-12 bg-gradient-to-r from-[var(--color-border-strong)] to-transparent" />
                  <span className="font-mono text-[0.7rem] uppercase tracking-[0.15em] text-[var(--color-muted)]">
                    Qwen3 VL / Qwen3.5 Plus
                  </span>
                </div>
                <div>
                  <h1 className="text-3xl font-semibold tracking-tight text-[var(--color-ink)] sm:text-4xl">
                    工厂质检系统
                  </h1>
                  <p className="mt-2 max-w-2xl text-sm leading-7 text-[var(--color-muted)] sm:text-base">
                    配置质检规则与 few-shot 图文示例，上传图片即可获得结构化质检结论。
                  </p>
                </div>
              </div>

              {/* 导航 */}
              <NavLinks />
            </header>

            {/* 主内容 */}
            <main className="flex-1">
              {children}
            </main>

            {/* 底部装饰 */}
            <footer className="mt-12 py-6 text-center">
              <p className="font-mono text-xs tracking-[0.1em] text-[var(--color-muted-soft)]">
                Factory Quality Inspection System · Powered by Bailian Platform
              </p>
            </footer>
          </div>
        </div>
      </body>
    </html>
  );
}
