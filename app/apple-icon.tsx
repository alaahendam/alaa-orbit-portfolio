import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

/** iOS home-screen icon: the same Signal Gate motif as app/icon.svg. */
export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "radial-gradient(circle at 50% 50%, rgba(255,138,42,0.45) 0%, #06070a 62%)",
          position: "relative",
        }}
      >
        <div
          style={{
            width: 96,
            height: 96,
            borderRadius: 9999,
            border: "14px solid #ff8a2a",
            background: "#000",
            display: "flex",
          }}
        />
        <div
          style={{
            position: "absolute",
            left: 14,
            top: 84,
            width: 152,
            height: 12,
            borderRadius: 9999,
            background: "linear-gradient(90deg, rgba(255,138,42,0), #ff8a2a, #fff1e0, #ff8a2a, rgba(255,138,42,0))",
            display: "flex",
          }}
        />
      </div>
    ),
    size,
  );
}
