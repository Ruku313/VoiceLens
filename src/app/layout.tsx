import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import ThemeProvider from "@/components/layout/ThemeProvider";
import Footer from "@/components/layout/Footer";
import { AudioProvider } from "@/context/AudioContext";
import { SessionProvider } from "next-auth/react";
import { auth } from "@/auth";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "VoiceLens | Forensic Voice Analysis Dashboard",
  description: "Real-time synthetic speech detection and acoustic fingerprinting platform for enterprise security.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await auth();

  return (
    <html lang="en" className={`${inter.variable} light h-full antialiased`} suppressHydrationWarning>
      <head>
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-full flex flex-col font-sans transition-colors duration-300">
        <SessionProvider session={session}>
          <ThemeProvider>
            <AudioProvider>
              {children}
              <Footer />
            </AudioProvider>
          </ThemeProvider>
        </SessionProvider>
      </body>
    </html>
  );
}
