"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTheme } from "./ThemeProvider";
import { useSession, signOut } from "next-auth/react";

export default function Navbar() {
  const pathname = usePathname();
  const { theme, toggleTheme } = useTheme();
  const { data: session, status } = useSession();

  const links = [
    { name: "LIVE STREAMS", href: "/live" },
    { name: "ARCHIVE", href: "/archive" },
    { name: "FORENSICS", href: "/" },
  ];

  return (
    <nav className="fixed top-0 left-0 right-0 w-full z-50 flex justify-between items-center px-margin-x h-header-height bg-surface/85 backdrop-blur-xl border-b border-outline-variant/30 select-none">
      <div className="flex items-center gap-8 max-w-container-max w-full mx-auto justify-between">
        <div className="flex items-center gap-8">
          <Link
            href="/"
            className="font-sans text-[22px] font-bold tracking-tighter text-primary"
          >
            VoiceLens
          </Link>
          <div className="hidden md:flex gap-6 items-center">
            {links.map((link) => {
              const isActive =
                pathname === link.href ||
                (link.href === "/" && (pathname === "/" || pathname === ""));
              return (
                <Link
                  key={link.name}
                  href={link.href}
                  className={`font-sans text-[12px] font-medium tracking-wider pb-1 transition-all duration-150 ${
                    isActive
                      ? "text-primary border-b-2 border-primary"
                      : "text-secondary hover:text-primary"
                  }`}
                >
                  {link.name}
                </Link>
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-3 text-primary">
          {/* Theme toggle */}
          <button
            onClick={toggleTheme}
            className="relative w-9 h-9 flex items-center justify-center rounded-full hover:bg-surface-container active:scale-90 transition-all duration-200 cursor-pointer"
            aria-label={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
            title={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
          >
            {/* Sun icon */}
            <span
              className={`material-symbols-outlined text-[20px] absolute transition-all duration-300 ${
                theme === "light"
                  ? "opacity-100 rotate-0 scale-100"
                  : "opacity-0 rotate-90 scale-50"
              }`}
            >
              light_mode
            </span>
            {/* Moon icon */}
            <span
              className={`material-symbols-outlined text-[20px] absolute transition-all duration-300 ${
                theme === "dark"
                  ? "opacity-100 rotate-0 scale-100"
                  : "opacity-0 -rotate-90 scale-50"
              }`}
            >
              dark_mode
            </span>
          </button>

          {/* User profile section */}
          {status === "authenticated" ? (
            <div className="relative group">
              <button
                className="w-8 h-8 rounded-full overflow-hidden border border-outline-variant/30 flex items-center justify-center bg-surface-container-high cursor-pointer"
                aria-label="User profile menu"
              >
                {session?.user?.image ? (
                  <img
                    src={session.user.image}
                    alt={session.user.name || "Avatar"}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="material-symbols-outlined text-[20px] text-secondary">
                    person
                  </span>
                )}
              </button>

              {/* Dropdown Menu */}
              <div className="absolute right-0 top-full pt-2 w-48 hidden group-hover:block hover:block z-50">
                <div className="glass-panel ambient-glow rounded-xl p-2 border border-outline-variant/30 flex flex-col">
                  <div className="px-3 py-2 text-left border-b border-outline-variant/30 mb-1">
                    <p className="font-sans text-[12px] font-bold text-primary truncate">
                      {session?.user?.name}
                    </p>
                    <p className="font-sans text-[10px] text-secondary truncate">
                      {session?.user?.email}
                    </p>
                  </div>
                  <button
                    onClick={() => signOut({ callbackUrl: "/login" })}
                    className="w-full text-left font-sans text-[12px] font-medium text-error hover:bg-error-container/20 rounded-lg px-3 py-2 transition-colors cursor-pointer flex items-center gap-2"
                  >
                    <span className="material-symbols-outlined text-[16px]">
                      logout
                    </span>
                    Sign Out
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <Link
              href="/login"
              className="font-sans text-[12px] font-semibold bg-primary hover:opacity-90 text-on-primary rounded-full px-4 py-1.5 transition-all cursor-pointer"
            >
              Sign In
            </Link>
          )}
        </div>
      </div>
    </nav>
  );
}
