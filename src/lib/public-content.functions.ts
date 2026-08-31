import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import {
  getPublicFaqs as readPublicFaqs,
  getPublicResource as readPublicResource,
  getPublicResources as readPublicResources,
  getPublicSiteSettings as readPublicSiteSettings,
} from "./public-content.server";

export const getPublicFaqs = createServerFn({ method: "GET" }).handler(() => readPublicFaqs());

export const getPublicResources = createServerFn({ method: "GET" }).handler(() => readPublicResources());

export const getPublicResource = createServerFn({ method: "GET" })
  .inputValidator((data) => z.object({ slug: z.string().min(1) }).parse(data))
  .handler(({ data }) => readPublicResource(data.slug));

export const getPublicSiteSettings = createServerFn({ method: "GET" }).handler(() => readPublicSiteSettings());