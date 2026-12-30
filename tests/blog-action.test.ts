import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { expect, it, vi } from "vitest";
import { saveBlogPost } from "@/lib/admin/actions/blog";
import { uniqueBlogSlug } from "@/lib/slug";
import { blogSnapshot } from "@/lib/editor-blog";
import { AchievementSchema } from "@/lib/admin/schemas";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({ redirect: () => { throw new Error("redirect"); } }));

it("saves, publishes and deletes a post with stale edit and slug collision protection", async () => {
  const root = await mkdtemp(path.join(tmpdir(), "editor-blog-"));
  vi.stubEnv("PORTFOLIO_REPO_PATH", root);
  try {
    await mkdir(path.join(root, ".git"));
    await mkdir(path.join(root, "content"));
    await writeFile(path.join(root, "portfolio.repo.json"), JSON.stringify({
      schemaVersion: 1, role: "production", instanceName: "Test", templateName: "Test", templateContractVersion: 1,
    }));
    await writeFile(path.join(root, "content/blog.json"), "[]");
    const fd = new FormData();
    const save = () => saveBlogPost({ ok: true }, fd);
    for (const [key, value] of Object.entries({
      expectedHash: (await blogSnapshot()).hash, title: "First shift", date: "2026-12-03",
      topic: "Volunteering", location: "Malang", content: "<p>Test</p>", cover: "", summary: "", status: "draft",
    })) fd.set(key, value);
    await expect(save()).rejects.toThrow("redirect");
    const draft = await blogSnapshot();
    expect(draft.posts[0]).toMatchObject({ slug: "first-shift", status: "draft" });
    expect((await save()).message).toContain("changed");
    fd.set("expectedHash", draft.hash);
    fd.set("slug", "manual-override");
    await expect(save()).rejects.toThrow("redirect");
    const duplicate = await blogSnapshot();
    expect(duplicate.posts[0].slug).toBe("first-shift-2");
    fd.set("expectedHash", duplicate.hash);
    fd.set("original", "first-shift");
    fd.set("title", "Something else");
    fd.set("status", "published");
    await expect(save()).rejects.toThrow("redirect");
    const live = await blogSnapshot();
    expect(live.posts[0]).toMatchObject({ slug: "first-shift", status: "published", location: "Malang" });
    fd.set("expectedHash", live.hash);
    fd.set("intent", "delete");
    await expect(save()).rejects.toThrow("redirect");
    expect((await blogSnapshot()).posts).toEqual([duplicate.posts[0]]);
  } finally {
    vi.unstubAllEnvs();
    await rm(root, { recursive: true, force: true });
  }
});

it("accepts optional competition levels and discards legacy platform input", () => {
  const item = AchievementSchema.parse({ title: "Prize", level: "National", platform: "Old" });
  expect(item.level).toBe("National");
  expect(item).not.toHaveProperty("platform");
  expect(AchievementSchema.safeParse({ title: "Prize", level: "Unknown" }).success).toBe(false);
});

it("generates valid URLs for long titles and titles without Latin characters", () => {
  expect(uniqueBlogSlug("🌱", [{ slug: "post" }])).toBe("post-2");
  const title = "a".repeat(80);
  expect(uniqueBlogSlug(title, [{ slug: title }])).toBe("a".repeat(78) + "-2");
});
