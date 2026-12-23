import { ImageResponse } from "next/og";

export const alt = "Letter for Later — encrypted timed messages";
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
          justifyContent: "center",
          padding: "90px",
          color: "#322c2c",
          background:
            "radial-gradient(ellipse at 85% 4%, #f0dfc7, transparent 40%), #f8f2e9",
          fontFamily: "Georgia, serif",
        }}
      >
        <div style={{ fontSize: 28, color: "#843743", marginBottom: 24 }}>
          LETTER FOR LATER
        </div>
        <div style={{ fontSize: 68, lineHeight: 1.12, maxWidth: 980 }}>
          Encrypted timed messages
        </div>
        <div
          style={{
            fontSize: 30,
            marginTop: 28,
            color: "#675e5b",
            fontFamily: "Arial, sans-serif",
          }}
        >
          A little note from the future.
        </div>
      </div>
    ),
    size,
  );
}
