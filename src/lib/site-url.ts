export const PUBLIC_SITE_URL = "https://krativeresume.lovable.app";

export function absoluteSiteUrl(path = "/") {
  return `${PUBLIC_SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}