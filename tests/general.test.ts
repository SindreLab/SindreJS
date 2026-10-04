import { expect, test } from "bun:test";
import { mkdtemp, mkdir, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { unzipSync } from "fflate";
import { decrypt, downloadFile, downloadFiles, encrypt, load, save, uploadFile, uploadZip, zipFolder } from "../src/general/index.ts";

test("load/save chooses JSON, text and binary and supports browser handles", async () => {
  const dir = await mkdtemp(join(tmpdir(), "sindrejs-general-"));
  try {
    await save(join(dir, "data.json"), { label: "中文" });
    await save(join(dir, "note.md"), "hello");
    await save(join(dir, "raw.bin"), Uint8Array.of(0, 255));
    await save(join(dir, "download.json"), new TextEncoder().encode('{"raw":true}'));
    expect(await load(join(dir, "data.json"))).toEqual({ label: "中文" });
    expect(await load(join(dir, "note.md"))).toBe("hello");
    expect(await load(join(dir, "raw.bin"))).toEqual(Uint8Array.of(0, 255));
    expect(await load(join(dir, "download.json"))).toEqual({ raw: true });
    expect(await load(new Response('{"ok":true}', { headers: { "content-type": "application/json" } }))).toEqual({ ok: true });
    let written = "";
    const handle = { name: "note.txt", getFile: async () => new File([written], "note.txt"), createWritable: async () => ({ write: async (b: Uint8Array) => { written = new TextDecoder().decode(b); }, close: async () => {}, abort: async () => {} }) };
    await save(handle, "browser");
    expect(await load(handle)).toBe("browser");
  } finally { await rm(dir, { recursive: true, force: true }); }
});

test("zipFolder preserves nested paths and skips symlinks", async () => {
  const dir = await mkdtemp(join(tmpdir(), "sindrejs-zip-"));
  try {
    await mkdir(join(dir, "nested"));
    await mkdir(join(dir, "empty"));
    await writeFile(join(dir, "nested", "a.txt"), "A");
    await symlink(join(dir, "nested", "a.txt"), join(dir, "link.txt"));
    const archive = unzipSync(await zipFolder(dir));
    expect(Object.keys(archive).sort()).toEqual(["empty/", "nested/a.txt"]);
    expect(new TextDecoder().decode(archive["nested/a.txt"])).toBe("A");
    const files = [new File(["B"], "b.txt")];
    expect(Object.keys(unzipSync(await zipFolder(files)))).toEqual(["b.txt"]);
  } finally { await rm(dir, { recursive: true, force: true }); }
});

test("upload and download use multipart, preserve order and bound concurrency", async () => {
  let active = 0;
  let peak = 0;
  const mockFetch: typeof fetch = async (url, init) => {
    if (init?.method === "POST") {
      const form = init.body as FormData;
      const blob = form.get("file") as File;
      expect(init.headers && new Headers(init.headers).has("content-type")).toBe(false);
      return Response.json({ name: blob.name, bytes: new Uint8Array(await blob.arrayBuffer()).length });
    }
    active++;
    peak = Math.max(peak, active);
    await new Promise((resolve) => setTimeout(resolve, 2));
    active--;
    return new Response(String(url), { headers: { "content-type": "text/plain" } });
  };
  const uploaded = await uploadFile<{ name: string }>("https://example.com/upload", new File(["abc"], "a.txt"), { fetch: mockFetch });
  expect(uploaded.name).toBe("a.txt");
  const dir = await mkdtemp(join(tmpdir(), "sindrejs-upload-"));
  try {
    const path = join(dir, "data.json");
    await writeFile(path, '{"a":1}');
    const local = await uploadFile<{ bytes: number }>("https://example.com/upload", path, { fetch: mockFetch });
    expect(local.bytes).toBe(7);
    const archivePath = join(dir, "ready.zip");
    await writeFile(archivePath, await zipFolder([new File(["z"], "z.txt")]));
    const existing = await uploadZip<{ name: string }>("https://example.com/upload", archivePath, { fetch: mockFetch });
    expect(existing.name).toBe("ready.zip");
  } finally { await rm(dir, { recursive: true, force: true }); }
  const zipped = await uploadZip<{ name: string }>("https://example.com/upload", [new File(["a"], "a.txt")], { fetch: mockFetch });
  expect(zipped.name).toBe("archive.zip");
  const files = await downloadFiles(["https://example.com/1", "https://example.com/2", "https://example.com/3"], { fetch: mockFetch, concurrency: 2 });
  expect(files.map((f) => f.name)).toEqual(["1", "2", "3"]);
  expect(peak).toBe(2);
  expect(new TextDecoder().decode((await downloadFile("https://example.com/x", { fetch: mockFetch })).data)).toBe("https://example.com/x");
});

test("AES-GCM decrypts and rejects wrong password or tampered data", async () => {
  const ciphertext = await encrypt("秘密", "passphrase");
  expect(new TextDecoder().decode(await decrypt(ciphertext, "passphrase"))).toBe("秘密");
  await expect(decrypt(ciphertext, "wrong")).rejects.toThrow();
  ciphertext[ciphertext.length - 1]! ^= 1;
  await expect(decrypt(ciphertext, "passphrase")).rejects.toThrow();
});
