import { ImageResponse } from "next/og";

export const runtime = "edge";
export const alt = "THI Skills — Visual Skill Roadmap & Course Recommendation Platform";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "56px 64px",
          background:
            "linear-gradient(135deg, #0b34c8 0%, #104bff 52%, #1d5cff 100%)",
          color: "#ffffff",
          fontFamily: "system-ui, -apple-system, sans-serif",
          position: "relative",
        }}
      >
        {/* Top Row: Brand Pill & Domain */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
            <div
              style={{
                width: "48px",
                height: "48px",
                borderRadius: "12px",
                background: "rgba(255,255,255,0.16)",
                border: "1px solid rgba(255,255,255,0.3)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "24px",
                fontWeight: 700,
              }}
            >
              T
            </div>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span style={{ fontSize: "24px", fontWeight: 700, letterSpacing: "-0.02em" }}>
                THI Skills
              </span>
              <span style={{ fontSize: "13px", opacity: 0.8, letterSpacing: "0.08em" }}>
                SKILL &amp; COURSE RECOMMENDATION OS
              </span>
            </div>
          </div>

          <div
            style={{
              padding: "8px 16px",
              borderRadius: "999px",
              background: "rgba(255,255,255,0.14)",
              border: "1px solid rgba(255,255,255,0.28)",
              fontSize: "16px",
              fontWeight: 600,
            }}
          >
            thi-skills.com
          </div>
        </div>

        {/* Center Headline */}
        <div style={{ display: "flex", flexDirection: "column", gap: "18px", maxWidth: "960px" }}>
          <div
            style={{
              fontSize: "64px",
              fontWeight: 600,
              lineHeight: 1.04,
              letterSpacing: "-0.04em",
            }}
          >
            Any skill into sequenced mastery.
          </div>
          <div
            style={{
              fontSize: "24px",
              lineHeight: 1.4,
              color: "rgba(255,255,255,0.88)",
              maxWidth: "860px",
            }}
          >
            Macro-to-micro visual blueprints, cross-platform course comparisons,
            interactive Flow Explainer, and Gemini AI Copilot.
          </div>
        </div>

        {/* Bottom Feature Pills */}
        <div style={{ display: "flex", gap: "14px", flexWrap: "wrap" }}>
          {[
            "5-Tier Visual Blueprints",
            "Cross-Platform Course Engine",
            "Transformer Flow Explainer",
            "Gemini 3.5 AI Copilot",
            "Free ₹0 Starter",
          ].map((pill) => (
            <div
              key={pill}
              style={{
                padding: "10px 18px",
                borderRadius: "10px",
                background: "rgba(255,255,255,0.14)",
                border: "1px solid rgba(255,255,255,0.24)",
                fontSize: "16px",
                fontWeight: 500,
              }}
            >
              {pill}
            </div>
          ))}
        </div>
      </div>
    ),
    { ...size }
  );
}
