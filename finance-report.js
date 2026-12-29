/* Simhadri Station Compendium - monthly finance add-on (ORT Finance Presentation).
   Upload tab        : reads the monthly ORT finance PDF on this device, shows every value for review, then saves it.
   O&M & finance tab : monthly summary, month picker and month-wise trend above the ORT tables.
   Key data tab      : PBT and net O&M savings / (loss) with history.
   Each month is kept as nine "ORT - ..." tables. To remove the add-on, delete this file. */
(function () {
  "use strict";
  if (window.SSC_FIN) return;
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const isN = v => typeof v === "number" && isFinite(v), r2 = v => Math.round(v * 100) / 100;
  const num = v => isN(v) ? v : (v === "" || v == null || !isFinite(String(v).replace(/,/g, "")) ? null : +String(v).replace(/,/g, ""));
  const fmt = (v, d = 2) => isN(v) ? (v < 0 ? "\u2212" : "") + Math.abs(v).toLocaleString("en-IN", { minimumFractionDigits: d, maximumFractionDigits: d }) : "\u2013";
  const rs = v => (v < 0 ? "\u2212" : "") + "\u20b9" + fmt(Math.abs(v)) + " Cr";
  const S = () => { try { return state; } catch (e) { return null; } }; /* the app's own record store */
  const view = () => { const b = $('.seg button[aria-pressed="true"]'); return b ? b.dataset.view || "" : ""; };

  /* ---------- months ---------- */
  const M = (y, m) => ({ y, m, key: y + "-" + String(m + 1).padStart(2, "0"), name: MON[m] + " " + y });
  const prevM = p => p.m ? M(p.y, p.m - 1) : M(p.y - 1, 11);
  const fy = p => { const a = p.m >= 3 ? p.y : p.y - 1; return a + "-" + String(a + 1).slice(2); };
  const ytdL = p => "FY " + fy(p) + " YTD (Apr" + (p.m === 3 ? "" : "\u2013" + MON[p.m]) + ")", monL = p => MON[p.m] + "-" + p.y + " (month)";
  const last = p => new Date(Date.UTC(p.y, p.m + 1, 0)).getUTCDate();

  /* ---------- the nine tables: [stored row name, pattern on the slide] ---------- */
  const T = [
    { k: "perf", head: "Financial performance", slide: "slide 2", ord: 10, t: p => `ORT \u2013 Financial performance upto ${p.name} (\u20b9 Cr)`, c: p => ["Item", "Upto " + p.name, "Upto " + MON[p.m] + " " + (p.y - 1)],
      r: [["Capacity charge", /^capacity charge/], ["Incentive / (disincentive)", /incentive/], ["Total AFC recovered", /total afc/], ["Fixed expenditure", /fixed exp/], ["AFC contribution (A)", /afc contribution a/], ["Variable charge", /variable charge/], ["Variable cost", /variable cost/], ["Fuel contribution (B)", /fuel contribution/], ["Profit from solar", /solar/], ["PY tariff impact (C)", /py tariff/], ["One-off items (D)", /one off/], ["PBT (A+B+C+D incl. solar)", /^pbt|profit before/]] },
    { k: "oneoff", head: "One-off items & PY tariff adjustments", slide: "slide 2", ord: 11, t: p => `ORT \u2013 One-off items & PY tariff adjustments upto ${p.name} (\u20b9 Cr)`, c: p => ["Item", "Upto " + p.name, "Upto " + MON[p.m] + " " + (p.y - 1)],
      r: [["One-off: Non-tariff income sharing \u2013 CY", /non tariff/], ["One-off: Other adjustment \u2013 CY", /other adjustment/], ["One-off: Income tax recoverable", /income tax/], ["One-off: Rebate to customers", /rebate/], ["One-off: Internal consumption", /internal cons/], ["One-off: Provision written back (tariff adj only)", /written back/], ["One-off: Income from trading of ESCerts / fly ash", /escert|trading/], ["One-off: Surcharge from customers", /surcharge/], ["One-off: Other finance charges", /finance charges/], ["One-off: Provisions", /^provisions/], ["One-off: Other income", /other income/], ["One-off: Regulatory income / (exp)", /regulatory/], ["One-off items \u2013 total (D)", /total/], ["PY: Variable charges + FPA + UI + others", /variable charges/], ["PY: Capacity charges fixed", /capacity charges/], ["PY: Interest from customers", /interest from/], ["PY: Fuel consumption", /fuel cons/], ["PY: Other adjustment (incl. water charges)", /other adj/], ["PY tariff impact \u2013 total (C)", /total/]] },
    { k: "fuel", head: "Fuel contribution analysis", slide: "slide 3", ord: 12, t: p => `ORT \u2013 Fuel contribution analysis upto ${p.name} (\u20b9 Cr)`, c: p => ["Head", "Upto " + p.name, "Upto " + MON[p.m] + " " + (p.y - 1)],
      r: [["Energy charges \u2013 CY", /energy charges/], ["Compensation", /compensation/], ["RRAS", /rras|tras/], ["Power trading", /power trading/], ["AGC", /agc/], ["SCED", /sced/], ["Heat rate & oil sharing", /oil sharing/], ["UI", /^ui|dsm/], ["Total variable charges", /total variable/], ["Cost of coal / gas", /cost of coal/], ["Cost of oil", /cost of oil/], ["Cost of limestone", /limestone/], ["Cost of other fuel", /other fuel/], ["Variable cost", /variable cost/], ["Fuel contribution (CY)", null]] },
    { k: "oper", head: "Operational parameter impact", slide: "slide 4", ord: 13, t: p => `ORT \u2013 Operational parameter impact upto ${p.name} (\u20b9 Cr)`, c: () => ["Particular", "Unit", "Stage-I", "Stage-II", "Total"], u: 1,
      r: [["Normative heat rate", /normative hr/, "kcal/kWh"], ["Actual heat rate", /actual hr/, "kcal/kWh"], ["Impact of HR", /impact of hr/, "\u20b9 Cr"], ["Normative APC", /normative apc/, "%"], ["Actual APC", /actual apc/, "%"], ["Impact of APC", /impact of apc/, "\u20b9 Cr"], ["Normative Sp. oil", /normative sp/, "ml/kWh"], ["Actual Sp. oil", /actual sp/, "ml/kWh"], ["Impact of Sp. oil", /impact of sp/, "\u20b9 Cr"], ["Total (loss) / savings", /total loss/, "\u20b9 Cr"], ["Sharing with beneficiaries", /sharing/, "\u20b9 Cr"], ["Compensation received", /compensation/, "\u20b9 Cr"], ["Net (loss) / savings", /net loss/, "\u20b9 Cr"]] },
    { k: "om", head: "O&M recovery", slide: "slide 5", ord: 14, t: p => `ORT \u2013 O&M recovery upto ${p.name} (\u20b9 Cr)`, c: p => ["Description", "Unit", p.name + " (month)", "Upto " + p.name, "Upto " + prevM(p).name], u: 1,
      r: [["Capacity Stage-I & II", /^capacity/, "MW"], ["Recovery rate \u2013 Stage-I & II", /recovery rate/, "Lakh/MW"], ["Stage-I & II recovery", /^stage/, "\u20b9 Cr"], ["FGD O&M recovery", /fgd/, "\u20b9 Cr"], ["O&M as per CERC regulation (A)", /cerc/, "\u20b9 Cr"], ["Reimbursements as per actual (B)", /reimbursement/, "\u20b9 Cr"], ["Energy sales \u2013 ash transportation (C)", /ash transport/, "\u20b9 Cr"], ["Total recoveries (A+B+C)", /total recover/, "\u20b9 Cr"], ["Employee cost", /employee/, "\u20b9 Cr"], ["Repair and maintenance", /repair/, "\u20b9 Cr"], ["Station overheads", /overhead/, "\u20b9 Cr"], ["CC expenses", /cc exp/, "\u20b9 Cr"], ["Gross O&M expenses (D)", /gross/, "\u20b9 Cr"], ["Net savings / (loss) (A+B+C\u2212D)", /net saving/, "\u20b9 Cr"], ["Reimb.: Water charges", /water/, "\u20b9 Cr"], ["Reimb.: RLDC charges", /rldc/, "\u20b9 Cr"], ["Reimb.: Security expenses", /security/, "\u20b9 Cr"], ["Reimb.: Subtotal", /subtotal|sub total/, "\u20b9 Cr"]] },
    { k: "rm", head: "Repair & maintenance vs budget", slide: "slide 6", ord: 15, t: p => `ORT \u2013 Repair & maintenance vs budget upto ${p.name} (\u20b9 Cr)`, c: p => ["Particulars", "Budget FY " + fy(p).slice(2), "Budget upto " + MON[p.m], "Actual upto " + MON[p.m], "Variance (Budget \u2212 Actual)", "Actual upto " + last({ y: p.y - 1, m: p.m }) + "." + String(p.m + 1).padStart(2, "0") + "." + (p.y - 1)],
      r: [["Routine: Material cost", /material/], ["Routine: Contractor & others", /contractor/], ["Total \u2013 routine maintenance", /total routine/], ["Overhauling: Material cost", /material/], ["Overhauling: Material cost cap OH", /material cost cap/], ["Overhauling: Contractor & others", /contractor/], ["Overhauling: Contractor & others cap OH", /contractor.*cap/], ["Total \u2013 overhauling", /total overhaul/], ["Buildings & oth: Material cost", /material/], ["Buildings & oth: Contractor & others", /contractor/], ["Total \u2013 buildings & others", /total build/], ["Township: Material cost", /material/], ["Township: Contractor & others", /contractor/], ["Total \u2013 township", /total t/], ["Total R&M cost", /total r m/]] },
    { k: "soh", head: "Station overhead vs budget", slide: "slides 7\u20139", ord: 16, t: p => `ORT \u2013 Station overhead vs budget upto ${p.name} (\u20b9 Cr)`, c: p => ["Head", ...T[5].c(p).slice(1)],
      r: [["Reimb.: Water charges", /water/], ["Reimb.: Security expenses", /security/], ["Reimb.: Ash utilisation \u2013 fly ash transportation (net of reserve)", /transportation/], ["Reimb.: RLDC fees & charges", /rldc/], ["Reimbursable \u2013 subtotal", /sub total/], ["Statutory: CSR expenses (incl. transfer from education exp)", /csr/], ["Statutory: Ash utilisation \u2013 other than transportation", /than transp/], ["Statutory: Energy conservation & environment mgmt", /energy cons/], ["Statutory \u2013 subtotal", /sub total/], ["Uncontrollable: Insurance", /insurance/], ["Uncontrollable: Rates & taxes", /rates/], ["Uncontrollable \u2013 subtotal", /sub total/], ["Controllable: Power charges", /power/], ["Controllable: Chemicals & stores consumed", /chemical/], ["Controllable: Inland travelling", /inland/], ["Controllable: Hiring of vehicles (excl. running exp)", /hiring of/], ["Controllable: Legal & professional consultancy", /legal/], ["Controllable: Horticulture", /horti/], ["Controllable: Entertainment", /entertain/], ["Controllable: Transit hostel (guest house)", /transit/], ["Controllable: Transport vehicle & hiring", /transport veh/], ["Controllable: Others misc.", /others misc/], ["Controllable \u2013 subtotal", /sub total/], ["Non-MoU: Unserviceable fixed asset written off", /unserviceable/], ["Non-MoU: Interest payable to customers", /interest/], ["Non-MoU \u2013 subtotal", /sub total/], ["Total station overhead", null]] },
    { k: "spares", head: "O&M spares & non-moving inventory", slide: "slide 10", ord: 17, t: p => `ORT \u2013 O&M spares & non-moving inventory, ${p.name} (\u20b9 Cr)`, c: p => ["Particular", p.name, prevM(p).name, "Opening 01.04." + fy(p).slice(0, 4)],
      r: [["O&M spares balance"], ["Norm (\u20b97 lakh/MW)"], ["Excess over norm"], ["Non-moving inventory (NMI)"], ["Critical spares"], ["Total NMI"]] },
    { k: "comm", head: "Fuel commercial activities status", slide: "slide 11", ord: 18, t: p => `ORT \u2013 Fuel commercial activities status, ${p.name}`, c: p => ["Activity", "Dept", "Deadline", "Status " + p.name], text: 1, r: [] }
  ];
  const tb = k => T.find(t => t.k === k), ncol = t => t.c(M(2026, 10)).length - 1 - (t.u ? 1 : 0);

  /* ---------- PDF reading: text with positions -> rows and columns ---------- */
  let lib = null;
  async function pdfjs() {
    if (window.pdfjsLib) return window.pdfjsLib;
    const L = window.LOCAL_LIBS || { pdf: "vendor/pdf.min.js", pdfw: "vendor/pdf.worker.min.js" };
    lib = lib || new Promise((ok, no) => { const s = el("script"); s.src = L.pdf; s.onload = ok; s.onerror = () => { lib = null; no(Error("The PDF reader didn't load. Check the connection and try again.")); }; document.head.append(s); });
    await lib; window.pdfjsLib.GlobalWorkerOptions.workerSrc = L.pdfw; return window.pdfjsLib;
  }
  async function readPages(file) {
    const doc = await (await pdfjs()).getDocument({ data: new Uint8Array(await file.arrayBuffer()), isEvalSupported: false }).promise, out = [];
    for (let i = 1; i <= doc.numPages; i++) {
      const pg = await doc.getPage(i), vp = pg.getViewport({ scale: 1 }), tc = await pg.getTextContent(), k = 1000 / vp.width, w = [];
      tc.items.forEach(it => { /* one entry per word, page width scaled to 1000 */
        if (!it.str.trim()) return; const [x, y] = vp.convertToViewportPoint(it.transform[4], it.transform[5]), cw = it.width / it.str.length; let m; const re = /\S+/g;
        while ((m = re.exec(it.str))) w.push({ s: m[0], x: (x + m.index * cw) * k, r: (x + (m.index + m[0].length) * cw) * k, y: y * k });
      });
      out.push({ w: glue(w), h: vp.height * k, n: i, text: tc.items.map(x => x.str).join(" ").replace(/\s+/g, " ") });
    }
    doc.destroy(); return out;
  }
  function glue(w) { /* re-join words the PDF splits into pieces, e.g. "(" "2.79" ")" */
    w.sort((a, b) => Math.abs(a.y - b.y) > 2 ? a.y - b.y : a.x - b.x); const o = [];
    w.forEach(t => { const p = o[o.length - 1]; if (p && Math.abs(p.y - t.y) <= 2 && t.x - p.r < 1.2 && t.x - p.r > -3 && /^[(\-\u2212\d.,)%]+$/.test(p.s + t.s)) { p.s += t.s; p.r = t.r; } else o.push({ ...t }); }); return o;
  }
  const NUM = /^[(\-\u2212]?\s*\d[\d,]*(\.\d+)?\)?%?$/, DASH = /^[-\u2013\u2212]$/;
  const val = s => { const n = parseFloat(s.replace(/[(),%\u2212-]/g, "")); return /^[(\-\u2212]/.test(s) && n ? -n : n; };
  const norm = s => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  function grid(words, n) { /* -> [{label, v[n]}] top to bottom */
    const lines = []; words.slice().sort((a, b) => a.y - b.y).forEach(t => { const l = lines[lines.length - 1]; if (l && t.y - l.y <= 4) l.w.push(t); else lines.push({ y: t.y, w: [t] }); });
    const nums = lines.flatMap(l => { const q = l.w.filter(t => NUM.test(t.s)); return q.some(t => /\.\d/.test(t.s)) ? q.filter(t => /\.\d/.test(t.s)) : []; }).map(t => (t.x + t.r) / 2).sort((a, b) => a - b);
    if (nums.length < n) return [];
    const cut = nums.slice(1).map((x, i) => [x - nums[i], (x + nums[i]) / 2]).sort((a, b) => b[0] - a[0]).slice(0, n - 1).map(c => c[1]).sort((a, b) => a - b);
    const col = t => { const c = (t.x + t.r) / 2; let i = 0; while (i < cut.length && c > cut[i]) i++; return i; };
    const left = nums[0] - 32, rows = [], stray = []; let pend = [];
    lines.forEach(l => {
      const lab = [], v = Array(n).fill(null); let any = false;
      l.w.sort((a, b) => a.x - b.x).forEach(t => { const c = (t.x + t.r) / 2; if (c > left && NUM.test(t.s)) { v[col(t)] = val(t.s); any = true; } else if (c > left && DASH.test(t.s)) { v[col(t)] = 0; any = true; } else lab.push(t.s); });
      const s = lab.join(" "); const up = rows[rows.length - 1]; if (!any) { if (s && up && !up.label && l.y - up.y < 14) up.own = up.label = norm(s); /* label printed slightly below its figures */ else if (s) pend.push({ s, y: l.y }); return; }
      if (!s) { const c = v.filter(isN).length; if (c > 1 && !(pend.length && l.y - pend[pend.length - 1].y < 14)) { rows.push({ y: l.y, own: "", label: "", v }); pend = []; } else if (c > 1) { rows.push({ y: l.y, own: "", label: norm(pend.map(p => p.s).join(" ")), v }); pend = []; } else stray.push({ y: l.y, v }); return; }
      const near = pend.filter(p => l.y - p.y < 40).map(p => p.s); rows.push({ y: l.y, own: norm(s), label: norm(near.join(" ") + " " + s), v }); pend = [];
    });
    stray.forEach(s => s.v.forEach((x, i) => { if (x === null) return; const r = rows.filter(r => r.v[i] === null && Math.abs(r.y - s.y) < 26).sort((a, b) => Math.abs(a.y - s.y) - Math.abs(b.y - s.y))[0]; if (r) r.v[i] = x; }));
    return rows;
  }
  function take(t, rows) { /* match the slide rows, in order, to the stored row names */
    let at = 0; return t.r.map(([name, re, unit]) => {
      let v = Array(ncol(t)).fill(null);
      if (re) for (let i = at; i < rows.length; i++) if (re.test(rows[i].own) || re.test(rows[i].label)) { v = rows[i].v; at = i + 1; break; }
      return [name, ...(t.u ? [unit] : []), ...v];
    });
  }
  const find = (pg, re) => pg.w.find(t => re.test(t.s));

  function parse(pages) {
    const all = pages.map(p => p.text).join(" "), D = {}, warn = [], ok = [];
    const mm = all.match(/ORT\s+([A-Z][a-z]{2})[a-z]*\s*[-'\u2019 ]\s*(\d{2,4})/) || all.match(/Upto\s+([A-Z][a-z]{2})[a-z]*\s+(\d{4})/i);
    if (!mm || MON.indexOf(mm[1]) < 0) throw Error("This doesn't look like the ORT Finance Presentation: no month such as \u201cORT Nov-26\u201d was found.");
    const p = M(+mm[2] < 100 ? 2000 + +mm[2] : +mm[2], MON.indexOf(mm[1]));
    const page = re => pages.find(x => re.test(x.text)), body = pg => pg ? pg.w.filter(t => t.y < pg.h * .93) : [];
    T.forEach(t => { D[t.k] = take(t, []); });
    let pg = page(/Financial Performance[\s\S]*Capacity Charge/i);
    if (pg) { const h = find(pg, /^One-off$/i), all1 = pg.w.filter(t => /^One-off$/i.test(t.s)).sort((a, b) => b.x - a.x)[0] || h, x = all1 ? all1.x - 40 : 500; /* right-hand tables start left of their centred heading */
      const rt = pg.w.filter(t => /^(Rebate|Surcharge)$/.test(t.s)).map(t => t.x), split = rt.length ? Math.min(...rt) - 4 : x;
      D.perf = take(T[0], grid(body(pg).filter(t => t.x < split), 2)); D.oneoff = take(T[1], grid(body(pg).filter(t => t.x >= split), 2)); }
    if ((pg = page(/Fuel Contribution Analysis/i))) { const g = grid(body(pg), 2); D.fuel = take(T[2], g); const en = g.findIndex(r => /energy charges/.test(r.own)), top = g.slice(0, Math.max(0, en)).find(r => r.v.every(isN) && !r.v.every(x => Number.isInteger(x) && x > 2000 && x < 2100)); if (top) D.fuel[14] = [D.fuel[14][0], ...top.v]; }
    if ((pg = page(/Operational Parameter/i))) D.oper = take(T[3], grid(body(pg), 3));
    if ((pg = page(/O\s*&\s*M Recovery/i))) D.om = take(T[4], grid(body(pg), 3));
    if ((pg = page(/Repair\s*&\s*Maintenance[\s\S]*ROUTINE/i))) D.rm = take(T[5], grid(body(pg), 5));
    const so = pages.filter(x => /Station Overhead Details/i.test(x.text)); if (so.length) D.soh = take(T[6], so.flatMap(x => grid(body(x), 5)));
    if ((pg = pages.find(x => /Uncontrol/i.test(x.text) && !/Details/i.test(x.text)))) { const r = grid(body(pg), 5).filter(r => /total/.test(r.label)).pop(); if (r) D.soh[26] = [D.soh[26][0], ...r.v]; }
    if ((pg = page(/Non-?\s*Moving Inventory/i))) {
      const a = find(pg, /^NMI$/), x = a ? a.x - 8 : 1000, per = find(pg, /^Period$/), y = per ? per.y - 6 : pg.h, L = grid(body(pg).filter(t => t.x < x && t.y < y), 5), R = grid(body(pg).filter(t => t.x >= x && t.y < y), 2);
      const g = (l, re) => (l.find(r => re.test(r.own)) || { v: [] }).v, s = g(L, /spares/), n = g(L, /norm/), e = g(L, /excess/), z = v => isN(v) ? v : null, nm = [/^nmi/, /critical/, /total/].map(q => g(R, q));
      const o = z(s[0]), nn = z(n[2]); D.spares = [[z(s[2]), z(s[1]), o], [nn, z(n[1]), nn], [z(e[2]), z(e[1]), isN(o) && isN(nn) ? r2(o - nn) : null], ...nm.map(v => [z(v[0]), z(v[1]), ""])].map((v, i) => [T[7].r[i][0], ...v]);
      if (per) { const H = grid(body(pg).filter(t => t.y > y), 5).find(r => /spares/.test(r.own)), hd = pg.w.filter(t => /^Mar'?\s*\d\d$/.test(t.s) && t.y > y).sort((a, b) => a.x - b.x).map(t => t.s); if (H && hd.length === 4) D.trend = hd.map((h, i) => h + " " + fmt(H.v[i])).join(", "); }
    }
    if ((pg = page(/Fuel Commercial Activities/i))) D.comm = commercial(pg);
    if (isN(D.oneoff[15][1]) && D.oneoff[15][2] === null) D.oneoff[15][2] = 0; /* left blank on the slide when nil */
    signs(D, warn); checks(D, p, warn, ok);
    return { p, D, warn, ok };
  }
  function commercial(pg) {
    const h = pg.w.filter(t => /^[A-Z][a-z]{2}['\u2019]\d{4}$/.test(t.s)).sort((a, b) => a.y - b.y)[0], x = h ? h.x - 70 : 680;
    const lines = []; pg.w.filter(t => t.x > x && (!h || t.y > h.y + 3)).sort((a, b) => a.y - b.y).forEach(t => { const l = lines[lines.length - 1]; if (l && t.y - l.y <= 3) l.w.push(t); else lines.push({ y: t.y, w: [t] }); });
    let s = lines.map(l => l.w.sort((a, b) => a.x - b.x).map(t => t.s).join(" ")).join(" ");
    const eat = (re, f) => { const m = s.match(re); if (!m) return ""; s = s.slice(m.index + m[0].length); return f(m); };
    const dt = d => { const [a, b, c] = d.split(/[-.]/); return +a + " " + MON[b - 1] + " " + c; }, DT = "(\\d{1,2}[-.]\\d{2}[-.]\\d{4})", pc = v => String(+v), pend = (w, x) => m => `${+m[1]} ${w}; ${+m[2]} pending${x}`;
    const done = m => "Done " + dt(m[1]), ex = " (excl. NTPC, DIs & DOs)", cp = c => new RegExp("Total " + c + "\\D*(\\d+)\\D*Pending\\D*(\\d+)");
    const v = [eat(RegExp(DT), done), eat(RegExp(DT), done), eat(/Total Cases\D*(\d+)\D*([\d.]+)\s*%[\s\S]*?([\d.]+)\s*%/, m => `${+m[1]} cases; ${pc(m[2])}% on time, ${pc(m[3])}% pending`), eat(RegExp(DT), done), eat(RegExp("Total Invoices\\D*(\\d+)\\D*([\\d.]+)\\s*%[\\s\\S]*?" + DT), m => `${+m[1]} invoices; ${pc(m[2])}% done by ${dt(m[3])}`), eat(/Total Invoices\D*(\d+)\D*([\d.]+)\s*%/, m => `${+m[1]} invoices; ${pc(m[2])}% done by deadline`), eat(cp("Rakes"), pend("rakes", ex)), eat(cp("Rakes"), pend("rakes", ex)), eat(cp("Cases"), pend("cases", " (excl. NTPC, DIs, DOs & FOR)")), eat(cp("Cases"), pend("cases", "")), eat(/([A-Z][a-z]+)['\u2019]\s*(\d{4})/, m => "Received upto " + m[1].slice(0, 3) + " " + m[2]), eat(RegExp("Parking of\\s*([\\d,]+(?:\\.\\d+)?)[\\s\\S]*?" + DT), m => fmt(+m[1].replace(/,/g, "")) + " MT pending as on " + dt(m[2]))];
    const fyr = [...pg.text.matchAll(/(20\d\d)\s*-\s*(\d\d)\s*\(cumulative\)/g)].map(m => m[1] + "-" + m[2]), vf = (pg.text.match(/FY\s*(20\d\d)\s*-\s*(\d\d)/) || []).slice(1).join("-"), dc = (pg.text.match(/ZFMDCNOTE\s*\(([\d-]+)\)/) || [, ""])[1];
    return [["Inputs for Form-15", "FM / Chemistry / EEMG", "Upto 28th of month"], ["Inputs for Form-16A", "EEMG", "Upto 28th of month"], ["Accounting for receipts", "FM", "Upto 2nd of next month"], ["Consumption booking", "EEMG", "Upto 2nd of next month"], ["Coal / freight invoices (excl. Div-In) parking in SAP", "FM", "Upto 7th of next month"], ["Div-In coal / freight invoices parking in SAP", "FM", "Upto 3rd of next month"], [`Quality results in SAP \u2013 FY ${fyr[0] || "current"} (cum.)`, "Chemistry", "30 days after rake loading"], [`Quality results in SAP \u2013 FY ${fyr[1] || "previous"} (cum.)`, "Chemistry", "30 days after rake loading"], [`Valuation upload & grade-variation parking (ZFMGRADEPROV) FY ${vf}`, "FM", "25th of next month"], [`Debit / credit note confirmation by EIC (ZFMDCNOTE) ${dc}`, "FM", "\u2013"], ["Final GCV received for Form-15", "EEMG", "2 months"], ["Limestone invoice parking in SAP", "Stores", "\u2013"]].map((r, i) => [...r, v[i]]);
  }
  /* Slide 2 prints some negatives in red without a minus sign. The PBT total shows which ones they are. */
  function signs(D, warn) {
    const R = D.perf, ix = [4, 7, 8, 9, 10];
    [1, 2].forEach(c => {
      const v = ix.map(i => R[i][c]), pbt = R[11][c]; if (![...v, pbt].every(isN)) return; let best = null;
      const want = [r2(R[2][c] - R[3][c]), r2(R[5][c] - R[6][c]), null, D.oneoff[18][c], D.oneoff[12][c]];
      for (let m = 0; m < 64; m++) { const s = ix.map((_, i) => m >> i & 1 ? -1 : 1), q = m >> 5 & 1 ? -1 : 1, t = v.reduce((a, x, i) => a + x * s[i], 0); if (Math.abs(t - pbt * q) > .06) continue;
        const cost = s.filter(x => x < 0).length + (q < 0 ? 1 : 0) + v.reduce((a, x, i) => a + (isN(want[i]) && Math.abs(x * s[i] - want[i]) > .06 ? 10 : 0), 0); if (!best || cost < best.cost) best = { s, q, cost }; }
      if (!best) return; const flipped = [];
      ix.forEach((i, j) => { if (best.s[j] < 0 && v[j]) { R[i][c] = -v[j]; flipped.push(R[i][0] + " " + fmt(-v[j])); } }); if (best.q < 0) { R[11][c] = -pbt; flipped.push("PBT " + fmt(-pbt)); }
      if (flipped.length) warn.push({ i: 1, t: (c === 1 ? "This year" : "Last year") + ": printed in red without a minus sign, read as negative so that the PBT total agrees: " + flipped.join("; ") + "." });
    });
  }
  function checks(D, p, warn, ok) {
    const g = (k, i, c) => { const v = D[k][i][c]; return isN(v) ? v : null; }, tol = .06;
    const eq = (what, a, b) => { if (!isN(a) || !isN(b)) return; Math.abs(a - b) <= tol ? ok.push(what) : warn.push({ t: `${what}: the slide prints ${fmt(b)}, its parts add up to ${fmt(a)}.` }); };
    const sum = (k, a, c) => a.reduce((s, i) => s === null || g(k, i, c) === null ? null : s + g(k, i, c), 0), sg = (k, pl, mi, c) => { const a = sum(k, pl, c), b = sum(k, mi, c); return a === null || b === null ? null : a - b; };
    [[1, ""], [2, " (last year)"]].forEach(([c, n]) => {
      eq("AFC contribution" + n, sg("perf", [2], [3], c), g("perf", 4, c)); eq("Fuel contribution" + n, sg("perf", [5], [6], c), g("perf", 7, c)); eq("PBT = A+B+solar+C+D" + n, sum("perf", [4, 7, 8, 9, 10], c), g("perf", 11, c));
      eq("One-off items total" + n, sum("oneoff", [...Array(12).keys()], c), g("oneoff", 12, c)); eq("PY adjustments total" + n, sum("oneoff", [13, 14, 15, 16, 17], c), g("oneoff", 18, c));
      eq("Variable charges total" + n, sum("fuel", [...Array(8).keys()], c), g("fuel", 8, c)); eq("Variable cost total" + n, sum("fuel", [9, 10, 11, 12], c), g("fuel", 13, c));
    });
    ["", " (last year)"].forEach((n, i) => eq("Fuel contribution, slide 3 against slide 2" + n, g("perf", 7, i + 1), g("fuel", 14, i + 1)));
    eq("Operational net (loss)/savings", sum("oper", [9, 10, 11], 4), g("oper", 12, 4));
    [[2, "month"], [3, "cumulative"], [4, "upto previous month"]].forEach(([c, n]) => { eq("Total recoveries, " + n, sum("om", [4, 5, 6], c), g("om", 7, c)); eq("Gross O&M expenses, " + n, sum("om", [8, 9, 10, 11], c), g("om", 12, c)); eq("Net O&M savings, " + n, sg("om", [7], [12], c), g("om", 13, c)); });
    ["budget FY", "budget upto month", "actual", "variance", "last year"].forEach((n, i) => { const c = i + 1; [[[0, 1], 2, "Routine"], [[3, 4, 5, 6], 7, "Overhauling"], [[8, 9], 10, "Buildings"], [[11, 12], 13, "Township"], [[2, 7, 10, 13], 14, "Total R&M"]].forEach(([a, b, w]) => eq(`${w}, ${n}`, sum("rm", a, c), g("rm", b, c)));
      [[[0, 1, 2, 3], 4, "Reimbursable"], [[5, 6, 7], 8, "Statutory"], [[9, 10], 11, "Uncontrollable"], [[12, 13, 14, 15, 16, 17, 18, 19, 20, 21], 22, "Controllable"], [[23, 24], 25, "Non-MoU"], [[4, 8, 11, 22, 25], 26, "Total overhead"]].forEach(([a, b, w]) => eq(`${w}, ${n}`, sum("soh", a, c), g("soh", b, c))); });
    [1, 2].forEach(c => { eq("O&M spares excess over norm", sg("spares", [0], [1], c), g("spares", 2, c)); eq("Total NMI", sum("spares", [3, 4], c), g("spares", 5, c)); });
    const diff = (w, a, b, x, y) => { if (isN(a) && isN(b) && Math.abs(a - b) > tol) warn.push({ i: 1, t: `${w} differs between slides: ${fmt(a)} (${x}) and ${fmt(b)} (${y}). Both are kept as printed.` }); };
    diff("R&M cost", g("om", 9, 3), g("rm", 14, 3), "O&M recovery", "R&M slide"); diff("Station overhead", g("om", 10, 3), g("soh", 26, 3), "O&M recovery", "overhead slide");
    const old = month(prevM(p).key); if (old && old.om && fy(p) === fy(prevM(p))) { const ch = [6, 8, 9, 10, 11, 13].map(i => { const a = num((old.om.rows[i] || [])[3]), b = g("om", i, 4); return isN(a) && isN(b) && Math.abs(a - b) > tol ? `${D.om[i][0]} ${fmt(a)} \u2192 ${fmt(b)}` : null; }).filter(Boolean); if (ch.length) warn.push({ i: 1, t: `This presentation restates the ${prevM(p).name} cumulative figures: ${ch.join("; ")}. The saved ${prevM(p).name} tables are not changed.` }); }
    let miss = 0; T.forEach(t => D[t.k].forEach(r => r.slice(t.u ? 2 : 1).forEach((v, i) => { if (v === null && !blankOK(t, r[0], i)) miss++; if (t.text && v === "" && i === 2) miss++; }))); if (miss) warn.push({ t: miss + " value(s) could not be read. They are marked below; fill them in from the presentation." });
  }
  const blankOK = (t, name, i) => (t.k === "oper" && i === 2 && /^(Normative|Actual)/.test(name)) || (t.k === "om" && i === 0 && /^(Capacity|Recovery rate)/.test(name)) || (t.k === "oneoff" && /Interest from/.test(name)) || (t.k === "spares" && i === 2);

  /* ---------- notes written with each table ---------- */
  function notes(D, p, trend) {
    const g = (k, i, c) => num(D[k][i][c]), n = {}, ly = "last year", d = (a, b) => isN(a) && isN(b) ? `${rs(r2(a - b))} vs ${ly}` : "", v = (k, i, c) => { const x = g(k, i, c); return isN(x) ? rs(x) : "\u2013"; };
    n.perf = `PBT ${v("perf", 11, 1)} against ${v("perf", 11, 2)} ${ly}. AFC contribution ${d(g("perf", 4, 1), g("perf", 4, 2))}; PY tariff impact ${d(g("perf", 9, 1), g("perf", 9, 2))}; one-off items ${d(g("perf", 10, 1), g("perf", 10, 2))}.`;
    n.oneoff = `One-off items total ${v("oneoff", 12, 1)}; prior-year adjustments total ${v("oneoff", 18, 1)}.`;
    n.fuel = `Fuel contribution ${v("perf", 7, 1)} against ${v("perf", 7, 2)} ${ly}. Compensation ${d(g("fuel", 1, 1), g("fuel", 1, 2))}; RRAS ${d(g("fuel", 2, 1), g("fuel", 2, 2))}; coal/gas cost ${d(g("fuel", 9, 1), g("fuel", 9, 2))}.`;
    n.oper = `Heat rate impact ${v("oper", 2, 4)}, APC ${v("oper", 5, 4)}, specific oil ${v("oper", 8, 4)}. After ${v("oper", 11, 4)} compensation, net ${v("oper", 12, 4)}.`;
    n.om = `Net O&M savings / (loss) ${v("om", 13, 3)} upto ${p.name}; ${v("om", 13, 2)} in the month. R&M and station overheads here can differ from the R&M and overhead slides (${v("rm", 14, 3)} / ${v("soh", 26, 3)}).`;
    n.rm = `Actual ${v("rm", 14, 3)} against a budget of ${v("rm", 14, 2)} upto the month. Variance = budget \u2212 actual; negative means over budget.`;
    n.soh = `Actual ${v("soh", 26, 3)} against a budget of ${v("soh", 26, 2)} upto the month. The slide heads the column \u201cActual\u2212Budget\u201d, but the figures are budget \u2212 actual; negative means over budget.`;
    n.spares = `O&M spares ${v("spares", 2, 1)} above norm.${trend ? " Year-end trend of O&M spares (\u20b9 Cr): " + trend + "." : ""} The opening excess is worked out as opening balance \u2212 norm.`;
    n.comm = "Status as printed in the presentation."; return n;
  }

  /* ---------- stored months ---------- */
  const RE = /^ORT \u2013 (.+?)(?: upto|,) ([A-Z][a-z]{2}) (\d{4})/;
  function ortOf(title) { const m = String(title || "").match(RE); if (!m) return null; const t = T.find(x => x.head === m[1]), i = MON.indexOf(m[2]); return t && i >= 0 ? { k: t.k, p: M(+m[3], i) } : null; }
  function months() { const st = S(), o = {}; ((st && st.datasets) || []).forEach(d => { const a = ortOf(d.title); if (!a || !Array.isArray(d.rows)) return; const m = o[a.p.key] = o[a.p.key] || { p: a.p }; if (!m[a.k] || String(d.updated || "") > String(m[a.k].updated || "")) m[a.k] = d; }); return Object.values(o).sort((a, b) => a.p.key < b.p.key ? 1 : -1); }
  const month = key => months().find(m => m.p.key === key);
  const cell = (m, k, name, c) => { const r = m && m[k] && m[k].rows.find(r => String(r[0]).startsWith(name)); return r ? num(r[c]) : null; };
  const K = m => ({ pbt: cell(m, "perf", "PBT", 1), pbtL: cell(m, "perf", "PBT", 2), afc: cell(m, "perf", "AFC contribution", 1), afcL: cell(m, "perf", "AFC contribution", 2), fuel: cell(m, "perf", "Fuel contribution", 1), fuelL: cell(m, "perf", "Fuel contribution", 2), om: cell(m, "om", "Net savings", 3), omM: cell(m, "om", "Net savings", 2), rec: cell(m, "om", "Total recoveries", 3), exp: cell(m, "om", "Gross O&M", 3), op: cell(m, "oper", "Net (loss)", 4), rm: cell(m, "rm", "Total R&M", 3), rmB: cell(m, "rm", "Total R&M", 2), rmL: cell(m, "rm", "Total R&M", 5), soh: cell(m, "soh", "Total station", 3), sohB: cell(m, "soh", "Total station", 2), sohL: cell(m, "soh", "Total station", 5), sp: cell(m, "spares", "O&M spares", 1), spP: cell(m, "spares", "O&M spares", 2), nmi: cell(m, "spares", "Total NMI", 1), nmiP: cell(m, "spares", "Total NMI", 2) });
  const pbtMonth = m => { const a = K(m).pbt; if (!isN(a)) return null; if (m.p.m === 3) return a; const q = month(prevM(m.p).key), b = q && K(q).pbt; return isN(b) ? r2(a - b) : null; };

  /* ---------- save ---------- */
  async function save(u) {
    const { p, D } = u, db = await window.claude.use("db"), st = S() || {}, now = new Date().toISOString(), me = (st.me && st.me.name) || "Admin", uid = st.uid || "", N = notes(D, p, D.trend), done = [], src = `ORT ${MON[p.m]}-${String(p.y).slice(2)} Finance Presentation, Simhadri`;
    const cur = month(p.key) || {};
    for (const t of T) {
      const old = cur[t.k], id = old && old.id ? old.id : "ort_" + p.key.replace("-", "_") + "_" + t.k;
      await db.collection("datasets").doc(id).set({ title: t.t(p), group: "O&M budget & finance", scope: "STN", sys: "GEN", ord: t.ord, chart: "", cols: t.c(p), rows: D[t.k].map(r => r.map(v => v === null ? "" : v)), note: N[t.k], asof: t.k === "spares" ? "As on " + last(p) + "-" + MON[p.m] + "-" + p.y : t.k === "comm" ? p.name : (p.m === 3 ? "Apr " : "Apr\u2013" + MON[p.m] + " ") + p.y, source: `${src} (${t.slide})`, by: uid, uploadedBy: me, updated: now });
    }
    done.push(`\u2713 O&M & finance: ${T.length} ORT tables for ${p.name}`);
    const newest = !months().some(m => m.p.key > p.key);
    if (newest) {
      const g = (k, i, c) => num(D[k][i][c]), upd = [[/^Profit before tax . ORT/i, g("perf", 11, 1), "slide 2", N.perf], [/^O&M net savings .*FY YTD/i, g("om", 13, 3), "slide 5, O&M recovery", N.om]]; let n = 0;
      for (const [re, v, sl, why] of upd) { const q = (st.params || []).find(x => re.test(x.name || "")); if (!q || !q.id || !isN(v)) continue; await db.collection("params").doc(q.id).update({ actual: String(v), asof: ytdL(p), reason: why, source: `Actual: ${src} (${sl})`, updated: now, by: uid, uploadedBy: me }); n++; }
      done.push(`\u2713 Key data: PBT and net O&M savings / (loss) for ${ytdL(p)}${n ? `; ${n} parameter register rows` : ""}`);
    } else done.push(`Key data keeps the newer month; ${p.name} is added to its history`);
    let assetId = ""; try { const a = await window.claude.use("assets"), r = a && await a.upload(u.file, { type: "application/pdf" }); if (r && r.id) { assetId = r.id; done.push("\u2713 Original file saved"); } } catch (e) { console.warn("finance: file not stored", e); done.push("Original file not stored: " + e.message); }
    await db.collection("uploads").doc().set({ name: u.file.name, type: "finance", date: p.key + "-" + last(p), at: now, blocks: ["ORT finance " + p.name], applied: done.slice(), assetId, by: uid, uploadedBy: me });
    return done;
  }

  /* ---------- Upload tab ---------- */
  let U = null; /* null | {busy} | {err} | {p, D, warn, ok, file} | {done} */
  const canEdit = () => { const s = S(); return !!s && (s.canWrite === true || s.isAdmin === true); };
  async function read(file) {
    U = { busy: "Reading " + file.name + "\u2026" }; drawUp();
    try { if (!/\.pdf$/i.test(file.name) && file.type !== "application/pdf") throw Error("Choose the finance presentation as a PDF. From PowerPoint: File > Save as > PDF."); const r = parse(await readPages(file)); U = Object.assign(r, { file }); }
    catch (e) { console.warn("finance:", e); U = { err: e.message || String(e) }; }
    drawUp(); const b = $("#finUp"); if (b) b.scrollIntoView({ block: "start" });
  }
  function drawUp() { const b = $("#finUp"); if (b) b.replaceWith(upBox()); }
  function upBox() {
    const s = el("section", "adm-sec fin-up"); s.id = "finUp"; s.append(el("h3", "", "Monthly finance presentation (ORT)"));
    if (!canEdit()) { s.append(el("p", "src", "Sign in with the edit password to upload the monthly finance presentation.")); return s; }
    const step = !U || U.busy || U.err ? 0 : U.done ? 2 : 1, st = el("div", "fin-steps"); ["1 \u00b7 Choose PDF", "2 \u00b7 Review values", "3 \u00b7 Updated"].forEach((x, i) => st.append(el("span", i === step ? "on" : "", x))); s.append(st);
    const pick = t => { const l = el("label", "fin-drop"), i = el("input"); i.type = "file"; i.accept = ".pdf,application/pdf"; i.id = "finFile"; l.append(el("b", "", t), el("span", "", "ORT Finance Presentation (PDF). The month is read from the presentation."), i); i.onchange = () => i.files[0] && read(i.files[0]); l.ondragover = e => { e.preventDefault(); l.classList.add("over"); }; l.ondragleave = () => l.classList.remove("over"); l.ondrop = e => { e.preventDefault(); e.stopPropagation(); const f = e.dataTransfer.files[0]; if (f) read(f); }; return l; };
    if (!U) { s.append(pick("Choose the monthly finance PDF, or drop it here"), el("p", "src", "Fills the ORT tables in O&M & finance, and PBT and net O&M savings / (loss) in Key data. Nothing changes until you review the values.")); return s; }
    if (U.busy) { const p = el("p", "", U.busy); p.setAttribute("role", "status"); s.append(p); return s; }
    if (U.err) { const p = el("p", "fin-err", U.err); p.setAttribute("role", "alert"); s.append(p, pick("Choose another PDF")); return s; }
    if (U.done) { const ul = el("ul", "fin-list"); U.done.forEach(x => ul.append(el("li", "", x))); s.append(el("p", "", U.p.name + " is saved on this device. Use Publish at the top of the page to put it on the live site."), ul); const r = el("div", "fin-row"), a = el("button", "btn primary", "Open O&M & finance"), b = el("button", "btn", "Upload another month"); a.type = b.type = "button"; a.onclick = () => { sel = U.p.key; U = null; go("finance"); }; b.onclick = () => { U = null; drawUp(); }; r.append(a, b); s.append(r); return s; }
    const { p, D, warn, ok } = U, ex = month(p.key);
    s.append(el("p", "fin-lead", `${p.name}: PBT ${rs(D.perf[11][1] ?? 0)}, net O&M savings / (loss) ${rs(D.om[13][3] ?? 0)}`), el("p", "src", U.file.name + (ex ? `. ${p.name} is already saved; applying replaces it.` : "")));
    const bad = warn.filter(w => !w.i), info = warn.filter(w => w.i);
    s.append(el("p", bad.length ? "fin-err" : "fin-ok", bad.length ? `${bad.length} item(s) need checking. ${ok.length} totals agree.` : `All ${ok.length} totals agree with the slides.`));
    if (warn.length) { const ul = el("ul", "fin-list"); bad.forEach(w => ul.append(el("li", "bad", w.t))); info.forEach(w => ul.append(el("li", "", w.t))); s.append(ul); }
    T.forEach(t => {
      const d = el("details", "fin-det"), rows = D[t.k], c = t.c(p), gap = rows.some(r => r.slice(1).some((v, i) => (v === null && !blankOK(t, r[0], i - (t.u ? 1 : 0))) || (t.text && v === ""))); d.open = t.k === "perf" || t.k === "om" || gap;
      d.append(el("summary", "", t.head)); const w = el("div", "fin-tw"), tbl = el("table", "fin-t"), h = el("tr"); c.forEach((x, i) => h.append(el("th", i && !t.text ? "n" : "", x))); const th = el("thead"); th.append(h); const tbd = el("tbody"); tbl.append(th, tbd);
      rows.forEach(r => { const tr = el("tr", /total|PBT|^Net|contribution \(|recovered/i.test(r[0]) ? "tot" : ""); r.forEach((v, i) => { const td = el("td", i && !t.text ? "n" : ""); if (!i || (t.u && i === 1) || (t.text && i < 3)) td.textContent = v; else { const inp = el("input"); inp.value = v === null ? "" : v; inp.setAttribute("aria-label", r[0] + ", " + c[i]); const j = i - 1 - (t.u ? 1 : 0); if ((v === null && !blankOK(t, r[0], j)) || (t.text && v === "")) inp.className = "miss"; if (!t.text) inp.inputMode = "decimal"; else inp.className += " wide";
        inp.onchange = () => { if (t.text) { r[i] = inp.value.trim(); return; } const x = inp.value.trim(), q = x === "" ? null : num(x.replace("\u2212", "-").replace(/^\((.*)\)$/, "-$1")); if (x && q === null) { inp.className = "miss"; inp.setAttribute("aria-invalid", "true"); return; } inp.className = ""; inp.removeAttribute("aria-invalid"); r[i] = q; U.warn = U.warn.filter(w => /printed in red/.test(w.t)); U.ok = []; checks(D, p, U.warn, U.ok); const op = $$("#finUp details").map(x => x.open), y = scrollY; drawUp(); $$("#finUp details").forEach((x, k) => { x.open = op[k]; }); scrollTo(0, y); }; td.append(inp); } tr.append(td); }); tbd.append(tr); });
      w.append(tbl); d.append(w); s.append(d);
    });
    const r = el("div", "fin-row"), a = el("button", "btn primary", ex ? `Replace ${p.name}` : "Apply updates"), b = el("button", "btn", "Cancel"), m = el("span", "fin-err"); m.setAttribute("role", "status"); a.type = b.type = "button"; b.onclick = () => { U = null; drawUp(); };
    a.onclick = async () => { a.disabled = b.disabled = true; a.textContent = "Saving\u2026"; const job = U; try { const done = await save(job); U = { done, p: job.p }; } catch (e) { m.textContent = "Not saved: " + (e.message || e); a.disabled = b.disabled = false; a.textContent = "Try again"; return; } drawUp(); };
    r.append(a, b, m); s.append(r); return s;
  }
  /* A finance PDF dropped on the main upload box is passed to this reader; everything else goes on as before. */
  const isOrt = f => f && /\.pdf$/i.test(f.name) && /(^|[^a-z])ORT([^a-z]|$)|financ|fin[ _-]?ppt/i.test(f.name.replace(/_/g, " "));
  document.addEventListener("change", e => { if (e.target && e.target.id === "upFile" && canEdit() && isOrt(e.target.files[0])) { const f = e.target.files[0]; e.stopImmediatePropagation(); e.target.value = ""; read(f); } }, true);
  document.addEventListener("drop", e => { const f = e.dataTransfer && e.dataTransfer.files[0]; if (e.target.closest && e.target.closest("#upDrop") && canEdit() && isOrt(f)) { e.preventDefault(); e.stopImmediatePropagation(); read(f); } }, true);

  /* ---------- O&M & finance tab ---------- */
  let sel = null;
  const go = v => { const b = $('.deck .seg [data-view="' + v + '"]') || $('.seg [data-view="' + v + '"]'); if (b) b.click(); scrollTo(0, 0); };
  function tile(k, v, lines, tone) { const t = el("div", "lay-tile fin-tile" + (tone ? " " + tone : "")), b = el("strong", "", fmt(v)); b.append(el("small", "", " \u20b9 Cr")); t.append(el("span", "k", k), b); lines.filter(Boolean).forEach((x, i) => t.append(el("span", i || !tone ? "r" : "s", x))); return t; }
  const vsL = (a, b) => isN(a) && isN(b) ? `${fmt(b)} last year (${a - b >= 0 ? "+" : "\u2212"}${fmt(Math.abs(a - b))})` : "";
  const vsB = (a, b) => isN(a) && isN(b) ? (a > b ? "Over budget by " : "Within budget by ") + fmt(Math.abs(a - b)) : "";
  function finPanel(out) {
    const ms = months(); if (!ms.length) return null; let m = ms.find(x => x.p.key === sel) || ms[0]; sel = m.p.key; const k = K(m), box = el("section", "fin-panel");
    const bar = el("div", "lay-bar"), h = el("h3", "lay-h", "Monthly financial performance (ORT)"), l = el("label", "lay-sel"), s = el("select"); ms.forEach(x => { const o = el("option", "", x.p.name); o.value = x.p.key; s.append(o); }); s.value = m.p.key; s.onchange = () => { sel = s.value; finance(true); }; h.style.marginRight = "auto"; l.append(el("span", "", "Month"), s); bar.append(h, l);
    if (canEdit()) { const b = el("button", "btn sm", "Upload monthly finance"); b.type = "button"; b.onclick = () => { go("upload"); setTimeout(() => { const x = $("#finUp"); if (x) x.scrollIntoView({ block: "start" }); }, 150); }; bar.append(b); }
    const ts = el("div", "lay-tiles"), pm = pbtMonth(m);
    ts.append(tile("Profit before tax (PBT)", k.pbt, [vsL(k.pbt, k.pbtL), isN(pm) && m.p.m !== 3 ? `${MON[m.p.m]} month ${fmt(pm)}` : ""], ""), tile("Net O&M savings / (loss)", k.om, [k.om < 0 ? "Under-recovery" : "Savings", isN(k.omM) ? `${MON[m.p.m]} month ${fmt(k.omM)}` : ""], isN(k.om) ? k.om < 0 ? "bad" : "good" : ""), tile("Fixed cost margin", k.afc, [vsL(k.afc, k.afcL)]), tile("Fuel contribution", k.fuel, [vsL(k.fuel, k.fuelL)]),
      tile("Operational net (loss) / savings", k.op, ["Heat rate, APC and oil, after compensation"]), tile("R&M cost", k.rm, [vsB(k.rm, k.rmB), vsL(k.rm, k.rmL)], k.rm > k.rmB ? "bad" : "good"), tile("Station overhead", k.soh, [vsB(k.soh, k.sohB), vsL(k.soh, k.sohL)], k.soh > k.sohB ? "bad" : "good"), tile("O&M spares", k.sp, [isN(k.spP) ? `${fmt(k.spP)} previous month` : "", isN(k.nmi) ? `Non-moving inventory ${fmt(k.nmi)}` : ""]));
    box.append(bar, el("p", "lay-sub", ytdL(m.p) + ", cumulative unless stated"), ts);
    if (ms.length > 1) { const list = ms.slice(0, 12).reverse(), w = el("div", "lay-tw"), t = el("table", "lay-t reg"), hd = el("tr"); hd.append(el("th", "", "Month-wise, \u20b9 Cr"), ...list.map(x => el("th", "n", x.p.name))); const th = el("thead"), b = el("tbody"); th.append(hd); t.append(th, b);
      [["PBT, cumulative", x => K(x).pbt], ["PBT, month", pbtMonth], ["Net O&M savings / (loss), cumulative", x => K(x).om], ["Net O&M savings / (loss), month", x => K(x).omM], ["Total recoveries, cumulative", x => K(x).rec], ["Gross O&M expenses, cumulative", x => K(x).exp], ["Fixed cost margin, cumulative", x => K(x).afc], ["Fuel contribution, cumulative", x => K(x).fuel], ["R&M cost, cumulative", x => K(x).rm], ["Station overhead, cumulative", x => K(x).soh]].forEach(([n, f]) => { const r = el("tr", "p"); r.append(el("td", "", n), ...list.map(x => { const v = f(x), c = el("td", "n" + (isN(v) && v < 0 ? " bad" : "")); c.append(el("b", isN(v) ? "" : "nil", fmt(v))); return c; })); b.append(r); });
      w.append(t); box.append(w, el("p", "lay-sub", "PBT for a month is the difference between two cumulative figures, so it includes any restatement of earlier months.")); }
    box.dataset.sig = sig(); return box;
  }
  const sig = () => sel + "|" + months().map(m => m.p.key + T.map(t => (m[t.k] || {}).updated || "").join()).join(";");
  function finance(force) {
    const out = $("#out"); if (!out) return; const old = $(":scope > .fin-panel", out);
    if (view() !== "finance" || $(".sr-head", out)) { if (old) old.remove(); return; }
    if (!old || force) { const b = finPanel(out); if (old) old.remove(); if (b) out.prepend(b); }
    $$(":scope > article.card", out).forEach(c => { const a = ortOf(($("h3", c) || {}).textContent); if (a) c.classList.toggle("fin-off", a.p.key !== sel); });
  }

  /* ---------- Key data tab ---------- */
  const PBT = "Profit before tax (PBT)", OMN = "O&M net savings / (under-recovery)";
  function feed() { /* history rows for the Key data table, worked out from the saved ORT tables */
    const st = S(), ds = st && (st.datasets || []).find(d => d.id === "keyparams"); if (!ds || !Array.isArray(ds.rows)) return; const ms = months(); if (!ms.length) return;
    const row = (n, per, v, z, note) => isN(v) ? [n, "\u20b9 Cr", "high", per, null, null, null, null, null, null, v, null, null, z, note] : null;
    const add = (y, w) => ms.map(m => { const k = K(m), s = `ORT ${MON[m.p.m]}-${String(m.p.y).slice(2)} Finance Presentation`; return y === PBT ? (w ? row(PBT, monL(m.p), pbtMonth(m), null, s + ". Difference of cumulative figures") : row(PBT, ytdL(m.p), k.pbt, null, s)) : (w ? row(OMN, monL(m.p), k.omM, 0, s) : row(OMN, ytdL(m.p), k.om, 0, s)); }).filter(Boolean);
    const mix = n => { const a = add(n, 0), b = add(n, 1), o = []; ms.forEach(m => { [a.find(r => r[3] === ytdL(m.p)), b.find(r => r[3] === monL(m.p))].forEach(r => r && o.push(r)); }); return o; };
    const nw = [...mix(PBT), ...mix(OMN)], keys = new Set(nw.map(r => r[0] + "|" + r[3])); let rows = ds.rows.filter(r => !keys.has(r[0] + "|" + r[3])), at = rows.findIndex(r => r[0] === OMN); if (at < 0) at = rows.length; rows = [...rows.slice(0, at), ...nw, ...rows.slice(at)];
    if (JSON.stringify(rows) !== JSON.stringify(ds.rows)) ds.rows = rows;
  }
  function keyTile(out) {
    const box = $(":scope > .lay-key", out), ts = box && $(".lay-tiles", box); if (!ts || $(".fin-key", ts)) return; const m = months()[0]; if (!m) return; const k = K(m), pm = pbtMonth(m), mn = MON[m.p.m] + "-" + m.p.y;
    const t = el("button", "lay-tile lay-coal fin-key"); t.type = "button"; t.append(el("span", "k", "Finance (station)"));
    const part = (n, v, rows, bad) => { const c = el("span", "cp"), b = el("strong", bad ? "fin-neg" : "", fmt(v)); b.append(el("small", "", " \u20b9 Cr")); c.append(el("span", "ck", n), b, el("span", "r", ytdL(m.p))); rows.filter(r => isN(r[1])).forEach(r => { const l = el("span", "cl"); l.append(el("span", "", r[0]), el("b", "", fmt(r[1]))); c.append(l); }); t.append(c); };
    part("Profit before tax (PBT)", k.pbt, [["Same period last year", k.pbtL], [mn + " month", m.p.m === 3 ? null : pm]], k.pbt < 0); part("Net O&M savings / (loss)", k.om, [["Total recoveries", k.rec], ["Gross O&M expenses", k.exp], [mn + " month", k.omM]], k.om < 0); part("Fixed cost margin", k.afc, [["Same period last year", k.afcL], ["Fuel contribution", k.fuel]], k.afc < 0);
    t.title = "Open O&M & finance"; t.onclick = () => { sel = m.p.key; go("finance"); }; ts.append(t);
  }

  /* ---------- wiring ---------- */
  function arrange() {
    const out = $("#out"); if (!out) return; const v = view(), step = (n, f) => { try { f(); } catch (e) { console.warn("finance: " + n, e); } };
    if (v === "upload") step("upload", () => { if ($("#finUp")) return; const f = $("#upFile", out), s = f && f.closest("section"); if (s) s.after(upBox()); });
    if (v === "params") step("key data", () => keyTile(out));
    step("finance", () => finance()); const a = $(":scope > .fin-panel", out); if (a && a.dataset.sig !== sig()) step("refresh", () => finance(true));
  }
  const CSS = `.fin-off{display:none!important}.fin-panel{display:grid;grid-template-columns:minmax(0,1fr);gap:10px;margin-bottom:10px}.fin-tile{cursor:default}.fin-tile:hover{border-color:var(--line)}.fin-key .fin-neg{color:var(--bad)}.fin-panel td.bad b{color:var(--bad)}
.fin-up{scroll-margin-top:130px;display:grid;gap:10px;grid-template-columns:minmax(0,1fr)}.fin-up h3,.fin-up p{margin:0}.fin-steps{display:flex;gap:6px;flex-wrap:wrap}.fin-steps span{font:600 12px var(--f-body);padding:5px 9px;border-radius:99px;background:var(--chip);color:var(--muted)}.fin-steps .on{background:var(--navy);color:#fff}
.fin-drop{display:grid;gap:6px;justify-items:center;text-align:center;border:2px dashed #B9C2D3;border-radius:12px;padding:20px 14px;cursor:pointer;background:var(--bg)}.fin-drop:hover,.fin-drop.over,.fin-drop:focus-within{border-color:var(--navy)}.fin-drop b{color:var(--navy);font-size:15px}.fin-drop span{color:var(--muted);font-size:13px}.fin-drop input{position:absolute;opacity:0;width:1px;height:1px}
.fin-lead{font:700 18px var(--f-display);color:var(--ink)}.fin-err{color:var(--bad);font-weight:600;font-size:14px}.fin-ok{color:var(--ok);font-weight:600;font-size:14px}.fin-list{margin:0;padding-left:18px;font-size:14px;line-height:1.5}.fin-list .bad{color:var(--bad)}.fin-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.fin-det{border:1px solid var(--line);border-radius:10px;background:var(--surface)}.fin-det summary{padding:11px 14px;font:600 15px var(--f-body);cursor:pointer}.fin-tw{overflow-x:auto;border-top:1px solid var(--line)}.fin-t{width:100%;border-collapse:collapse;font:13px var(--f-body)}.fin-t th{text-align:left;color:var(--muted);font-weight:600;padding:8px 10px}.fin-t td{padding:4px 10px;border-top:1px solid var(--grid);min-width:80px}.fin-t td:first-child{min-width:170px}.fin-t .n{text-align:right}.fin-t .tot td,.fin-t .tot input{font-weight:700}.fin-t input{width:92px;font:13px var(--f-body);font-variant-numeric:tabular-nums;text-align:right;color:var(--ink);background:var(--surface);border:1px solid var(--line);border-radius:6px;padding:5px 7px}.fin-t input.wide{width:min(420px,60vw);text-align:left}.fin-t input.miss{border-color:var(--bad);background:var(--bad-bg)}`;
  function start() {
    const out = $("#out"); if (!out || !$(".seg")) return; const st = el("style"); st.id = "ssc-finance"; st.textContent = CSS; document.head.append(st);
    if (typeof window.render === "function") { const prev = window.render; window.render = function () { try { feed(); } catch (e) { console.warn("finance: key data rows", e); } return prev.apply(this, arguments); }; window.render.coal = prev.coal; }
    new MutationObserver(() => arrange()).observe(out, { childList: true });
    let n = 0; const wait = () => { if (months().length) { if (view() === "params" || view() === "finance") window.render(); else arrange(); } else { arrange(); if (++n < 120) setTimeout(wait, 500); } }; wait();
  }
  window.SSC_FIN = { version: "1.0", parse, readPages, months, read };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
