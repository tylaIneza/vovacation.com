export interface OgTemplateProps {
  eyebrow: string;
  title: string;
  subtitle?: string;
  meta?: string;
  imageUrl?: string;
}

/**
 * Shared visual for every generated opengraph-image.tsx route — brand-blue
 * gradient card, optional entity photo behind it. Kept as one function
 * (rather than duplicated JSX per route) so hotel/destination/deal/
 * experience OG images stay visually consistent.
 */
export function ogTemplate({ eyebrow, title, subtitle, meta, imageUrl }: OgTemplateProps) {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "flex-end",
        position: "relative",
        backgroundColor: "#0b1220",
        // satori chokes on a style value explicitly set to `undefined`
        // (reproduced: "Cannot read properties of undefined (reading
        // 'trim')") — the key must be entirely absent, not just falsy.
        ...(imageUrl ? {} : { backgroundImage: "linear-gradient(135deg, #0b1220 0%, #0d3a52 100%)" }),
      }}
    >
      {imageUrl ? (
        // satori (next/og's renderer) needs a plain <img> — next/image's
        // optimization pipeline doesn't run inside ImageResponse at all.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={imageUrl}
          alt=""
          width={1200}
          height={630}
          style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }}
        />
      ) : null}
      <div
        style={{
          position: "absolute",
          inset: 0,
          display: "flex",
          background: "linear-gradient(180deg, rgba(11,18,32,0) 30%, rgba(11,18,32,0.92) 75%, #0b1220 100%)",
        }}
      />
      <div style={{ position: "relative", display: "flex", flexDirection: "column", padding: "64px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{ width: 10, height: 10, borderRadius: 999, backgroundColor: "#fad201", display: "flex" }} />
          <span
            style={{
              fontFamily: "Jakarta",
              fontSize: 22,
              fontWeight: 700,
              color: "#fad201",
              letterSpacing: 3,
              textTransform: "uppercase",
            }}
          >
            {eyebrow}
          </span>
        </div>
        <div style={{ display: "flex", fontFamily: "Jakarta", fontSize: 56, fontWeight: 700, color: "#ffffff", marginTop: 20, lineHeight: 1.15 }}>
          {title}
        </div>
        {subtitle ? (
          <div style={{ display: "flex", fontFamily: "Inter", fontSize: 28, color: "#cbd5e1", marginTop: 14 }}>{subtitle}</div>
        ) : null}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 40 }}>
          <span style={{ display: "flex", fontFamily: "Inter", fontSize: 24, fontWeight: 500, color: "#ffffff" }}>
            {meta ?? ""}
          </span>
          <span style={{ display: "flex", fontFamily: "Jakarta", fontSize: 24, fontWeight: 700, color: "#38b3ea" }}>
            VOVACATION
          </span>
        </div>
      </div>
    </div>
  );
}
