import type { Metadata } from "next";
import { Suspense } from "react";
import { ExploreHub } from "@/components/explore";
import { SiteFooter, SiteHeader } from "@/components/site";

export const metadata: Metadata = {
  title: "Explore & Discover",
  description:
    "Explore scientific domains, submit a curiosity to preview deterministic world planning, or enter live interactive 3D realms.",
};

export default function ExplorePage() {
  return (
    <div className="flex min-h-dvh flex-col bg-[#060b19] text-slate-100">
      <a href="#main-content" className="re-skip-link">
        Skip to main content
      </a>
      <SiteHeader />
      <div className="flex-1">
        <Suspense
          fallback={
            <main className="mx-auto max-w-4xl px-4 py-24 text-center text-sm text-slate-400">
              Loading discovery hub…
            </main>
          }
        >
          <ExploreHub />
        </Suspense>
      </div>
      <SiteFooter />
    </div>
  );
}
