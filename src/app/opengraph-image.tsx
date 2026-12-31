import { ImageResponse } from "next/og";

export const alt = "REALITY ENGINE — Explore Anything. Understand Everything.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: "72px 84px",
        background:
          "radial-gradient(circle at 78% 36%, rgba(56,189,248,0.28) 0%, rgba(99,102,241,0.14) 36%, #050814 72%)",
        backgroundColor: "#050814",
        color: "#f1f5ff",
        fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "16px",
          fontSize: 22,
          letterSpacing: "0.24em",
          textTransform: "uppercase",
          color: "#7dd3fc",
        }}
      >
        <div
          style={{
            width: 36,
            height: 36,
            borderRadius: 10,
            border: "2px solid rgba(56,189,248,0.6)",
            background: "rgba(56,189,248,0.15)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <div
            style={{
              width: 12,
              height: 12,
              borderRadius: 999,
              background: "#f1f5ff",
            }}
          />
        </div>
        REALITY ENGINE
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: "20px", maxWidth: "820px" }}>
        <div style={{ fontSize: 68, fontWeight: 700, lineHeight: 1.06, letterSpacing: "-0.02em" }}>
          Explore Anything.
        </div>
        <div
          style={{
            fontSize: 68,
            fontWeight: 700,
            lineHeight: 1.06,
            letterSpacing: "-0.02em",
            color: "#7dd3fc",
          }}
        >
          Understand Everything.
        </div>
        <div style={{ fontSize: 26, color: "#9fb2d4", lineHeight: 1.4, marginTop: 8 }}>
          Interactive 3D exploration platform powered by Three.js, React Three Fiber, and a
          validated World Graph IR.
        </div>
      </div>

      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          fontSize: 20,
          color: "#7e93b8",
          borderTop: "1px solid rgba(148,174,218,0.22)",
          paddingTop: 24,
        }}
      >
        <span>Origin World · Cosmic World · Micro World</span>
        <span>WebGL Prototype</span>
      </div>
    </div>,
    { ...size },
  );
}
