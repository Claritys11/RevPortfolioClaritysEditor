import Link from "next/link";
import { notFound } from "next/navigation";
import { BlogForm } from "@/components/admin/blog-form";
import { Button } from "@/components/ui/button";
import { blogSnapshot } from "@/lib/editor-blog";

export default async function BlogAdmin({ searchParams }: { searchParams: Promise<{ edit?: string; create?: string }> }) {
  const { posts, hash } = await blogSnapshot();
  const { edit, create } = await searchParams;
  const post = edit ? posts.find((item) => item.slug === edit) ?? notFound() : undefined;
  const editing = post || create;
  return (
    <div className="grid gap-8">
      <div className="flex items-center justify-between gap-3">
        <h1 className="font-display text-4xl font-bold tracking-tight">{post ? "Edit post" : create ? "New post" : "Blog"}</h1>
        <Button asChild variant={editing ? "outline" : "default"}>
          <Link href={editing ? "/admin/blog" : "/admin/blog?create=1"}>{editing ? "All posts" : "New post"}</Link>
        </Button>
      </div>
      {editing ? (
        <BlogForm key={edit ?? "new"} hash={hash} post={post} today={new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Jakarta" }).format(new Date())} />
      ) : (
        <div className="divide-y">
          {!posts.length && <p>No posts yet.</p>}
          {posts.map((item) => (
            <Link key={item.slug} href={"/admin/blog?edit=" + item.slug} className="flex items-center justify-between gap-4 py-5 hover:text-primary">
              <div className="min-w-0 [overflow-wrap:anywhere]">
                <h2 className="text-xl font-semibold">{item.title}</h2>
                <p className="text-sm text-muted-foreground">{item.date} {item.topic}</p>
              </div>
              <span className="meta">{item.status}</span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
