import { afterEach, describe, expect, it, vi } from "vitest";
import { requireAdminApi, requireAdminReadApi } from "@/lib/admin/guard";

afterEach(() => vi.unstubAllEnvs());

describe("local editor API origin guard", () => {
  it("allows same-origin HTTP requests on the loopback editor host", () => {
    const request = new Request("http://127.0.0.1:4317/api/admin/upload", {
      method: "POST",
      headers: { host: "127.0.0.1:4317", origin: "http://127.0.0.1:4317" },
    });

    expect(requireAdminApi(request)).toBeNull();
  });

  it("rejects a mutation without an Origin header", () => {
    const request = new Request("http://127.0.0.1:4317/api/admin/upload", { method: "POST" });
    expect(requireAdminApi(request)?.status).toBe(403);
  });

  it("rejects a cross-origin request even when the Host is local", () => {
    const request = new Request("http://127.0.0.1:4317/api/admin/upload", {
      method: "POST",
      headers: { host: "127.0.0.1:4317", origin: "https://attacker.example" },
    });

    expect(requireAdminApi(request)?.status).toBe(403);
  });

  it("rejects non-loopback hosts", () => {
    const request = new Request("http://192.168.1.10:4317/api/admin/upload", {
      method: "POST",
      headers: { host: "192.168.1.10:4317", origin: "http://192.168.1.10:4317" },
    });

    expect(requireAdminApi(request)?.status).toBe(403);
  });

  it("allows local browser preview requests without an Origin header", () => {
    const request = new Request("http://127.0.0.1:4317/api/admin/upload/example.png", {
      headers: { host: "127.0.0.1:4317", "sec-fetch-site": "same-origin" },
    });
    expect(requireAdminReadApi(request)).toBeNull();
  });

  it("rejects cross-site asset preview requests", () => {
    const request = new Request("http://127.0.0.1:4317/api/admin/upload/example.png", {
      headers: { host: "127.0.0.1:4317", "sec-fetch-site": "cross-site" },
    });
    expect(requireAdminReadApi(request)?.status).toBe(403);
  });

  it("rejects preview requests without same-origin browser metadata", () => {
    const request = new Request("http://127.0.0.1:4317/api/admin/upload/example.png", {
      headers: { host: "127.0.0.1:4317" },
    });
    expect(requireAdminReadApi(request)?.status).toBe(403);
  });

  it("allows read-only local previews on the configured production port", () => {
    vi.stubEnv("PORT", "4322");
    const request = new Request("http://127.0.0.1:4322/api/admin/upload/example.png", {
      headers: { host: "127.0.0.1:4322", "sec-fetch-site": "same-origin" },
    });

    expect(requireAdminReadApi(request)).toBeNull();
  });

  it("rejects other ports and non-loopback hosts when a preview port is configured", () => {
    vi.stubEnv("PORT", "4322");
    const otherPort = new Request("http://127.0.0.1:4323/api/admin/upload/example.png", {
      headers: { host: "127.0.0.1:4323", "sec-fetch-site": "same-origin" },
    });
    const nonLoopback = new Request("http://192.168.1.10:4322/api/admin/upload/example.png", {
      headers: { host: "192.168.1.10:4322", "sec-fetch-site": "same-origin" },
    });

    expect(requireAdminReadApi(otherPort)?.status).toBe(403);
    expect(requireAdminReadApi(nonLoopback)?.status).toBe(403);
  });

  it("uses the editor port when PORT is unset or invalid", () => {
    vi.stubEnv("PORT", "0");
    const editorPort = new Request("http://localhost:4317/api/admin/upload/example.png", {
      headers: { host: "localhost:4317", "sec-fetch-site": "same-origin" },
    });
    const invalidPort = new Request("http://localhost:0/api/admin/upload/example.png", {
      headers: { host: "localhost:0", "sec-fetch-site": "same-origin" },
    });

    expect(requireAdminReadApi(editorPort)).toBeNull();
    expect(requireAdminReadApi(invalidPort)?.status).toBe(403);
  });
});
