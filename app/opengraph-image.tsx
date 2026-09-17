import { ImageResponse } from "next/og"
import { readFile } from "node:fs/promises"
import { join } from "node:path"

export const alt = "Maariteal | Art Director, AI Designer & Brand Designer"
export const size = { width: 1200, height: 630 }
export const contentType = "image/png"

// Bundled portfolio artwork keeps this card independent of the database and network.
export default async function Image() {
  const artwork = await readFile(join(process.cwd(), "public/social/sunset-hues.jpg"))
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", padding: 52, background: "#eeeee9", color: "#11110f", fontFamily: "sans-serif", gap: 40 }}>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", flex: 1 }}>
          <div style={{ display: "flex", fontSize: 21 }}>Independent practitioner</div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", fontSize: 96, fontWeight: 400, letterSpacing: -5, lineHeight: 1 }}>MAARITEAL</div>
            <div style={{ display: "flex", flexDirection: "column", marginTop: 32, fontSize: 35, letterSpacing: -1, lineHeight: 1.25 }}>
              <span>Art Director, AI Designer</span>
              <span>&amp; Brand Designer</span>
            </div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 18, fontSize: 22 }}>
            <div style={{ display: "flex", flexDirection: "column", lineHeight: 1.3 }}>
              <span>Distinctive identities.</span>
              <span>Compelling imagery.</span>
            </div>
            <span style={{ fontSize: 18 }}>maariteal.com</span>
          </div>
        </div>
        <img src={`data:image/jpeg;base64,${artwork.toString("base64")}`} alt="Sunset Hues Portrait, AI imagery by Maariteal" width={351} height={526} style={{ objectFit: "contain" }} />
      </div>
    ),
    size,
  )
}
