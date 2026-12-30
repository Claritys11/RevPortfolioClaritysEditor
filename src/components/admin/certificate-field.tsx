"use client";

import { FileText } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { editorAssetPreviewUrl, isPdfAssetUrl } from "@/lib/asset-preview";
import { certificateWebp } from "@/lib/certificate-webp";

export function CertificateField({ defaultImage, defaultDocument, onBusy }: { onBusy: (busy: boolean) => void; defaultImage?: string | null; defaultDocument?: string | null }) {
  const [image, setImage] = useState(defaultImage ?? "");
  const [doc, setDoc] = useState(isPdfAssetUrl(defaultDocument) ? defaultDocument ?? "" : "");
  const [busy, setBusy] = useState(false);
  const embedded = image.startsWith("data:");

  async function upload(file: File) {
    setBusy(true);
    onBusy(true);
    try {
      const fd = new FormData();
      const pdf = file.type === "application/pdf" || /\.pdf$/i.test(file.name);
      fd.append("file", pdf ? await certificateWebp(file) : file);
      const res = await fetch("/api/admin/upload/certificate", { method: "POST", body: fd });
      if (res.status === 413) throw new Error("Upload too large. Choose a smaller image (up to 30 MB).");
      const json = await res.json().catch(() => { throw new Error("Upload failed (HTTP " + res.status + "). Try again."); });
      if (!res.ok) throw new Error(json.error ?? "Upload failed");
      setImage(json.imageUrl);
      setDoc(json.documentUrl ?? "");
      toast.success(pdf ? "Page 1 uploaded as WebP" : "Image uploaded");
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setBusy(false);
      onBusy(false);
    }
  }

  return (
    <div className="grid gap-3">
      {image && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={editorAssetPreviewUrl(image)} alt="" className="max-h-48 w-fit rounded border border-border object-contain" />
      )}
      <div className="flex gap-2">
        <Input
          id="imageUrl"
          name={embedded ? undefined : "imageUrl"}
          value={embedded ? "" : image}
          placeholder={embedded ? "(embedded image — upload to replace)" : "Public website asset URL or https://…"}
          readOnly={busy}
          onChange={(e) => { setImage(e.target.value); setDoc(""); }}
        />
        {embedded && <input type="hidden" name="imageUrl" value={image} />}
        <Button type="button" variant="secondary" disabled={busy} asChild>
          <label className="cursor-pointer whitespace-nowrap">
            {busy ? "Uploading…" : "Upload image / PDF"}
            <input
              type="file"
              disabled={busy}
              accept="image/*,application/pdf,.pdf"
              className="sr-only"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void upload(f);
                e.target.value = "";
              }}
            />
          </label>
        </Button>
      </div>
      {doc && isPdfAssetUrl(doc) && (
        <div className="flex items-center gap-3 text-sm">
          <FileText className="h-4 w-4 text-primary" />
          <a href={editorAssetPreviewUrl(doc)} target="_blank" rel="noreferrer" className="truncate underline underline-offset-4">
            Original PDF
          </a>
          <Button type="button" variant="ghost" size="sm" onClick={() => setDoc("")}>
            remove PDF
          </Button>
        </div>
      )}
      <input type="hidden" name="documentUrl" value={doc} />
    </div>
  );
}
