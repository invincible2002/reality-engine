"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { IconArrowUpRight, IconClose, IconMenu } from "@/components/ui/icons";
import { ORIGIN_WORLD_ID } from "@/core/worlds";
import { BrandLogo } from "./BrandLogo";

const NAV_ITEMS = [
  { label: "Explore", href: "/explore" },
  { label: "Discover", href: "/#discover" },
  { label: "How it works", href: "/#how-it-works" },
  { label: "About", href: "/#about" },
] as const;

/**
 * Sticky translucent primary navigation header with accessible mobile menu drawer
 * and single semantic <nav> landmark across desktop and mobile.
 */
export function SiteHeader() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [menuOpen]);

  return (
    <header className="sticky top-0 z-40 border-b border-slate-300/10 bg-[#050916]/82 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
        <BrandLogo />

        <nav aria-label="Primary" className="flex items-center gap-2 md:gap-6">
          <ul className="hidden items-center gap-1 md:flex">
            {NAV_ITEMS.map((item) => {
              const isCurrent =
                item.href === "/explore" ? pathname === "/explore" : pathname === "/" && false;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={isCurrent ? "page" : undefined}
                    className={`relative rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                      isCurrent
                        ? "text-white after:absolute after:right-3 after:bottom-1 after:left-3 after:h-0.5 after:rounded-full after:bg-sky-400"
                        : "text-slate-300 hover:bg-white/5 hover:text-white"
                    }`}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>

          <Link
            href={`/explore/${ORIGIN_WORLD_ID}`}
            className="hidden items-center gap-1.5 rounded-xl border border-sky-400/40 bg-sky-400/14 px-3.5 py-2 text-sm font-medium text-sky-100 transition-colors hover:border-sky-300/70 hover:bg-sky-400/24 md:inline-flex"
          >
            <span>Enter Experience</span>
            <IconArrowUpRight className="h-3.5 w-3.5" />
          </Link>

          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-expanded={menuOpen}
            aria-controls="mobile-site-menu"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            className="inline-flex min-h-10 min-w-10 cursor-pointer items-center justify-center rounded-xl border border-slate-300/15 bg-slate-900/60 text-slate-100 transition-colors hover:bg-slate-800/80 md:hidden"
          >
            {menuOpen ? <IconClose className="h-5 w-5" /> : <IconMenu className="h-5 w-5" />}
          </button>
        </nav>
      </div>

      {menuOpen && (
        <div
          id="mobile-site-menu"
          className="border-t border-slate-300/10 bg-[#070d1f]/98 px-4 pt-3 pb-5 backdrop-blur-2xl md:hidden"
        >
          <ul className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const isCurrent = item.href === "/explore" && pathname === "/explore";
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={isCurrent ? "page" : undefined}
                    onClick={() => setMenuOpen(false)}
                    className={`flex items-center justify-between rounded-xl px-3.5 py-3 text-sm font-medium transition-colors ${
                      isCurrent
                        ? "bg-sky-500/14 text-sky-200"
                        : "text-slate-200 hover:bg-white/5 hover:text-white"
                    }`}
                  >
                    <span>{item.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
          <Link
            href={`/explore/${ORIGIN_WORLD_ID}`}
            onClick={() => setMenuOpen(false)}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-sky-400 px-4 py-3 text-sm font-semibold text-slate-950 transition-opacity hover:opacity-90"
          >
            <span>Enter Experience</span>
            <IconArrowUpRight className="h-4 w-4" />
          </Link>
        </div>
      )}
    </header>
  );
}
