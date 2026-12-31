import type { PreviewVisualKind } from "@/core/catalog/discovery";

interface WorldPreviewArtProps {
  readonly kind: PreviewVisualKind;
  readonly accent: string;
  readonly className?: string;
}

/**
 * Deterministic, custom scientific schematic illustrations providing distinct visual
 * identity for every featured realm and discovery category without external stock imagery.
 */
export function WorldPreviewArt({ kind, accent, className = "" }: WorldPreviewArtProps) {
  return (
    <div
      aria-hidden="true"
      className={`relative overflow-hidden rounded-xl border border-slate-300/10 bg-[#050a18] ${className}`}
    >
      <div
        className="pointer-events-none absolute inset-0 opacity-70 transition-opacity duration-500 group-hover:opacity-100"
        style={{
          background: `radial-gradient(circle at 50% 42%, ${accent}28 0%, rgba(5,10,24,0) 70%)`,
        }}
      />

      <svg
        viewBox="0 0 360 190"
        className="relative h-full w-full transition-transform duration-500 ease-out group-hover:scale-[1.03]"
        fill="none"
      >
        {kind === "origin-world" && (
          <>
            <line x1="20" y1="154" x2="340" y2="154" stroke="#94a3b8" strokeOpacity="0.16" />
            <ellipse
              cx="180"
              cy="148"
              rx="108"
              ry="18"
              stroke={accent}
              strokeOpacity="0.38"
              strokeWidth="1.2"
            />
            <ellipse
              cx="180"
              cy="90"
              rx="66"
              ry="24"
              stroke="#cbd5e1"
              strokeOpacity="0.32"
              transform="rotate(-24 180 90)"
            />
            <ellipse
              cx="180"
              cy="90"
              rx="66"
              ry="24"
              stroke={accent}
              strokeOpacity="0.62"
              transform="rotate(24 180 90)"
            />
            <polygon
              points="180,50 212,90 180,130 148,90"
              fill={`${accent}26`}
              stroke={accent}
              strokeWidth="1.4"
            />
            <circle cx="180" cy="90" r="10" fill="#fff4d6" />
            <ellipse
              cx="84"
              cy="112"
              rx="16"
              ry="28"
              stroke="#60a5fa"
              strokeWidth="2"
              strokeOpacity="0.82"
            />
            <ellipse cx="84" cy="112" rx="8" ry="18" fill="#3b82f6" fillOpacity="0.22" />
            <ellipse
              cx="276"
              cy="112"
              rx="16"
              ry="28"
              stroke="#2dd4bf"
              strokeWidth="2"
              strokeOpacity="0.82"
            />
            <ellipse cx="276" cy="112" rx="8" ry="18" fill="#14b8a6" fillOpacity="0.22" />
          </>
        )}

        {kind === "cosmic-world" && (
          <>
            <ellipse cx="180" cy="96" rx="134" ry="44" stroke="#60a5fa" strokeOpacity="0.22" />
            <ellipse cx="180" cy="96" rx="96" ry="30" stroke="#93c5fd" strokeOpacity="0.34" />
            <ellipse cx="180" cy="96" rx="56" ry="18" stroke="#bfdbfe" strokeOpacity="0.4" />
            <circle cx="180" cy="96" r="22" fill="#fde68a" fillOpacity="0.2" />
            <circle cx="180" cy="96" r="12" fill="#fef3c7" />
            <circle cx="126" cy="84" r="5" fill="#7dd3fc" />
            <g transform="translate(274 88)">
              <ellipse
                cx="0"
                cy="0"
                rx="22"
                ry="6"
                stroke="#cbd5e1"
                strokeOpacity="0.72"
                strokeWidth="1.4"
                transform="rotate(-14)"
              />
              <circle cx="0" cy="0" r="10" fill="#d9b98b" />
            </g>
            <circle cx="84" cy="126" r="3.5" fill="#f59e0b" />
            <circle cx="310" cy="40" r="1.5" fill="#e2e8f0" />
            <circle cx="52" cy="46" r="1.5" fill="#cbd5e1" />
            <circle cx="144" cy="30" r="1.2" fill="#93c5fd" />
            <circle cx="242" cy="156" r="1.4" fill="#cbd5e1" />
          </>
        )}

        {kind === "micro-world" && (
          <>
            <circle cx="180" cy="96" r="76" stroke={accent} strokeOpacity="0.28" strokeWidth="10" />
            <circle cx="180" cy="96" r="76" stroke="#99f6e4" strokeOpacity="0.62" strokeWidth="1" />
            <circle
              cx="180"
              cy="96"
              r="25"
              fill={`${accent}28`}
              stroke={accent}
              strokeWidth="1.4"
            />
            <circle cx="180" cy="96" r="9" fill="#ccfbf1" fillOpacity="0.88" />
            <rect
              x="118"
              y="60"
              width="24"
              height="10"
              rx="5"
              fill="#f4a261"
              fillOpacity="0.85"
              transform="rotate(-24 130 65)"
            />
            <rect
              x="218"
              y="120"
              width="26"
              height="10"
              rx="5"
              fill="#f4a261"
              fillOpacity="0.78"
              transform="rotate(20 231 125)"
            />
            <path
              d="M236 52 C248 62, 232 76, 244 86 C256 96, 240 108, 252 118"
              stroke="#5eead4"
              strokeWidth="1.6"
              strokeOpacity="0.75"
            />
            <path
              d="M248 52 C236 62, 252 76, 240 86 C228 96, 244 108, 232 118"
              stroke="#99f6e4"
              strokeWidth="1.2"
              strokeOpacity="0.55"
            />
          </>
        )}

        {kind === "astronomy" && (
          <>
            <path
              d="M180 96 C214 58, 268 62, 294 104 C312 132, 294 156, 258 158"
              stroke="#60a5fa"
              strokeWidth="2.2"
              strokeOpacity="0.68"
              strokeLinecap="round"
            />
            <path
              d="M180 96 C146 134, 92 130, 66 88 C48 60, 66 36, 102 34"
              stroke="#a78bfa"
              strokeWidth="2.2"
              strokeOpacity="0.62"
              strokeLinecap="round"
            />
            <path
              d="M180 96 C226 112, 242 146, 214 166"
              stroke="#38bdf8"
              strokeWidth="1.4"
              strokeOpacity="0.45"
              strokeLinecap="round"
            />
            <path
              d="M180 96 C134 80, 118 46, 146 26"
              stroke="#93c5fd"
              strokeWidth="1.4"
              strokeOpacity="0.45"
              strokeLinecap="round"
            />
            <circle cx="180" cy="96" r="18" fill="#fef3c7" fillOpacity="0.28" />
            <circle cx="180" cy="96" r="8" fill="#fffbeb" />
            <circle cx="242" cy="70" r="3" fill="#93c5fd" />
            <circle cx="118" cy="122" r="3" fill="#c4b5fd" />
            <circle cx="276" cy="112" r="2.2" fill="#e0f2fe" />
            <circle cx="86" cy="72" r="2.2" fill="#e0f2fe" />
          </>
        )}

        {kind === "biology" && (
          <>
            <circle
              cx="142"
              cy="96"
              r="46"
              fill={`${accent}14`}
              stroke={accent}
              strokeOpacity="0.52"
            />
            <circle cx="218" cy="96" r="46" fill="#60a5fa1a" stroke="#60a5fa" strokeOpacity="0.5" />
            <path d="M180 44 V148" stroke="#cbd5e1" strokeOpacity="0.45" strokeWidth="2" />
            <path
              d="M142 66 C160 72, 166 86, 166 96"
              stroke={accent}
              strokeWidth="1.8"
              strokeLinecap="round"
            />
            <path
              d="M218 66 C200 72, 194 86, 194 96"
              stroke="#60a5fa"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
            <circle cx="142" cy="96" r="10" fill={accent} fillOpacity="0.65" />
            <circle cx="218" cy="96" r="10" fill="#60a5fa" fillOpacity="0.65" />
            <circle cx="180" cy="36" r="6" fill="#f9a8d4" fillOpacity="0.8" />
          </>
        )}

        {kind === "physics" && (
          <>
            <ellipse
              cx="180"
              cy="96"
              rx="98"
              ry="34"
              stroke={accent}
              strokeOpacity="0.58"
              transform="rotate(24 180 96)"
            />
            <ellipse
              cx="180"
              cy="96"
              rx="98"
              ry="34"
              stroke="#a78bfa"
              strokeOpacity="0.52"
              transform="rotate(-24 180 96)"
            />
            <ellipse
              cx="180"
              cy="96"
              rx="66"
              ry="24"
              stroke="#7dd3fc"
              strokeOpacity="0.42"
              transform="rotate(90 180 96)"
            />
            <circle cx="174" cy="93" r="8" fill="#fb923c" />
            <circle cx="187" cy="98" r="8" fill="#94a3b8" />
            <circle cx="180" cy="86" r="6" fill="#f97316" />
            <circle cx="266" cy="134" r="5" fill="#38bdf8" />
            <circle cx="96" cy="58" r="4.5" fill="#a78bfa" />
            <circle cx="180" cy="30" r="4" fill="#7dd3fc" />
          </>
        )}

        {kind === "earth" && (
          <>
            <rect x="46" y="128" width="268" height="32" rx="4" fill="#9a4a3a" fillOpacity="0.5" />
            <rect x="54" y="100" width="252" height="24" rx="4" fill="#64748b" fillOpacity="0.46" />
            <rect x="60" y="72" width="114" height="24" rx="4" fill="#a89f91" fillOpacity="0.58" />
            <rect x="184" y="76" width="116" height="20" rx="4" fill="#7b8794" fillOpacity="0.58" />
            <line
              x1="176"
              y1="44"
              x2="184"
              y2="162"
              stroke={accent}
              strokeWidth="2"
              strokeDasharray="4 4"
            />
            <circle cx="180" cy="108" r="7" fill="#fde68a" />
            <circle cx="180" cy="108" r="24" stroke="#7dd3fc" strokeOpacity="0.5" />
            <circle cx="180" cy="108" r="42" stroke={accent} strokeOpacity="0.38" />
            <polygon points="180,44 172,62 188,62" fill="#f87171" />
          </>
        )}

        {kind === "technology" && (
          <>
            <rect
              x="76"
              y="32"
              width="208"
              height="128"
              rx="10"
              fill="#0f172a"
              stroke="#475569"
              strokeWidth="1.2"
            />
            <rect
              x="92"
              y="48"
              width="52"
              height="36"
              rx="4"
              fill="#3b82f6"
              fillOpacity="0.28"
              stroke="#60a5fa"
            />
            <rect
              x="154"
              y="48"
              width="52"
              height="36"
              rx="4"
              fill="#10b981"
              fillOpacity="0.26"
              stroke="#34d399"
            />
            <rect
              x="216"
              y="48"
              width="52"
              height="36"
              rx="4"
              fill="#818cf8"
              fillOpacity="0.26"
              stroke="#818cf8"
            />
            <rect
              x="92"
              y="98"
              width="114"
              height="44"
              rx="4"
              fill="#334155"
              fillOpacity="0.5"
              stroke="#64748b"
            />
            <circle cx="242" cy="120" r="18" stroke="#38bdf8" strokeWidth="2" />
            <circle cx="242" cy="120" r="6" fill="#38bdf8" />
            <path d="M144 66 H154 M206 66 H216 M180 84 V98" stroke="#94a3b8" strokeWidth="1.6" />
          </>
        )}

        {kind === "ecology" && (
          <>
            <circle
              cx="180"
              cy="96"
              r="64"
              stroke={accent}
              strokeOpacity="0.26"
              strokeWidth="1.4"
            />
            <ellipse
              cx="180"
              cy="96"
              rx="32"
              ry="18"
              fill="#10b981"
              fillOpacity="0.28"
              stroke={accent}
              strokeWidth="1.4"
            />
            <circle cx="180" cy="32" r="9" fill="#fde68a" fillOpacity="0.88" />
            <circle cx="244" cy="96" r="9" fill="#38bdf8" fillOpacity="0.8" />
            <circle cx="180" cy="160" r="9" fill="#86efac" fillOpacity="0.85" />
            <circle cx="116" cy="96" r="9" fill="#a5f3fc" fillOpacity="0.8" />
            <path
              d="M192 36 A64 64 0 0 1 240 84 M240 108 A64 64 0 0 1 192 156 M168 156 A64 64 0 0 1 120 108 M120 84 A64 64 0 0 1 168 36"
              stroke={accent}
              strokeOpacity="0.52"
              strokeWidth="1.4"
              strokeDasharray="4 4"
            />
          </>
        )}
      </svg>
    </div>
  );
}
