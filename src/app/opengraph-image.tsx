import { ImageResponse } from "next/og";

export const alt = "OutreachAI — AI Agent for Consumer Dispute Resolution";
export const size = {
  width: 1200,
  height: 630,
};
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
          padding: "72px 80px",
          background: "#08090d",
          color: "#ffffff",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "18px",
          }}
        >
          <div
            style={{
              width: "64px",
              height: "64px",
              borderRadius: "18px",
              background: "#0d1017",
              border: "2px solid rgba(139, 92, 246, 0.45)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <svg width="40" height="40" viewBox="0 0 36 36" fill="none">
              <path
                d="M10 18H26M18 10V26M12.34 12.34L23.66 23.66"
                stroke="rgba(255,255,255,0.28)"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
              <circle cx="10" cy="18" r="2" fill="#71717A" />
              <circle cx="26" cy="18" r="2.5" fill="#10B981" />
              <circle cx="18" cy="10" r="2" fill="#71717A" />
              <circle cx="23.66" cy="23.66" r="2" fill="#F59E0B" />
              <circle cx="18" cy="18" r="4.5" fill="#8B5CF6" />
              <circle cx="18" cy="18" r="2" fill="#08090D" />
            </svg>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <span style={{ fontSize: "34px", fontWeight: 800, letterSpacing: "-0.02em" }}>
              OutreachAI
            </span>
            <span
              style={{
                fontSize: "14px",
                fontWeight: 700,
                color: "#a78bfa",
                background: "rgba(139, 92, 246, 0.16)",
                border: "1px solid rgba(139, 92, 246, 0.35)",
                borderRadius: "8px",
                padding: "4px 10px",
              }}
            >
              AGENT
            </span>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "20px", maxWidth: "960px" }}>
          <div
            style={{
              fontSize: "62px",
              fontWeight: 800,
              lineHeight: 1.08,
              letterSpacing: "-0.03em",
              display: "flex",
              flexDirection: "column",
            }}
          >
            <span>The agent that acts</span>
            <span style={{ color: "#a78bfa" }}>when consumers get stuck.</span>
          </div>
          <div style={{ fontSize: "24px", color: "#a1a1aa", lineHeight: 1.4 }}>
            Autonomous AI dispute resolution across Delhivery Logistics, Pine Labs Payments, Gnani Voice AI, and Consumer Protection Act (2019).
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderTop: "1px solid rgba(255,255,255,0.1)",
            paddingTop: "24px",
            fontSize: "20px",
            color: "#71717a",
          }}
        >
          <span style={{ color: "#10b981", fontWeight: 600 }}>
            outreach-ai-xi-one.vercel.app
          </span>
          <span>100% Free for Individual Consumers</span>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
