import type { ResumeTemplate } from "./template-config";

export const A4_WIDTH_DXA = 11906;
export const A4_HEIGHT_DXA = 16838;
export const EXPORT_MARGIN_DXA = 840;
export const EXPORT_CONTENT_DXA = A4_WIDTH_DXA - EXPORT_MARGIN_DXA * 2;

export function withoutHash(color: string): string {
  return color.replace(/^#/, "").toUpperCase();
}

export function exportFont(tpl: ResumeTemplate): "Arial" | "Times New Roman" {
  return tpl.style === "ats-classic" ? "Times New Roman" : "Arial";
}

export function halfPoints(cssPixels: number): number {
  return Math.round(cssPixels * 1.5);
}