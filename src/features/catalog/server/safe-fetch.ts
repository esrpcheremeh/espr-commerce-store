import "server-only";
import http from "node:http";
import https from "node:https";
import dns from "node:dns";
import type { LookupFunction } from "node:net";
import { checkImportUrl, isPublicAddress } from "../import/network";
import { IMPORT_AGENT, robotsAllows } from "../import/robots";

export type FetchedResource = { url: string; status: number; contentType: string; body: Buffer };
export class ImportFetchError extends Error {
  constructor(public reason: "invalid" | "blocked" | "robots" | "too-large" | "timeout" | "http" | "network", message: string) { super(message); }
}

const TIMEOUT_MS = 8000;
const MAX_REDIRECTS = 3;
const USER_AGENT = `Mozilla/5.0 (compatible; ${IMPORT_AGENT}/1.0; product import by a store admin)`;

/** Test hook: lets unit tests reach a local server on any port. Never set in the app. */
export const fetchTesting = { allowLoopback: false };
const checked = (raw: string): URL | null => {
  if (fetchTesting.allowLoopback) { try { const u = new URL(raw); if (u.hostname === "localhost") return u; } catch { /* fall through */ } }
  return checkImportUrl(raw);
};

/**
 * DNS lookup that refuses non-public addresses, used at connect time so the address checked is the
 * address connected to (no DNS rebinding between check and request).
 */
const guardedLookup: LookupFunction = (hostname, options, callback) => {
  dns.lookup(hostname, { ...options, all: true }, (err, addresses) => {
    if (err) return callback(err, "", 4);
    const list = (addresses as unknown as dns.LookupAddress[]);
    const ok = list.filter((a) => isPublicAddress(a.address) || (fetchTesting.allowLoopback && (a.address === "127.0.0.1" || a.address === "::1")));
    if (!ok.length || ok.length !== list.length) return callback(new ImportFetchError("blocked", "That address is not reachable from the store."), "", 4);
    if ((options as { all?: boolean }).all) return (callback as unknown as (e: null, a: dns.LookupAddress[]) => void)(null, ok);
    callback(null, ok[0]!.address, ok[0]!.family);
  });
};

function once(url: URL, accept: string, maxBytes: number): Promise<{ status: number; headers: http.IncomingHttpHeaders; body: Buffer }> {
  return new Promise((resolve, reject) => {
    const lib = url.protocol === "https:" ? https : http;
    const req = lib.request(url, {
      method: "GET", lookup: guardedLookup, timeout: TIMEOUT_MS, agent: false,
      headers: { "user-agent": USER_AGENT, accept, "accept-language": "en-US,en;q=0.8" },
    }, (res) => {
      const status = res.statusCode ?? 0;
      if (status >= 300 && status < 400) { res.resume(); return resolve({ status, headers: res.headers, body: Buffer.alloc(0) }); }
      const declared = Number(res.headers["content-length"] ?? 0);
      if (declared > maxBytes) { res.destroy(); return reject(new ImportFetchError("too-large", "That file is too large.")); }
      const chunks: Buffer[] = [];
      let size = 0;
      res.on("data", (c: Buffer) => {
        size += c.length;
        if (size > maxBytes) { res.destroy(); reject(new ImportFetchError("too-large", "That file is too large.")); return; }
        chunks.push(c);
      });
      res.on("end", () => resolve({ status, headers: res.headers, body: Buffer.concat(chunks) }));
      res.on("error", () => reject(new ImportFetchError("network", "The site did not respond.")));
    });
    const timer = setTimeout(() => req.destroy(new ImportFetchError("timeout", "The site took too long to respond.")), TIMEOUT_MS);
    req.on("timeout", () => req.destroy(new ImportFetchError("timeout", "The site took too long to respond.")));
    req.on("error", (e) => reject(e instanceof ImportFetchError ? e : (e as { cause?: unknown }).cause instanceof ImportFetchError ? (e as { cause: ImportFetchError }).cause : new ImportFetchError("network", "The site could not be reached.")));
    req.on("close", () => clearTimeout(timer));
    req.end();
  });
}

/** GET a public web resource with the import safeguards: checked addresses, re-checked redirects, size and time limits. */
export async function safeFetch(raw: string, { accept = "*/*", maxBytes = 2 * 1024 * 1024 } = {}): Promise<FetchedResource> {
  let url = checked(raw);
  if (!url) throw new ImportFetchError("invalid", "Paste a full web address starting with https://");
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const r = await once(url, accept, maxBytes);
    if (r.status >= 300 && r.status < 400 && r.headers.location) {
      const next = checked(new URL(r.headers.location, url).href);
      if (!next) throw new ImportFetchError("blocked", "That link redirects somewhere the store cannot open.");
      url = next;
      continue;
    }
    if (r.status < 200 || r.status >= 300) throw new ImportFetchError("http", `The site answered with an error (${r.status}).`);
    return { url: url.href, status: r.status, contentType: String(r.headers["content-type"] ?? "").toLowerCase(), body: r.body };
  }
  throw new ImportFetchError("blocked", "That link redirects too many times.");
}

const robotsCache = new Map<string, { at: number; text: string | null }>();

/** Whether the site's robots.txt lets the importer read this page. An unreachable or failing robots.txt (5xx) counts as "no". */
export async function robotsPermit(raw: string): Promise<boolean> {
  const url = checked(raw);
  if (!url) return false;
  const key = url.origin;
  let entry = robotsCache.get(key);
  if (!entry || Date.now() - entry.at > 30 * 60_000) {
    let text: string | null = "";
    try {
      text = (await safeFetch(`${url.origin}/robots.txt`, { accept: "text/plain", maxBytes: 512 * 1024 })).body.toString("utf8");
    } catch (e) {
      // 4xx: no robots.txt, everything allowed. 5xx, timeouts and network failures: not allowed.
      text = e instanceof ImportFetchError && e.reason === "http" && /\(4\d\d\)/.test(e.message) ? "" : null;
    }
    entry = { at: Date.now(), text };
    robotsCache.set(key, entry);
    if (robotsCache.size > 500) robotsCache.delete(robotsCache.keys().next().value!);
  }
  return entry.text !== null && robotsAllows(entry.text, url.pathname + url.search);
}
