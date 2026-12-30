export function slugify(s: string): string {
  return s
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/g, "");
}

export function defaultWriteupSlug(category: string | null, title: string): string {
  return slugify(`${category ?? ""} ${title}`);
}

export function uniqueBlogSlug(title: string, posts: { slug: string }[]) {
  const base = slugify(title) || "post";
  const taken = new Set(posts.map((post) => post.slug));
  let slug = base;
  for (let n = 2; taken.has(slug); n++) {
    const suffix = "-" + n;
    slug = base.slice(0, 80 - suffix.length).replace(/-+$/, "") + suffix;
  }
  return slug;
}
