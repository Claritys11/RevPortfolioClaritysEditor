import { requireAdminApi } from "@/lib/admin/guard";
import { RepositoryError, writeAsset } from "@/lib/editor-repository";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const denied = requireAdminApi(request);
  if (denied) return denied;
  const file = (await request.formData().catch(() => null))?.get("file");
  if (!(file instanceof File)) return Response.json({ error: "file is required" }, { status: 400 });
  try {
    if (file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf")) {
      return Response.json({ error: "Convert page 1 to WebP using the certificate field first." }, { status: 415 });
    }
    const image = await writeAsset(file, { imagesOnly: true });
    return Response.json({ imageUrl: image.url, documentUrl: null }, { status: 201 });
  } catch (error) {
    if (error instanceof RepositoryError) {
      const status = error.code === "INVALID_ASSET_SIZE" ? 413 : 415;
      return Response.json({ error: error.message }, { status });
    }
    return Response.json({ error: "Could not save the certificate image. Check repository access." }, { status: 500 });
  }
}
