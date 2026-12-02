import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { profile } from "@/data/profile";

export const alt = `${profile.name} — ${profile.title} · LAST SIGNAL, a playable portfolio`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const INK = "#06070a";
const SIGNAL = "#ff8a2a";
const HOLO = "#7cf4ff";
const BONE = "#e9e3d3";
const DUST = "#a39c8c";

export default async function Image() {
  const [display, body] = await Promise.all([
    readFile(join(process.cwd(), "public/fonts/chakra-petch-600.woff")),
    readFile(join(process.cwd(), "public/fonts/chakra-petch-400.woff")),
  ]);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          background: `radial-gradient(circle at 78% 42%, #3a1a0a 0%, ${INK} 55%)`,
          color: BONE,
          fontFamily: "Chakra",
          position: "relative",
          padding: "64px 72px",
        }}
      >
        {/* black hole + accretion ring */}
        <div
          style={{
            position: "absolute",
            right: 110,
            top: 120,
            width: 360,
            height: 360,
            borderRadius: 9999,
            border: `10px solid ${SIGNAL}`,
            boxShadow: `0 0 90px 20px rgba(255,138,42,0.45), inset 0 0 60px rgba(255,138,42,0.5)`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <div style={{ width: 290, height: 290, borderRadius: 9999, background: "#000", display: "flex" }} />
        </div>
        <div
          style={{
            position: "absolute",
            right: 30,
            top: 285,
            width: 520,
            height: 30,
            borderRadius: 9999,
            background: `linear-gradient(90deg, transparent, ${SIGNAL}, #fff1e0, ${SIGNAL}, transparent)`,
            opacity: 0.85,
            display: "flex",
          }}
        />

        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: 700 }}>
          <div style={{ display: "flex", fontSize: 22, letterSpacing: 8, color: DUST, fontFamily: "ChakraBody" }}>
            LAST SIGNAL · THE HENDAM SYSTEM
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", fontSize: 104, lineHeight: 1, letterSpacing: 2 }}>
              {profile.name.toUpperCase()}
            </div>
            <div style={{ display: "flex", fontSize: 44, color: SIGNAL, marginTop: 14 }}>{profile.title}</div>
            <div style={{ display: "flex", fontSize: 26, color: DUST, marginTop: 22, fontFamily: "ChakraBody" }}>
              React · Next.js · Angular · Micro-frontends
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "center", fontSize: 24, color: HOLO, fontFamily: "ChakraBody" }}>
            <div style={{ display: "flex", width: 14, height: 14, borderRadius: 9999, background: HOLO, marginRight: 14 }} />
            A playable portfolio · {profile.availability}
          </div>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Chakra", data: display, style: "normal", weight: 600 },
        { name: "ChakraBody", data: body, style: "normal", weight: 400 },
      ],
    },
  );
}
