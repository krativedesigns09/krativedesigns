import { createClient } from "@supabase/supabase-js";
import { defaultSettings, type SiteSettings } from "./site-settings";

export interface PublicFaq {
  id: string;
  question: string;
  answer: string;
  category: string;
  page_context: string | null;
  display_order: number;
}

export interface PublicResource {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  meta_title: string;
  meta_description: string;
  published_at: string | null;
  updated_at: string;
  category_id: string | null;
  resource_categories: { id: string; name: string; slug: string } | null;
}

export interface PublicResourceIndexItem {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  published_at: string | null;
  category_id: string | null;
  resource_categories: { id: string; name: string; slug: string } | null;
}

export interface PublicCategory {
  id: string;
  name: string;
  slug: string;
}

function getPublicClient() {
  const url = process.env["SUPABASE_URL"];
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) throw new Error("Public content service is not configured.");

  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => {
        const headers = new Headers(init?.headers);
        if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`) {
          headers.delete("Authorization");
        }
        headers.set("apikey", key);
        return fetch(input, { ...init, headers });
      },
    },
  });
}

function normalizeCategory<T extends { resource_categories: unknown }>(row: T) {
  const category = Array.isArray(row.resource_categories)
    ? (row.resource_categories[0] ?? null)
    : row.resource_categories;
  return { ...row, resource_categories: category };
}

export async function getPublicFaqs() {
  const { data, error } = await getPublicClient()
    .from("faqs")
    .select("id, question, answer, category, page_context, display_order")
    .eq("is_active", true)
    .order("display_order", { ascending: true });
  if (error) throw error;
  return (data ?? []) as PublicFaq[];
}

export async function getPublicResources() {
  const client = getPublicClient();
  const [{ data: resources, error: resourcesError }, { data: categories, error: categoriesError }] =
    await Promise.all([
      client
        .from("resources")
        .select("id, title, slug, excerpt, published_at, category_id, resource_categories!left(id, name, slug)")
        .eq("status", "published")
        .order("published_at", { ascending: false }),
      client.from("resource_categories").select("id, name, slug").order("display_order", { ascending: true }),
    ]);
  if (resourcesError) throw resourcesError;
  if (categoriesError) throw categoriesError;
  return {
    resources: (resources ?? []).map((resource) =>
      normalizeCategory(resource),
    ) as PublicResourceIndexItem[],
    categories: (categories ?? []) as PublicCategory[],
  };
}

export async function getPublicResource(slug: string) {
  const { data, error } = await getPublicClient()
    .from("resources")
    .select(
      "id, title, slug, excerpt, content, meta_title, meta_description, published_at, updated_at, category_id, resource_categories!left(id, name, slug)",
    )
    .eq("slug", slug)
    .eq("status", "published")
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;

  const resource = normalizeCategory(data) as unknown as PublicResource;
  let related: PublicResourceIndexItem[] = [];
  if (resource.category_id) {
    const { data: relatedData, error: relatedError } = await getPublicClient()
      .from("resources")
      .select("id, title, slug, excerpt, published_at, category_id, resource_categories!left(id, name, slug)")
      .eq("status", "published")
      .eq("category_id", resource.category_id)
      .neq("slug", slug)
      .order("published_at", { ascending: false })
      .limit(3);
    if (relatedError) throw relatedError;
    related = (relatedData ?? []).map((resource) =>
      normalizeCategory(resource),
    ) as unknown as PublicResourceIndexItem[];
  }

  return { resource, related };
}

export async function getPublishedResourceSitemapEntries() {
  const pageSize = 1000;
  const entries: { slug: string; updated_at: string }[] = [];

  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await getPublicClient()
      .from("resources")
      .select("slug, updated_at")
      .eq("status", "published")
      .order("id", { ascending: true })
      .range(offset, offset + pageSize - 1);
    if (error) throw error;
    entries.push(...((data ?? []) as { slug: string; updated_at: string }[]));
    if (!data || data.length < pageSize) break;
  }

  return entries;
}

function deepMerge<T extends object>(base: T, override: Partial<T>): T {
  const result = { ...base } as T;
  for (const key in override) {
    const baseValue = (base as Record<string, unknown>)[key];
    const overrideValue = (override as Record<string, unknown>)[key];
    if (
      overrideValue !== undefined &&
      typeof baseValue === "object" && baseValue !== null && !Array.isArray(baseValue) &&
      typeof overrideValue === "object" && overrideValue !== null && !Array.isArray(overrideValue)
    ) {
      (result as Record<string, unknown>)[key] = deepMerge(
        baseValue as object,
        overrideValue as Partial<object>,
      );
    } else if (overrideValue !== undefined) {
      (result as Record<string, unknown>)[key] = overrideValue;
    }
  }
  return result;
}

export async function getPublicSiteSettings() {
  const { data, error } = await getPublicClient()
    .from("site_public_settings")
    .select("settings")
    .eq("id", 1)
    .maybeSingle();
  if (error) throw error;
  if (!data?.settings) return defaultSettings;

  return deepMerge(defaultSettings, data.settings as Partial<SiteSettings>);
}