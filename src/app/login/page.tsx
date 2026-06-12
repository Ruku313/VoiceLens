"use client";

import { signIn } from "next-auth/react";
import Link from "next/link";

export default function LoginPage() {
  return (
    <div className="min-h-screen flex flex-col justify-between relative overflow-hidden bg-background">
      {/* Background orbs */}
      <div className="bg-orb bg-orb-1" />
      <div className="bg-orb bg-orb-2" />

      {/* Header */}
      <header className="w-full max-w-[1440px] mx-auto px-margin-x h-header-height flex items-center justify-between z-10">
        <Link href="/" className="font-sans text-[22px] font-bold tracking-tighter text-primary">
          VoiceLens
        </Link>
        <span className="font-sans text-[11px] font-semibold tracking-widest text-secondary uppercase">
          Enterprise Security
        </span>
      </header>

      {/* Main card section */}
      <main className="flex-1 flex items-center justify-center px-6 z-10 py-12">
        <div className="glass-panel ambient-glow rounded-card p-10 max-w-[420px] w-full flex flex-col items-center text-center">
          {/* Logo/Icon */}
          <div className="w-12 h-12 rounded-full bg-primary/5 flex items-center justify-center mb-6 border border-outline-variant/30">
            <span className="material-symbols-outlined text-[24px] text-primary">
              fingerprint
            </span>
          </div>

          {/* Heading */}
          <h1 className="font-sans text-[28px] font-bold tracking-tight text-primary mb-2">
            Secure Portal Access
          </h1>
          <p className="font-sans text-[14px] text-secondary leading-relaxed mb-8">
            Authenticate session via enterprise provider to access VoiceLens forensic audio tools and real-time streams.
          </p>

          {/* Google Sign-in Button */}
          <button
            onClick={() => signIn("google", { callbackUrl: "/" })}
            className="w-full flex items-center justify-center gap-3 bg-primary hover:opacity-90 text-on-primary font-medium rounded-full py-3.5 px-6 transition-all duration-200 cursor-pointer active:scale-[0.98] shadow-sm font-sans text-[14px]"
          >
            {/* SVG Google Logo */}
            <svg className="w-4 h-4" viewBox="0 0 24 24" width="16" height="16">
              <path
                fill="currentColor"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="currentColor"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="currentColor"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
              />
              <path
                fill="currentColor"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
              />
            </svg>
            Continue with Google
          </button>

        </div>
      </main>

      {/* Footer */}
      <footer className="w-full max-w-[1440px] mx-auto px-margin-x py-6 flex flex-col sm:flex-row justify-between items-center text-[12px] text-secondary gap-4 z-10">
        <div>&copy; {new Date().getFullYear()} VoiceLens Inc. All rights reserved.</div>
        <div className="flex gap-6">
          <Link href="#" className="hover:text-primary transition-colors">Security Policy</Link>
          <Link href="#" className="hover:text-primary transition-colors">Terms of Access</Link>
        </div>
      </footer>
    </div>
  );
}
