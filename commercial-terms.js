/* Simhadri Station Compendium - Commercial & grid add-on.
   Adds the "Commercial & grid" tab under Reference: terminology (RRAS, TRAS, DSM ...), CERC tariff norms and billing,
   DSM charges, ancillary services and scheduling, part-load compensation, and the station's own commercial figures.
   Regulation text and figures are in this file (REV below). Terms added or corrected by an admin are kept in their
   own collection ("comm_terms"). Only the ECR is read from outside, from the sheet at ECR_SHEET. To remove the add-on, delete this file. */
(function () {
  "use strict";
  if (window.SSC_COMM) return;
  const REV = "29-Dec-2026", COL = "comm_terms";
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const S = () => { try { return state; } catch (e) { return null; } }; /* the app's own record store */
  const isN = v => v !== null && v !== "" && v !== undefined && isFinite(v);
  const fmt = (v, d = 2) => isN(v) ? (v < 0 ? "\u2212" : "") + Math.abs(+v).toLocaleString("en-IN", { minimumFractionDigits: d, maximumFractionDigits: d }) : "\u2013";

  /* ---------- terminology: [short form, full form, meaning, reference] ---------- */
  const TR = "CERC Tariff Regulations 2024", DS = "CERC DSM Regulations 2024", AS = "CERC Ancillary Services Regulations 2022", GC = "Indian Electricity Grid Code 2023", SP = "NLDC procedure for SCUC, USD and SCED";
  const TERMS = [
    ["Ancillary services and reserves", [
      ["RRAS", "Reserves Regulation Ancillary Services", "The earlier regulated scheme (from 2016) in which NLDC despatched the un-requisitioned surplus of inter-State stations. TRAS replaced it from 1 June 2023, so RRAS now appears only in old accounts and as a legacy name in some reports.", "Superseded by " + AS],
      ["AS", "Ancillary Services", "Support bought by the system operator, over and above scheduled energy, to keep grid frequency and voltage within limits.", AS],
      ["PRAS", "Primary Reserve Ancillary Service", "First response to a sudden frequency change, given at once by the turbine governor.", AS + ", Reg. 3 and 5"],
      ["SRAS", "Secondary Reserve Ancillary Service", "Up or down regulation through an automatic signal from NLDC (AGC). Response must begin within 30 seconds, reach the full obligation within 15 minutes and hold for at least 30 minutes more.", AS + ", Reg. 7 to 13"],
      ["TRAS", "Tertiary Reserve Ancillary Service", "Slower reserve despatched by NLDC instruction, to free up or support secondary reserve. It must be delivered within 15 minutes and sustained for at least 60 minutes. Bought through day-ahead and real-time ancillary markets.", AS + ", Reg. 14 to 20"],
      ["TRAS-Up / TRAS-Down", "Increase / decrease in generation under TRAS", "Up: the station generates more and is paid from the pool. Down: the station backs down and pays the pool, keeping the difference from its fuel cost saved.", AS + ", Reg. 17 to 20"],
      ["AGC", "Automatic Generation Control", "The control system that sends the secondary signal to the unit, normally every few seconds. \u2018AGC mark-up\u2019 in the Daily Station Report is the station\u2019s earning from this service.", AS],
      ["ACE", "Area Control Error", "The mismatch of a region\u2019s interchange and frequency from target. A regional ACE beyond \u00b110 MW triggers SRAS.", AS + ", Reg. 8"],
      ["FGMO / RGMO", "Free / Restricted Governor Mode of Operation", "Governor operation that lets a unit respond by itself to frequency. It is the source of primary response.", GC],
      ["FRP (\u03b2)", "Frequency Response Performance", "A 0 to 1 score of how well the unit responded to frequency events in the month. The tariff incentive is payable only when \u03b2 is above 0.30.", TR + ", Reg. 62(5)"]
    ]],
    ["Deviation settlement", [
      ["DSM", "Deviation Settlement Mechanism", "Settlement of the difference between scheduled and actual injection in each 15-minute block. It replaced Unscheduled Interchange (UI).", DS],
      ["UI", "Unscheduled Interchange", "The older name for deviation, priced on frequency under the Availability Based Tariff. Still used informally.", "Superseded by DSM"],
      ["SG", "Scheduled Generation", "The ex-bus MW or MWh given to the station by the RLDC for each time block. Energy charges are billed on this, not on actual generation.", GC],
      ["AG", "Actual Generation (ex-bus)", "Net injection measured by the special energy meters at the station periphery.", GC],
      ["DGS", "Deviation of a general seller", "Actual injection minus scheduled generation, in MWh, or as a percentage of scheduled generation.", DS + ", Reg. 6"],
      ["Over-injection", "Actual above schedule", "Paid to the station at the reference rate within limits. Beyond the volume limit or at high frequency it earns nothing, and at 50.10 Hz and above the station pays.", DS + ", Reg. 8(1)"],
      ["Under-injection", "Actual below schedule", "The station pays the pool. The rate rises as frequency falls.", DS + ", Reg. 8(1)"],
      ["RR", "Reference Charge Rate", "For a Section 62 station such as Simhadri, its own energy charge rate (ECR). It is the base for its deviation charges.", DS + ", Reg. 3"],
      ["NR", "Normal Rate of Charges for Deviation", "Market-linked rate for the block: the highest of the day-ahead price, the real-time price, and one-third each of day-ahead, real-time and ancillary service charge.", DS + ", Reg. 7"],
      ["Time block", "15-minute settlement period", "There are 96 blocks in a day. Schedules, deviation and ancillary services are all accounted block by block.", GC],
      ["Infirm power", "Injection before commercial operation", "Power injected by a unit before COD. It is settled under special DSM provisions.", DS + ", Reg. 8(8)"],
      ["Pool account", "Deviation and Ancillary Service Pool Account", "The regional account that receives deviation charges and pays for ancillary services.", DS + ", Reg. 9"]
    ]],
    ["Scheduling and despatch", [
      ["DC", "Declared Capacity", "The ex-bus MW the station declares it can deliver in each block, given by 06:00 on the previous day. Capacity charge recovery depends on it.", GC + ", Reg. 49"],
      ["URS", "Un-Requisitioned Surplus", "Declared capacity that beneficiaries have not requisitioned. It is available for other buyers, the market or ancillary services.", AS + ", Reg. 3"],
      ["Entitlement", "Beneficiary\u2019s share of declared capacity", "Each beneficiary\u2019s percentage allocation applied to DC. Declared by the RLDC at 07:00 on D\u22121.", GC],
      ["Requisition", "Drawal request against entitlement", "The quantity a beneficiary asks for out of its entitlement, by 08:00 on D\u22121, revisable later.", GC],
      ["7th / 8th block rule", "Effective time of a schedule revision", "A revision sought in an odd block takes effect from the 7th block, and in an even block from the 8th, counting the block of request as the first.", GC + ", Reg. 49(4)"],
      ["SCUC", "Security Constrained Unit Commitment", "NLDC\u2019s decision to keep a unit on bar so that enough reserve is available. Run three days ahead and refreshed on D\u22121.", SP],
      ["SCED", "Security Constrained Economic Despatch", "After real-time market schedules are final, NLDC raises cheaper stations and lowers costlier ones to cut total cost. Net savings are shared with generators and beneficiaries.", SP],
      ["USD", "Unit Shut Down", "Option for a station not committed under SCUC and scheduled below minimum turndown: it may run below that level or shut the unit down.", GC + ", Reg. 47"],
      ["RSD", "Reserve Shut Down", "Unit kept off bar for want of schedule though available. The term used before USD and still used in station reports.", "Common usage"],
      ["Backing down", "Generation lost to low schedule", "Capacity available but not scheduled. It does not affect capacity charge but worsens heat rate and APC.", "Common usage"],
      ["MTL", "Minimum Turndown Level", "Lowest load at which a unit must be able to run: 55% of MCR for inter-State thermal units. CEA rules plan a phased move to 40%.", GC + "; CEA Flexible Operation Regulations 2023"],
      ["Ramp rate", "Speed of load change", "Coal units must declare at least 1% of ex-bus capacity on bar per minute. Performance here also affects return on equity.", GC + ", Reg. 45(9)"],
      ["MOD", "Merit Order Despatch", "Scheduling stations in rising order of energy charge. A lower ECR brings a higher schedule.", "Common usage"],
      ["DC demonstration", "Proof of declared capacity", "The RLDC may ask a station to show its declared capacity. Failure is treated as mis-declaration and reduces capacity charges.", GC],
      ["WBES", "Web Based Energy Scheduling", "The RLDC portal used for DC, requisitions, schedules and revisions.", "Grid-India"]
    ]],
    ["Tariff and fixed cost", [
      ["Two-part tariff", "Capacity charge plus energy charge", "Fixed cost is recovered through availability and fuel cost through scheduled energy.", TR],
      ["AFC", "Annual Fixed Cost", "Return on equity, interest on loan, depreciation, interest on working capital and O&M expenses, as approved by CERC for the stage.", TR + ", Reg. 15"],
      ["CC", "Capacity Charge", "Monthly recovery of AFC in proportion to availability achieved against the norm, worked out separately for peak (20%) and off-peak (80%) hours.", TR + ", Reg. 62"],
      ["NAPAF", "Normative Annual Plant Availability Factor", "Availability at which full AFC is recovered: 85%.", TR + ", Reg. 70(A)"],
      ["PAFM", "Plant Availability Factor for the Month", "Average declared capacity as a percentage of installed capacity less normative auxiliary consumption.", TR + ", Reg. 62(4)"],
      ["NAPLF", "Normative Annual Plant Load Factor", "Scheduled generation level above which incentive is earned: 85%.", TR + ", Reg. 70(B)"],
      ["Peak / off-peak hours", "4 hours / 20 hours a day", "Declared by the RLDC at least a week ahead. A shortfall in peak hours cannot be made up by off-peak availability.", TR + ", Reg. 62(3)"],
      ["RoE", "Return on Equity", "Base rate of 15.50% for thermal stations, grossed up for tax.", TR + ", Reg. 30 and 31"],
      ["IoL", "Interest on Loan", "Weighted average actual interest rate applied on the normative average loan.", TR + ", Reg. 32"],
      ["IWC", "Interest on Working Capital", "Interest on normative fuel stock, spares, receivables and one month\u2019s O&M, whatever the station actually holds.", TR + ", Reg. 34"],
      ["Add-cap", "Additional Capital Expenditure", "Capital works after COD which CERC may add to the capital cost on which tariff is based.", TR],
      ["Truing-up", "Correction to actuals", "Revision of tariff at the end of the period on admitted actual figures, with recovery or refund.", TR],
      ["MCLR", "Marginal Cost of Funds based Lending Rate", "SBI\u2019s one-year MCLR is the base for several rates in the regulations.", TR + ", Reg. 3"],
      ["Section 62 / 63", "Electricity Act 2003 routes for tariff", "Section 62: cost-plus tariff determined by the Commission. Section 63: tariff discovered by competitive bidding and adopted.", "Electricity Act 2003"],
      ["Special allowance", "In place of R&M after 25 years", "A coal station may opt for \u20b910.75 lakh/MW a year after 25 years of operation, instead of claiming renovation and modernisation.", TR + ", Reg. 28"]
    ]],
    ["Energy charge and fuel", [
      ["ECR", "Energy Charge Rate", "Ex-bus fuel cost per unit, worked out each month on normative heat rate, oil and APC with actual landed fuel price and GCV.", TR + ", Reg. 64"],
      ["Supplementary ECR", "Extra energy charge for emission control", "Covers reagent cost and the additional auxiliary power of FGD and similar systems.", TR + ", Reg. 64(3)(b)"],
      ["GSHR", "Gross Station Heat Rate", "Heat input in kcal for each gross kWh. Running above the norm is a loss borne by the station.", TR + ", Reg. 70(C)"],
      ["AEC / APC", "Auxiliary Energy (Power) Consumption", "Share of gross generation used within the station. The ECR allows only the norm.", TR + ", Reg. 70(E)"],
      ["SFC / SFOC", "Specific Fuel Oil Consumption", "Secondary oil used in ml for each kWh. Norm: 0.50 ml/kWh.", TR + ", Reg. 70(D)"],
      ["LPPF", "Landed Price of Primary Fuel", "Coal price delivered at the station: base price, statutory levies, washery, transport and handling.", TR + ", Reg. 58 and 64"],
      ["GCV (as received)", "Gross Calorific Value at the station", "Used for ECR after a deduction of 85 kcal/kg for loss in storage. Domestic coal is measured by third-party sampling.", TR + ", Reg. 60 and 64"],
      ["Transit loss", "Normative coal loss in transport", "0.8% for a non-pit-head station by rail, 1.0% for multimodal movement, 0.2% for a pit-head station.", TR + ", Reg. 59"],
      ["FSA", "Fuel Supply Agreement", "Contract with the coal company for annual quantity, grade, price and penalties.", "Fuel contract"],
      ["ACQ / materialisation", "Annual Contracted Quantity / supply against it", "Coal contracted for the year, and the percentage actually supplied.", "Fuel contract"],
      ["Grade slippage", "Received grade lower than billed", "Raises fuel cost per unit. Claims are settled on third-party sampling results.", "Fuel contract"],
      ["Alternate coal", "Coal from other than the linked source", "Beneficiaries must be consulted when its use raises ECR by more than 30% of the base ECR or 20% over the previous month, whichever is lower.", TR + ", Reg. 64(3)"]
    ]],
    ["Billing, accounts and payment", [
      ["REA", "Regional Energy Account", "Monthly statement by the RPC of availability, entitlement and scheduled energy. Bills are raised on it.", "Southern Regional Power Committee"],
      ["SEM", "Special Energy Meter", "15-minute interface meters installed by the CTU and read weekly for deviation and energy accounts.", GC],
      ["Beneficiary", "Buyer with a share in the station", "Distribution companies and others with an allocation, who pay capacity charge in that ratio.", TR],
      ["PPA", "Power Purchase Agreement", "Contract between the generating company and each beneficiary. Its rebate terms prevail over the regulation.", TR + ", Reg. 79"],
      ["Rebate", "Discount for early payment", "1.50% if paid within 5 days of bill presentation, 1% if paid after that but within 30 days.", TR + ", Reg. 79"],
      ["LPS", "Late Payment Surcharge", "Payable when a bill is unpaid beyond 45 days from presentation, at the rate in the Ministry of Power rules.", TR + ", Reg. 80; LPS Rules 2022"],
      ["LC / PSM", "Letter of Credit / Payment Security Mechanism", "Bank security kept by the beneficiary for its bills. Without adequate security, supply can be regulated.", "LPS Rules 2022"],
      ["PRAAPTI", "Ministry of Power payment portal", "Portal on which bills and dues of distribution companies are recorded, and from which defaults are flagged.", "Ministry of Power"],
      ["Power regulation", "Cutting supply for default", "Diverting a defaulting beneficiary\u2019s share to other buyers or the exchange.", "LPS Rules 2022"],
      ["Gain sharing", "Sharing of savings on operating norms", "When actual energy cost is below normative, the net gain is shared 1:1 between station and beneficiaries.", TR + ", Reg. 81"],
      ["Part-load compensation", "Payment for loss of efficiency at low load", "Covers the rise in heat rate, APC and oil when the station is scheduled below 85% loading.", TR + ", Reg. 70(G)"],
      ["Under-recovery", "Cost not recovered in tariff", "Fixed cost lost when availability is below norm, or fuel cost lost when heat rate, oil or APC is worse than norm.", "Common usage"],
      ["Change in law", "Compensation for new statutory cost", "Relief for cost from a new law, levy or rule after the cut-off date.", TR]
    ]],
    ["Market, access and institutions", [
      ["DAM", "Day-Ahead Market", "Power exchange auction for the next day in 15-minute blocks.", "CERC Power Market Regulations 2021"],
      ["RTM", "Real-Time Market", "Half-hourly exchange auctions held close to delivery. Stations can sell URS here.", "CERC Power Market Regulations 2021"],
      ["TAM", "Term-Ahead Market", "Exchange contracts for delivery beyond the day-ahead period.", "CERC Power Market Regulations 2021"],
      ["MCP / ACP", "Market / Area Clearing Price", "Uniform price found in the auction. ACP is the price for one bid area when the grid is congested.", "CERC Power Market Regulations 2021"],
      ["GNA / T-GNA", "General / Temporary General Network Access", "Right to use the inter-State grid up to a stated MW, for the long term or for short periods. Replaced long, medium and short-term open access.", "CERC GNA Regulations 2022"],
      ["ISTS", "Inter-State Transmission System", "The network that carries power between States. Its charges are paid by drawing entities.", "CERC Sharing Regulations 2020"],
      ["ISGS", "Inter-State Generating Station", "A station with beneficiaries in more than one State, scheduled by the RLDC. Simhadri Stage-II is an example.", GC],
      ["NLDC / RLDC / SLDC", "National / Regional / State Load Despatch Centre", "Grid operators at national, regional and State level. Simhadri is in the Southern Region (SRLDC).", GC],
      ["RPC (SRPC)", "Regional Power Committee (Southern)", "Issues energy, deviation, ancillary service and compensation accounts for the region.", GC],
      ["CERC", "Central Electricity Regulatory Commission", "Sets tariff for central stations and rules for inter-State supply, deviation and markets.", "Electricity Act 2003"],
      ["CEA", "Central Electricity Authority", "Technical standards, planning and flexible-operation rules.", "Electricity Act 2003"],
      ["CTU", "Central Transmission Utility", "Plans the inter-State grid, grants network access and installs interface meters.", GC]
    ]]
  ];
  /* ---------- records added by an admin ---------- */
  let saved = [], tab = "terms", q = "", cat = "", edit = null;
  async function subscribe() { try { const db = await window.claude.use("db"); db.collection(COL).onSnapshot(s => { saved = s.docs.map(d => Object.assign({ id: d.id }, d.data())); if (isView() && !edit) draw(); }, e => console.warn("commercial terms:", e)); } catch (e) { console.warn("commercial terms: records not loaded", e); } }
  const key = t => t.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
  function all() { /* built-in terms, with an admin's version in place of the built-in one */
    const m = new Map(); TERMS.forEach(([c, l]) => l.forEach(t => m.set(key(t[0]), { id: key(t[0]), t: t[0], full: t[1], text: t[2], ref: t[3], cat: c })));
    saved.forEach(r => { if (r.t) m.set(r.id, Object.assign({}, r, { own: true })); }); return [...m.values()];
  }
  const canEdit = () => { const s = S(); return !!s && (s.canWrite === true || s.isAdmin === true); };
  const isView = () => { const s = S(); return !!s && s.view === "comm" && !String(s.q || "").trim(); };

  /* ---------- tables ---------- */
  function table(head, rows, o = {}) {
    const w = el("div", "cm-tw"), t = el("table", "cm-t" + (o.cls ? " " + o.cls : "")), hr = el("tr"); head.forEach((h, i) => { const c = el("th", o.num && o.num.includes(i) ? "n" : "", h); c.scope = "col"; hr.append(c); });
    const th = el("thead"), tb = el("tbody"); th.append(hr); rows.forEach((r, ri) => { const tr = el("tr", o.on && o.on(r, ri) ? "on" : ""); r.forEach((v, i) => { const c = el(i ? "td" : "th", o.num && o.num.includes(i) ? "n" : "", v); if (!i) c.scope = "row"; tr.append(c); }); tb.append(tr); }); t.append(th, tb); w.append(t); return w;
  }
  const sec = (box, h, sub) => { box.append(el("h3", "lay-h", h)); if (sub) box.append(el("p", "lay-sub", sub)); };
  const formula = (name, f, where) => { const d = el("div", "cm-f"); d.append(el("b", "", name), el("code", "", f)); if (where) d.append(el("p", "", where)); return d; };
  const src = (box, t) => box.append(el("p", "cm-src", "Source: " + t));
  const kp = re => { const s = S(), d = s && (s.datasets || []).find(x => x.id === "keyparams"); return d ? d.rows.find(r => re.test(r[0]) && (isN(r[11]) || isN(r[12]))) : null; };

  function tariff(box) {
    sec(box, "Operating norms for a 500 MW coal unit", "Station norms are those held in Key data. Where the two differ, allowances in the regulation or the station\u2019s own tariff order apply.");
    const n = (re, d) => { const r = kp(re); return r ? [fmt(r[11], d), fmt(r[12], d)] : ["\u2013", "\u2013"]; };
    box.append(table(["Norm", "CERC regulation", "Stage-I norm", "Stage-II norm", "Regulation"], [
      ["Availability for full AFC (NAPAF)", "85%", ...n(/^Declared capacity$/i, 0), "70(A)"],
      ["PLF for incentive (NAPLF)", "85%", "\u2013", "\u2013", "70(B)"],
      ["Gross station heat rate, kcal/kWh", "2,375 if COD before 1-Apr-2009; otherwise 1.045 \u00d7 design heat rate", ...n(/^Heat rate$/i, 0), "70(C)"],
      ["Auxiliary consumption, %", "5.25 with steam-driven feed pumps; more for induced-draft cooling towers, and 1.0 for wet or sea-water FGD", ...n(/^Auxiliary power/i, 2), "70(E)"],
      ["Secondary oil, ml/kWh", "0.50", ...n(/^Sp\. oil/i, 2), "70(D)"],
      ["Coal transit and handling loss", "0.8% by rail, 1.0% multimodal (non-pit-head)", "\u2013", "\u2013", "59"],
      ["GCV deduction for storage", "85 kcal/kg", "\u2013", "\u2013", "64(3)"]
    ], { num: [2, 3] }));
    sec(box, "Capacity charge");
    box.append(formula("Monthly recovery, first month", "CC = AFC \u00d7 share \u00d7 (1/12) \u00d7 (PAFM \u00f7 NAPAF), not more than AFC \u00d7 share \u00d7 (1/12)", "Share is 20% for peak hours and 80% for off-peak hours, each worked out separately. Later months are cumulative from April, less what has already been charged."),
      formula("Plant availability", "PAFM = 10000 \u00d7 \u03a3 DC \u00f7 [N \u00d7 IC \u00d7 (100 \u2212 AUX)] %", "DC: average declared ex-bus MW of each day, certified by the RLDC. N: days in the period. IC: installed capacity in MW. AUX: normative auxiliary consumption including emission control system, in %."));
    sec(box, "Components of annual fixed cost");
    box.append(table(["Component", "Basis", "Regulation"], [
      ["Return on equity", "15.50% base rate, grossed up as base \u00f7 (1 \u2212 tax rate). Lower by 0.25% if the declared ramp rate is not achieved; higher by 0.125% for every 0.50% a minute above the CEA specification, up to 1.00%", "30, 31"],
      ["Debt and equity", "70:30. Equity above 30% is treated as loan", "18"],
      ["Interest on loan", "Weighted average actual rate on the normative average loan", "32"],
      ["Depreciation", "Up to 90% of capital cost. Balance is spread after 12 years for existing projects and 15 years for new", "33"],
      ["Interest on working capital", "Coal stock 20 days (non-pit-head), 30 days\u2019 advance for coal and limestone, limestone stock 15 days, oil 2 months, spares 20% of O&M, receivables 45 days, O&M 1 month. Rate: SBI one-year MCLR + 3.25%", "34"],
      ["O&M expenses", "Norm per MW below. Water, security, ash transport and capital spares are allowed separately after scrutiny", "36"]
    ]));
    const now = new Date(), a = now.getMonth() > 2 ? now.getFullYear() : now.getFullYear() - 1, fy = a + "-" + String(a + 1).slice(2);
    box.append(table(["O&M norm, 500 MW series", "\u20b9 lakh/MW", "\u20b9 crore for 1,000 MW"], [["2024-25", 27.17], ["2025-26", 28.60], ["2026-27", 30.10], ["2027-28", 31.68], ["2028-29", 33.34]].map(r => [(r[0] === fy ? "FY " + r[0] + " (current)" : "FY " + r[0]), fmt(r[1]), fmt(r[1] * 10, 1)]), { num: [1, 2], on: r => r[0].includes("current") }));
    sec(box, "Energy charge");
    box.append(formula("Energy charge rate, \u20b9/kWh ex-bus", "ECR = [ (SHR \u2212 SFC \u00d7 CVSF) \u00d7 LPPF \u00f7 CVPF + SFC \u00d7 LPSF + LC \u00d7 LPL ] \u00d7 100 \u00f7 (100 \u2212 AUX)", "SHR: normative heat rate, kcal/kWh. SFC: normative oil, ml/kWh. CVSF: calorific value of oil, kcal/ml. LPPF: landed coal price, \u20b9/kg. CVPF: GCV of coal as received less 85 kcal/kg. LPSF: landed oil price, \u20b9/ml. LC and LPL: limestone use, kg/kWh, and its price, \u20b9/kg. AUX: normative APC, %."),
      formula("Energy charge for the month", "ECR \u00d7 scheduled energy (ex-bus)", "Billed on schedule. The difference between actual and schedule is settled under DSM."),
      formula("Sharing of gain", "Net gain = (normative ECR \u2212 actual ECR) \u00d7 scheduled generation, shared 1:1", "Applies only to a gain. A loss from operating worse than norm stays with the station."));
    sec(box, "Incentives");
    box.append(table(["Incentive", "Rate", "Condition"], [
      ["Peak-hour energy", "75 paise/kWh", "Scheduled energy above 85% NAPLF, cumulative"], ["Off-peak energy", "55 paise/kWh", "Scheduled energy above 85% NAPLF, cumulative"],
      ["Frequency response", "1.00% \u00d7 \u03b2 \u00d7 yearly capacity charge \u00f7 12, each month", "\u03b2 above 0.30"]]));
    src(box, TR + " (Reg. 15 to 81) with First Amendment 2025 and Second Amendment 2026.");
  }
  function billing(box) {
    sec(box, "Billing and settlement calendar", "What is billed or settled, by whom and when.");
    box.append(table(["Item", "Prepared by", "Cycle", "Payment"], [
      ["Capacity and energy charges", "NTPC, on the Regional Energy Account", "Monthly", "Rebate 1.50% within 5 days, 1% within 30 days. Surcharge after 45 days"],
      ["Deviation (DSM)", "RLDC sends data on Thursday for the week to Sunday midnight; RPC issues the account by the following Tuesday", "Weekly", "Within 10 days of the account. Then 0.04% a day"],
      ["SRAS and TRAS", "RPC", "Weekly", "Through the Deviation and Ancillary Service Pool Account"],
      ["SCED", "RPC statement, then NLDC consolidated statement", "As issued", "Decrement: station pays within 7 working days. Increment: station is paid within 10 working days. Then 0.04% a day"],
      ["Part-load compensation", "Station data by the 15th; RPC statement by the 20th of the next month", "Monthly, cumulative, reconciled at year end", "With the monthly bill, adjusted to the RPC statement"],
      ["Tariff truing-up", "NTPC petition to CERC", "End of tariff period", "Recovery or refund with interest"]
    ]));
    sec(box, "Late payment surcharge on energy and capacity bills");
    box.append(table(["Point", "Rule"], [
      ["Starts", "When payment is delayed beyond 45 days from presentation of the bill"],
      ["Base rate", "SBI one-year MCLR as on 1 April + 5%"],
      ["Continued default", "Rises by 0.5% for each further month, up to 3% above the base rate, and never above the rate in the agreement"],
      ["Order of adjustment", "Payment received goes first to surcharge, then to the oldest bill"],
      ["Restriction on buyer", "Short-term access and exchange purchase can be stopped when dues remain unpaid two and a half months after bill presentation"]
    ]));
    src(box, TR + ", Reg. 76 to 81; " + DS + ", Reg. 9 and 10; Electricity (Late Payment Surcharge and Related Matters) Rules 2022; NLDC compensation procedure (CERC order of 14-Jul-2025); " + SP + ".");
    sec(box, "Regulations in force", "Position checked on " + REV + ".");
    box.append(table(["Regulation", "Covers", "Status"], [
      ["CERC (Terms and Conditions of Tariff) Regulations, 2024", "Tariff for 1-Apr-2024 to 31-Mar-2029", "First Amendment 2025: part-load compensation. Second Amendment 2026 (20-Mar-2026): integrated storage, ash transport cost"],
      ["CERC (Deviation Settlement Mechanism and Related Matters) Regulations, 2024", "Deviation charges", "In force from 16-Sep-2024. Third Amendment from 31-Aug-2026 left general seller rates unchanged"],
      ["CERC (Ancillary Services) Regulations, 2022", "SRAS and TRAS", "SRAS from 5-Dec-2022, TRAS from 1-Jun-2023"],
      ["CERC (Indian Electricity Grid Code) Regulations, 2023", "Scheduling, despatch, SCUC, SCED, unit shut down", "In force"],
      ["Electricity (Late Payment Surcharge and Related Matters) Rules, 2022", "Dues, surcharge, payment security", "Ministry of Power rules, amended 2024"]
    ]));
  }
  function dsm(box) {
    sec(box, "Charges for deviation: coal station (general seller)", "ECR is the station\u2019s own Energy Charge Rate, called the Reference Charge Rate (RR) in the DSM Regulations. The volume limit is 10% of schedule or 100 MW, whichever is less: 10% applies while a stage is scheduled below 1,000 MW, and 100 MW from there up.");
    box.append(table(["Frequency, Hz", "Over-injection (station receives)", "Under-injection (station pays)"], [
      ["50.10 and above", "Station pays 10% of ECR", "85% of ECR"], ["Above 50.05, below 50.10", "Nil", "85% of ECR"],
      ["Above 50.03, up to 50.05", "Falls by 25% of ECR per 0.01 Hz, to 50% at 50.05", "Falls by 7.5% of ECR per 0.01 Hz, to 85% at 50.05"],
      ["49.97 to 50.03", "100% of ECR", "100% of ECR"],
      ["49.90, up to below 49.97", "Rises by 2.15% of ECR per 0.01 Hz, to 115% at 49.90", "Rises by 7.15% of ECR per 0.01 Hz, to 150% at 49.90"],
      ["Below 49.90", "115% of ECR", "150% of ECR"]], { cls: "cm-3", on: r => /^49\.97/.test(r[0]) }));
    box.append(el("h4", "cm-h4", "Beyond the volume limit"));
    box.append(table(["Frequency, Hz", "Over-injection (station receives)", "Under-injection (station pays)"], [
      ["50.10 and above", "Station pays 10% of ECR", "100% of ECR"], ["50.00, up to below 50.10", "Nil", "100% of ECR"], ["49.90, up to below 50.00", "Nil", "150% of ECR"], ["Below 49.90", "Nil", "200% of ECR"]], { cls: "cm-3" }));
    sec(box, "How it is worked out");
    box.append(formula("Deviation", "DGS (MWh) = actual injection \u2212 scheduled generation", "In per cent: DGS \u00d7 100 \u00f7 scheduled generation, for each 15-minute block."),
      formula("Normal rate (NR)", "Highest of: DAM price; RTM price; \u2153 DAM + \u2153 RTM + \u2153 ancillary service charge", "Weighted average prices of the block, in paise/kWh. General sellers under Section 62 settle on ECR, not NR."));
    box.append(table(["Special case", "Treatment"], [
      ["Forced or partial outage", "Deviation is charged at ECR for up to 8 time blocks, or until the schedule is revised, whichever is earlier"],
      ["Start-up power drawn during shutdown", "Charged at ECR"],
      ["Payment default in the previous year", "Letter of credit for 110% of the average weekly deviation liability"],
      ["Late payment", "0.04% for each day of delay"]]));
    sec(box, "What this means for the desk");
    const u = el("ul", "cm-ul"); ["Under-injection beyond the limit below 49.90 Hz costs twice the ECR. Revise DC promptly after a load restriction.", "Over-injection beyond the limit earns nothing, so its full fuel cost is lost.", "Within 49.97 to 50.03 Hz and within the limit, deviation is settled at ECR and is revenue neutral if the station runs at norms."].forEach(t => u.append(el("li", "", t))); box.append(u);
    src(box, DS + ", Reg. 3 and 6 to 10, and its Statement of Reasons.");
  }
  function anc(box) {
    sec(box, "Reserves compared");
    box.append(table(["", "PRAS (primary)", "SRAS (secondary)", "TRAS (tertiary)"], [
      ["How it acts", "Governor, automatic", "AGC signal from NLDC", "Despatch instruction from NLDC"], ["Trigger", "Sudden frequency change", "Regional ACE beyond \u00b110 MW", "SRAS above 100 MW in one direction for 15 minutes"],
      ["Response", "Immediate", "Starts in 30 seconds, full in 15 minutes", "Within 15 minutes"], ["Sustain", "As per Grid Code", "At least 30 minutes more", "At least 60 minutes"], ["Procurement", "Mandatory under Grid Code", "Administered, by cost and ramp", "Day-ahead and real-time ancillary markets"]]));
    sec(box, "What a Section 62 station is paid");
    box.append(table(["Service", "Up", "Down"], [
      ["SRAS", "Receives energy charge, plus incentive", "Pays back energy charge, and still receives incentive"],
      ["TRAS cleared in the market", "Market clearing price. If cleared but not despatched: 10% of that price, up to 20 paise/kWh, as commitment charge", "Pays back its own Energy-Down bid"],
      ["TRAS when the market falls short", "110% of energy charge", "Pays back 90% of energy charge"],
      ["SCED", "Receives energy charge", "Pays back energy charge"]]));
    box.append(el("h4", "cm-h4", "SRAS performance incentive"));
    box.append(table(["Actual response against signal", "Incentive, paise/kWh"], [["95% and above", "50"], ["75% to below 95%", "40"], ["60% to below 75%", "30"], ["50% to below 60%", "20"], ["20% to below 50%", "10"], ["Below 20%", "Nil. Two days running: out of SRAS for a week"]], { num: [1], cls: "cm-s" }));
    sec(box, "Sharing of SCED savings");
    box.append(table(["Step", "Rule"], [["1", "Net savings after part-load compensation are taken, and the share of untied and merchant capacity is separated"], ["2", "The rest is split 50:50 between generators and beneficiaries"], ["3", "Generators\u2019 share is capped at 7 paise/kWh. The excess goes to beneficiaries"]]));
    sec(box, "Day-ahead scheduling timeline (D\u22121)");
    box.append(table(["Time", "Activity"], [["06:00", "Station declares DC, ramp rate, maximum and minimum levels"], ["07:00", "RLDC declares entitlement of beneficiaries"], ["08:00", "Beneficiaries give requisition"], ["09:45", "Injection and drawal schedules published"], ["13:00", "Day-ahead market cleared"], ["14:00", "NLDC lists units likely to fall below minimum turndown"], ["14:30", "Last time for beneficiaries to raise requisition to keep those units on bar"], ["15:00", "SCUC list published. Uncommitted units may opt for unit shut down"], ["In the day", "Revisions take effect from the 7th or 8th time block. SCED runs after the real-time market, at least 30 minutes before delivery"]], { cls: "cm-s" }));
    sec(box, "Start-up after unit shut down");
    box.append(table(["Start", "Shutdown period", "Time allowed to synchronise"], [["Hot", "Under 10 hours", "4 hours"], ["Warm", "10 to 72 hours", "8 hours"], ["Cold", "Over 72 hours", "12 hours; 6 more if under wet preservation"]]));
    src(box, AS + ", Reg. 7 to 21; " + SP + " (approved by CERC).");
  }
  function part(box) {
    sec(box, "Compensation for operation below 85% loading", "Simhadri units are sub-critical. The rise is allowed over the normative figure.");
    box.append(table(["Unit loading, % of capacity", "Heat rate rise, sub-critical", "Heat rate rise, super-critical"], [["85 to 100", "Nil", "Nil"], ["80 to below 85", "2.1%", "1.8%"], ["75 to below 80", "3.0%", "2.5%"], ["70 to below 75", "4.0%", "3.3%"], ["65 to below 70", "5.1%", "4.1%"], ["60 to below 65", "6.1%", "4.9%"], ["55 to below 60", "7.6%", "6.0%"], ["50 to below 55", "9.2%", "7.1%"], ["45 to below 50", "11.3%", "8.3%"], ["40 to below 45", "13.8%", "9.9%"]], { num: [1, 2] }));
    box.append(table(["Unit loading, % of capacity", "Auxiliary consumption rise allowed, %"], [["85 to 100", "Nil"], ["80 to below 85", "0.5"], ["70 to below 80", "1.1"], ["60 to below 70", "1.8"], ["50 to below 60", "2.5"], ["40 to below 50", "3.2"]], { num: [1] }));
    sec(box, "Oil");
    box.append(table(["Item", "Allowance"], [["Below 55% loading", "Additional 0.2 ml/kWh"], ["Start-ups, 500 MW unit", "Hot 30 kL, warm 60 kL, cold 100 kL each, or actual if lower. Only for starts beyond 7 in a year caused by unit shut down"]]));
    sec(box, "How it is worked out");
    const o = el("ol", "cm-ul"); ["Average unit loading is found from effective generation and effective capacity. Energy under ancillary services is left out.", "ECR is worked out twice: at the loading scheduled, and at the declared capacity. The difference, multiplied by effective schedule, is the provisional compensation.", "If actual energy cost is within the normative cost plus this compensation, the gain is shared 1:1. Otherwise the provisional amount is final.", "Beneficiaries share it in the ratio of energy they left un-requisitioned below 85% of entitlement. One who requisitioned 85% or more pays nothing."].forEach(t => o.append(el("li", "", t))); box.append(o);
    src(box, TR + ", Reg. 70(G), added by the First Amendment 2025; NLDC compensation procedure (CERC order of 14-Jul-2025).");
  }

  /* ---------- the station's own figures, read from records already in the compendium ---------- */
  const lastDsr = () => { const s = S(); return ((s && s.dsr) || []).filter(d => Array.isArray(d.grid) && d.grid.some(r => r && r[1] === "SCED")).sort((a, b) => String(a.date || a.id) < String(b.date || b.id) ? 1 : -1)[0]; };
  /* ECR is read live from the Daily Generation Report (one tab a day, named DD.MM.YYYY). Stored figures are used if it can't be read. */
  const ECR_SHEET = "https://docs.google.com/spreadsheets/d/1zABpRvdPqqysCeWJXE3dqBT-7PxAZ50n/gviz/tq?tqx=out:csv&headers=0&sheet=";
  const MN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"], p2 = n => String(n).padStart(2, "0");
  let live = null, liveAt = 0, liveBusy = false;
  const csv = t => t.split("\n").map(l => [...l.matchAll(/"((?:[^"]|"")*)"/g)].map(m => m[1].replace(/""/g, '"').trim()));
  const num = v => { const x = parseFloat(String(v == null ? "" : v).replace(/,/g, "")); return isFinite(x) ? x : null; };
  function readEcr(rows, d) {
    const end = rows.findIndex(r => /^Previous Year/i.test(r[0] || "")), cur = end < 0 ? rows : rows.slice(0, end);
    const pair = re => { const i = cur.findIndex(r => re.test(r[0] || "")); return i < 0 || !cur[i + 1] || cur[i + 1][0] ? null : [cur[i], cur[i + 1]]; };
    const e = pair(/^ECR$/i), p = pair(/^PLF$/i), top = cur.find(r => /^PLF \(/i.test(r[0] || "")); if (!e || !top || num(top[7]) == null) return null;
    const n = (d.getMonth() + 9) % 12, y0 = d.getFullYear() - (d.getMonth() < 3 ? 1 : 0), months = [], sum = [0, 0], wt = [0, 0]; let ok = true;
    for (let k = 0; k <= n; k++) {
      const v = [num(e[0][k + 1]), num(e[1][k + 1])]; if (!v.every(x => x > 1 && x < 10)) { if (k < n) ok = false; continue; }
      const m = (k + 3) % 12, y = y0 + (k > 8 ? 1 : 0); months.push([MN[m] + "-" + p2(y % 100), ...v]);
      v.forEach((x, i) => { const f = k === n ? num(top[7 + i]) : p && num(p[i][k + 1]), w = f == null ? null : f * (k === n ? d.getDate() : new Date(y, m + 1, 0).getDate()); if (w == null) ok = false; else { sum[i] += x * w; wt[i] += w; } });
    }
    if (!months.length) return null;
    const part = months[months.length - 1][0] === MN[d.getMonth()] + "-" + p2(d.getFullYear() % 100);
    return { id: "d" + d.getFullYear() + p2(d.getMonth() + 1) + p2(d.getDate()), on: p2(d.getDate()) + "-" + MN[d.getMonth()] + "-" + d.getFullYear(), months,
      part: part && new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1).getDate() !== 1 ? months[months.length - 1][0] : "",
      avg: ok && wt[0] && wt[1] ? [sum[0] / wt[0], sum[1] / wt[1], (sum[0] + sum[1]) / (wt[0] + wt[1])] : null,
      period: "FY " + y0 + "-" + p2((y0 + 1) % 100) + " YTD (Apr\u2013" + (part ? d.getDate() + " " + MN[d.getMonth()] : months[months.length - 1][0].slice(0, 3)) + ")" };
  }
  async function loadEcr() {
    if (liveBusy || Date.now() - liveAt < 18e5) return; liveBusy = true;
    const c = new AbortController(), stop = setTimeout(() => c.abort(), 15000), t = new Date();
    try {
      for (let i = 0; i < 15; i++) {
        const d = new Date(t.getFullYear(), t.getMonth(), t.getDate() - i), r = await fetch(ECR_SHEET + p2(d.getDate()) + "." + p2(d.getMonth() + 1) + "." + d.getFullYear(), { credentials: "omit", signal: c.signal });
        if (!r.ok) break; const x = readEcr(csv(await r.text()), d); if (x) { live = x; break; }
      }
    } catch (e) { console.warn("commercial: ECR sheet", e); }
    clearTimeout(stop); liveAt = Date.now(); liveBusy = false; if (isView() && tab === "stn") draw();
  }
  function station(box) {
    loadEcr();
    const s = S(), D = lastDsr(), L = live && (!D || live.id >= String(D.id)) ? live : null; let any = false;
    if (D) {
      const i = D.grid.findIndex(r => r && /^commercials$/i.test(String(r[0] || "").trim())), rows = i < 0 ? [] : D.grid.slice(i, i + 5).filter(r => /^(AGC|TRAS|SCED|DSM|Total)/i.test(r[1] || ""));
      const M = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"], m = String(D.id).match(/(\d{4})(\d\d)(\d\d)/), on = m ? `${m[3]}-${M[+m[2] - 1]}-${m[1]}` : (D.label || "");
      if (rows.length) {
        any = true; sec(box, "Ancillary, SCED and DSM earnings, \u20b9 lakh", "Daily Station Report of " + on + ". A negative figure is a payment by the station.");
        const w = table(["", "Stage-I", "Stage-II", "Station", "Stage-I", "Stage-II", "Station", "Stage-I", "Stage-II", "Station"], rows.map(r => [r[1].replace("Mark Up", "mark-up"), ...[4, 5, 6, 7, 8, 9, 10, 11, 12].map(k => fmt(r[k], 3))]), { num: [1, 2, 3, 4, 5, 6, 7, 8, 9], cls: "cm-9", on: r => r[0] === "Total" });
        const h = el("tr"); h.append(el("th")); ["Day", "Month to date", "Year to date"].forEach(x => { const c = el("th", "g", x); c.colSpan = 3; c.scope = "colgroup"; h.append(c); }); $("thead", w).prepend(h); $$("tbody td", w).forEach(c => { if (/^\u2212/.test(c.textContent)) c.classList.add("neg"); }); box.append(w);
      }
    }
    const ds = id => s && (s.datasets || []).find(d => d.id === id), E = ds("ecr_month");
    const K = (s && (s.datasets || []).find(d => d.id === "keyparams") || { rows: [] }).rows, row = re => K.find(r => re.test(r[0]) && (isN(r[6]) || isN(r[10])));
    const kr = [["Declared capacity, %", /^Declared capacity$/i, 2], ["Backing down, %", /^Backing down$/i, 2], ["Average ECR, \u20b9/kWh", /^Average ECR$/i, 3]].map(([n, re, d]) => { const r = row(re); return r ? [n, fmt(r[6], d), fmt(r[9], d), fmt(r[10], d), r[3]] : null; }).filter(Boolean);
    if (L && L.avg) { const i = kr.findIndex(r => /^Average ECR/.test(r[0])), r = ["Average ECR, \u20b9/kWh", ...L.avg.map(v => fmt(v, 3)), L.period]; if (i < 0) kr.push(r); else kr[i] = r; }
    if (kr.length) { any = true; sec(box, "Commercial position"); box.append(table(["Parameter", "Stage-I", "Stage-II", "Station", "Period"], kr, { num: [1, 2, 3] })); }
    const af = s && (s.datasets || []).filter(d => /^ort_\d{4}_\d\d_/.test(d.id) && d.rows.some(r => /^Total AFC recovered/i.test(r[0]))).sort((a, b) => a.id < b.id ? 1 : -1)[0];
    if (af) { any = true; const r = af.rows.filter(x => /AFC/i.test(x[0])); sec(box, "Fixed cost recovery, \u20b9 crore"); box.append(table(af.cols, r.map(x => [/^AFC contribution/i.test(x[0]) ? "Fixed cost margin (AFC recovered \u2212 fixed expenditure)" : x[0], ...x.slice(1).map(v => isN(v) ? fmt(v) : String(v ?? ""))]), { num: af.cols.map((_, i) => i).slice(1) })); }
    const er = (E ? E.rows : []).map(r => r.slice()); if (L) L.months.forEach(m => { const i = er.findIndex(r => r[0] === m[0]); if (i < 0) er.push(m); else er[i] = m; });
    const ec = E ? E.cols : ["Month", "Stage-I (\u20b9/kWh)", "Stage-II (\u20b9/kWh)"];
    if (er.length) { any = true; sec(box, "Energy charge rate, last 12 months"); box.append(table(ec, er.slice(-12).reverse().map(r => [r[0], ...r.slice(1).map(v => fmt(v, 3))]), { num: ec.map((_, i) => i).slice(1), cls: "cm-s" }));
      box.append(el("p", "cm-src", L ? "ECR as per Daily Generation Report of " + L.on + ", read live." + (L.part ? " " + L.part + " is not yet a full month." : "") + (L.avg ? " The FY average is weighted by generation." : "") : liveBusy ? "Checking the Daily Generation Report for the latest ECR. Stored figures are shown until then." : "Stored ECR figures are shown. No later figure could be read from the Daily Generation Report.")); }
    if (!any) box.append(el("p", "lay-sub", "No commercial figures are loaded yet. They appear here from the Daily Station Report and the finance presentation."));
    else box.append(el("p", "cm-src", "Declared capacity and backing down update with the EEMG report, earnings with the Daily Station Report, fixed cost recovery with the finance presentation, and ECR from the Daily Generation Report sheet."));
  }

  /* ---------- terminology ---------- */
  const match = (r, w) => { const t = (r.t + " " + r.full + " " + r.text).toLowerCase(); return w.every(x => t.includes(x)); };
  function rank(l, w) { const k = w.join(" "); return l.map((r, i) => { const a = r.t.toLowerCase(); return [a === k ? 0 : a.split(/[^a-z0-9]+/).includes(k) ? 1 : (a + " " + r.full.toLowerCase()).includes(k) ? 2 : 3, i, r]; }).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(x => x[2]); }
  function item(r, ed) {
    const d = el("div", "cm-i"), a = el("div", "cm-a"), b = el("div", "cm-b"); a.append(el("b", "", r.t), el("span", "", r.full)); b.append(el("p", "", r.text)); if (r.ref) b.append(el("small", "", r.ref + (r.own ? " \u00b7 Edited at station" : ""))); d.append(a, b);
    if (ed && canEdit()) { const x = el("button", "btn sm", "Edit"); x.type = "button"; x.setAttribute("aria-label", "Edit " + r.t); x.onclick = () => { edit = Object.assign({}, r); draw(); }; d.append(x); } return d;
  }
  function list(host) {
    const w = q.toLowerCase().split(/\s+/).filter(Boolean), l = all().filter(r => (!cat || r.cat === cat) && match(r, w)); host.replaceChildren();
    host.append(el("p", "cm-n", l.length + (l.length === 1 ? " term" : " terms")));
    if (!l.length) { host.append(el("p", "lay-sub", "No term matches. Try the short form, such as SCED, or clear the group.")); return; }
    if (w.length) { const g = el("div", "cm-l"); rank(l, w).forEach(r => g.append(item(r, true))); host.append(g); return; }
    [...new Set([...TERMS.map(t => t[0]), ...l.map(r => r.cat)])].forEach(c => { const x = l.filter(r => r.cat === c); if (!x.length) return; host.append(el("h3", "lay-h", c)); const g = el("div", "cm-l"); x.forEach(r => g.append(item(r, true))); host.append(g); });
  }
  function terms(box) {
    if (edit) { box.append(form()); return; }
    const bar = el("div", "cm-bar"), i = el("input"), s = el("select"), host = el("div"); i.type = "search"; i.placeholder = "Find a term, such as TRAS or ECR"; i.setAttribute("aria-label", "Find a term"); i.value = q; i.oninput = () => { q = i.value; list(host); };
    s.setAttribute("aria-label", "Group"); [["", "All groups"], ...[...new Set(all().map(r => r.cat))].map(c => [c, c])].forEach(([v, t]) => { const o = el("option", "", t); o.value = v; s.append(o); }); s.value = cat; s.onchange = () => { cat = s.value; list(host); };
    bar.append(i, s); if (canEdit()) { const b = el("button", "btn sm", "Add term"); b.type = "button"; b.onclick = () => { edit = { t: "", full: "", text: "", ref: "", cat: cat || TERMS[0][0], fresh: true }; draw(); }; bar.append(b); }
    box.append(bar, host); list(host);
  }
  function form() {
    const f = el("form", "cm-form"), r = edit, F = {}; f.append(el("h3", "lay-h", r.fresh ? "Add term" : "Edit " + r.t));
    [["t", "Short form or term", "input"], ["full", "Full form", "input"], ["text", "Meaning", "textarea"], ["ref", "Reference (regulation, circular)", "input"], ["cat", "Group", "select"]].forEach(([k, n, t]) => { const l = el("label"), x = el(t); if (t === "select") TERMS.forEach(c => { const o = el("option", "", c[0]); o.value = c[0]; x.append(o); }); if (t === "textarea") x.rows = 4; x.value = r[k] || ""; x.required = k === "t" || k === "text"; F[k] = x; l.append(el("span", "", n), x); f.append(l); });
    const row = el("div", "cm-row"), ok = el("button", "btn sm cm-ok", "Save"), no = el("button", "btn sm", "Cancel"), msg = el("p", "cm-err"); msg.setAttribute("role", "alert"); ok.type = "submit"; no.type = "button"; no.onclick = () => { edit = null; draw(); }; row.append(ok, no);
    if (r.own) { const base = TERMS.some(c => c[1].some(t => key(t[0]) === r.id)), d = el("button", "btn sm", base ? "Restore original" : "Delete term"); d.type = "button"; d.onclick = () => store(r.id, null, msg); row.append(d); }
    f.append(row, msg); f.onsubmit = e => {
      e.preventDefault(); const v = {}; Object.keys(F).forEach(k => { v[k] = F[k].value.trim(); }); if (!v.t || !v.text) { msg.textContent = "Enter the term and its meaning."; return; }
      const id = r.fresh ? key(v.t) : r.id; if (!id) { msg.textContent = "The term needs at least one letter or number."; return; } if (r.fresh && all().some(x => x.id === id)) { msg.textContent = v.t + " is already listed. Edit that entry instead."; return; } store(id, v, msg);
    }; return f;
  }
  async function store(id, v, msg) {
    try { const db = await window.claude.use("db"), d = db.collection(COL).doc(id), st = S() || {}; if (v) await d.set(Object.assign(v, { updated: new Date().toISOString(), uploadedBy: (st.me && st.me.name) || "Admin" })); else await d.delete();
      saved = saved.filter(x => x.id !== id); if (v) saved.push(Object.assign({ id }, v)); edit = null; if (isView()) draw(); } catch (e) { msg.textContent = "Not saved. " + (e && e.message || "Try again."); }
  }

  /* ---------- page ---------- */
  const TABS = [["terms", "Terminology", terms], ["tariff", "Tariff", tariff], ["billing", "Billing", billing], ["dsm", "DSM", dsm], ["anc", "Ancillary & scheduling", anc], ["part", "Part-load", part], ["stn", "Simhadri figures", station]];
  function draw() {
    const out = $("#out"); if (!out) return; const box = el("section", "cm"), nav = el("div", "cm-tabs"); nav.setAttribute("role", "tablist");
    TABS.forEach(([k, t]) => { const b = el("button", "", t); b.type = "button"; b.setAttribute("role", "tab"); b.setAttribute("aria-selected", String(k === tab)); b.dataset.t = k; b.onclick = () => { tab = k; edit = null; draw(); const n = $(`.cm-tabs [data-t="${k}"]`); if (n) { n.focus({ preventScroll: true }); n.scrollIntoView({ block: "nearest", inline: "nearest" }); } }; nav.append(b); });
    box.append(nav); try { TABS.find(t => t[0] === tab)[2](box); } catch (e) { console.warn("commercial:", e); box.append(el("p", "cm-err", "This section could not be shown.")); }
    if (tab !== "terms" && tab !== "stn") box.append(el("p", "cm-src", "Summary for quick reference, checked on " + REV + ". For billing disputes and petitions, use the gazette text and the station\u2019s tariff order."));
    out.replaceChildren(box);
  }
  /* main search box: matching terms are shown with the results */
  function inSearch() {
    const s = S(), out = $("#out"), t = s ? String(s.q || "").trim() : ""; if (!out || !t || t.length < 2 || $(":scope > .cm-hit", out)) return;
    const asks = /^(what|meaning|define|full form|explain)\b/i.test(t), w = t.toLowerCase().replace(/^(what('s| is| are)?|meaning of|define|full form of|explain)\s+(the\s+)?/, "").replace(/[?.]/g, "").split(/\s+/).filter(Boolean), W = new Set(w);
    const hit = all().filter(r => { const p = r.t.toLowerCase().split(/[^a-z0-9\u03b2]+/).filter(x => x.length > 1); return p.length && (p.length === 1 || /\//.test(r.t) ? p.some(x => W.has(x)) : p.every(x => W.has(x))) || w.length > 1 && r.full.toLowerCase().includes(w.join(" ")); }).slice(0, 4); if (!hit.length) return;
    const c = el("section", "cm cm-hit"), g = el("div", "cm-l"), b = el("button", "btn sm", "Open Commercial & grid"); hit.forEach(r => g.append(item(r))); b.type = "button"; b.onclick = () => { q = hit[0].t; cat = ""; tab = "terms"; edit = null; const i = $("#q"); if (i) { i.value = ""; i.dispatchEvent(new Event("input", { bubbles: true })); } s.q = ""; go(); };
    c.append(el("h3", "lay-h", "Terminology"), g, b); if (asks || w.length === 1) { const h = $(":scope > .sr-head", out); if (h) h.after(c); else out.prepend(c); } else out.append(c);
  }
  const go = () => { const b = $('.seg [data-view="comm"]'); if (b) b.click(); scrollTo(0, 0); };
  const CSS = `.cm{display:grid;grid-template-columns:minmax(0,1fr);gap:10px;min-width:0}.cm-tabs{display:flex;gap:2px;overflow-x:auto;border-bottom:1px solid var(--line)}.cm-tabs button{border:0;border-bottom:3px solid transparent;background:none;padding:10px 14px;font:600 14px var(--f-body);color:var(--muted);cursor:pointer;white-space:nowrap}.cm-tabs button:hover{color:var(--ink)}.cm-tabs [aria-selected=true]{color:var(--navy);border-bottom-color:var(--navy)}.cm button:focus-visible,.cm input:focus-visible,.cm select:focus-visible,.cm textarea:focus-visible{outline:2px solid var(--gold);outline-offset:-2px}
.cm .lay-h{margin-top:12px}.cm .lay-sub{max-width:100ch;margin:0}.cm-h4{margin:6px 0 0;font:600 15px var(--f-body);color:var(--ink)}.cm-src,.cm-n{margin:0;font-size:12.5px;color:var(--muted);max-width:110ch}
.cm-bar{display:flex;gap:8px;flex-wrap:wrap;align-items:center}.cm-bar input,.cm-bar select,.cm-form input,.cm-form select,.cm-form textarea{font:15px var(--f-body);color:var(--ink);background:var(--surface);border:1px solid #B9C2D3;border-radius:8px;padding:9px 11px;box-sizing:border-box;min-width:0}.cm-bar input{flex:1 1 260px;max-width:460px}
.cm-l{border:1px solid var(--line);border-radius:10px;background:var(--surface);overflow:hidden;margin-top:8px}.cm-i{display:grid;grid-template-columns:minmax(200px,270px) minmax(0,1fr) auto;gap:4px 20px;padding:12px 14px;align-items:start}.cm-i+.cm-i{border-top:1px solid var(--grid)}.cm-a b{display:block;font:700 16px var(--f-display);color:var(--navy)}.cm-a span{font-size:13.5px;color:var(--muted)}.cm-b p{margin:0;font-size:14.5px;line-height:1.5;color:var(--ink);max-width:85ch}.cm-b small{display:block;margin-top:3px;font-size:12px;color:var(--muted)}.cm-hit>.btn{justify-self:start}
.cm-tw{overflow-x:auto;border:1px solid var(--line);border-radius:10px;background:var(--surface)}.cm-t{width:100%;border-collapse:collapse;font:14px/1.45 var(--f-body)}.cm-t th,.cm-t td{padding:9px 14px;text-align:left;vertical-align:top;color:var(--ink)}.cm-t thead th{font-weight:600;font-size:13px;color:var(--muted);background:var(--bg)}.cm-t tbody tr{border-top:1px solid var(--grid)}.cm-t tbody th{font-weight:600;min-width:130px}.cm-t .n{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}.cm-t thead .n{white-space:normal}.cm-t tr.on th,.cm-t tr.on td{background:var(--chip);font-weight:600}.cm-t .neg{color:var(--bad)}.cm-t .g{text-align:center;color:var(--navy)}.cm-3 th,.cm-3 td{width:33%}.cm-9 td:nth-child(3n+4),.cm-9 .g{border-right:1px solid var(--line)}.cm-9 tr>:last-child{border-right:0}.cm-s{width:auto;min-width:min(520px,100%)}
.cm-f{border:1px solid var(--line);border-radius:10px;background:var(--surface);padding:12px 14px;display:grid;gap:6px}.cm-f b{font:600 14px var(--f-body);color:var(--ink)}.cm-f code{font:600 15px/1.5 var(--f-body);color:var(--navy);overflow-wrap:anywhere}.cm-f p{margin:0;font-size:13px;line-height:1.5;color:var(--muted);max-width:110ch}.cm-ul{margin:0;padding-left:20px;font-size:14.5px;line-height:1.55;max-width:95ch}
.cm-form{display:grid;gap:12px;max-width:680px}.cm-form label{display:grid;gap:4px;font-size:13px;color:var(--muted)}.cm-row{display:flex;gap:8px;flex-wrap:wrap}.cm-err{margin:0;color:var(--bad);font-weight:600;font-size:14px}.cm .cm-ok{background:var(--navy);color:#fff}
@media(max-width:640px){.cm-tabs button{padding:10px 11px}.cm-i{grid-template-columns:minmax(0,1fr) auto}.cm-b{grid-column:1/-1;grid-row:2}.cm-t{font-size:13.5px}.cm-t th,.cm-t td{padding:8px 10px}.cm-t tbody th{min-width:104px}.cm-t td:not(.n){min-width:120px}.cm-9 tbody th,.cm-9 thead th:first-child{position:sticky;left:0;background:var(--surface);min-width:92px}.cm-bar select{flex:1 1 160px}}`;
  function start() {
    const out = $("#out"), after = $('.seg [data-view="library"]'); if (!out || !after || typeof window.render !== "function") return; const st = el("style"); st.id = "ssc-comm"; st.textContent = CSS; document.head.append(st);
    const b = el("button"); b.type = "button"; b.dataset.view = "comm"; b.setAttribute("aria-pressed", "false"); b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13 3 5 13h6l-1 8 9-11h-6z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"></path></svg><span>Commercial &amp; grid</span>'; after.after(b);
    const prev = window.render; window.render = function () { if (isView()) { if (!edit || !$(".cm-form")) draw(); return; } const r = prev.apply(this, arguments); try { inSearch(); } catch (e) { console.warn("commercial: search", e); } return r; }; Object.keys(prev).forEach(k => { window.render[k] = prev[k]; });
    new MutationObserver(() => setTimeout(() => { try { inSearch(); } catch (e) { /* results stay as they are */ } }, 0)).observe(out, { childList: true });
    /* the app doesn't know this view, so reopening the page on it is handled here */
    try { const v = JSON.parse(localStorage.getItem("simhadri-ui2") || "{}").view; if (v === "comm" || location.hash === "#comm") b.click(); } catch (e) { /* private mode */ }
    subscribe();
  }
  window.SSC_COMM = { version: "1.0", rev: REV, terms: all };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
