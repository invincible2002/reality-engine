import { LandingContent } from "@/components/landing/LandingContent";
import { SiteFooter, SiteHeader } from "@/components/site";

export default function HomePage() {
  return (
    <div className="flex min-h-dvh flex-col bg-[#060b19] text-slate-100">
      <a href="#main-content" className="re-skip-link">
        Skip to main content
      </a>
      <SiteHeader />
      <div className="flex-1">
        <LandingContent />
      </div>
      <SiteFooter />
    </div>
  );
}
