import Link from "next/link";

interface BrandLogoProps {
  readonly href?: string;
  readonly compact?: boolean;
  readonly className?: string;
}

export function BrandLogo({ href = "/", compact = false, className = "" }: BrandLogoProps) {
  const inner = (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <span className="relative flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-sky-400/35 bg-sky-500/10">
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          className="text-sky-300"
        >
          <ellipse
            cx="12"
            cy="12"
            rx="9.5"
            ry="4.2"
            stroke="currentColor"
            strokeWidth="1.5"
            transform="rotate(-24 12 12)"
          />
          <ellipse
            cx="12"
            cy="12"
            rx="9.5"
            ry="4.2"
            stroke="#a78bfa"
            strokeWidth="1.2"
            strokeOpacity="0.85"
            transform="rotate(36 12 12)"
          />
          <circle cx="12" cy="12" r="2.6" fill="#f1f5ff" />
        </svg>
      </span>
      <span
        className={`re-display font-semibold tracking-[0.16em] text-slate-50 uppercase ${
          compact ? "text-xs" : "text-sm"
        }`}
      >
        REALITY ENGINE
      </span>
    </span>
  );

  if (!href) {
    return inner;
  }

  return (
    <Link
      href={href}
      className="inline-flex shrink-0 items-center rounded-lg transition-opacity hover:opacity-90"
    >
      {inner}
    </Link>
  );
}
