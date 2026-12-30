export async function certificateWebp(file: File) {
  if (!file.size || file.size > 100 * 1024 * 1024) throw new Error("Choose a non-empty PDF up to 100 MB.");
  const pdf = await import("pdfjs-dist");
  pdf.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();
  const task = pdf.getDocument({ data: await file.arrayBuffer(), isEvalSupported: false });
  try {
    const documentPdf = await task.promise;
    const page = await documentPdf.getPage(1);
    const size = page.getViewport({ scale: 1 });
    const viewport = page.getViewport({ scale: 2400 / Math.max(size.width, size.height) });
    const canvas = document.createElement("canvas");
    canvas.width = Math.ceil(viewport.width);
    canvas.height = Math.ceil(viewport.height);
    await page.render({ canvas, viewport, background: "#fff" }).promise;
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", 0.9));
    if (blob?.type !== "image/webp") throw new Error("This browser cannot encode WebP. Try uploading an image.");
    return new File([blob], file.name.replace(/\.pdf$/i, "") + ".webp", { type: blob.type });
  } catch (error) {
    if (error instanceof Error && error.name === "PasswordException") throw new Error("Unlock the PDF before uploading it.");
    if (error instanceof Error && error.name === "InvalidPDFException") throw new Error("Invalid PDF. Export the certificate again or upload an image.");
    throw error;
  } finally {
    await task.destroy();
  }
}
