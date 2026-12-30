import "server-only";
import { blogPosts } from "@/lib/blog";
import { readRepoJsonSnapshot } from "@/lib/editor-repository";

export const BLOG_PATH = "content/blog.json";

export async function blogSnapshot() {
  const { value, hash } = await readRepoJsonSnapshot(BLOG_PATH);
  return { posts: blogPosts.parse(value), hash };
}
