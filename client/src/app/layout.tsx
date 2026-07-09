import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Toaster } from "react-hot-toast";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "YapHub — Room-Based Real-Time Chat",
  description: "Create or join chat rooms instantly. Real-time messaging with a clean, modern interface.",
  keywords: ["chat", "real-time", "rooms", "messaging", "yaphub"],
  openGraph: {
    title: "YapHub",
    description: "Create or join chat rooms instantly.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={inter.className}>
        {children}
        <Toaster
          position="top-right"
          toastOptions={{
            style: {
              background: "#1a1a1a",
              color: "#f0f0f0",
              border: "1px solid #2a2a2a",
              borderRadius: "12px",
              fontFamily: "Inter, sans-serif",
              fontSize: "0.875rem",
            },
            success: {
              iconTheme: { primary: "#00C8D7", secondary: "#000" },
            },
            error: {
              iconTheme: { primary: "#ef4444", secondary: "#fff" },
            },
          }}
        />
      </body>
    </html>
  );
}
