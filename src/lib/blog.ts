import { z } from "zod";

// Keep this file in sync with the matching portfolio/editor repository.
export const blogPost = z.object({
  slug: z.string().max(80).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers and single dashes."),
  title: z.string().trim().min(1).max(200),
  date: z.iso.date(),
  location: z.string().trim().max(100).optional(),
  topic: z.string().trim().max(60),
  summary: z.string().trim().max(500),
  cover: z.string().trim().max(2048).regex(/^(?:$|\/(?!\/)|https?:\/\/)/, "Use an image path or web URL."),
  content: z.string().max(5_000_000),
  status: z.enum(["draft", "published"]),
  updated: z.iso.datetime(),
}).refine((post) => post.status === "draft" || !!post.content.replace(/<[^>]*>|&nbsp;/g, "").trim() || /<img\s/i.test(post.content), {
  path: ["content"], message: "Write something or add a photo before publishing.",
});

export const blogPosts = z.array(blogPost).refine(
  (items) => new Set(items.map((item) => item.slug)).size === items.length,
  "Blog slugs must be unique.",
);
export type BlogPost = z.infer<typeof blogPost>;

export function publishedPosts(items: BlogPost[]) {
  return items.filter((item) => item.status === "published")
    .sort((a, b) => b.date.localeCompare(a.date) || b.updated.localeCompare(a.updated));
}
