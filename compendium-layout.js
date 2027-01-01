/* Simhadri Station Compendium - simplified layout.
   It re-arranges what the app has already drawn, and fills the coal rows of Key data (stock, receipt,
   consumption, Sp. coal) from the latest EEMG report only. It never publishes station data itself.
   To go back to the old layout, delete this file. */
(function () {
  "use strict";
  if (window.SSC_LAYOUT) return; window.SSC_LAYOUT = "1.8";
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const txt = e => e ? e.textContent.trim().replace(/\s+/g, " ") : "";
  const pref = { get(k) { try { return localStorage.getItem("ssc-lay-" + k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem("ssc-lay-" + k, v); } catch (e) { /* private mode */ } } };

  const VIEWS = {
    params: ["Key data", "Latest figures for every unit, stage and the station. Select a parameter to see earlier periods."],
    saf: ["Safety", "Incidents, AERCS compliance, lead indicators, training, open notifications and initiatives."],
    perf: ["Performance", "Station snapshot, then detailed tables and trends. Select a heading to open it."],
    dsr: ["Daily report", "Daily station, environment, safety, EEMG and coal handling reports."],
    outages: ["Outages", "Forced, planned and other shutdowns, unit by unit."],
    finance: ["O&M and finance", "O&M cost, recovery and financial results. Select a heading to open it."],
    ntpc: ["NTPC Results", "Company-level financial results as filed with the stock exchanges. Latest results open first."],
    library: ["Tech library", "Technical details, one entry per equipment. Choose a system above to narrow the list."],
    ash: ["Ash & gypsum", "Tie-ups, prices and validity, utilisation, limestone for FGD, ash dyke and AsTram automation."],
    coal: ["Coal supply", "FSA linkage, receipt by source, additional coal, demurrage and action taken."],
    ini: ["New initiatives", "BESS, floating solar, iron-air storage, CO\u2082 capture, green hydrogen, boiler technology, biomass co-firing and safety initiatives."],
    plant: ["Plant data", "Capacity, COD and FGD ODe dates, power allocation, land, consents and new projects."],
    comm: ["Commercial & grid", "Power system terms, CERC tariff norms, billing, DSM and ancillary services, with Simhadri\u2019s own figures."],
    notes: ["Notes", "Station facts and technical notes."],
    diagrams: ["Diagrams", "Schematics and station drawings."],
    upload: ["Upload", "Load a daily or monthly report. You review the values before they are saved."],
    admin: ["Admin", "Edit records, publish changes and take a backup."]
  };
  const NAV = [["params", "Station status"], ["library", "Reference"], ["upload", "Manage data"]];
  const COLS = ["Unit 1", "Unit 2", "Stage-I", "Unit 3", "Unit 4", "Stage-II", "Station"];
  const SCOPES = ["U1", "U2", "S1", "U3", "U4", "S2", "STN"];
  const GROUPS = [
    ["Cost and finance", /ECR|cost|profit|savings|recovery/i],
    ["Outages and losses", /outage|loss|shutdown|^FO\b/i],
    ["Water, environment and chemistry", /water|DM make|FGD|ESP|limestone|H2/i],
    ["Efficiency and fuel", /heat rate|auxiliary|oil|coal|GCV|fuel|LDO|biomass/i],
    ["Generation and availability", /./]
  ];
  const ORDER = [4, 3, 1, 2, 0];
  const HEAD = [/^Generation$/i, /^PLF$/i, /^Declared capacity$/i, /^Availability factor$/i, /^Heat rate$/i, /^Auxiliary power/i, /^Sp\. oil/i, /^Forced outage$/i];
  const open = new Set(), openReg = new Set(), openCard = new Set(), shutCard = new Set();
  let mode = pref.get("mode") === "cards" ? "cards" : "table";

  const active = () => { const b = $('.seg button[aria-pressed="true"]'); return b ? (b.id === "tabOutages" ? "outages" : b.dataset.view) : ""; };
  const scope = () => { const b = $('#scopeChips [aria-pressed="true"]'); return b ? b.dataset.scope : "ALL"; };

  /* ---------- navigation, page title and filters ---------- */
  const title = el("div", "wrap lay-title"), filters = el("div", "lay-filters"), sel = {};
  function frame() {
    const seg = $(".deck .seg"), deck = $(".deck .wrap"), main = $("main");
    if (!seg || !deck || !main) return false;
    NAV.forEach(([v, name]) => { const b = $('[data-view="' + v + '"]', seg); if (b) seg.insertBefore(el("div", "lay-nav", name), b); });
    const more = el("button", "lay-more"); more.type = "button"; more.append(el("b", "", "\u2630"), el("span", "", "More"));
    more.setAttribute("aria-expanded", "false");
    const shut = () => { document.documentElement.classList.remove("lay-open"); more.setAttribute("aria-expanded", "false"); };
    more.onclick = e => { e.stopPropagation(); more.setAttribute("aria-expanded", String(document.documentElement.classList.toggle("lay-open"))); };
    seg.append(more); document.addEventListener("click", shut);
    [["scope", "#scopeChips", "Unit or stage"], ["sys", "#sysChips", "System"]].forEach(([k, id, name]) => {
      const l = el("label", "lay-sel"), s = el("select"); l.append(el("span", "", name), s); filters.append(l); sel[k] = { id, l, s };
      s.onchange = () => { const b = $(id + ' [data-' + k + '="' + s.value + '"]'); if (b) b.click(); };
    });
    const clr = el("button", "btn sm lay-clr", "Clear filters"); clr.type = "button";
    clr.onclick = () => ["scope", "sys"].forEach(k => { const b = $(sel[k].id + ' [data-' + k + '="ALL"]'); if (b && b.getAttribute("aria-pressed") !== "true") b.click(); });
    filters.append(clr); deck.insertBefore(filters, $("#pToggles"));
    main.before(title); title.append(el("h2"), el("p"));
    return true;
  }
  function sync() {
    const v = active(), found = !!$("#out .sr-head") && v !== "outages", t = found ? ["Search results", "Clear the search to go back to the section you were in."] : VIEWS[v] || ["", ""];
    if (title.dataset.v !== v + found) { title.dataset.v = v + found; title.children[0].textContent = t[0]; title.children[1].textContent = t[1]; title.hidden = !t[0]; document.documentElement.dataset.lay = v; }
    let on = false, any = false;
    for (const k in sel) {
      const box = $(sel[k].id), s = sel[k].s; if (!box) continue;
      const off = box.hidden || box.style.display === "none" || v === "outages" || v === "ntpc" || v === "comm" || v === "ash" || v === "coal" || v === "ini" || v === "plant" || v === "saf"; sel[k].l.hidden = off; if (off) continue; any = true;
      const items = $$("[data-" + k + "]", box), sig = items.map(b => b.dataset[k]).join();
      if (s.dataset.sig !== sig) { s.dataset.sig = sig; s.replaceChildren(...items.map(b => { const o = el("option", "", b.dataset[k] === "ALL" ? (k === "scope" ? "All units" : "All systems") : txt(b)); o.value = b.dataset[k]; return o; })); }
      const cur = items.find(b => b.getAttribute("aria-pressed") === "true"); if (cur && s.value !== cur.dataset[k]) s.value = cur.dataset[k];
      if (cur && cur.dataset[k] !== "ALL") on = true;
    }
    filters.hidden = !any; $(".lay-clr", filters).hidden = !on;
  }

  /* ---------- Key data: headline tiles and one comparison table ---------- */
  function readCard(k) {
    const h = $("h3", k), u = $(".unit", h), unit = txt(u), name = txt(h).slice(0, unit ? -unit.length : undefined).trim();
    const cells = $$(".kc", k).map(c => { const b = $("b", c), i = $("i", c), em = $("em", c); return { v: txt(b), nil: !b || b.classList.contains("nil"), gap: txt(i), bad: !!i && i.classList.contains("bad"), good: !!i && i.classList.contains("good"), old: txt(em), sel: c.classList.contains("sel") }; });
    const n = txt($(".nrm", k)), norm = {}; (n.match(/St-I (\S+) · St-II (\S+) · Station (\S+)/) || []).slice(1).forEach((x, i) => { norm[i] = x; });
    return { k, name, unit, per: txt($(".per", k)), cells, norm: n ? norm : null, dir: (n.match(/(higher|lower) is better/) || [""])[0], note: txt($(".knote", k)), hist: $(".khist", k) };
  }
  const gapWord = c => { const g = parseFloat(c.gap.replace(/,/g, "").replace("\u2212", "-")); if (!g) return "On norm"; return (c.bad ? "Worse" : "Better") + " than norm by " + c.gap.replace(/^[+\-\u2212]/, "").replace(/ vs norm$/, ""); };
  function normCell(d) {
    const td = el("td", "n nm"); td.dataset.l = "Norm";
    if (!d.norm) { td.append(el("span", "nil", "\u2013")); return td; }
    const [a, b, s] = [d.norm[0], d.norm[1], d.norm[2]];
    td.append(el("b", "", s)); if ((a !== s || b !== s) && a !== "\u2014") td.append(el("small", "", "I: " + a + " \u00b7 II: " + b));
    if (d.dir) td.append(el("small", "", d.dir)); return td;
  }
  /* ---------- coal figures: EEMG daily report is the only source ----------
     The EEMG add-on stores closing coal stock and coal receipt with each report but does not pass them to
     Key data, so the rows are supplied here.
     Monthly and earlier-year rows are kept as history. */
  const TO_DATE = /^Day \d{2}-[A-Z][a-z]{2}-\d{4}$|MTD \(to \d|YTD \(Apr\u2013\d{1,2} [A-Z][a-z]{2}\)$/;
  const latestEEMG = () => { const E = window.EEMG && window.EEMG.E; return E ? (E.docs || []).filter(d => d.id !== "_config" && d.date).sort((a, b) => a.date < b.date ? 1 : -1)[0] || null : null; };
  function eemgCoal(D) { /* -> [[name, unit, better, {ytd, mtd, day}, note]] ; each period holds U1,U2,S1,U3,U4,S2,STN */
    const S = D.snap || {}, V = D.values || {}, stn = v => isNum(v) ? [null, null, null, null, null, null, Math.round(v * 1000) / 1000] : null, out = [];
    const close = (S.stock || []).find(r => /^closing/i.test(r[0])); if (close && isNum(close[3])) out.push(["Coal stock", "MT", "high", { day: stn(close[3]) }, "Closing stock. EEMG report"]);
    if (S.receipt && Array.isArray(S.receipt.rows)) {
      const c = (S.receipt.hd || []).findIndex(h => /^total\s*coal/i.test(h)), g = re => { const r = c < 0 ? null : S.receipt.rows.find(x => re.test(String(x[0]).trim())); return r ? stn(r[c + 1]) : null; };
      out.push(["Coal receipt", "MT", "high", { ytd: g(/^cumulative coal/i), mtd: g(/^monthly coal/i), day: g(/^quantity/i) }, "As per RR. EEMG report"]);
    }
    if (V.coal) out.push(["Coal consumption", "MT", "", V.coal, "EEMG report"]);
    if (V.scc) out.push(["Sp. coal consumption", "kg/kWh", "low", V.scc, "EEMG report"]);
    return out;
  }
  function coalRows(rows) {
    const D = latestEEMG(); if (!D || !window.EEMG.labels) return rows;
    const L = window.EEMG.labels(D.date); let out = rows.slice();
    eemgCoal(D).forEach(([name, unit, better, per, note]) => {
      const add = ["ytd", "mtd", "day"].filter(p => per[p] && per[p].some(isNum)); if (!add.length) return;
      const old = out.filter(r => r[0] === name), proto = old.find(r => r.slice(11, 14).some(isNum)) || old[0];
      let at = out.findIndex(r => r[0] === name); if (at < 0) at = out.length;
      out = out.filter(r => !(r[0] === name && TO_DATE.test(r[3] || "")));
      out.splice(Math.min(at, out.length), 0, ...add.map(p => [name, proto ? proto[1] : unit, proto ? proto[2] : better, L[p], ...per[p], ...(proto ? [11, 12, 13].map(i => proto[i] ?? null) : [null, null, null]), note]));
    });
    return out;
  }
  /* Key data, search and uploads all read the loaded key parameters, so they are corrected in memory before each drawing */
  function applyCoal() {
    let st; try { st = state; } catch (e) { return; }
    const ds = (st.datasets || []).find(d => d.id === "keyparams"); if (!ds || !Array.isArray(ds.rows)) return;
    const rows = coalRows(ds.rows); if (JSON.stringify(rows) !== JSON.stringify(ds.rows)) ds.rows = rows;
    const D = latestEEMG(); if (!D) return;
    const c = {}; eemgCoal(D).forEach(x => { c[x[0]] = x[3]; });
    const L = window.EEMG.labels(D.date), src = "Actual: EEMG Daily Detailed Performance Report " + asOn(D.date);
    (st.params || []).forEach(p => {
      const n = String(p.name || "").trim(), k = /^lmt$/i.test(p.unit || "") ? 1e5 : 1; let v = null, per = "";
      if (p.scope === "STN" && /^coal stock$/i.test(n) && c["Coal stock"]) { v = c["Coal stock"].day[6]; per = asOn(D.date); }
      else if (p.scope === "STN" && /^coal rec(eipt|eived)s? \(FY YTD\)$/i.test(n) && c["Coal receipt"] && c["Coal receipt"].ytd) { v = c["Coal receipt"].ytd[6]; per = L.ytd; }
      if (!isNum(v)) return;
      const a = String(k === 1 ? Math.round(v) : +(v / k).toFixed(2)); if (String(p.actual) !== a || p.asof !== per) Object.assign(p, { actual: a, asof: per, source: src });
    });
  }
  /* ---------- Performance: unit-wise tables follow the latest Key data ----------
     The stored tables came from one monthly report. Before each drawing they are rebuilt, in memory only, from the
     key parameters, which every EEMG upload updates. Heat rate and GCV exist only in the monthly EEMG report, so
     those rows carry their own period. */
  const MN = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" "), PERF_ROWS = ["Heat rate", "Auxiliary power consumption", "Sp. oil consumption", "Sp. coal consumption", "PLF", "Declared capacity", "Availability factor", "Forced outage", "Planned outage", "Backing down", "Partial loss (equipment)", "DM make-up", "Generation", "GCV of coal"];
  const monthEnd = (y, m) => y + "-" + String(m + 1).padStart(2, "0") + "-" + String(new Date(Date.UTC(y, m + 1, 0)).getUTCDate()).padStart(2, "0");
  function perfPer(p) { /* -> {k: "ytd"|"mtd"|"month", end: ISO date, name} */
    p = String(p || ""); let m = p.match(/^FY (\d{4})-\d{2} YTD \(Apr(?:\u2013|-)(?:(\d{1,2}) )?([A-Z][a-z]{2})\)$/);
    if (m) { const i = MN.indexOf(m[3]), y = +m[1] + (i < 3 ? 1 : 0); return i < 0 ? null : { k: "ytd", fy: +m[1], end: m[2] ? y + "-" + String(i + 1).padStart(2, "0") + "-" + m[2].padStart(2, "0") : monthEnd(y, i), name: "Apr\u2013" + (m[2] ? m[2] + " " : "") + m[3] + " " + y }; }
    m = p.match(/^([A-Z][a-z]{2})-(\d{4}) (?:\(month\)|MTD \(to (\d{1,2}) [A-Z][a-z]{2}\))$/); const i = m ? MN.indexOf(m[1]) : -1; if (i < 0) return null;
    return m[3] ? { k: "mtd", end: m[2] + "-" + String(i + 1).padStart(2, "0") + "-" + m[3].padStart(2, "0"), name: "1\u2013" + m[3] + " " + m[1] + " " + m[2] } : { k: "month", end: monthEnd(+m[2], i), name: m[1] + "-" + m[2] };
  }
  function applyPerf() {
    let st; try { st = state; } catch (e) { return; }
    const all = st.datasets || [], kp = all.find(d => d.id === "keyparams"), Y = all.find(d => d.id === "unit2627"), M = all.find(d => d.id === "unitsep26"); if (!kp || !Array.isArray(kp.rows) || !Y || !M) return;
    const R = []; kp.rows.forEach(r => { const p = perfPer(r[3]), v = r.slice(4, 11); if (p && v.some(isNum)) R.push({ n: r[0], u: r[1], p, v }); });
    const newest = (n, k, max) => R.filter(x => x.n === n && k.includes(x.p.k) && (!max || x.p.end <= max)).sort((a, b) => a.p.end < b.p.end ? 1 : -1)[0];
    const lead = k => newest("Generation", [k]) || newest("PLF", [k]), y = lead("ytd"), mt = lead("mtd"), fm = lead("month"); if (!y) return;
    const cols = ["Parameter", "Unit", "U1", "U2", "Stage-I", "U3", "U4", "Stage-II", "Station"], src = "EEMG Daily Detailed Performance Report and EEMG Monthly Plant Performance Report, through Key data";
    const build = (k, L) => PERF_ROWS.map(n => {
      let x = R.find(r => r.n === n && r.p.k === k && r.p.end === L.p.end);
      if (!x && k === "month" && n === "Declared capacity") { const E = window.EEMG && window.EEMG.E, D = E && (E.docs || []).find(d => d.date === L.p.end), v = D && D.values && D.values.dc && D.values.dc.mtd; if (v) x = { n, u: "%", p: L.p, v }; }
      if (!x && k !== "month") x = newest(n, k === "ytd" ? ["ytd"] : ["month"], L.p.end);
      if (!x || (k === "ytd" && x.p.fy !== L.p.fy)) return null;
      return [n + (x.p.end !== L.p.end ? " (" + x.p.name + ")" : ""), x.u, ...x.v.map(v => isNum(v) ? v : null)];
    }).filter(Boolean);
    const set = (d, title, asof, rows, note) => { if (rows.length > 5) Object.assign(d, { title, asof, cols, rows, note, source: src }); };
    const late = "Updated automatically with each EEMG upload. A row with a period in brackets comes from the last EEMG monthly report, because the daily report does not give it.";
    set(Y, "Unit-wise performance FY " + y.p.fy + "-" + String(y.p.fy + 1).slice(2) + " YTD (" + y.p.name + ")", y.p.name, build("ytd", y), late);
    const useM = mt && (!fm || mt.p.end.slice(0, 7) > fm.p.end.slice(0, 7)), a = useM ? mt : fm; if (a) set(M, "Unit-wise performance " + a.p.name + (useM ? " (month to date)" : " (month)"), a.p.name, build(a.p.k, a), useM ? late : "Updated automatically from the EEMG monthly report.");
    const at = all.findIndex(d => d.id === "unit_fullmonth"); if (at >= 0) all.splice(at, 1);
    if (useM && fm) { const rows = build("month", fm); if (rows.length > 5) all.push(Object.assign({}, M, { id: "unit_fullmonth", ord: 9.6, title: "Unit-wise performance " + fm.p.name + " (last full month)", asof: fm.p.name, cols, rows, note: "Updated automatically from the EEMG monthly report.", source: src })); }
    /* last-three-periods table: the current-year rows */
    const k3 = all.find(d => d.id === "kpi3"), AKA = { "Aux power consumption": "Auxiliary power consumption", "Unit shutdown (RSD)": "Reserve shutdown (grid)" };
    if (k3 && Array.isArray(k3.rows)) k3.rows = k3.rows.map(r => { if (!/^Apr[-\u2013]/.test(String(r[2]))) return r; const x = newest(AKA[r[0]] || r[0], ["ytd"]); return x && x.p.fy === y.p.fy && [2, 5, 6].every(i => isNum(x.v[i])) ? [r[0], r[1], x.p.name, x.v[2], x.v[5], x.v[6]] : r; });
    /* month-wise table: months the daily station report has not printed yet */
    const f = all.find(d => d.id === "fy_month");
    if (f && Array.isArray(f.rows) && f.cols && f.cols.length === 7) {
      const have = new Set(f.rows.map(r => r[0])), add = {}; R.filter(x => x.p.k === "month" && /^(PLF|Heat rate)$/.test(x.n)).forEach(x => { const l = x.p.name.slice(0, 4) + x.p.name.slice(6); if (!have.has(l)) { const o = add[l] = add[l] || { end: x.p.end, r: [l, null, null, null, null, null, null] }; const c = x.n === "PLF" ? 1 : 3; o.r[c] = x.v[2]; o.r[c + 1] = x.v[5]; } });
      const n = Object.values(add).filter(o => o.r.slice(1, 5).every(isNum)).sort((p, q) => p.end < q.end ? -1 : 1); if (n.length) f.rows = f.rows.concat(n.map(o => o.r));
    }
  }
  function feedCoal() {
    if (typeof window.render !== "function" || window.render.coal) return;
    const prev = window.render;
    window.render = function () { try { applyCoal(); } catch (e) { console.warn("layout: coal rows", e); } try { applyPerf(); } catch (e) { console.warn("layout: performance tables", e); } return prev.apply(this, arguments); };
    window.render.coal = true;
    let n = 0; const wait = () => { const E = window.EEMG && window.EEMG.E; if (E && E.got) { if (active() !== "dsr" && active() !== "upload" && active() !== "admin") window.render(); } else if (++n < 120) setTimeout(wait, 500); }; wait();
  }
  const MON = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
  const perDate = p => { /* "30-Nov-2026", "Nov-2026 (month)", "Dec-2026 MTD (to 23 Dec)" -> 2026-11-30 */
    const m = String(p || "").match(/(?:(\d{1,2})[- ])?([A-Za-z]{3})[a-z]*-(\d{4})(?:.*?to (\d{1,2}))?/); if (!m) return "";
    const i = MON.indexOf(m[2].toLowerCase()); if (i < 0) return "";
    const d = m[1] || m[4] || new Date(Date.UTC(+m[3], i + 1, 0)).getUTCDate(); return m[3] + "-" + String(i + 1).padStart(2, "0") + "-" + String(d).padStart(2, "0");
  };
  const isNum = v => v !== null && v !== "" && v !== undefined && isFinite(v);
  const mt = v => Math.round(v).toLocaleString("en-IN") + " MT", lmt = v => (v / 1e5).toFixed(2);
  const asOn = d => d.slice(8) + "-" + MON[+d.slice(5, 7) - 1].replace(/^./, c => c.toUpperCase()) + "-" + d.slice(0, 4);
  function coalData(col) {
    let st; try { st = state; } catch (e) { return null; } /* the app's own record store */
    const kp = (st.datasets || []).find(d => d.id === "keyparams"); if (!kp || !Array.isArray(kp.rows)) return null;
    const rows = (re, c) => kp.rows.filter(r => re.test(r[0]) && isNum(r[c])).map(r => ({ per: String(r[3]), v: +r[c] * (/^LMT$/i.test(r[1]) ? 1e5 : 1) }));
    const pick = l => { const f = re => l.find(x => re.test(x.per)); return { ytd: f(/YTD/i), month: f(/MTD|month/i), day: f(/^Day/i) }; };
    const o = { stock: rows(/^Coal stock$/i, 10)[0], rec: pick(rows(/^Coal rec(eipt|eived)s?$/i, 10)), con: pick(rows(/^Coal consumption$/i, col)) };
    const D = latestEEMG(), rk = D && D.snap && D.snap.receipt && D.snap.receipt.rows.find(r => /^rakes/i.test(String(r[0]).trim()));
    if (rk && o.rec.day && D && perDate(o.rec.day.per) === D.date && isNum(rk[rk.length - 1])) o.rec.day.x = rk[rk.length - 1] + " rakes";
    return o.stock || o.rec.ytd || o.rec.month || o.con.ytd ? o : null;
  }
  function coalTile(mi) {
    const o = coalData(4 + mi); if (!o) return null;
    const t = el("button", "lay-tile lay-coal"); t.type = "button"; t.append(el("span", "k", "Coal"));
    const part = (name, head, more) => {
      const p = el("span", "cp"), v = el("strong", "", head ? lmt(head.v) : "\u2013"); if (head) v.append(el("small", "", " LMT"));
      p.append(el("span", "ck", name), v, el("span", "r", head ? head.per : "Awaiting data"));
      more.forEach(x => { const l = el("span", "cl"); l.append(el("span", "", x[0]), el("b", "", x[1])); p.append(l); }); t.append(p);
    };
    const list = g => { const h = g.ytd || g.month || g.day; return [h, [g.month, g.day].filter(x => x && x !== h).map(x => [x.per + (x.x ? ", " + x.x : ""), /^Day/.test(x.per) ? mt(x.v) : lmt(x.v) + " LMT"])]; };
    part(mi === 6 ? "Stock" : "Stock (station)", o.stock && { v: o.stock.v, per: perDate(o.stock.per) ? "As on " + asOn(perDate(o.stock.per)) : o.stock.per }, o.stock ? [["Quantity", mt(o.stock.v)]] : []);
    part(mi === 6 ? "Receipt" : "Receipt (station)", ...list(o.rec));
    part(mi === 6 ? "Consumption" : "Consumption (" + COLS[mi] + ")", ...list(o.con));
    return t;
  }

  function keyData(out, wrap) {
    const data = $$(".kp", wrap).map(readCard), full = data.filter(d => d.cells.length === 7), wait = data.filter(d => d.cells.length !== 7);
    const count = {}; full.forEach(d => { count[d.per] = (count[d.per] || 0) + 1; });
    const per = Object.keys(count).sort((a, b) => count[b] - count[a])[0] || "";
    const at = Math.max(0, SCOPES.indexOf(scope())), mi = SCOPES.includes(scope()) ? at : 6;
    const box = el("section", "lay-key");

    const bar = el("div", "lay-bar"), leg = el("p", "lay-leg");
    leg.append(el("b", "", per), el("span", "lg bad", "Worse than norm"), el("span", "lg good", "Meets norm"));
    const sw = el("div", "lay-sw"); sw.setAttribute("role", "group"); sw.setAttribute("aria-label", "Show as");
    [["table", "Table"], ["cards", "Cards"]].forEach(([m, t]) => { const b = el("button", "", t); b.type = "button"; b.setAttribute("aria-pressed", String(mode === m)); b.onclick = () => { mode = m; pref.set("mode", m); arrange(true); }; sw.append(b); });
    bar.append(leg, sw); const upd = $('[data-edit="keyparams"]', out); if (upd) { const r = upd.closest(".row"); if (r) r.classList.add("lay-hide"); const b = el("button", "btn sm", txt(upd)); b.type = "button"; b.onclick = () => upd.click(); if (!upd.hidden) bar.append(b); }

    const tiles = el("div", "lay-tiles");
    const show = d => { open.add(d.name); if (mode !== "table") { d.k.scrollIntoView({ block: "center" }); return; } const r = $$("tr[data-p]", box).find(x => x.dataset.p === d.name); if (r) { toggle(r, d, true); r.scrollIntoView({ block: "center" }); } };
    HEAD.forEach(re => {
      const d = full.find(x => re.test(x.name)); if (!d) return; const c = d.cells[mi];
      const t = el("button", "lay-tile" + (c.bad ? " bad" : c.good ? " good" : "")); t.type = "button";
      const v = el("strong", "", c.nil ? "\u2013" : c.v); if (d.unit) v.append(el("small", "", " " + d.unit));
      t.append(el("span", "k", d.name), v);
      if (c.gap) t.append(el("span", "s", gapWord(c)));
      if (mi === 6) t.append(el("span", "r", "Stage-I " + (d.cells[2].nil ? "\u2013" : d.cells[2].v) + "  \u00b7  Stage-II " + (d.cells[5].nil ? "\u2013" : d.cells[5].v)));
      if (d.per !== per) t.append(el("span", "r", d.per));
      t.onclick = () => show(d);
      tiles.append(t);
    });
    let coal = null; try { coal = coalTile(mi); } catch (e) { console.warn("layout: coal card", e); }
    if (coal) { const d = full.find(x => /^Coal consumption$/i.test(x.name)); if (d) coal.onclick = () => show(d); tiles.append(coal); }
    box.append(bar, el("h3", "lay-h", (mi === 6 ? "Station" : COLS[mi]) + " at a glance"), tiles);

    function toggle(tr, d, on) {
      const now = tr.classList.contains("open"); if (on === now) return; tr.classList.toggle("open", on); $("button", tr).setAttribute("aria-expanded", String(on));
      if (!on) { open.delete(d.name); tr.nextElementSibling.remove(); return; }
      open.add(d.name); const r = el("tr", "det"), td = el("td"); td.colSpan = 9; r.append(td);
      const tb = d.hist && $("table", d.hist);
      if (tb) { td.append(el("h4", "", d.name + ": earlier periods")); const w = el("div", "tw"); w.append(tb.cloneNode(true)); td.append(w); } else td.append(el("p", "", "No earlier periods recorded."));
      if (d.note) td.append(el("p", "", "Source or note: " + d.note)); tr.after(r);
    }
    if (mode === "table") {
      const sorted = ORDER.map(i => [GROUPS[i][0], full.filter(d => GROUPS.findIndex(g => g[1].test(d.name)) === i)]).filter(g => g[1].length);
      const w = el("div", "lay-tw"), t = el("table", "lay-t"), hd = el("tr");
      hd.append(el("th", "", "Parameter"), el("th", "n", "Norm"), ...COLS.map((c, i) => el("th", "n c" + i + (i === mi ? " main" : ""), c)));
      const th = el("thead"); th.append(hd); t.append(th);
      sorted.forEach(([g, list]) => {
        const b = el("tbody"), gr = el("tr", "g"), gd = el("th", "", g); gd.colSpan = 9; gd.scope = "colgroup"; gr.append(gd); b.append(gr);
        list.forEach(d => {
          const tr = el("tr", "p"); tr.dataset.p = d.name; const n = el("td", "nme"), bt = el("button"); bt.type = "button"; bt.setAttribute("aria-expanded", "false");
          bt.append(el("span", "", d.name)); if (d.unit) bt.append(el("small", "", d.unit)); n.append(bt); if (d.per !== per) n.append(el("em", "", d.per)); tr.append(n, normCell(d));
          d.cells.forEach((c, i) => { const x = el("td", "n c" + i + (i === mi ? " main" : "") + (c.bad ? " bad" : c.good ? " good" : "")); x.dataset.l = COLS[i]; x.append(el("b", c.nil ? "nil" : "", c.nil ? "\u2013" : c.v)); if (c.gap) { const s = el("small", "gp", c.gap.replace(/ vs norm$/, "")); s.title = gapWord(c); x.append(s); } if (c.old) x.append(el("em", "", c.old)); tr.append(x); });
          tr.onclick = () => toggle(tr, d, !tr.classList.contains("open")); b.append(tr);
          if (open.has(d.name)) toggle(tr, d, true);
        }); t.append(b);
      });
      w.append(t); box.append(el("h3", "lay-h", "All parameters"), w);
      if (wait.length) box.append(el("p", "lay-wait", "Awaiting data: " + wait.map(d => d.name).join(", ") + "."));
    }
    const intro = $(".kh-intro", out); if (intro) intro.classList.add("lay-hide");
    wrap.classList.toggle("lay-hide", mode === "table"); wrap.before(box);
  }

  /* ---------- Key data: parameter register as short tables that open per system ---------- */
  function register(out) {
    const isRow = e => e && e.matches("article.card") && $(".vals", e), all = $$(":scope > .grp", out), top = all.find(g => /parameter register/i.test(g.textContent)), head = top || all.find(g => isRow(g.nextElementSibling)); if (!head) return;
    const box = el("section", "lay-reg"); let n = top ? head.nextElementSibling : head, cur = null; const groups = [], meta = [];
    for (; n; n = n.nextElementSibling) {
      if (n.matches(".grp")) { cur = { name: txt(n), color: n.style.getPropertyValue("--sc"), rows: [] }; groups.push(cur); n.classList.add("lay-hide"); }
      else if (isRow(n) && cur) { cur.rows.push(n); n.classList.add("lay-hide"); }
      else if (n.matches(".meta")) { meta.push(n); }
    }
    if (!groups.length) return;
    head.classList.add("lay-hide"); box.append(el("h3", "lay-h", "Design, norm and actual values by system"), el("p", "lay-sub", "Open a system to compare design, PG test, norm and actual values."));
    const narrowed = $("#fGap") && $("#fGap").checked || groups.length === 1 || (!top && groups.length < 4);
    groups.forEach(g => {
      const d = el("details", "lay-sys"), s = el("summary"), bad = g.rows.filter(a => $(".gap.bad", a)).length; if (g.color) d.style.setProperty("--sc", g.color);
      s.append(el("b", "", g.name), el("span", "", g.rows.length + (g.rows.length === 1 ? " value" : " values"))); if (bad) s.append(el("span", "bad", bad + " worse than norm")); d.append(s);
      const fill = () => {
        if (d.dataset.f) return; d.dataset.f = 1; const w = el("div", "lay-tw"), t = el("table", "lay-t reg"), h = el("tr"); const cols = ["Design", "PG test", "Norm", "Actual", "Gap"];
        h.append(el("th", "", "Parameter"), el("th", "", "Applies to"), ...cols.map(c => el("th", "n", c))); const th = el("thead"); th.append(h); t.append(th); const b = el("tbody");
        const first = []; const rows = g.rows.map(a => { const h3 = $("h3", a), u = txt($(".unit", h3)), name = txt(h3).slice(0, u ? -u.length : undefined).trim(); if (!first.includes(name)) first.push(name); return { a, u, name }; });
        rows.sort((x, y) => first.indexOf(x.name) - first.indexOf(y.name)); let prev = "";
        rows.forEach(({ a, u, name }) => {
          const tr = el("tr", "p" + (name === prev ? " same" : "")), td = el("td", "nme"), can = !!a.dataset.edit, nm = el(can ? "button" : "div"); if (can) nm.type = "button"; nm.append(el("span", "", name)); if (u) nm.append(el("small", "", u)); td.append(nm); prev = name;
          const src = txt($(".src", a)); if (src) td.append(el("em", "src", src)); $$(":scope > .note, :scope > .reason", a).forEach(x => td.append(el("em", "src", txt(x))));
          const sc = el("td", "sc", txt($(".tag.sc", a))), st = $(".st", a); if (st && !/verified/i.test(st.textContent)) sc.append(el("em", "", txt(st))); tr.append(td, sc);
          $$(".vals > div", a).forEach((v, i) => { const o = $("output", v), x = txt(o), long = x.length > 14, c = el("td", (long ? "tx" : "n") + (v.classList.contains("bad") ? " bad" : v.classList.contains("good") ? " good" : "")); c.dataset.l = cols[i]; c.append(el("b", o && o.classList.contains("nil") ? "nil" : "", o && o.classList.contains("nil") ? "\u2013" : x)); if (i === 3) { const p = $$(".tag:not(.sc):not(.sy)", a).map(txt).join(", "); if (p) c.append(el("small", "", p)); } tr.append(c); });
          if (can) { tr.classList.add("can"); tr.title = "Open this record"; tr.onclick = () => a.click(); } b.append(tr);
        }); t.append(b); w.append(t); d.append(w);
      };
      if (narrowed || openReg.has(g.name)) { fill(); d.open = true; }
      d.addEventListener("toggle", () => { if (d.open) { fill(); openReg.add(g.name); } else openReg.delete(g.name); }); box.append(d);
    });
    head.before(box); meta.forEach(m => box.insertBefore(m.cloneNode(true), box.children[2])); meta.forEach(m => m.classList.add("lay-hide"));
  }

  /* ---------- Performance and finance: tables open one at a time ---------- */
  function folding(out) {
    const cards = $$(":scope > article.card", out).filter(c => $(":scope > .hd", c) && $(":scope > .tw, :scope > .chart", c)); if (cards.length < 3) return;
    const set = (c, on) => { c.classList.toggle("lay-shut", !on); $(".lay-fold", c).setAttribute("aria-expanded", String(on)); const n = c.dataset.layN; if (on) { openCard.add(n); shutCard.delete(n); } else { openCard.delete(n); shutCard.add(n); } };
    cards.forEach((c, i) => {
      const hd = $(":scope > .hd", c), h = $("h3", hd) || hd.firstElementChild; c.dataset.layN = txt(h); c.classList.add("lay-card");
      const f = el("button", "lay-fold"); f.type = "button"; f.setAttribute("aria-label", "Show or hide " + txt(h)); hd.prepend(f);
      const n = c.dataset.layN; set(c, openCard.has(n) || (i === 0 && !shutCard.has(n)));
      hd.addEventListener("click", e => { const b = e.target.closest("button,a,select,input"); if (b && b !== f) return; set(c, c.classList.contains("lay-shut")); });
    });
    const bar = el("div", "lay-all"); [["Open all", true], ["Close all", false]].forEach(([t, on]) => { const b = el("button", "btn sm", t); b.type = "button"; b.onclick = () => cards.forEach(c => set(c, on)); bar.append(b); });
    bar.prepend(el("h3", "lay-h", "Tables and trends"));
    let p = cards[0]; if (p.previousElementSibling && p.previousElementSibling.matches(".grp")) p = p.previousElementSibling; p.before(bar);
  }

  /* Daily report tabs: "Station report" is shown as "SCE Report", last in the row */
  function dailyTabs(out) {
    const b = $('.dtabs [data-dtab="dsr"]', out); if (!b) return;
    const t = [...b.childNodes].find(n => n.nodeType === 3 && n.nodeValue.trim()); if (t && t.nodeValue !== "SCE Report") t.nodeValue = "SCE Report";
    if (b.nextElementSibling) b.parentElement.append(b);
  }

  function arrange(force) {
    const out = $("#out"); if (!out) return;
    try { dailyTabs(out); } catch (e) { console.warn("layout: daily tabs", e); }
    if (force) { $$(".lay-key,.lay-reg", out).forEach(e => e.remove()); $$(".lay-hide", out).forEach(e => e.classList.remove("lay-hide")); }
    try { sync(); } catch (e) { console.warn("layout: sync", e); }
    if ($(":scope > .lay-key, :scope > .lay-reg, :scope > .lay-all", out)) return;
    const step = (n, f) => { try { f(); } catch (e) { console.warn("layout: " + n, e); $$(".lay-hide", out).forEach(x => x.classList.remove("lay-hide")); } };
    const wrap = $(":scope > .kgrid-wrap", out), v = active();
    if (wrap) step("key data", () => keyData(out, wrap));
    if (v === "params") step("register", () => register(out));
    if (v === "perf" || v === "finance") step("folding", () => folding(out));
  }

  const CSS = [
    ".lay-hide{display:none!important}",
    /* header */
    "html.lay header.top{background:var(--hdr1);position:sticky;top:env(safe-area-inset-top,0px);z-index:8}html.lay header.top::after{display:none}",
    "html.lay header.top .wrap{padding-block:9px;align-items:center}html.lay .brand h1{font-size:20px;margin:0}html.lay .brand small,html.lay .brand p{display:none}html.lay .acct{margin-left:auto}",
    /* top bar: search + filters */
    "html.lay .deck{box-shadow:none;border-bottom:1px solid var(--line)}html.lay .deck .wrap{display:flex;flex-wrap:wrap;align-items:center;gap:10px 14px;padding-block:10px}html.lay .deck .search{flex:1 1 340px;background:var(--surface);border-color:#B9C2D3}html.lay .deck .seg{flex:1 1 100%;order:-1}",
    "html.lay #scopeChips,html.lay #sysChips{display:none!important}.lay-filters{display:flex;gap:10px;align-items:center;flex-wrap:wrap}.lay-filters[hidden],.lay-sel[hidden],.lay-clr[hidden],.lay-title[hidden]{display:none}",
    ".lay-sel{display:flex;align-items:center;gap:6px;font:500 13px var(--f-body);color:var(--muted)}.lay-sel select{font:600 14px var(--f-body);color:var(--ink);background:var(--surface);border:1px solid #B9C2D3;border-radius:8px;padding:9px 8px}html.lay .tg{font-size:13px}",
    /* page title */
    "html.lay .lay-title{padding-block:20px 0}.lay-title h2{margin:0;font:700 26px/1.2 var(--f-display);color:var(--ink)}.lay-title p{margin:3px 0 0;color:var(--muted);font-size:15px;max-width:75ch}",
    /* navigation */
    ".lay-nav,.lay-more{display:none!important}html.lay .seg button{font-size:14px}",
    "@media(min-width:1024px){html.lay .deck{top:52px}html.lay header.top{height:52px;box-sizing:border-box}html.lay header.top .wrap{flex-wrap:nowrap;height:52px;padding-block:0}html.lay .deck,html.lay main,html.lay #otView,html.lay .lay-title{margin-left:208px!important}html.lay .deck .seg{position:fixed;left:0;top:52px;bottom:0;width:208px;box-sizing:border-box;padding:12px 10px;flex-direction:column;flex-wrap:nowrap!important;gap:2px;background:var(--surface);border-right:1px solid var(--line);border-radius:0;overflow-y:auto!important}html.lay .lay-nav{display:block!important;font:600 12px var(--f-body);color:var(--muted);padding:14px 10px 4px}html.lay .lay-nav:first-child{padding-top:4px}html.lay .deck .seg button{border:0;justify-content:flex-start;width:100%;padding:10px;color:var(--ink);background:none;box-shadow:none;gap:10px;font-weight:500}html.lay .deck .seg button:hover{background:var(--bg)}html.lay .deck .seg button[aria-pressed=true]{background:var(--navy);color:#fff;font-weight:600}}",
    "@media(max-width:640px){html.lay header.top,html.lay .deck{position:static}html.lay .brand h1{font-size:18px}.lay-t.reg .nme{min-width:170px}html.lay .brand h1 .mw{display:none}html.lay .acct .who>b,html.lay .acct .role{display:none}html.lay header.top .btn{padding:6px 9px;font-size:12px}html.lay .segnav{display:none!important}html.lay .deck .search{flex-basis:100%}html.lay .lay-filters{display:grid;grid-template-columns:1fr 1fr;width:100%}html.lay .lay-filters[hidden]{display:none}html.lay .lay-sel{display:grid;gap:2px;font-size:12px}html.lay .lay-sel[hidden]{display:none}html.lay .lay-sel select{width:100%}html.lay .lay-clr{grid-column:1/-1}html.lay .lay-title h2{font-size:22px}html.lay .lay-title p{font-size:14px}",
    "html.lay .deck .seg{position:fixed;left:0;right:0;bottom:0;top:auto;z-index:15;height:auto;box-sizing:border-box;width:100%;display:grid;grid-template-columns:repeat(5,1fr);gap:2px;padding:5px 4px calc(5px + env(safe-area-inset-bottom,0px));background:var(--surface);border-top:1px solid var(--line);border-radius:0;margin:0}html.lay .deck .seg button{display:none;flex-direction:column;gap:3px;border:0;background:none;box-shadow:none;padding:6px 2px;font-size:11.5px;color:var(--muted);min-width:0;min-height:46px;white-space:normal;text-align:center;line-height:1.1;align-items:center;justify-content:center}html.lay .deck .seg button svg{width:20px;height:20px}html.lay .deck .seg button[data-view=params],html.lay .deck .seg button[data-view=perf],html.lay .deck .seg button[data-view=dsr],html.lay .deck .seg #tabOutages{display:flex}html.lay .deck .seg .lay-more{display:flex!important;order:9}.lay-more b{font-size:18px;line-height:20px;font-weight:400}html.lay .deck .seg button[aria-pressed=true]{color:var(--navy);background:var(--chip);font-weight:700}html.lay.lay-open .deck .seg button:not([hidden]){display:flex}html.lay.lay-open .deck .seg{box-shadow:0 -8px 30px rgba(16,24,40,.25);border-radius:14px 14px 0 0}html.lay body{padding-bottom:70px}}",
    /* calmer section headings, tiles and cards */
    "html.lay .grp{background:none;padding:10px 0 2px;letter-spacing:0;text-transform:none;font:700 17px var(--f-display);color:var(--ink)}html.lay .grp::before{width:4px;height:16px;border-radius:2px}html.lay .ot-h{letter-spacing:0;text-transform:none;font-size:17px;color:var(--ink)}html.lay .tag{letter-spacing:0;text-transform:none;font-size:11.5px}",
    "html.lay .card{border-top-width:1px;box-shadow:none;border-color:var(--line)}html.lay .kp,html.lay details.lib,html.lay .adm-sec,html.lay .diag{box-shadow:none;border-color:var(--line)}",
    "html.lay .tile{background:var(--surface);color:var(--ink);box-shadow:none;border:1px solid var(--line);border-radius:10px}html.lay .tile .k,html.lay .tile .r,html.lay .tile .v small{color:var(--muted)}html.lay .tile .k{font-size:13px;letter-spacing:0}html.lay .tile .r{font-size:12px}html.lay .tile .v{color:var(--ink);font-family:var(--f-display)}html.lay .tile.bad .st2{background:var(--bad-bg);color:var(--bad)}html.lay .tile.good .st2{background:var(--ok-bg);color:var(--ok)}",
    "html.lay .kp .hd{background:none;border-bottom:1px solid var(--line)}html.lay .kp h3{color:var(--ink)}html.lay .kp h3 .unit{color:var(--muted)}html.lay .kp .per{background:var(--chip);color:var(--muted)}html.lay .kc b{font-family:var(--f-body)}html.lay .kc.s1,html.lay .kc.s2{background:var(--bg)}html.lay .kc.stg.s1,html.lay .kc.stg.s2,html.lay .kc.stn{background:var(--chip)}",
    "html.lay .chart{max-width:860px}",
    /* key data */
    ".lay-key,.lay-reg{display:grid;grid-template-columns:minmax(0,1fr);gap:10px;min-width:0}.lay-h{margin:12px 0 0;font:700 18px var(--f-display);color:var(--ink)}.lay-sub,.lay-wait{margin:0;color:var(--muted);font-size:14px}.lay-bar{display:flex;align-items:center;gap:10px;flex-wrap:wrap}.lay-leg{margin:0 auto 0 0;display:flex;gap:6px 16px;flex-wrap:wrap;font-size:14px;color:var(--ink)}.lay-leg .lg{color:var(--muted)}.lay-leg .lg::before{content:'';display:inline-block;width:10px;height:10px;border-radius:50%;margin-right:6px;background:var(--ok)}.lay-leg .lg.bad::before{background:var(--bad)}",
    ".lay-sw{display:inline-flex;border:1px solid #B9C2D3;border-radius:8px;overflow:hidden}.lay-sw button{border:0;background:var(--surface);color:var(--ink);font:600 13px var(--f-body);padding:7px 14px;cursor:pointer}.lay-sw button[aria-pressed=true]{background:var(--navy);color:#fff}",
    ".lay-tiles{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}@media(max-width:900px){.lay-tiles{grid-template-columns:repeat(2,minmax(0,1fr))}}.lay-tile{display:grid;gap:3px;align-content:start;text-align:left;border:1px solid var(--line);border-radius:10px;background:var(--surface);padding:12px 14px;cursor:pointer;font:13px var(--f-body);color:var(--muted)}.lay-tile:hover{border-color:var(--navy)}.lay-tile .k{font-weight:600;font-size:14px;color:var(--ink)}.lay-tile strong{font:700 28px/1.15 var(--f-display);color:var(--ink);font-variant-numeric:tabular-nums}.lay-tile strong small{font:500 13px var(--f-body);color:var(--muted)}.lay-tile .s{font-weight:600}.lay-tile.bad .s{color:var(--bad)}.lay-tile.good .s{color:var(--ok)}",
    ".lay-coal{grid-column:1/-1;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px 28px}.lay-coal>.k{grid-column:1/-1}.lay-coal .cp{display:grid;gap:3px;align-content:start;min-width:0}.lay-coal .cp+.cp{border-left:1px solid var(--line);padding-left:28px}.lay-coal .ck{font-weight:600;color:var(--ink)}.lay-coal .cl{display:flex;flex-wrap:wrap;justify-content:space-between;gap:0 12px;border-top:1px solid var(--grid);padding-top:4px;margin-top:2px}.lay-coal .cl b{font-weight:600;color:var(--ink);font-variant-numeric:tabular-nums;white-space:nowrap}@media(max-width:640px){.lay-coal{grid-template-columns:minmax(0,1fr);gap:12px}.lay-coal .cp+.cp{border-left:0;padding-left:0;border-top:1px solid var(--line);padding-top:12px}}",
    ".lay-tw{background:var(--surface);border:1px solid var(--line);border-radius:10px;overflow-x:auto}.lay-t{width:100%;border-collapse:collapse;font:14px var(--f-body);color:var(--ink)}.lay-t th{font-weight:600;color:var(--muted);text-align:left;padding:10px;border-bottom:1px solid var(--line);white-space:nowrap;font-size:13px}.lay-t .n{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}.lay-t td{padding:9px 10px;border-bottom:1px solid var(--grid);vertical-align:top}.lay-t td b{font-weight:500}.lay-t .main b{font-weight:700}.lay-t th.main{color:var(--ink)}.lay-t .c2,.lay-t .c5{background:var(--bg)}.lay-t .c6{background:var(--chip)}.lay-t .nil{color:#8A94A8}.lay-t td small,.lay-t td em{display:block;font:12px var(--f-body);color:var(--muted)}.lay-t td.bad b,.lay-t td.bad .gp{color:var(--bad)}.lay-t td.good .gp{color:var(--ok)}",
    ".lay-t tr.g th{background:var(--surface);color:var(--navy);font:700 15px var(--f-display);padding-top:18px}.lay-t tr.p{cursor:pointer}.lay-t.reg tr.p:not(.can){cursor:default}.lay-t tr.p:hover td{background:var(--hl)}.lay-t .nme button,.lay-t .nme>div{border:0;background:none;padding:0;font:600 14px var(--f-body);color:var(--ink);text-align:left;cursor:inherit}.lay-t .nme small{display:inline;margin-left:6px}.lay-t:not(.reg) .nme button::before{content:'\\203A';display:inline-block;width:14px;color:var(--muted);font-weight:700}.lay-t tr.open .nme button::before{transform:rotate(90deg);width:10px;margin-right:4px}.lay-t:not(.reg) .nme em{margin-left:14px}.lay-t tr.det>td{background:var(--bg);padding:12px 14px 16px}.lay-t tr.det h4{margin:0 0 8px;font:600 14px var(--f-body)}.lay-t tr.det p{margin:8px 0 0;color:var(--muted);font-size:13px}.lay-t.reg tr.same .nme button,.lay-t.reg tr.same .nme>div{font-weight:400;color:var(--muted)}.lay-t.reg .tx{max-width:260px}.lay-t.reg .src{font-size:11.5px;max-width:420px}.lay-t button:focus-visible,.lay-tile:focus-visible,.lay-sw button:focus-visible,.lay-sys summary:focus-visible,.lay-fold:focus-visible{outline:2px solid var(--gold);outline-offset:2px}",
    ".lay-sys{border:1px solid var(--line);border-radius:10px;background:var(--surface)}.lay-sys summary{display:flex;align-items:center;gap:14px;padding:12px 14px;cursor:pointer;list-style:none;font-size:13px;color:var(--muted)}.lay-sys summary::-webkit-details-marker{display:none}.lay-sys summary b{font:600 16px var(--f-display);color:var(--ink);flex:0 1 auto;margin-right:auto}.lay-sys summary::before,.lay-fold::before{content:'\\203A';font:700 20px/1 var(--f-body);color:var(--muted);display:inline-block;width:12px}.lay-sys[open] summary::before,.lay-card:not(.lay-shut) .lay-fold::before{transform:rotate(90deg)}.lay-sys .bad{color:var(--bad);font-weight:600}.lay-sys .lay-tw{border-width:1px 0 0;border-radius:0 0 10px 10px}",
    ".lay-all{display:flex;gap:8px;align-items:center}.lay-all .lay-h{margin:8px auto 0 0}.lay-fold{border:0;background:none;padding:2px 0;cursor:pointer;width:18px}html.lay .lay-card>.hd{cursor:pointer;justify-content:flex-start}html.lay .lay-card>.hd>:last-child:not(.lay-fold){margin-left:auto}.lay-card.lay-shut>:not(.hd){display:none!important}",
    "@media(max-width:640px){.lay-tile strong{font-size:23px}.lay-tile{padding:10px 11px}.lay-t:not(.reg) thead{display:none}.lay-t:not(.reg),.lay-t:not(.reg) tbody{display:block}.lay-t:not(.reg) tr{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));border-bottom:1px solid var(--grid)}.lay-t:not(.reg) tr.g th{grid-column:1/-1;border:0}.lay-t:not(.reg) td{border:0;background:none!important}.lay-t:not(.reg) tr.p>td{display:none}.lay-t:not(.reg) tr.p>td.nme{display:block;grid-column:1/3;order:-2;white-space:normal}.lay-t:not(.reg) tr.p>td.main{display:block;order:-1}.lay-t:not(.reg) tr.open>td{display:block;text-align:left}.lay-t:not(.reg) tr.open>td.nm{grid-column:1/-1;order:9}.lay-t:not(.reg) tr.open>td[data-l]:not(.nm)::before,.lay-t:not(.reg) tr.open>td.nm::before{content:attr(data-l);display:block;font-size:12px;color:var(--muted)}.lay-t:not(.reg) tr.det{display:block}.lay-t:not(.reg) tr.det>td{display:block}.lay-t:not(.reg) tr.det table tr{display:table-row}.lay-t:not(.reg) tr.det thead{display:table-header-group}.lay-t:not(.reg) tr.det tbody{display:table-row-group}.lay-sys summary{gap:10px}}",
    "@media print{html.lay .deck,.lay-bar .btn,.lay-sw{display:none!important}html.lay main,html.lay .lay-title{margin-left:0!important}html.lay header.top{position:static}}"
  ].join("\n");

  function start() {
    if (!$("#out") || !$(".deck .seg")) return;
    const st = el("style"); st.id = "ssc-layout"; st.textContent = CSS; document.head.append(st);
    document.documentElement.classList.add("lay"); if (!frame()) return;
    new MutationObserver(() => arrange()).observe($("#out"), { childList: true });
    const o = new MutationObserver(() => { try { sync(); } catch (e) { /* keep the app usable */ } });
    [".deck .seg", "#scopeChips", "#sysChips"].forEach(s => { const n = $(s); if (n) o.observe(n, { subtree: true, childList: true, attributes: true, attributeFilter: ["aria-pressed", "hidden", "style"] }); });
    arrange(); feedCoal();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
/* Monthly finance add-on (finance-report.js, in the same folder as this file) */
(function () { "use strict"; const me = document.currentScript, s = document.createElement("script"); s.src = new URL("finance-report.js", me ? me.src : new URL("../", location.href)).href; s.onerror = () => console.warn("finance-report.js is missing"); document.head.append(s); })();
/* NTPC company results add-on (ntpc-results.js, in the same folder as this file) */
(function () { "use strict"; const me = document.currentScript, s = document.createElement("script"); s.src = new URL("ntpc-results.js", me ? me.src : new URL("../", location.href)).href; s.onerror = () => console.warn("ntpc-results.js is missing"); document.head.append(s); })();
/* Commercial & grid terminology add-on (commercial-terms.js, in the same folder as this file) */
(function () { "use strict"; const me = document.currentScript, s = document.createElement("script"); s.src = new URL("commercial-terms.js", me ? me.src : new URL("../", location.href)).href; s.onerror = () => console.warn("commercial-terms.js is missing"); document.head.append(s); })();

/* Ash & gypsum, Plant data and tabular search add-on (plant-data.js, in the same folder as this file) */
(function () { "use strict"; const me = document.currentScript, s = document.createElement("script"); s.src = new URL("plant-data.js", me ? me.src : new URL("../", location.href)).href; s.onerror = () => console.warn("plant-data.js is missing"); document.head.append(s); })();
