import { ImageResponse } from "next/og";

/** Icône du site : la boule de loto « 90 ». `padding` laisse la marge des icônes rognées par Android. */
export function brandIcon(size: number, padding = 0) {
  const ball = Math.round(size * (1 - 2 * padding));
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: padding ? "#15110f" : "transparent" }}>
        <div
          style={{
            width: ball,
            height: ball,
            borderRadius: ball,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: "#e04a1f",
            border: `${Math.max(2, Math.round(ball * 0.07))}px solid #fbf0da`,
            color: "#15110f",
            fontSize: Math.round(ball * 0.46),
            fontWeight: 700,
          }}
        >
          90
        </div>
      </div>
    ),
    { width: size, height: size },
  );
}
