import { type ResumeTemplate } from "@/lib/resume/template-config";

/**
 * Canva-style schematic preview. Pure CSS — never renders user resume data.
 * Communicates layout (photo position, accent color, header style) at a glance.
 */
export function TemplateThumbnail({ tpl }: { tpl: ResumeTemplate }) {
  const photoEl =
    tpl.supportsPhoto && tpl.photoShape === "circle" ? (
      <div className="h-10 w-10 shrink-0 rounded-full" style={{ background: tpl.accent }} />
    ) : tpl.supportsPhoto && tpl.photoShape === "square" ? (
      <div className="h-10 w-10 shrink-0 rounded" style={{ background: tpl.accent }} />
    ) : null;

  const bar = (w: string, opacity = 0.7) => (
    <div className="h-1.5 rounded-full" style={{ width: w, background: tpl.mutedText, opacity }} />
  );

  const sectionHeader = () => {
    if (tpl.style === "ats-banner") {
      return <div className="h-2 w-16 rounded-sm" style={{ background: tpl.accent }} />;
    }
    return (
      <div className="space-y-0.5">
        <div className="h-1.5 w-14 rounded" style={{ background: tpl.accent }} />
        <div className="h-px w-full" style={{ background: tpl.divider, opacity: 0.5 }} />
      </div>
    );
  };

  const headerBg =
    tpl.style === "executive"
      ? { background: "#ffffff", borderLeft: `3px solid ${tpl.accent}` }
      : {};

  return (
    <div
      aria-hidden
      className="aspect-[3/4] w-full overflow-hidden rounded-md border"
      style={{ background: tpl.background }}
    >
      <div className="flex h-full flex-col gap-2 p-3" style={{ fontFamily: "inherit" }}>
        {/* Header */}
        <div
          className={
            tpl.style === "executive" || tpl.style === "minimal"
              ? "flex items-center gap-2 rounded p-1.5"
              : "rounded p-1"
          }
          style={headerBg}
        >
          {photoEl}
          <div className={`flex-1 space-y-1 ${tpl.style === "ats-classic" ? "text-center" : ""}`}>
            <div
              className="h-2 rounded"
              style={{
                width: tpl.style === "ats-classic" ? "70%" : "85%",
                margin: tpl.style === "ats-classic" ? "0 auto" : undefined,
                background: tpl.accent,
              }}
            />
            <div
              className="h-1 rounded"
              style={{
                width: tpl.style === "ats-classic" ? "45%" : "60%",
                margin: tpl.style === "ats-classic" ? "0 auto" : undefined,
                background: tpl.mutedText,
                opacity: 0.6,
              }}
            />
          </div>
        </div>

        {/* Body sections */}
        {[0, 1, 2].map((i) => (
          <div key={i} className="space-y-1">
            {sectionHeader()}
            <div className="space-y-1 pl-1">
              {bar("95%")}
              {bar("88%", 0.55)}
              {i === 0 && bar("70%", 0.45)}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
