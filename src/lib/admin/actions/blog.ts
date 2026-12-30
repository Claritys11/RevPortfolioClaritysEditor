"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { formToObject, type ActionState } from "@/lib/admin/form";
import { blogPost } from "@/lib/blog";
import { BLOG_PATH, blogSnapshot } from "@/lib/editor-blog";
import { writeRepoJson } from "@/lib/editor-repository";
import { uniqueBlogSlug } from "@/lib/slug";

export async function saveBlogPost(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { original, expectedHash, ...fields } = formToObject(fd);
  try {
    const { posts, hash } = await blogSnapshot();
    if (expectedHash !== hash || (original && !posts.some((post) => post.slug === original))) {
      return { ok: false, message: "The blog changed. Copy your edits and reload before saving." };
    }
    const rest = posts.filter((post) => post.slug !== original);
    if (original && fields.intent === "delete") {
      await writeRepoJson(BLOG_PATH, rest, hash);
    } else {
      const parsed = blogPost.safeParse({
        ...fields, slug: original || uniqueBlogSlug(fields.title ?? "", rest), updated: new Date().toISOString(),
      });
      if (!parsed.success) return { ok: false, message: "Check the highlighted fields.", fields: z.flattenError(parsed.error).fieldErrors };
      await writeRepoJson(BLOG_PATH, [parsed.data, ...rest], hash);
    }
  } catch (error) {
    return { ok: false, message: (error as Error).message };
  }
  revalidatePath("/admin/blog");
  redirect("/admin/blog");
}
