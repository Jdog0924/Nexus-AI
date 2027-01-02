import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";

const read = (path: string) => readFile(new URL("../" + path, import.meta.url), "utf8");

test("agent import uses a bounded JSON file picker and keeps imported drafts unsaved", async () => {
  const source = await read("src/main.ts");
  assert.match(source, /accept="\.json,application\/json"/);
  assert.match(source, /file\.size > 64_000/);
  assert.match(source, /Agent JSON imported as a new, unsaved copy/);
  assert.match(source, /const imported = importAgentDraft\(parsed\);/);
  assert.match(source, /current = imported;\s*activeId = "";\s*latestRun = null;/);
  assert.match(source, /input\.value = ""/);
});

test("workspace footer links to all prototype notices", async () => {
  const source = await read("src/main.ts");
  for (const path of ["/privacy.html", "/terms.html", "/cookie-policy.html"]) {
    assert.ok(source.includes(path), "Missing legal link " + path);
  }
});

test("public pages expose social metadata and a favicon", async () => {
  const html = await read("index.html");
  assert.match(html, /property="og:image"/);
  assert.match(html, /summary_large_image/);
  assert.match(html, /href="\/favicon\.svg"/);
  assert.match(html, /src="\/src\/main\.ts"/);
});

test("security policy restricts scripts and network access to the same origin", async () => {
  const config = JSON.parse(await read("vercel.json")) as { headers: Array<{ headers: Array<{ key: string; value: string }> }> };
  const csp = config.headers.flatMap((entry) => entry.headers).find((header) => header.key === "Content-Security-Policy")?.value ?? "";
  assert.match(csp, /script-src 'self'/);
  assert.match(csp, /connect-src 'self'/);
  assert.match(csp, /object-src 'none'/);
  assert.doesNotMatch(csp, /unsafe-inline|unsafe-eval/);
});

test("prototype notices describe browser-local storage and mock-only behavior", async () => {
  const [privacy, terms, storage] = await Promise.all([
    read("privacy.html"), read("terms.html"), read("cookie-policy.html")
  ]);
  assert.match(privacy, /localStorage/);
  assert.match(privacy, /does not create an account/);
  assert.match(terms, /does not connect to a model provider/);
  assert.match(storage, /does not intentionally set cookies/);
});
