import { ImageResponse } from "next/og"

export const runtime = "edge"
export const alt = "Maryam Talebi Nia — Generative Designer and AI Visual Artist"
export const size = {
  width: 1200,
  height: 630,
}
export const contentType = "image/png"

export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          position: "relative",
          overflow: "hidden",
          background: "linear-gradient(135deg, #f7eedc 0%, #ead8b8 52%, #171411 52%, #171411 100%)",
          color: "#171411",
          fontFamily: "Georgia, serif",
        }}
      >
        <div
          style={{
            position: "absolute",
            inset: 34,
            border: "1px solid rgba(23,20,17,.28)",
          }}
        />
        <div
          style={{
            position: "absolute",
            width: 500,
            height: 500,
            borderRadius: "50%",
            right: 80,
            top: 65,
            background: "radial-gradient(circle at 38% 35%, #f4b05e 0 18%, #c85f28 43%, #632718 78%)",
            boxShadow: "0 36px 90px rgba(0,0,0,.35)",
          }}
        />
        <div
          style={{
            position: "absolute",
            right: 120,
            bottom: 0,
            width: 270,
            height: 470,
            background: "linear-gradient(145deg, #100d0b, #3a2417)",
            clipPath: "polygon(37% 0, 66% 4%, 79% 22%, 73% 42%, 88% 62%, 76% 100%, 19% 100%, 25% 64%, 8% 48%, 24% 30%)",
          }}
        />
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            width: 690,
            paddingLeft: 86,
            paddingTop: 30,
            gap: 24,
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 16,
              color: "#bd5525",
              fontFamily: "Arial, sans-serif",
              fontSize: 26,
              fontWeight: 700,
              letterSpacing: 5,
              textTransform: "uppercase",
            }}
          >
            Maariteal
          </div>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              fontSize: 82,
              lineHeight: 0.9,
              letterSpacing: -3,
              fontWeight: 700,
            }}
          >
            <span>Maryam</span>
            <span>Talebi Nia</span>
          </div>
          <div
            style={{
              display: "flex",
              maxWidth: 590,
              fontFamily: "Arial, sans-serif",
              fontSize: 29,
              lineHeight: 1.35,
              color: "#4f463c",
            }}
          >
            Generative designer and AI visual artist creating cinematic image systems, brand worlds, and computational visual strategy.
          </div>
          <div
            style={{
              display: "flex",
              gap: 14,
              fontFamily: "Arial, sans-serif",
              fontSize: 20,
              color: "#f7eedc",
            }}
          >
            {['AI Visual Art', 'Creative Direction', 'Generative Design'].map((item) => (
              <span
                key={item}
                style={{
                  background: "#171411",
                  borderRadius: 999,
                  padding: "10px 16px",
                }}
              >
                {item}
              </span>
            ))}
          </div>
        </div>
      </div>
    ),
    size,
  )
}
