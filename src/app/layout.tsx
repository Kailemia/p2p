import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { Toaster } from "sonner";
import "./globals.css";
import { APP_NAME } from "@/lib/config";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: {
    default: `${APP_NAME} - Secure eFootball Match Escrow`,
    template: `%s · ${APP_NAME}`,
  },
  description:
    "P2PGAMER is a simple, secure escrow platform for eFootball player wagers. Stake USDT, play, upload screenshots, get paid — with AI verification and admin approval.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className="dark">
      <body className={`${inter.variable} font-sans`}>
        {children}
        <Toaster
          position="top-right"
          theme="dark"
          toastOptions={{
            style: {
              background: "#111815",
              border: "1px solid #1e2a25",
              color: "#e8efec",
            },
          }}
        />
      </body>
    </html>
  );
}
