/* Simhadri Station Compendium – service worker (GitHub edition).
   Serves the app page, add-ons and attachments by decrypting them on the device.
   Nothing is ever written back to GitHub from here. */
"use strict";
const CACHE = "ssc-v1", SCOPE = new URL(self.registration.scope);
const PLAIN = /^(vendor\/|github-runtime\.js$|ai-report\.js$|manifest\.webmanifest$|icon)/;

const idb = () => new Promise((ok, no) => {
  const r = indexedDB.open("ssc", 1);
  r.onupgradeneeded = () => { r.result.createObjectStore("kv"); r.result.createObjectStore("blobs"); };
  r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
});
async function read(store, key) {
  const d = await idb();
  try { return await new Promise((ok, no) => { const q = d.transaction(store).objectStore(store).get(key); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); }); }
  finally { d.close(); }
}
async function session() { const s = await read("kv", "session"); return s && (!s.exp || s.exp > Date.now()) ? s : null; }

async function net(req, cacheIt) {
  const c = await caches.open(CACHE);
  try { const r = await fetch(req, { cache: "no-cache" }); if (r.ok && cacheIt) c.put(req, r.clone()); return r; }
  catch (e) { const hit = await c.match(req); if (hit) return hit; throw e; }
}
/* file layout: "SSC1" | 12-byte IV | AES-GCM( u16 type length | type | bytes ) */
async function open(buf, key) {
  const u = new Uint8Array(buf);
  const p = new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: u.subarray(4, 16) }, key, u.subarray(16)));
  const n = p[0] << 8 | p[1];
  return { type: new TextDecoder().decode(p.subarray(2, 2 + n)), body: p.subarray(2 + n) };
}
const page = (status, msg) => new Response(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><body style="font:16px system-ui;padding:2rem"><p>${msg}</p><p><a href="${SCOPE.pathname}">Open the compendium</a></p>`, { status, headers: { "Content-Type": "text/html; charset=utf-8" } });

async function serve(req, rest) {
  const s = await session();
  if (!s) return req.mode === "navigate" ? Response.redirect(SCOPE.href + "?locked=1", 302) : new Response("Locked", { status: 401 });
  let buf, isFile = rest.startsWith("_blob/");
  if (isFile) {
    const id = decodeURIComponent(rest.slice(6));
    if (!/^[\w\-.=]+$/.test(id)) return page(404, "File not found.");
    buf = await read("blobs", id);
    if (!buf) { const r = await net(SCOPE.href + "data/files/" + id + ".enc", false); if (!r.ok) return page(404, "This attachment isn't in the published copy."); buf = await r.arrayBuffer(); }
  } else {
    if (rest === "") rest = "index.html";
    const r = await net(SCOPE.href + "data/app/" + rest + ".enc", true);
    if (!r.ok) return new Response("Not found", { status: 404 });
    buf = await r.arrayBuffer();
  }
  let f; try { f = await open(buf, s.key); } catch (e) { return req.mode === "navigate" && !isFile ? Response.redirect(SCOPE.href + "?locked=2", 302) : new Response("Could not decrypt", { status: 403 }); }
  const h = { "Content-Type": f.type || "application/octet-stream", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" };
  if (isFile && /html|svg|xml/.test(f.type)) h["Content-Disposition"] = "attachment";
  return new Response(f.body, { headers: h });
}
self.addEventListener("install", e => e.waitUntil(self.skipWaiting()));
self.addEventListener("activate", e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith("ssc-") && k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== SCOPE.origin || !u.pathname.startsWith(SCOPE.pathname)) return;
  let rest = u.pathname.slice(SCOPE.pathname.length);
  if (rest.startsWith("app/")) {
    rest = rest.slice(4);
    e.respondWith(PLAIN.test(rest) ? net(SCOPE.href + rest, true) : serve(e.request, rest));
  } else if (!rest.startsWith("data/files/")) e.respondWith(net(e.request, true));
});
