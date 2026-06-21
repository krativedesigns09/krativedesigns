import { type ResumeTemplate, type TemplateId } from "@/lib/resume/template-config";
import tpl1 from "@/assets/templates/tpl-1.jpg";
import tpl2 from "@/assets/templates/tpl-2.jpg";
import tpl3 from "@/assets/templates/tpl-3.jpg";
import tpl4 from "@/assets/templates/tpl-4.jpg";

/**
 * Authentic template preview — uses the actual rendered PDF page as the
 * thumbnail. No generated/schematic art. Maintains A4 aspect ratio and never
 * overflows its container.
 */
const THUMBS: Record<TemplateId, string> = {
  "executive-blue": tpl1,
  "minimal-modern": tpl2,
  "ats-pro": tpl3,
  "ats-classic": tpl4,
};

export function TemplateThumbnail({ tpl }: { tpl: ResumeTemplate }) {
  const src = THUMBS[tpl.id];
  return (
    <div
      className="w-full overflow-hidden rounded-md border bg-white"
      style={{ aspectRatio: "210/297" }}
    >
      <img
        src={src}
        alt={`${tpl.name} template preview`}
        loading="lazy"
        decoding="async"
        className="h-full w-full object-cover object-top"
        draggable={false}
      />
    </div>
  );
}
