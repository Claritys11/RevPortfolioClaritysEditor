import JSZip from "jszip";
import { NextRequest } from "next/server";
import { readFile } from "node:fs/promises";
import { beforeEach, expect, it, vi } from "vitest";
import { POST } from "@/app/api/admin/writeups/import-pdf/route";

const store = vi.hoisted(() => vi.fn(async (_name: string, buffer: Buffer) => ({ url: "/assets/uploads/" + buffer.toString() })));
vi.mock("@/lib/editor-repository", () => ({ writeAssetBuffer: store }));
beforeEach(() => { store.mockClear(); });

async function send(content: Uint8Array, name = "export.zip") {
  const host = "127.0.0.1:" + (process.env.PORT || 4317);
  const body = new FormData();
  body.set("file", new File([new Uint8Array(content)], name));
  return POST(new NextRequest("http://" + host + "/api/admin/writeups/import-pdf", {
    method: "POST", headers: { host, origin: "http://" + host }, body,
  }));
}

it("resolves duplicate filenames relative to a nested page, stores only referenced images once", async () => {
  const zip = new JSZip();
  zip.file("Folder/Post.md", "# Shift\n\nKategori: Misc\n\n![A](Foto%20Pagi/image.png)\n![B](Sore/image.png)\n![A](Foto%20Pagi/image.png)");
  zip.file("Folder/Foto Pagi/image.png", "morning");
  zip.file("Folder/Sore/image.png", "evening");
  zip.file("Folder/Unused/image.png", "ignored");
  const outer = new JSZip();
  outer.file("page.zip", await zip.generateAsync({ type: "uint8array" }));
  const res = await send(await outer.generateAsync({ type: "uint8array" }));
  const doc = await res.json();
  expect(res.status).toBe(200);
  expect(doc).toMatchObject({ title: "Shift", category: "Misc", assetCount: 2 });
  expect(doc.content.match(/uploads\/\w+/g)).toEqual(["uploads/morning", "uploads/evening", "uploads/morning"]);
  expect(store).toHaveBeenCalledTimes(2);
});

it("resolves HTML references and preserves external images", async () => {
  const zip = new JSZip();
  zip.file("Page/index.html", '<title>Photos</title><body><img src="img/a.png"><img src="https://example.org/b.jpg"></body>');
  zip.file("Page/img/a.png", "photo");
  const doc = await (await send(await zip.generateAsync({ type: "uint8array" }))).json();
  expect(doc).toMatchObject({ title: "Photos", assetCount: 1 });
  expect(doc.content).toContain("/assets/uploads/photo");
  expect(doc.content).toContain("https://example.org/b.jpg");
});

it("reports missing local images before writing a partial import", async () => {
  const zip = new JSZip();
  zip.file("Post.md", "# Test\n\n![A](a.png)\n![B](absent.png)");
  zip.file("a.png", "present");
  const res = await send(await zip.generateAsync({ type: "uint8array" }));
  expect(res.status).toBe(422);
  expect(store).not.toHaveBeenCalled();
});

it("imports a two-page PDF through the multipart route", async () => {
  const res = await send(await readFile("tests/fixtures/legacy-export.pdf"), "article.pdf");
  expect(await res.json()).toMatchObject({ title: "Evaporated", category: "Forensics", pageCount: 2 });
}, 30000);
