/* Simhadri Station Compendium - plant data add-on.
   1. "Ash & gypsum" tab: tie-ups, prices, validity, avenues, yearly utilisation, dyke, AsTram.
   2. "Plant data" tab: capacity, COD and FGD ODe dates, allocation, land, consents, projects.
   3. "Safety" tab, just under Key data, and a safety card on the Key data page.
   4. Search results are laid out as tables.
   5. "New initiatives" tab: BESS, floating solar, iron-air, CCUS, green hydrogen, boiler technology, biomass.
      It also shows the project, CO2 and safety-initiative tables kept under Plant data and Safety, so each is edited once.
   6. "Coal supply" tab: FSA linkage, receipt by source, additional coal, demurrage. Stock, receipt and consumption
      on its cards are the Key data rows, which come from the EEMG report.
   No station figure is held in this file. The tables are ordinary records of the compendium (groups
   "Ash & gypsum", "Plant data", "Safety", "New initiatives" and "Coal supply"), loaded by an admin from a data file and kept in the encrypted store. */
(function () {
  "use strict";
  if (window.SSC_PLANT) return; window.SSC_PLANT = "1.3";
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const S = () => { try { return state; } catch (e) { return null; } };
  const GROUP = { ash: "Ash & gypsum", plant: "Plant data", saf: "Safety", ini: "New initiatives", coal: "Coal supply" }, viewOf = d => d && Object.keys(GROUP).find(k => GROUP[k] === d.group);
  /* tables of other tabs that New initiatives also shows, and their place in its order */
  const ALSO = { ini: { pd_proj: 0, pd_ccus: 92.065, sf_init: 99 } }, pos = (v, d) => ALSO[v] && ALSO[v][d.id] !== undefined ? ALSO[v][d.id] : d.ord || 0;
  const sets = v => ((S() || {}).datasets || []).filter(d => d.group === GROUP[v] || ALSO[v] && ALSO[v][d.id] !== undefined).sort((a, b) => pos(v, a) - pos(v, b));
  const ds = id => ((S() || {}).datasets || []).find(d => d.id === id);
  const isView = () => { const s = S(); return !!s && !!GROUP[s.view] && !String(s.q || "").trim(); };
  const canEdit = () => { const s = S(); return !!s && (s.canWrite === true || s.isAdmin === true); };
  const isNum = v => typeof v === "number" && isFinite(v);
  let find = "", loading = false, pack = null, msg = "";

  /* "65.3" and "1,215" as stored, Indian grouping, no added decimals; years and dates stay text */
  const show = v => v === "" || v == null ? "\u2013" : isNum(v) ? v.toLocaleString("en-IN", { maximumFractionDigits: 3 }) : String(v);
  const dec = (rows, i) => Math.max(0, ...rows.map(r => isNum(r[i]) ? (String(r[i]).split(".")[1] || "").length : 0));
  function table(d, rows) {
    const w = el("div", "pd-tw"), t = el("table", "pd-t" + (d.cols.length > 3 ? " wide" : "")), hr = el("tr"), num = d.cols.map((_, i) => i > 0 && rows.some(r => isNum(r[i])) && rows.every(r => isNum(r[i]) || r[i] === "" || r[i] == null)), dp = d.cols.map((_, i) => num[i] ? dec(rows, i) : 0);
    d.cols.forEach((c, i) => { const h = el("th", num[i] ? "n" : "", c); h.scope = "col"; hr.append(h); }); const th = el("thead"), tb = el("tbody"); th.append(hr);
    rows.forEach(r => { const tr = el("tr", /^total\b/i.test(String(r[0])) ? "tot" : ""); d.cols.forEach((c, i) => { const x = el(i ? "td" : "th", num[i] ? "n" : "", num[i] && isNum(r[i]) ? r[i].toLocaleString("en-IN", { minimumFractionDigits: dp[i], maximumFractionDigits: dp[i] }) : show(r[i])); if (i) x.dataset.l = c; else x.scope = "row"; if (i && (r[i] === "" || r[i] == null)) x.classList.add("nil"); tr.append(x); }); tb.append(tr); });
    t.append(th, tb); w.append(t); return w;
  }
  function block(d) {
    const w = find.toLowerCase().split(/\s+/).filter(Boolean), hay = r => (d.title + " " + r.join(" ")).toLowerCase(), rows = w.length ? d.rows.filter(r => w.every(x => hay(r).includes(x))) : d.rows; if (!rows.length) return null;
    const s = el("section", "pd-s"), h = el("div", "pd-h"); s.dataset.id = d.id; h.append(el("h3", "lay-h", d.title));
    if (canEdit() && typeof window.openEditor === "function") { const b = el("button", "btn sm", "Edit"); b.type = "button"; b.setAttribute("aria-label", "Edit " + d.title); b.dataset.kind = "d"; b.dataset.edit = d.id; b.onclick = e => { e.stopPropagation(); window.openEditor("d", d.id); }; h.append(b); }
    s.append(h, table(d, rows)); if (d.note) s.append(el("p", "pd-note", d.note)); s.append(el("p", "pd-src", "Source: " + (d.source || "not stated") + (d.asof && !String(d.source || "").includes(d.asof) ? ". As of " + d.asof : ""))); return s;
  }

  /* ---------- tie-up cards ---------- */
  const day = s => { const m = String(s || "").match(/(\d{2})\.(\d{2})\.(\d{4})/); return m ? new Date(+m[3], m[2] - 1, +m[1]) : null; };
  function left(s) { const d = day(s); if (!d) return null; const n = new Date(), k = Math.round((d - new Date(n.getFullYear(), n.getMonth(), n.getDate())) / 864e5); return { t: k < 0 ? "Expired " + s : k === 0 ? "Expires today, " + s : k <= 60 ? k + (k === 1 ? " day" : " days") + " left, to " + s : "Valid to " + s, c: k < 0 ? "bad" : k <= 30 ? "warn" : "ok" }; }
  function cards(box) {
    const d = ds("ag_tieup"); if (!d) return; const c = n => d.cols.indexOf(n), g = el("div", "pd-cards");
    d.rows.forEach(r => { const a = el("div", "pd-card"), u = Number(r[c("Utilised %")]), v = left(r[c("Valid to")]), unit = r[c("Unit")]; a.append(el("b", "k", r[0])); const p = el("strong", "", isFinite(u) ? show(u) : "\u2013"); p.append(el("small", "", " % utilised")); a.append(p);
      if (isFinite(u)) { const m = el("div", "pd-bar"), i = el("i"); i.style.width = Math.max(0, Math.min(100, u)) + "%"; m.append(i); a.append(m); }
      a.append(el("span", "", show(r[c("Utilised")]) + " of " + show(r[c("Allocated")]) + " " + unit + (r[c("LOAs")] ? " \u00b7 " + r[c("LOAs")] + " LOAs" : ""))); if (v) a.append(el("span", "v " + v.c, v.t)); g.append(a); }); box.append(g);
  }
  /* one card per project, from the "New projects" table */
  function iniCards(box) {
    const d = ds("pd_proj"); if (!d) return; const c = n => d.cols.indexOf(n), g = el("div", "pd-cards");
    d.rows.forEach(r => { const cap = String(r[c("Capacity")] || ""), m = cap.match(/^([^,;]+)[,;]?\s*(.*)$/), a = el("div", "pd-card"); a.append(el("b", "k", r[0]), el("strong", "", m ? m[1] : "\u2013")); if (m && m[2]) a.append(el("span", "", m[2])); const t = r[c("Target")]; a.append(el("span", "v", t ? (t === "Done" ? t : "Target: " + t) : String(r[c("Status")] || ""))); g.append(a); }); box.append(g);
  }
  /* linkage and demurrage cards from this tab's tables; stock, receipt and consumption from Key data (EEMG report) */
  function coalCards(box) {
    const g = el("div", "pd-cards"), k = ds("keyparams"), lakh = v => (v / 1e5).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const add = (n, v, u, a, b) => { const c = el("div", "pd-card"), s = el("strong", "", v); if (u) s.append(el("small", "", " " + u)); c.append(el("b", "k", n), s); if (a) c.append(el("span", "", a)); if (b) c.append(el("span", "v", b)); g.append(c); };
    const row = (id, re) => { const d = ds(id); return d && d.rows.find(r => re.test(r[0])); };
    const kp = (n, re, per) => { if (!k) return; const P = k.cols.indexOf("Period"), T = k.cols.indexOf("Station"), U = k.cols.indexOf("Unit"), r = k.rows.find(r => re.test(r[0]) && isNum(r[T]) && (!per || per.test(r[P]))); if (r) { const mt = /^MT$/i.test(r[U]); add(n, mt ? lakh(r[T]) : show(r[T]), mt ? "LMT" : r[U], String(r[P]).replace(/^Day /, "As on "), "EEMG report"); } };
    const f = row("cs_fsa", /^annual fsa/i), q = row("cs_fsa", /^requirement at 95/i), m = row("cs_dem", /^demurrage up to/i), cut = s => String(s).match(/^(\S+\s\S+?)[,;]?(?:\s+(.*))?$/) || [0, s, ""];
    if (f) { const x = cut(f[1]), z = row("cs_fsa", /^fsa realis/i); add("Annual FSA", x[1], "", x[2], z ? "Realised: " + z[1] : ""); }
    kp("Coal stock", /^coal stock$/i); kp("Coal receipt", /^coal rec(eipt|eived)s?$/i, /YTD/i); kp("Coal consumption", /^coal consumption$/i, /YTD/i);
    if (q) add("Requirement at 95% PLF", q[1]); if (m) add(m[0], m[1]); if (g.children.length) box.append(g);
  }
  /* the latest daily figures already in the register (EMG Exception Report) */
  function live(box) {
    const P = (S().params || []).filter(p => p.scope === "STN" && p.actual !== "" && p.actual != null), want = [[/^fx_ash_gen_day$/], [/^fx_ash_util_day$/], [/^p150$/, /^ash generation \(current fy\)/i], [/^fx_ash_util_fy$/], [/^fx_ash_au_fy$/, /^FY.*ash utili[sz]ation ?%/i], [/^fx_gyp_fy$/]];
    const rows = want.map(([id, nm]) => P.find(p => id.test(p.id) || nm && nm.test(p.name) && !/dry/i.test(p.name))).filter(Boolean).map(p => [p.name, isFinite(p.actual) ? +p.actual : p.actual, p.unit || "", p.asof || ""]); if (!rows.length) return;
    const s = el("section", "pd-s"); s.append(el("h3", "lay-h", "Latest daily figures"), table({ cols: ["Parameter", "Value", "Unit", "As of"], rows }, rows.map(r => [r[0], show(r[1]), r[2], r[3]])), el("p", "pd-src", "Source: parameter register, updated with each EMG Exception Report.")); box.append(s);
  }

  /* ---------- safety: counts come from the register, which safety uploads keep up to date ---------- */
  const par = (...ids) => { const P = (S() || {}).params || []; for (const i of ids) { const p = P.find(x => x.id === i && x.actual !== "" && x.actual != null); if (p) return p; } return null; };
  function facts() {
    return [["Fatal", ["p166"], 0], ["Reportable", ["p165"], 0], ["Non-reportable", ["sf_nonrep"], 0], ["Fire incidents", ["fx_saf_fire"], 0], ["First-aid cases", ["fx_saf_firstaid"], null], ["AERCS complied", ["sf_aercs"], "of"], ["SEM score", ["sf_sem"], null]].map(([n, id, lim]) => { const p = par(...id); if (!p) return null; const v = Number(p.actual), full = lim === "of" && p.norm !== "" ? Number(p.norm) : null;
      return { n, v: show(isFinite(v) ? v : p.actual) + (full !== null ? " / " + show(full) : "") + (p.unit === "%" ? "%" : ""), c: full !== null ? (v >= full ? "ok" : "bad") : lim === 0 ? (v > 0 ? "bad" : "ok") : "", on: p.asof || "" }; }).filter(Boolean);
  }
  function safCards(box) { const F = facts(); if (!F.length) return; const g = el("div", "pd-cards sf"); F.forEach(f => { const a = el("div", "pd-card"); a.append(el("b", "k", f.n), el("strong", f.c, f.v), el("span", "", f.on ? "Up to " + f.on : "")); g.append(a); }); box.append(g); }
  function safTile() {
    const s = S(), ts = s && s.view === "params" && $("#out > .lay-key .lay-tiles"); if (!ts || $(".saf-key", ts)) return; const F = facts(); if (F.length < 3) return;
    const t = el("button", "lay-tile saf-key"); t.type = "button"; t.title = "Open Safety"; t.append(el("span", "k", "Safety, FY 2026-27")); const r = el("span", "sf-row"); F.forEach(f => { const c = el("span", "sf-i"); c.append(el("b", f.c, f.v), el("span", "", f.n)); r.append(c); }); t.append(r); t.onclick = () => go("saf");
    const co = $(".lay-coal", ts); co ? co.before(t) : ts.append(t);
  }

  /* ---------- data file ---------- */
  const OK = ["datasets", "notes", "params"];
  function readPack(t) {
    const j = JSON.parse(t); if (!j || j.format !== "ssc-data-pack" || !j.collections) throw Error("This is not a compendium data file."); let n = 0;
    for (const c in j.collections) { if (!OK.includes(c)) throw Error("The file holds a record type that can't be loaded: " + c); for (const id in j.collections[c]) { const d = j.collections[c][id]; if (!/^[\w-]{1,60}$/.test(id) || !d || typeof d !== "object") throw Error("Record " + id + " is not valid."); if (c === "datasets" && !(Array.isArray(d.cols) && Array.isArray(d.rows) && d.rows.every(r => Array.isArray(r) && r.length <= d.cols.length))) throw Error("Table " + id + " is not valid."); n++; } }
    if (!n) throw Error("The file has no records."); return j;
  }
  async function apply(st) {
    const s = S(), db = await window.claude.use("db"), now = new Date().toISOString(); loading = true; let n = 0;
    try { for (const c in pack.collections) for (const id in pack.collections[c]) { const col = db.collection(c), cur = c === "datasets" ? null : await col.doc(id).get(); await col.doc(id).set(Object.assign({}, cur && cur.exists ? cur.data() : {}, pack.collections[c][id], { updated: now, by: s.uid || "" })); st.textContent = "Loading record " + ++n; }
      msg = n + " records loaded on this device. Press Publish at the top so that everyone sees them."; pack = null; }
    catch (e) { msg = "Stopped after " + n + " records: " + (e && e.message || "error") + ". Choose the file again to continue."; }
    loading = false; if (isView()) draw();
  }
  function loader(box, empty) {
    if (!canEdit()) { if (empty) box.append(el("p", "lay-sub", "No data is loaded here yet. An admin loads it from this tab.")); return; }
    const s = el("section", "pd-load"), st = el("p", "pd-msg", msg); st.setAttribute("role", "status");
    if (pack) {
      const T = Object.entries(pack.collections.datasets || {}), other = Object.entries(pack.collections).filter(([c]) => c !== "datasets"), have = T.filter(([id]) => ds(id)).length, notes = other.flatMap(([c, o]) => Object.values(o).map(d => (c === "notes" ? "note " : "parameter ") + "\u201c" + (d.title || d.name || "") + "\u201d"));
      s.append(el("b", "", pack.title || "Data file"), el("p", "lay-sub", T.length + " tables" + (have ? " (" + have + " already here will be replaced)" : "") + (notes.length ? ". Also updates " + notes.join(", ") : "") + "."));
      const r = el("div", "pd-row"), a = el("button", "btn sm primary", "Load into compendium"), x = el("button", "btn sm", "Cancel"); a.type = x.type = "button"; a.onclick = () => { a.disabled = x.disabled = true; apply(st); }; x.onclick = () => { pack = null; msg = ""; draw(); }; r.append(a, x); s.append(r, st);
    } else {
      const l = el("label", "btn sm pd-file", empty ? "Choose data file" : "Load a newer data file"), i = el("input"); i.type = "file"; i.accept = ".json,application/json"; l.append(i);
      i.onchange = async () => { const f = i.files[0]; if (!f) return; try { pack = readPack(await f.text()); msg = ""; } catch (e) { pack = null; msg = e instanceof SyntaxError ? "The file could not be read. Choose the .json data file." : e.message; } draw(); };
      if (empty) s.append(el("b", "", "No data is loaded here yet"), el("p", "lay-sub", "Choose the data file supplied with this update. You see what it holds before anything is saved.")); s.append(l, st);
    } box.append(s);
  }

  function draw() {
    const out = $("#out"), s = S(); if (!out || !s || loading) return; const v = s.view, L = sets(v), box = el("section", "pd");
    if (s.got && !s.got.datasets) box.append(el("p", "lay-sub", "Loading\u2026"));
    else if (!L.length) { if (v === "ash") live(box); loader(box, true); }
    else {
      if (msg || pack) loader(box, false); if (v === "ash") cards(box); if (v === "saf") safCards(box); if (v === "ini") iniCards(box); if (v === "coal") coalCards(box);
      const i = el("input", "pd-find"), host = el("div", "pd"); i.type = "search"; i.placeholder = v === "ash" ? "Filter these tables, such as gypsum or limestone" : v === "saf" ? "Filter these tables, such as near-miss" : v === "ini" ? "Filter these tables, such as transformer or biomass" : v === "coal" ? "Filter these tables, such as MCL or demurrage" : "Filter these tables, such as Unit-3 or land"; i.setAttribute("aria-label", "Filter these tables"); i.value = find;
      const list = () => { host.replaceChildren(); let n = 0; L.forEach((d, k) => { const b = block(d); if (b) { host.append(b); n++; } if (v === "ash" && k === 1 && !find) live(host); }); if (!n) host.append(el("p", "lay-sub", "No row matches. Clear the filter to see all tables.")); };
      i.oninput = () => { find = i.value.trim(); list(); }; const j = el("select", "pd-find pd-jump"); j.setAttribute("aria-label", "Go to table"); [["", "Go to table"], ...L.map(d => [d.id, d.title])].forEach(([k, t]) => { const o = el("option", "", t); o.value = k; j.append(o); });
      j.onchange = () => { const k = j.value; j.value = ""; if (find) { find = i.value = ""; list(); } const t = $$(".pd-s", host).find(x => x.dataset.id === k); if (t) { const d = $(".deck"), h = d && getComputedStyle(d).position === "sticky" ? d.getBoundingClientRect().bottom : 0; scrollTo({ top: t.getBoundingClientRect().top + scrollY - h - 12 }); } };
      const bar = el("div", "pd-row"); bar.append(i, j); box.append(bar, host); list(); if (!msg && !pack) loader(box, false);
    }
    out.replaceChildren(box);
  }
  function go(v) { const s = S(), q = $("#q"); if (q && q.value) { q.value = ""; q.dispatchEvent(new Event("input", { bubbles: true })); } if (s) s.q = ""; find = ""; const b = $('.seg [data-view="' + v + '"]'); if (b) b.click(); scrollTo(0, 0); }

  /* ---------- search results as tables ---------- */
  const cut = (h, re) => { const m = h.match(re); return m ? [h.slice(0, m.index), h.slice(m.index + m[0].length)] : [h, ""]; };
  function tidy() {
    $$("#srReport .sr-box:not(.sr-ans):not([data-tab])").forEach(b => {
      const its = $$(":scope > .sr-it", b); if (!its.length) return; b.dataset.tab = "1";
      const reg = its.every(x => { const o = $("button[data-view]", x); return o && o.dataset.view === "params"; });
      const rows = its.map(x => { const tt = $(".tt", x), bt = tt && $("button", tt), nm = tt && $("b", tt), sr = $(".src", x), sn = $(".sn", x), [de, so] = cut(sn ? sn.innerHTML : "", /\s*\u00b7\s*Source:\s*/); return { x, bt, nm: nm ? nm.innerHTML : "", name: nm ? nm.textContent.trim() : "", src: sr ? sr.textContent.trim() : "", de, so }; });
      if (rows.some(r => !r.nm)) return; const parts = rows.map(r => r.src.split(" \u00b7 ")), split = reg && parts.every(p => p.length <= 3), hasSo = rows.some(r => r.so), hasSrc = rows.some(r => r.src);
      const heads = ["Item", ...(split ? ["System", "For", "As of"] : hasSrc ? ["Where"] : []), "Details", ...(hasSo ? ["Source"] : []), ""], keep = heads.map((h, i) => !split || i < 1 || i > 3 || parts.some(p => p[i - 1]));
      const w = el("div", "pd-tw"), t = el("table", "pd-t wide sr"), th = el("thead"), tb = el("tbody"), hr = el("tr"); heads.forEach((h, i) => { if (keep[i]) { const c = el("th", "", h); c.scope = "col"; if (!h) c.setAttribute("aria-label", "Open"); hr.append(c); } }); th.append(hr);
      rows.forEach((r, k) => {
        const tr = el("tr", "sr-it"), p = parts[k], vals = [r.nm, ...(split ? [0, 1, 2].map(i => ({ t: p[i] || "" })) : hasSrc ? [{ t: r.src }] : []), r.de, ...(hasSo ? [r.so] : [])];
        vals.forEach((v, i) => { if (!keep[i]) return; const c = el(i ? "td" : "th", heads[i] === "Details" ? "de" : ""); if (i) c.dataset.l = heads[i]; else c.scope = "row"; const y = el("span"); if (typeof v === "string") y.innerHTML = v; else y.textContent = v.t; c.append(y); if (!c.textContent.trim()) c.classList.add("nil"); tr.append(c); });
        const c = el("td", "op"); if (r.bt) { const own = r.bt.dataset.view === "perf" && ((S() || {}).datasets || []).find(d => d.title.trim() === r.name && viewOf(d)); if (own) r.bt.dataset.pd = viewOf(own); c.append(r.bt); } tr.append(c); tb.append(tr); r.x.remove();
      });
      t.append(th, tb); w.append(t); const h = $(":scope > h3", b); h ? h.after(w) : b.prepend(w);
    });
  }

  const CSS = `.pd{display:grid;grid-template-columns:minmax(0,1fr);gap:16px;min-width:0}.pd-s{display:grid;grid-template-columns:minmax(0,1fr);gap:8px;min-width:0}.pd .lay-h{margin:0}.pd-h{display:flex;gap:12px;align-items:center;justify-content:space-between}.pd-note,.pd-src,.pd-msg{margin:0;max-width:110ch;font:13.5px/1.5 var(--f-body);color:var(--ink)}.pd-src{font-size:12.5px;color:var(--muted)}.pd-msg:empty{display:none}
.pd-find{font:16px var(--f-body);color:var(--ink);background:var(--surface);border:1px solid #B9C2D3;border-radius:8px;padding:9px 11px;width:min(460px,100%);box-sizing:border-box}
.pd-row .pd-find{flex:1 1 240px;width:auto;max-width:460px;min-width:0}
.pd-tw{overflow-x:auto;-webkit-overflow-scrolling:touch;background:var(--surface);border:1px solid var(--line);border-radius:10px}.pd-t{width:100%;border-collapse:collapse;font:14px/1.45 var(--f-body);color:var(--ink)}.pd-t th,.pd-t td{padding:9px 12px;text-align:left;vertical-align:top;border-bottom:1px solid var(--grid)}.pd-t thead th{background:var(--chip);font-weight:600;font-size:13px;vertical-align:bottom}.pd-t tbody th{font-weight:600;min-width:150px}.pd-t tbody tr:last-child>*{border-bottom:0}.pd-t .n{text-align:right;font-variant-numeric:tabular-nums}.pd-t td.nil{color:var(--muted)}.pd-t tr.tot>*{font-weight:700;background:var(--bg)}
.pd-t.sr th[scope=row]{min-width:190px}.pd-t.sr .de{min-width:220px}.pd-t.sr .op{text-align:right;white-space:nowrap}.sr-box .pd-tw{margin-top:8px}.pd-t tr.sr-it{display:table-row}
.pd-cards{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}.pd-card{display:grid;gap:5px;align-content:start;background:var(--surface);border:1px solid var(--line);border-radius:10px;padding:14px;font:14px var(--f-body);color:var(--muted)}.pd-card .k{font-size:15px;color:var(--ink)}.pd-card strong{font:700 28px/1.15 var(--f-display);color:var(--ink)}.pd-card small{font:500 13px var(--f-body);color:var(--muted)}.pd-bar{height:8px;border-radius:4px;background:var(--chip);overflow:hidden}.pd-bar i{display:block;height:100%;background:var(--navy)}.pd-card .v{font-weight:600}.pd-card .v.ok{color:var(--ok)}.pd-card .v.warn{color:#8A5A00}.pd-card .v.bad{color:var(--bad)}
.pd-load{display:grid;gap:8px;justify-items:start;background:var(--surface);border:1px solid var(--line);border-radius:10px;padding:14px}.pd-load .lay-sub{margin:0}.pd-row{display:flex;gap:8px;flex-wrap:wrap}.pd-file{position:relative;cursor:pointer}.pd-file input{position:absolute;inset:0;opacity:0;width:100%;cursor:pointer}.pd-file:focus-within,.pd-find:focus-visible{outline:2px solid var(--gold);outline-offset:2px}
.pd-cards.sf{grid-template-columns:repeat(auto-fit,minmax(140px,1fr))}.pd-cards.sf strong{white-space:nowrap;font-size:25px}.pd-card strong.ok,.sf-i b.ok{color:var(--ok)}.pd-card strong.bad,.sf-i b.bad{color:var(--bad)}.saf-key{grid-column:1/-1}.sf-row{display:grid;grid-template-columns:repeat(auto-fit,minmax(110px,1fr));gap:10px 16px;margin-top:4px}.sf-i{display:grid;gap:2px}.sf-i b{font:700 24px/1.15 var(--f-display);color:var(--ink)}
@media(max-width:640px){.pd-cards.sf{grid-template-columns:repeat(2,minmax(0,1fr))!important}.pd-cards{grid-template-columns:minmax(0,1fr)}.pd-t{font-size:13.5px}.pd-t th,.pd-t td{padding:8px 10px}.pd-t.wide:not(.sr) thead th{white-space:nowrap}.pd-t.wide:not(.sr) td{min-width:84px}.pd-t.wide:not(.sr) tr>:first-child{position:sticky;left:0;z-index:1;background:var(--surface);min-width:112px;max-width:150px;white-space:normal;border-right:1px solid var(--line)}.pd-t.wide:not(.sr) thead tr>:first-child{background:var(--chip)}.pd-t.sr thead{display:none}.pd-t.sr,.pd-t.sr tbody,.pd-t.sr tr.sr-it{display:block}.pd-t.sr tr.sr-it{padding:10px 12px;border-bottom:1px solid var(--line)}.pd-t.sr tr.sr-it:last-child{border-bottom:0}.pd-t.sr tr.sr-it>*{display:grid;grid-template-columns:72px minmax(0,1fr);gap:10px;border:0;padding:3px 0;min-width:0;text-align:left;overflow-wrap:anywhere}.pd-t.sr tr.sr-it>th{display:block;font-size:15px}.pd-t.sr td::before{content:attr(data-l);color:var(--muted);font-size:12.5px}.pd-t.sr td.de{display:block}.pd-t.sr td.de::before,.pd-t.sr td.op::before{content:none}.pd-t.sr td.op{display:block;padding-top:6px}.pd-t.sr td.nil{display:none}}
@media print{.pd-load,.pd-row,.pd-find,.pd-h .btn,.pd-t.sr .op{display:none!important}.pd-tw{overflow:visible}}`;
  const ICON = { coal: '<path d="M3 7h18v9H3zM9 7v9M15 7v9M7 19.5h.01M17 19.5h.01"', ini: '<path d="M9 18h6M10 21h4M8 14.5a6 6 0 1 1 8 0c-.7.6-1 1.5-1 2.5H9c0-1-.3-1.9-1-2.5z"', saf: '<path d="M12 3 5 6v5c0 4.5 3 8.5 7 10 4-1.5 7-5.5 7-10V6zM9 12l2 2 4-4"', ash: '<path d="M3 20h18M5 20l4-9h6l4 9M9 11c-2-2 1-3 0-6M14 11c-2-2 1-3 0-6"', plant: '<path d="M4 20V9l5 3V9l5 3V4h5v16zM8 16h2M13 16h2"' };
  function start() {
    const out = $("#out"), after = $('.seg [data-view="library"]'); if (!out || !after || typeof window.render !== "function") return;
    const st = el("style"); st.id = "ssc-plant"; st.textContent = CSS; document.head.append(st);
    const mk = (v, name) => { const b = el("button"); b.type = "button"; b.dataset.view = v; b.setAttribute("aria-pressed", "false"); b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICON[v] + ' fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"></path></svg><span></span>'; b.lastChild.textContent = name; return b; };
    const f = mk("saf", "Safety"), pk = $('.seg [data-view="params"]'); if (pk) pk.after(f); const a = mk("ash", "Ash & gypsum"), p = mk("plant", "Plant data"); ($('.seg [data-view="ntpc"]') || $('.seg [data-view="finance"]') || after).after(a); after.before(p); a.after(mk("ini", "New initiatives")); a.before(mk("coal", "Coal supply"));
    const prev = window.render; window.render = function () { if (isView()) { draw(); return; } return prev.apply(this, arguments); }; Object.keys(prev).forEach(k => { window.render[k] = prev[k]; });
    /* these groups have their own tabs, so Performance does not repeat them */
    const pf = window.perf; if (typeof pf === "function") window.perf = function () { const s = S(), all = s.datasets; s.datasets = all.filter(d => !viewOf(d)); try { return pf.apply(this, arguments); } finally { s.datasets = all; } };
    document.addEventListener("click", e => { const b = e.target.closest && e.target.closest("[data-pd]"); if (b) { e.preventDefault(); e.stopImmediatePropagation(); go(b.dataset.pd); } }, true);
    new MutationObserver(() => { try { tidy(); } catch (e) { console.warn("plant data: search tables", e); } }).observe(out, { childList: true }); new MutationObserver(() => setTimeout(() => { try { safTile(); } catch (e) { console.warn("plant data: safety card", e); } }, 0)).observe(out, { childList: true }); setTimeout(safTile, 0); try { tidy(); } catch (e) { /* results stay as they are */ }
    try { const v = JSON.parse(localStorage.getItem("simhadri-ui2") || "{}").view, h = location.hash.slice(1); if (GROUP[h] || GROUP[v]) $('.seg [data-view="' + (GROUP[h] ? h : v) + '"]').click(); } catch (e) { /* private mode */ }
  }
  window.SSC_PLANT_API = { readPack, tidy, go };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
