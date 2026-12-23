import http from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { fetchTesting, ImportFetchError, robotsPermit, safeFetch } from "./safe-fetch";

let server: http.Server;
let base = "";
beforeAll(async () => {
  server = http.createServer((req, res) => {
    if (req.url === "/robots.txt") { res.writeHead(200, { "content-type": "text/plain" }); return res.end("User-agent: *\nDisallow: /private"); }
    if (req.url === "/big") { res.writeHead(200, { "content-type": "image/jpeg" }); return res.end(Buffer.alloc(3000)); }
    if (req.url === "/to-metadata") { res.writeHead(302, { location: "http://169.254.169.254/latest" }); return res.end(); }
    if (req.url === "/to-ok") { res.writeHead(301, { location: "/page" }); return res.end(); }
    if (req.url === "/gone") { res.writeHead(404); return res.end(); }
    res.writeHead(200, { "content-type": "text/html; charset=utf-8" }); res.end("<title>ok</title>");
  });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  base = `http://localhost:${(server.address() as AddressInfo).port}`;
});
afterAll(() => server.close());
afterEach(() => { fetchTesting.allowLoopback = false; });

describe("safeFetch", () => {
  it("refuses internal addresses, odd ports and local names", async () => {
    await expect(safeFetch("http://127.0.0.1/")).rejects.toMatchObject({ reason: "invalid" });
    await expect(safeFetch("http://169.254.169.254/latest/meta-data")).rejects.toMatchObject({ reason: "invalid" });
    await expect(safeFetch(base)).rejects.toMatchObject({ reason: "invalid" });
  });
  it("reads a page and follows a safe redirect", async () => {
    fetchTesting.allowLoopback = true;
    const r = await safeFetch(`${base}/to-ok`);
    expect(r.body.toString()).toBe("<title>ok</title>");
    expect(r.contentType).toContain("text/html");
  });
  it("stops at the size limit, unsafe redirects and errors", async () => {
    fetchTesting.allowLoopback = true;
    await expect(safeFetch(`${base}/big`, { maxBytes: 1000 })).rejects.toMatchObject({ reason: "too-large" });
    await expect(safeFetch(`${base}/to-metadata`)).rejects.toMatchObject({ reason: "blocked" });
    await expect(safeFetch(`${base}/gone`)).rejects.toBeInstanceOf(ImportFetchError);
  });
  it("follows robots.txt, and an unreachable robots.txt means no", async () => {
    fetchTesting.allowLoopback = true;
    expect(await robotsPermit(`${base}/products/1`)).toBe(true);
    expect(await robotsPermit(`${base}/private/1`)).toBe(false);
    fetchTesting.allowLoopback = false;
    expect(await robotsPermit("http://does-not-exist.invalid/p")).toBe(false);
  });
});
