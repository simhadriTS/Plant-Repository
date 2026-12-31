/* GitHub runtime: takes the place of local-runtime.js. Same window.claude / window.LOCAL
   interface, but data comes from the encrypted file data/compendium.enc in this repository.
   Edits stay on this device until an admin publishes them with a GitHub token. */
(function () {
  "use strict";
  const ROOT = new URL("../", location.href);
  const E = (code, message) => Object.assign(new Error(message || code), { code });
  const clone = x => JSON.parse(JSON.stringify(x));
  const same = (a, b) => { const s = x => JSON.stringify(x, (k, v) => v && typeof v === "object" && !Array.isArray(v) ? Object.keys(v).sort().reduce((o, i) => (o[i] = v[i], o), {}) : v); return s(a) === s(b); };
  const rid = () => { const a = "abcdefghijklmnopqrstuvwxyz0123456789"; let s = ""; crypto.getRandomValues(new Uint8Array(20)).forEach(x => s += a[x % 36]); return s; };

  /* ---------- device storage and crypto ---------- */
  const idb = () => new Promise((ok, no) => { const r = indexedDB.open("ssc", 1); r.onupgradeneeded = () => { r.result.createObjectStore("kv"); r.result.createObjectStore("blobs"); }; r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  const st = async (store, m, ...a) => { const d = await idb(); try { return await new Promise((ok, no) => { const t = d.transaction(store, /^get/.test(m) ? "readonly" : "readwrite"), q = t.objectStore(store)[m](...a); t.oncomplete = () => ok(q.result); t.onerror = t.onabort = () => no(t.error); }); } finally { d.close(); } };
  let key = null, role = "viewer";
  async function seal(bytes, type) {
    const t = new TextEncoder().encode(type || ""), p = new Uint8Array(2 + t.length + bytes.length); p[0] = t.length >> 8; p[1] = t.length & 255; p.set(t, 2); p.set(bytes, 2 + t.length);
    const iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, p));
    const o = new Uint8Array(16 + c.length); o.set([83, 83, 67, 49]); o.set(iv, 4); o.set(c, 16); return o;
  }
  async function unseal(buf) { const u = new Uint8Array(buf), p = new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: u.subarray(4, 16) }, key, u.subarray(16))); return p.subarray(2 + (p[0] << 8 | p[1])); }
  const pipe = async (bytes, s) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(s)).arrayBuffer());
  const packJSON = async o => seal(await pipe(new TextEncoder().encode(JSON.stringify(o)), new CompressionStream("gzip")), "application/gzip");
  const openJSON = async b => JSON.parse(new TextDecoder().decode(await pipe(await unseal(b), new DecompressionStream("gzip"))));

  /* secrets (GitHub token, AI key): sealed on this device, or this tab only */
  window.SSC_SECRET = {
    async get(n) { const t = sessionStorage.getItem("ssc-" + n); if (t) return t; const b = await st("kv", "get", "secret-" + n); if (!b) return ""; try { return new TextDecoder().decode(await unseal(b)); } catch (e) { return ""; } },
    async set(n, v, keep) { sessionStorage.removeItem("ssc-" + n); await st("kv", "delete", "secret-" + n); if (!v) return; if (keep) await st("kv", "put", await seal(new TextEncoder().encode(v), ""), "secret-" + n); else sessionStorage.setItem("ssc-" + n, v); }
  };

  /* ---------- data: published copy + this device's edits ---------- */
  let base = { version: "", collections: {}, profiles: {} }, over = {}, listeners = {}, bootErr = null, queue = Promise.resolve();
  const loadOver = async () => { const b = await st("kv", "get", "edits"); if (!b) return {}; try { return await openJSON(b); } catch (e) { return {}; } };
  const saveOver = async () => { if (Object.keys(over).length) await st("kv", "put", await packJSON(over), "edits"); else await st("kv", "delete", "edits"); badge(); };
  const merged = (col, b = base, o = over) => {
    const m = new Map((b.collections[col] || []).map(d => [d.id, d.data]));
    for (const k in o) { const i = k.indexOf("/"); if (k.slice(0, i) === col) o[k].d === null ? m.delete(k.slice(i + 1)) : m.set(k.slice(i + 1), o[k].d); }
    return [...m].map(([id, data]) => ({ id, data }));
  };
  const pending = () => Object.values(over).filter(o => !o.pub).length;
  const ready = (async () => {
    const s = await st("kv", "get", "session");
    if (!s || (s.exp && s.exp < Date.now())) { location.replace(ROOT.href + "?locked=1"); return new Promise(() => {}); }
    /* raw key bytes come first: Safari can fail to hand back a stored key object */
    key = s.raw ? await crypto.subtle.importKey("raw", s.raw, "AES-GCM", false, ["encrypt", "decrypt"]) : s.key; role = s.role;
    if (!key) { location.replace(ROOT.href + "?locked=3"); return new Promise(() => {}); }
    try { const r = await fetch(new URL("data/compendium.enc", ROOT), { cache: "no-cache" }); if (!r.ok) throw Error("data/compendium.enc not found (" + r.status + ")"); base = await openJSON(await r.arrayBuffer()); }
    catch (e) { bootErr = e; console.error(e); }
    over = await loadOver();
    let ch = false; for (const k in over) if (over[k].pub && base.version >= over[k].pub) { delete over[k]; ch = true; }
    if (ch) { await saveOver(); }
  })();
  function write(col, id, make) {
    if (role !== "admin") return Promise.reject(E("forbidden", "Read-only access. Sign in with the admin password to edit."));
    const job = queue.then(async () => {
      over = await loadOver(); const cur = merged(col).find(d => d.id === id), next = make(cur && cur.data);
      if (next === null ? !cur : cur && same(cur.data, next)) return;
      over[col + "/" + id] = { d: next, t: Date.now() }; await saveOver(); (listeners[col] || []).forEach(f => f()); bc && bc.postMessage(col);
    });
    queue = job.catch(() => {}); return job;
  }
  const bc = "BroadcastChannel" in window ? new BroadcastChannel("ssc") : null;
  if (bc) bc.onmessage = async e => { over = await loadOver(); badge(); (listeners[e.data] || []).forEach(f => f()); };

  const snap = list => ({ docs: list.map(d => ({ id: d.id, exists: true, data: () => d.data })), size: list.length, empty: !list.length });
  function collection(name, lim) {
    const list = async () => { await ready; if (bootErr) throw E("network", "Couldn't load the published data: " + bootErr.message); const l = clone(merged(name)); return lim ? l.slice(0, lim) : l; };
    return {
      doc(id) { id = id || rid(); return { id,
        async set(d) { await ready; return write(name, id, () => clone(d)); },
        async update(d) { await ready; return write(name, id, c => Object.assign({}, c, clone(d))); },
        async delete() { await ready; return write(name, id, () => null); },
        async get() { const d = (await list()).find(x => x.id === id); return d ? { id, exists: true, data: () => d.data } : { id, exists: false, data: () => undefined }; } }; },
      limit(n) { return collection(name, n); },
      async get() { return snap(await list()); },
      onSnapshot(cb, onErr) { let alive = true; const pull = async () => { if (!alive) return; try { cb(snap(await list())); } catch (e) { onErr && onErr(e); } };
        (listeners[name] = listeners[name] || []).push(pull); pull(); return () => { alive = false; listeners[name] = listeners[name].filter(f => f !== pull); }; }
    };
  }
  const uid = () => role === "admin" ? "gh-admin" : "gh-viewer", uname = () => role === "admin" ? "Admin" : "Viewer";
  const services = {
    async db() { await ready; return { collection: n => collection(n) }; },
    async user() { await ready; return { async canEdit() { return role === "admin"; }, async me() { return { id: uid(), name: uname() }; }, async id() { return uid(); },
      async profiles(ids) { const p = Object.assign({ "gh-admin": { id: "gh-admin", name: "Admin" } }, base.profiles); return base.profilesAreList === false ? Object.fromEntries(ids.filter(i => p[i]).map(i => [i, p[i]])) : ids.map(i => p[i]).filter(Boolean); } }; },
    async assets() { return {
      async upload(blob, o) { await ready; if (role !== "admin") throw E("forbidden", "Read-only access."); const id = rid() + rid(), type = (o && o.type) || blob.type || "application/octet-stream"; await st("blobs", "put", await seal(new Uint8Array(await new Response(blob).arrayBuffer()), type), id); return Object.assign({}, base.assetShape, { id, url: "_blob/" + id, size: blob.size, type }); },
      async delete(id) { await ready; if (role !== "admin") throw E("forbidden", "Read-only access."); await st("blobs", "delete", id); } }; },
    async downloads() { return { async save({ filename, data }) { const b = data instanceof Blob ? data : new Blob([data]), a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = filename || "file"; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); return { status: "saved" }; } }; },
    async sample() { return null; }
  };
  window.claude = { use: n => services[n] ? services[n]() : Promise.resolve(null) };
  window.LOCAL_LIBS = { pdf: "vendor/pdf.min.js", pdfw: "vendor/pdf.worker.min.js", xlsx: "vendor/xlsx.full.min.js", mammoth: "vendor/mammoth.browser.min.js" };

  /* ---------- publish to GitHub ---------- */
  const guess = () => { const h = location.hostname.match(/^([\w-]+)\.github\.io$/i), p = ROOT.pathname.split("/").filter(Boolean); return h ? { repo: h[1] + "/" + (p[0] || h[0]), branch: "main" } : { repo: "", branch: "main" }; };
  const cfg = () => Object.assign(guess(), JSON.parse(localStorage.getItem("ssc-gh") || "{}"));
  const b64 = u => { let s = ""; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return btoa(s); };
  async function publish(token, say) {
    const c = cfg(); if (!/^[\w.-]+\/[\w.-]+$/.test(c.repo)) throw Error("Enter the repository as owner/name.");
    const gh = async (m, path, body, raw) => {
      const r = await fetch("https://api.github.com/repos/" + c.repo + path, { method: m, cache: "no-store", headers: { Authorization: "Bearer " + token, Accept: raw ? "application/vnd.github.raw+json" : "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28" }, body: body && JSON.stringify(body) });
      if (!r.ok) { const j = await r.json().catch(() => ({})); throw Object.assign(Error(r.status === 401 ? "GitHub didn't accept the token." : r.status === 403 || r.status === 404 ? "The token can't write to " + c.repo + ". It needs Contents: Read and write." : r.status === 409 || r.status === 422 ? "Someone else published at the same moment. Try again." : "GitHub: " + (j.message || r.status)), { status: r.status }); }
      return raw ? r.arrayBuffer() : r.json();
    };
    const ref = "?ref=" + encodeURIComponent(c.branch), dir = await gh("GET", "/contents/data" + ref), cur = dir.find(f => f.name === "compendium.enc");
    if (!cur) throw Error("data/compendium.enc isn't in that repository and branch.");
    say("Reading the published copy…"); let live; const liveBuf = await gh("GET", "/git/blobs/" + cur.sha, null, true);
    try { live = await openJSON(liveBuf); } catch (e) { throw Error("The published copy uses a different key. Sign out and sign in again."); }
    over = await loadOver(); const mine = Object.fromEntries(Object.entries(over).filter(([, o]) => !o.pub));
    const cols = new Set([...Object.keys(live.collections), ...Object.keys(mine).map(k => k.slice(0, k.indexOf("/")))]), next = Object.assign({}, live, { collections: {} });
    cols.forEach(n => next.collections[n] = merged(n, live, mine)); next.version = new Date(Math.max(Date.now(), Date.parse(live.version || 0) + 1)).toISOString();
    const text = JSON.stringify(mine), ids = (await st("blobs", "getAllKeys")).filter(i => text.includes(i));
    let n = 0; for (const id of ids) { say(`Uploading attachment ${++n} of ${ids.length}…`);
      try { await gh("PUT", "/contents/data/files/" + id + ".enc", { message: "Add attachment", branch: c.branch, content: b64(await st("blobs", "get", id)) }); }
      catch (e) { if (e.status !== 422) throw e; /* already uploaded by an earlier attempt */ } }
    say("Publishing the data…");
    await gh("PUT", "/contents/data/compendium.enc", { message: "Update station data", branch: c.branch, sha: cur.sha, content: b64(await packJSON(next)) });
    for (const k in mine) if (over[k]) over[k].pub = next.version; await saveOver();
  }

  /* ---------- account strip and Admin tab ---------- */
  const $ = s => document.querySelector(s), esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const toastL = t => { const e = $("#toast"); if (!e) return; e.textContent = t; e.hidden = false; setTimeout(() => e.hidden = true, 2600); };
  function badge() { const b = $("#ghPend"); if (b) { const n = pending(); b.hidden = role !== "admin" || !n; b.textContent = "Publish " + n + (n === 1 ? " change" : " changes"); } }
  function pubSheet() {
    const sh = $("#sheet"), p = $("#panel"), c = cfg(); if (!sh || !p) return;
    p.innerHTML = `<h2 id="sheetTitle">Publish to GitHub</h2><p>${pending()} unpublished change(s) on this device will be merged into the live data.</p><div class="fgrid">
      <label class="f">Repository (owner/name)<input id="ghRepo" value="${esc(c.repo)}"></label><label class="f">Branch<input id="ghBr" value="${esc(c.branch)}"></label>
      <div class="full" id="ghSaved" hidden>Using the GitHub token saved on this device. <button class="btn sm" type="button" id="ghChg">Change token</button> <button class="btn sm" type="button" id="ghFgt">Forget token</button></div>
      <label class="f full" id="ghTokF">Fine-grained token (this repository only, Contents: Read and write)<input id="ghTok" type="password" autocomplete="off"></label>
      <label class="full" id="ghKeepF"><input type="checkbox" id="ghKeep" checked> Remember the token on this device (stored encrypted). Untick on a shared computer.</label>
      <div class="err full" id="ghErr" role="status"></div><div class="row full"><button class="btn" type="button" id="ghX">Cancel</button><button class="btn primary" type="button" id="ghGo">Publish</button></div></div>`;
    sh.hidden = false; const close = () => { sh.hidden = true; p.innerHTML = ""; }; $("#ghX").onclick = close; sh.onclick = e => { if (e.target === sh) close(); };
    /* a saved token is used silently; the box shows only when there is none, or it is being changed or was refused */
    let saved = "", busy = false; const ask = on => { if (!$("#ghTokF")) return; $("#ghTokF").hidden = $("#ghKeepF").hidden = !on; $("#ghTokF").style.display = $("#ghKeepF").style.display = on ? "" : "none"; $("#ghSaved").hidden = on; if (on) $("#ghTok").focus(); };
    const found = SSC_SECRET.get("gh").catch(() => "").then(t => { saved = t; ask(!t); });
    $("#ghChg").onclick = () => { if (busy) return; saved = ""; ask(true); };
    $("#ghFgt").onclick = async () => { if (busy) return; await SSC_SECRET.set("gh", ""); saved = ""; ask(true); };
    $("#ghGo").onclick = async () => { const go = $("#ghGo"), say = t => { const e = $("#ghErr"); if (e) e.textContent = t; }; if (busy) return; busy = go.disabled = true;
      try { await found; localStorage.setItem("ssc-gh", JSON.stringify({ repo: $("#ghRepo").value.trim(), branch: $("#ghBr").value.trim() || "main" }));
        const t = saved || $("#ghTok").value.trim(), keep = $("#ghKeep").checked; if (!t) throw Error("Enter the GitHub token.");
        await publish(t, say);
        /* remembered only once GitHub has accepted it; a storage problem must not look like a failed publish */
        try { await SSC_SECRET.set("gh", t, keep); if (keep && navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); } catch (e) { console.warn("Token not saved", e); }
        close(); toastL("Published. The live site updates in a few minutes."); }
      catch (x) { if (x.status === 401) { await SSC_SECRET.set("gh", "").catch(() => {}); saved = ""; ask(true); say("GitHub didn't accept the token. It may have expired. Enter a new one."); } else say(x.message); go.disabled = false; busy = false; } };
  }
  const signOut = async () => { if (role === "admin" && pending() && !confirm("Unpublished changes stay on this device, sealed, until you sign in again. Sign out?")) return; await st("kv", "delete", "session"); sessionStorage.clear(); location.replace(ROOT.href); };
  window.LOCAL = {
    async afterBoot() { await ready; const a = $("#acct"); if (!a) return;
      a.innerHTML = `<b>${uname()}</b> · <span class="role ${role === "admin" ? "adm" : ""}">${role === "admin" ? "Can edit" : "Read-only"}</span> <button class="btn sm primary" type="button" id="ghPend" hidden></button> <button class="btn sm" type="button" id="lOut">Sign out</button>`;
      $("#lOut").onclick = signOut; $("#ghPend").onclick = pubSheet; badge(); if (bootErr) toastL("Couldn't load the data: " + bootErr.message); },
    adminHTML() { return `<section class="adm-sec"><h3>Publishing</h3><p>Published data version: <b>${esc((base.version || "unknown").replace("T", " ").slice(0, 16))} UTC</b>. Edits and uploads are kept on this device until you publish them to the GitHub repository; then everyone sees them.</p>
        <div class="qa"><button class="btn primary" type="button" id="admPub">Publish changes (${pending()})</button><button class="btn" type="button" id="admDrop">Discard this device's changes</button></div></section>
        <section class="adm-sec"><h3>Access</h3><p>There are two passwords: one to view, one to edit. To change them, run the site builder again without choosing the old access.json file.</p></section>
        <section class="adm-sec"><h3>Backup</h3><p>Saves all records as one readable, unencrypted JSON file. Keep it inside the station.</p><div class="qa"><button class="btn" type="button" id="admBk">Download backup</button></div></section>`; },
    async wireAdmin() { if (!$("#admPub")) return; $("#admPub").onclick = pubSheet;
      $("#admDrop").onclick = async e => { const b = e.currentTarget; if (!b.dataset.c) { b.dataset.c = 1; b.textContent = "Tap again to discard " + pending() + " change(s)"; return; } over = {}; await saveOver(); await st("blobs", "clear"); location.reload(); };
      $("#admBk").onclick = async () => { const o = {}; new Set([...Object.keys(base.collections), ...Object.keys(over).map(k => k.split("/")[0])]).forEach(c => o[c] = merged(c)); (await services.downloads()).save({ filename: "simhadri-compendium-backup.json", data: JSON.stringify({ version: base.version, collections: o }) }); }; }
  };
})();
