"use client";

import { useState } from "react";
import { Field } from "@/components/admin/field";
import { ImageField } from "@/components/admin/image-field";
import { RichEditor } from "@/components/admin/rich-editor";
import { useFormAction } from "@/components/admin/use-form-action";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { saveBlogPost } from "@/lib/admin/actions/blog";
import type { BlogPost } from "@/lib/blog";

export function BlogForm({ post, hash, today }: { post?: BlogPost; hash: string; today: string }) {
  const [state, submit, pending] = useFormAction(saveBlogPost);
  const [coverBusy, setCoverBusy] = useState(false);
  const [bodyBusy, setBodyBusy] = useState(false);
  const busy = pending || coverBusy || bodyBusy;
  const errors = state.fields ?? {};
  return (
    <form className="grid max-w-3xl gap-6" onSubmit={(event) => {
      if (busy) return event.preventDefault();
      const deleting = (event.nativeEvent as SubmitEvent).submitter?.id === "delete-post";
      if (deleting && !window.confirm("Delete this post from the repository?")) return event.preventDefault();
      event.currentTarget.querySelector("input[name=intent]")?.setAttribute("value", deleting ? "delete" : "save");
      submit(event);
    }}>
      <input type="hidden" name="intent" defaultValue="save" />
      <input type="hidden" name="original" value={post?.slug ?? ""} />
      <input type="hidden" name="expectedHash" value={hash} />
      <Field name="title" label="Title" error={errors.title}>
        <Input name="title" required defaultValue={post?.title} maxLength={200} />
      </Field>
      <div className="grid gap-6 md:grid-cols-2">
        <Field name="topic" label="Topic" error={errors.topic}>
          <Input name="topic" defaultValue={post?.topic} placeholder="Volunteering" maxLength={60} />
        </Field>
        <Field name="date" label="Post date" error={errors.date}>
          <Input name="date" type="date" required defaultValue={post?.date ?? today} />
        </Field>
      </div>
      <Field name="location" label="Location (optional)" error={errors.location} hint="Shown on the blog card and post.">
        <Input name="location" defaultValue={post?.location} placeholder="Malang, East Java" maxLength={100} />
      </Field>
      <Field name="summary" label="Card summary" error={errors.summary}>
        <Textarea name="summary" defaultValue={post?.summary} maxLength={500} />
      </Field>
      <Field name="cover" label="Cover image (optional)" error={errors.cover}>
        <ImageField name="cover" defaultValue={post?.cover} onUploadingChange={setCoverBusy} />
      </Field>
      <Field name="content" label="Post" error={errors.content}>
        <RichEditor name="content" defaultValue={post?.content} onUploadingChange={setBodyBusy} />
      </Field>
      <Field name="status" label="Visibility" error={errors.status} hint="Drafts stay off the website. Pushing includes drafts and uploads in Git history.">
        <select name="status" defaultValue={post?.status ?? "draft"} className="h-10 rounded-md border bg-background px-3">
          <option value="draft">Draft</option>
          <option value="published">Published on next deployment</option>
        </select>
      </Field>
      {state.message && <p role="alert" className="text-destructive">{state.message}</p>}
      <div className="flex justify-between">
        <Button type="submit" disabled={busy}>{pending ? "Saving…" : "Save post"}</Button>
        {post && <Button type="submit" id="delete-post" variant="destructive" disabled={busy} formNoValidate>Delete post</Button>}
      </div>
    </form>
  );
}
