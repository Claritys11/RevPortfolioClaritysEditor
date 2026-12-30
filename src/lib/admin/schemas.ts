import { z } from "zod";
import { COMPETITION_LEVELS, PROOF_SCORE_MAX } from "@/lib/achievements";
import { normalizeMediaUrl } from "@/lib/json";

const blankToNull = (v: unknown) => (v === undefined || (typeof v === "string" && v.trim() === "") ? null : v);

export const optText = (max: number) => z.preprocess(blankToNull, z.string().trim().max(max).nullable());

export const mediaUrl = z.preprocess(
  (v) => (typeof v === "string" ? normalizeMediaUrl(v) : blankToNull(v)),
  z
    .string()
    .trim()
    .max(8_000_000)
    .refine((v) => /^(\/(?!\/)|https?:\/\/|data:image\/)/i.test(v), "Must be a /path, http(s) URL or data:image")
    .nullable(),
);

export const linkUrl = z.preprocess(
  blankToNull,
  z
    .string()
    .trim()
    .max(2000)
    .refine((v) => /^(\/(?!\/)|https?:\/\/)/i.test(v), "Must be a /path or http(s) URL")
    .nullable(),
);

export const tagsField = z.preprocess(
  (v) =>
    typeof v === "string"
      ? v
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean)
      : (v ?? []),
  z.array(z.string().max(40)).max(30),
);

export const dateField = z.preprocess(
  blankToNull,
  z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD")
    .transform((s, ctx) => {
      const d = new Date(`${s}T00:00:00.000Z`);
      if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== s) {
        ctx.addIssue({ code: "custom", message: "Invalid date" });
        return z.NEVER;
      }
      return d;
    })
    .nullable(),
);

// File-backed content uses stable slugs as IDs, not database UUIDs.
const id = z.preprocess(blankToNull, z.string().trim().min(1).max(160).nullable()).transform((v) => v ?? undefined);

export const ProjectSchema = z.object({
  id,
  title: z.string().trim().min(1, "Title is required").max(200),
  description: optText(5000),
  imageUrl: mediaUrl,
  projectUrl: linkUrl,
  category: optText(80),
  tags: tagsField,
});

export const AchievementSchema = z.object({
  id,
  title: z.string().trim().min(1, "Title is required").max(300),
  issuer: optText(300),
  level: z.preprocess(blankToNull, z.enum(COMPETITION_LEVELS).nullable()),
  description: optText(5000),
  imageUrl: mediaUrl,
  date: dateField,
  proofScore: z.preprocess(blankToNull, z.coerce.number().int().min(0).max(PROOF_SCORE_MAX).nullable()),
  documentUrl: linkUrl,
});

const attachment = z.object({
  url: z.string().regex(/^(\/(?!\/)|https?:\/\/)/),
  name: z.string().max(300),
  contentType: z.string().max(200),
});

export const WriteupSchema = z.object({
  id,
  title: z.string().trim().min(1, "Title is required").max(300),
  slug: z.preprocess(
    blankToNull,
    z
      .string()
      .trim()
      .max(80)
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "lowercase-with-dashes only")
      .nullable(),
  ),
  competition: optText(200),
  category: optText(60),
  difficulty: optText(40),
  date: dateField,
  summary: optText(1000),
  status: z.preprocess((v) => v ?? "draft", z.enum(["draft", "published"])),
  content: z.preprocess((v) => v ?? "", z.string().max(5_000_000)),
  flag: optText(300),
  tags: tagsField,
  attachments: z.preprocess((v) => {
    if (v === undefined || (typeof v === "string" && v.trim() === "")) return [];
    if (typeof v !== "string") return v;
    try {
      return JSON.parse(v);
    } catch {
      return "__invalid__";
    }
  }, z.array(attachment).max(50)),
});

const jsonField = <T extends z.ZodType>(inner: T, empty: unknown) =>
  z.preprocess((v) => {
    if (v === undefined || (typeof v === "string" && v.trim() === "")) return empty;
    if (typeof v !== "string") return v;
    try {
      return JSON.parse(v);
    } catch {
      return "__invalid__";
    }
  }, inner);

export const ProfileSchema = z.object({
  displayName: optText(120),
  alias: optText(60),
  navbarBrandMode: z.preprocess((v) => v ?? "default", z.enum(["default", "custom"])),
  navbarBrandName: optText(60),
  email: z.preprocess(blankToNull, z.email().nullable()),
  websiteUrl: linkUrl,
  githubUrl: linkUrl,
  githubActivityUsername: z.preprocess(
    blankToNull,
    z.string().trim().max(39).regex(/^[A-Za-z0-9]+(?:-[A-Za-z0-9]+)*$/, "Enter a valid GitHub username (up to 39 characters).").nullable(),
  ),
  heroNameLines: z.preprocess(
    (value) => {
      if (typeof value === "string") {
        const lines = value.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
        return lines.length ? lines : null;
      }
      return blankToNull(value);
    },
    z.array(z.string().trim().min(1).max(80)).min(1).max(6).nullable(),
  ),
  instagramUrl: linkUrl,
  profileImageUrl: mediaUrl,
  aboutText: optText(5000),
  philosophyText: optText(500),
  technicalArsenal: jsonField(z.array(z.object({ name: z.string().trim().min(1).max(80), level: z.coerce.number().int().min(0).max(100) })).max(40), []),
  professionalJourney: jsonField(
    z.array(z.object({ role: z.string().max(120), company: z.string().max(120), period: z.string().max(60), desc: z.string().max(1000) })).max(40),
    [],
  ),
  educationHistory: jsonField(z.array(z.object({ level: z.string().max(80), school: z.string().max(160), period: z.string().max(60) })).max(20), []),
  // Loose: legacy rows carry extra keys (siteName, canonicalUrl, heroAnimatedTitles, …) that must survive a save.
  seo: jsonField(
    z.looseObject({
      siteName: z.string().max(160).optional(),
      defaultTitle: z.string().max(160).optional(),
      titleTemplate: z.string().max(160).optional(),
      jobTitle: z.string().max(120).optional(),
      locale: z.string().max(20).optional(),
      description: z.string().max(1000).optional(),
      keywords: z.array(z.string().max(60)).max(60).default([]),
      sameAs: z.array(z.url()).max(20).default([]),
    }),
    {},
  ),
}).superRefine((profile, ctx) => {
  if (profile.heroNameLines) {
    if (!profile.displayName) {
      ctx.addIssue({ code: "custom", path: ["heroNameLines"], message: "Set a display name before configuring its line groups." });
      return;
    }
    const normalized = (value: string) => value.trim().split(/\s+/).filter(Boolean).join(" ").toLocaleLowerCase("en");
    if (normalized(profile.heroNameLines.join(" ")) !== normalized(profile.displayName)) {
      ctx.addIssue({ code: "custom", path: ["heroNameLines"], message: "Hero name lines must contain the full display name in its original word order." });
    }
  }
});

export const OrderSchema = z.object({
  ids: jsonField(
    z
      .array(z.uuid())
      .min(1)
      .max(1000)
      .refine((ids) => new Set(ids).size === ids.length, "Duplicate ids"),
    [],
  ),
});

/** New achievements go above everything once a manual order exists; otherwise they stay date-ordered. */
export function sortOrderForNew(currentMin: number | null): number | null {
  return currentMin === null ? null : currentMin - 1;
}
