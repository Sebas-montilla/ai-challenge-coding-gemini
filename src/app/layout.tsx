import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import type { ReactNode } from "react";
import { APP_CONFIG } from "@/common/lib/config/app.config";
import QueryProvider from "@/common/lib/providers/query.provider";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
});

export const metadata: Metadata = {
  title: `${APP_CONFIG.appName} — Multi-Tenant Billing & Usage Metering`,
  description: APP_CONFIG.tagline,
};

const RootLayout = ({ children }: { children: ReactNode }) => (
  <html lang="en" className={`${inter.variable} ${jetbrainsMono.variable}`}>
    <body className="font-sans antialiased bg-slate-950 text-slate-100">
      <QueryProvider>{children}</QueryProvider>
    </body>
  </html>
);

export default RootLayout;
