import Link from "next/link";
import { COSMIC_WORLD_ID, MICRO_WORLD_ID, ORIGIN_WORLD_ID } from "@/core/worlds";
import { BrandLogo } from "./BrandLogo";

export function SiteFooter() {
  return (
    <footer className="border-t border-slate-300/10 bg-[#040712]">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr]">
          <div className="space-y-3">
            <BrandLogo />
            <p className="text-sm font-medium text-slate-200">
              Explore Anything. Understand Everything.
            </p>
            <p className="re-body-copy text-xs leading-relaxed text-slate-400">
              Interactive 3D exploration prototype powered by Three.js, React Three Fiber, and a
              validated World Graph IR. Scientific and astronomical visuals are illustrative and
              labeled transparently.
            </p>
          </div>

          <div>
            <h2 className="text-xs font-semibold tracking-[0.18em] text-slate-400 uppercase">
              Explore
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link href="/explore" className="text-slate-300 transition-colors hover:text-white">
                  Discovery Hub
                </Link>
              </li>
              <li>
                <Link
                  href={`/explore/${ORIGIN_WORLD_ID}`}
                  className="text-slate-300 transition-colors hover:text-white"
                >
                  The Origin World
                </Link>
              </li>
              <li>
                <Link
                  href={`/explore/${COSMIC_WORLD_ID}`}
                  className="text-slate-300 transition-colors hover:text-white"
                >
                  Cosmic World
                </Link>
              </li>
              <li>
                <Link
                  href={`/explore/${MICRO_WORLD_ID}`}
                  className="text-slate-300 transition-colors hover:text-white"
                >
                  Micro World
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="text-xs font-semibold tracking-[0.18em] text-slate-400 uppercase">
              Prototype Status
            </h2>
            <div className="mt-4 space-y-2.5 text-xs leading-relaxed text-slate-400">
              <p>
                <span className="inline-flex items-center gap-1.5 font-medium text-sky-300">
                  <span className="h-1.5 w-1.5 rounded-full bg-sky-400" aria-hidden="true" />
                  Offline Deterministic Mode
                </span>
              </p>
              <p>
                Prompts use curated local blueprints and deterministic planning—no external AI
                provider, authentication, or cloud database is connected yet.
              </p>
              <div className="flex flex-wrap gap-4 pt-1 text-sm">
                <Link href="/#about" className="text-slate-300 transition-colors hover:text-white">
                  About
                </Link>
                <Link
                  href="/api/health"
                  className="text-slate-300 transition-colors hover:text-white"
                >
                  System Health
                </Link>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-slate-300/10 pt-6 text-xs text-slate-500">
          <span>REALITY ENGINE · Interactive Website Prototype</span>
          <span>Live WebGL 3D Engine · World Graph IR v1</span>
        </div>
      </div>
    </footer>
  );
}
