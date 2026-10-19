import { applyTheme } from "./theme.js";
import { chart, spark, dir, pct, timeline, fmtK } from "./charts.js";
import { US, WORLD, CHARGERS } from "./maps.js";
import * as D from "./data.js";

const q = new URLSearchParams(location.search);
const PHONE = q.has("phone");
applyTheme({ theme: q.get("theme") || "industrial-dark" });
document.documentElement.dataset.phone = PHONE ? "1" : "";
const WW = PHONE ? 360 : 1196, HW = PHONE ? 360 : 580; // chart widths: wide / half
const last = (a) => a.filter((v) => v != null).at(-1);
const prev = (a, k = 1) => { const f = a.filter((v) => v != null); return f[f.length - 1 - k]; };
const qoq = (a) => pct(last(a), prev(a)), yoy = (a) => pct(last(a), prev(a, 4));
const sum = (arrs) => arrs[0].map((_, i) => arrs.reduce((s, a) => s + (a[i] ?? 0), 0));
const EX = `<span class="ex-badge">EXAMPLE DATA</span>`;
const legend = (items) => `<div class="lg">${items.map(([n, c, t]) => `<span><i style="background:${c}" class="${t || ""}"></i>${n}</span>`).join("")}</div>`;
const panel = (id, title, sub, body, { wide = false, src = "" } = {}) => `<section class="panel tp ${wide ? "wide" : ""}" id="${id}"><header class="panel-header"><div><h2>${title} ${EX}</h2><p class="panel-subtitle">${sub}</p></div><div class="ph-r"><span class="chip">Quarterly</span><span class="chip">3Y</span></div></header><div class="panel-body">${body}</div>${src ? `<footer class="tsrc">Source (planned): ${src}</footer>` : ""}</section>`;
const kpi = (label, val, unit, deltas) => `<div class="kv2"><span class="kl">${label}</span><span class="kn">${val}<small>${unit || ""}</small></span><span class="kd">${deltas}</span></div>`;
const group = (id, t, n) => `<h3 class="stock-section-title grp" id="g-${id}">${t}<span class="grp-n">${n}</span></h3>`;

// ---------- maps ----------
function usBase(extra, { h = US.h } = {}) {
  return `<svg class="map" viewBox="0 0 ${US.w} ${h}" role="img"><path d="${US.states}" style="fill:var(--land)" stroke="none"/><path d="${US.mesh}" fill="none" stroke="var(--line)" stroke-width=".8"/>${extra}<text x="${US.w - 4}" y="${h - 6}" text-anchor="end" class="exm">EXAMPLE DATA</text></svg>`;
}
function robotaxiMap() {
  const stC = { Driverless: "var(--green)", "Safety driver": "var(--blue)", Validation: "var(--amber)" };
  let g = "";
  const ms = [...D.robotaxi.markets].sort((a, b) => b.f.at(-1) - a.f.at(-1));
  for (const m of ms) {
    const [x, y] = US.cities[m.c]; const f = m.f.at(-1), r = 4 + Math.sqrt(f) * 1.35, c = stC[m.st];
    g += `<circle cx="${x}" cy="${y}" r="${r.toFixed(1)}" fill="${c}" fill-opacity=".22" stroke="${c}" stroke-width="1.4" ${m.st === "Validation" ? 'stroke-dasharray="3 2"' : ""}/>`;
  }
  for (const c of D.robotaxi.planned) { const [x, y] = US.cities[c]; g += `<circle cx="${x}" cy="${y}" r="4" fill="none" stroke="var(--muted)" stroke-dasharray="2 2"/>${c === "Seattle" ? `<text x="${x + 7}" y="${y + 3}" class="ml mu">${c} · planned</text>` : ""}`; }
  const lab = { "SF Bay Area": [28, -22, "start"], Austin: [0, 40, "middle"], Phoenix: [22, 8, "start"], "Las Vegas": [20, -12, "start"], Dallas: [22, -12, "start"], Houston: [22, 8, "start"], Miami: [-16, 4, "end"], Atlanta: [16, -6, "start"], "San Diego": [4, 28, "middle"], Orlando: [-14, -8, "end"], Denver: [14, 3, "start"], Nashville: [12, -6, "start"] };
  for (const m of ms) {
    const [x, y] = US.cities[m.c], [dx, dy, a] = lab[m.c] || [8, 0, "start"], d = m.f.at(-1) - m.f.at(-2);
    g += `<text x="${x + dx}" y="${y + dy}" text-anchor="${a}" class="ml ${m.f.at(-1) < 100 ? "minor" : ""}"><tspan class="mlb">${m.c}</tspan> ${m.f.at(-1)} <tspan fill="var(--green)">+${d}</tspan></text>`;
  }
  return usBase(g) + legend([["Driverless (no safety monitor)", "var(--green)", "o"], ["Safety driver / monitor", "var(--blue)", "o"], ["Validation", "var(--amber)", "o d"], ["Planned (LA, Seattle)", "var(--muted)", "o d"], ["Bubble area = fleet size · label = vehicles, +QoQ", "transparent", "n"]]);
}
function chargerMap() {
  let g = CHARGERS.sc.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.7" fill="var(--blue)" fill-opacity=".7"/>`).join("");
  g += CHARGERS.mc.map(([x, y]) => `<path d="M${x},${y - 6}l6,6l-6,6l-6,-6z" fill="var(--amber)" stroke="var(--surface)" stroke-width="1"/>`).join("");
  return `<div class="tg"><span class="tgl on">● Superchargers <b>3,880</b></span><span class="tgl on am">◆ Semi Megachargers <b>25</b></span><span class="tgl">Under construction</span><span class="sep"></span><span class="tgl on">US</span><span class="tgl">Europe</span><span class="tgl">China</span><span class="tgl">World</span></div>` + usBase(g) + legend([["Supercharger site (1 dot = 1 site)", "var(--blue)", "o"], ["Semi Megacharger (freight corridors)", "var(--amber)", "dm"]]);
}
function worldBase(fillFn, extra) {
  return `<svg class="map" viewBox="0 0 ${WORLD.w} ${WORLD.h}" role="img">${WORLD.countries.map((c) => `<path d="${c.d}" ${fillFn(c)} stroke="var(--line)" stroke-width=".5"/>`).join("")}${extra}<text x="${WORLD.w - 4}" y="${WORLD.h - 6}" text-anchor="end" class="exm">EXAMPLE DATA</text></svg>`;
}
function energyMap() {
  let g = "";
  const rs = [...D.energy.regions].sort((a, b) => b.g - a.g);
  for (const r of rs) { const [x, y] = WORLD.points[r.r]; g += `<circle cx="${x}" cy="${y}" r="${(3 + Math.sqrt(r.g) * 4.2).toFixed(1)}" fill="var(--series-5)" fill-opacity=".25" stroke="var(--series-5)" stroke-width="1.3"/>`; }
  const lab = { "United States": [0, 34], China: [-14, -12, "end"], Australia: [0, -16], "United Kingdom": [-12, -10, "end"], Germany: [12, -10, "start"], Japan: [0, -13], Chile: [10, 4, "start"], "Saudi Arabia": [0, 20], Canada: [0, -12] };
  for (const r of rs) { const l = lab[r.r]; if (!l) continue; const [x, y] = WORLD.points[r.r]; g += `<text x="${x + l[0]}" y="${y + l[1]}" text-anchor="${l[2] || "middle"}" class="ml"><tspan class="mlb">${r.r === "United States" ? "US" : r.r === "United Kingdom" ? "UK" : r.r}</tspan> ${r.g} <tspan fill="${r.d >= 0 ? "var(--green)" : "var(--red)"}">${r.d >= 0 ? "+" : ""}${r.d}%</tspan></text>`; }
  return worldBase(() => `style="fill:var(--land)"`, g) + legend([["Bubble area = GWh deployed, trailing 4Q", "var(--series-5)", "o"], ["label = GWh · YoY", "transparent", "n"]]);
}
function fsdInset() {
  const share = Object.fromEntries(D.fsd.regions.map((r) => [r.k, r]));
  const op = { NA: 0.85, CN: 0.45, EU: 0.4, AP: 0.45 };
  return worldBase((c) => c.r ? `fill="${share[c.r].c}" fill-opacity="${op[c.r]}"` : `style="fill:var(--land)"`, "");
}

// ---------- forecast (planned in-house model) ----------
const forecastPanel = () => {
  const F = D.forecast, revAll = [...F.revA, null, null, null, null];
  const ch = chart({ labels: D.FQL, w: PHONE ? WW : 600, h: 190, stack: true, series: [
    { type: "bar", vals: revAll, color: "var(--series-1)" },
    { type: "bar", vals: F.revF.map((v, i) => i < 11 ? null : v), color: "var(--series-1)", hatch: true },
    { type: "band", lo: F.lo, hi: F.hi, color: "var(--series-1)" },
    { type: "line", vals: F.prior.concat([null, null, null, null]), color: "var(--amber)", dash: "1 3", width: 2.4 },
  ], yfmt: (v) => `$${Math.round(v)}B`, marks: [{ i: 10.5, t: "forecast →" }] });
  const rows = F.segments.map((s) => `<tr><td>${s.s}</td><td>${spark(s.t, { w: 64, h: 16, color: "var(--price)" })}</td><td class="n">$${s.a.toFixed(2)}B</td><td class="n"><b>$${s.f.toFixed(2)}B</b></td><td class="n mu nw">${s.lo.toFixed(s.lo < 1 ? 2 : 1)}–${s.hi.toFixed(s.hi < 1 ? 2 : 1)}</td><td class="n">${s.cons == null ? '<span class="mu">—</span>' : dir(pct(s.f, s.cons), "")}</td></tr>`).join("");
  return panel("forecast", "Revenue &amp; earnings forecast · in-house model (planned)", "Next-quarter projection per segment and in total with 80% bands, vs consensus; actuals (solid) vs forecasts (hatched + band); dotted amber = what the model projected one quarter earlier", `
    <div class="kvrow">${kpi("Next-Q revenue (2026Q4)", "$29.6", "B", `<span class="mu">80%: $28.1–31.0B</span> ${dir(pct(29.6, 28.9), "vs cons.")}`)}${kpi("Next-Q EPS (non-GAAP)", "$" + F.eps.f.toFixed(2), "", `<span class="mu">80%: ${F.eps.lo}–${F.eps.hi}</span> ${dir(pct(F.eps.f, F.eps.cons), "vs cons.")}`)}${kpi("FY2027 revenue", "$121.8", "B", `<span class="mu">80%: $111–133B</span>`)}${kpi("Last call: 2026Q3", "$28.1 → $27.4", "B", `<span class="wa">actual −2.5% · inside band</span>`)}${kpi("Backtest MAPE (8Q)", "4.1", "%", `<span class="mu">rev · EPS 11.8%</span>`)}</div>
    <div class="split s3"><div>${ch}${legend([["Actual revenue", "var(--series-1)"], ["Forecast (hatched) + 80% band", "var(--series-1)", "h"], ["Prior next-Q projection", "var(--amber)", "ln"]])}</div>
    <div><table class="stock-table dt"><thead><tr><th>Segment</th><th>11Q</th><th class="n">2026Q3 act.</th><th class="n">2026Q4 proj.</th><th class="n">80% band</th><th class="n">vs cons.</th></tr></thead><tbody>${rows}<tr class="tot"><td><b>Total</b></td><td>${spark(F.revA, { w: 64, h: 16, color: "var(--price)" })}</td><td class="n">$27.40B</td><td class="n"><b>$29.60B</b></td><td class="n mu">28.1–31.0</td><td class="n">${dir(2.4, "")}</td></tr></tbody></table>
    <p class="note">Inputs: Robotaxi fleet &amp; miles, Cybercab and vehicle production, deliveries &amp; inventory, FSD users by region, storage deployments &amp; Megafactory output, Semi orders/production, charger growth, NHTSA trend (risk flag). Model not built yet — numbers are layout placeholders.</p></div></div>`, { wide: true, src: "Our model (to be built) over the series on this page; actuals from SEC XBRL (already collected); consensus needs a licensed estimates feed" });
};
const energyProdPanel = () => {
  const e = D.energyProd, tot = sum([e.lathrop, e.shanghai, e.houston]), dep = D.energy.mega, gap = tot.map((v, i) => +(v - dep[i]).toFixed(1));
  return panel("energy-prod", "Commercial energy production", "Megapack output by Megafactory (GWh produced / quarter, stacked) vs GWh deployed (line); produced − deployed gap = storage inventory build", `
    <div class="kvrow">${kpi("Produced (Q)", tot.at(-1).toFixed(1), " GWh", dir(qoq(tot)) + dir(yoy(tot), "YoY"))}${kpi("Deployed (Q)", last(dep), " GWh", dir(qoq(dep)))}${kpi("Gap (Q)", (gap.at(-1) > 0 ? "+" : "") + gap.at(-1), " GWh", `<span class="mu">build into backlog</span>`)}${kpi("Nameplate", 150, " GWh/yr", `<span class="mu">Lathrop · Shanghai · Houston</span>`)}${kpi("Utilization", 47, "%", dir(pct(47, 41), "QoQ"))}</div>
    ${chart({ labels: D.QL, w: WW, h: 150, series: [{ type: "bar", vals: e.lathrop, color: "var(--series-5)" }, { type: "bar", vals: e.shanghai, color: "var(--series-2)" }, { type: "bar", vals: e.houston, color: "var(--series-4)" }, { type: "line", vals: dep, color: "var(--text)" }], yfmt: (v) => `${Math.round(v)}` })}
    ${legend([["Lathrop", "var(--series-5)"], ["Shanghai Megafactory", "var(--series-2)"], ["Houston", "var(--series-4)"], ["Megapack GWh deployed", "var(--text)", "ln"]])}`, { wide: true, src: "Tesla does not report output by factory: deck capacity table + call commentary; deployed GWh from IR release. Per-site split = estimate (low confidence)" });
};

// ---------- sections ----------
const R = D.robotaxi, mk = R.markets;
const scoreboard = () => {
  const t = [
    ["Robotaxi fleet", fmtK(last(R.fleet)), "", R.fleet, qoq(R.fleet), null, "var(--price)"],
    ["Robotaxi markets", last(R.cities), "", R.cities, qoq(R.cities), null, "var(--price)"],
    ["Cybercab built (Q)", fmtK(last(D.cybercab.built)), "", D.cybercab.built, qoq(D.cybercab.built), null, "var(--price)"],
    ["SGO reports / M mi", (sum(D.sgo.kinds.map((k) => k.v)).at(-1) / D.sgo.miles.at(-1)).toFixed(1), "", sum(D.sgo.kinds.map((k) => k.v)).map((v, i) => v / D.sgo.miles[i]).slice(6), -18.2, null, "var(--amber)", true],
    ["FSD paid users", last(D.fsd.subs).toFixed(2), "M", D.fsd.subs, qoq(D.fsd.subs), yoy(D.fsd.subs), "var(--price)"],
    ["Deliveries", fmtK(last(D.vehicles.deliv) * 1000), "", D.vehicles.deliv, qoq(D.vehicles.deliv), yoy(D.vehicles.deliv), "var(--price)"],
    ["Days of supply", last(D.vehicles.dos), "d", D.vehicles.dos, qoq(D.vehicles.dos), yoy(D.vehicles.dos), "var(--amber)", true],
    ["Optimus built (cum.)", last(D.optimus.built), "", D.optimus.built, qoq(D.optimus.built), null, "var(--price)"],
    ["Semi on order", last(D.semi.orders), "", D.semi.orders, qoq(D.semi.orders), yoy(D.semi.orders), "var(--price)"],
    ["Storage deployed (Q)", (last(D.energy.mega) + last(D.energy.pw)).toFixed(1), " GWh", sum([D.energy.mega, D.energy.pw]), qoq(sum([D.energy.mega, D.energy.pw])), yoy(sum([D.energy.mega, D.energy.pw])), "var(--series-5)"],
    ["Supercharger sites", fmtK(sum(D.chargers.regions.map((r) => r.sites)).at(-1)), "", sum(D.chargers.regions.map((r) => r.sites)), qoq(sum(D.chargers.regions.map((r) => r.sites))), yoy(sum(D.chargers.regions.map((r) => r.sites))), "var(--price)"],
    ["Energy news sentiment", "+0.27", "", D.news.sent, 8.0, null, "var(--green)"],
  ];
  return `<div class="sb">${t.map(([l, v, u, s, a, b, c, inv]) => `<div class="sbt"><div class="sbl">${l}</div><div class="sbv"><span class="kn">${v}<small>${u}</small></span>${spark(s.filter((x) => x != null), { color: c, w: PHONE ? 64 : 76 })}</div><div class="sbd">${dir(a, "QoQ", inv)}${b != null ? dir(b, "YoY", inv) : ""}</div></div>`).join("")}</div>`;
};

const robotaxiPanel = () => {
  const ch = chart({ labels: D.QL, w: PHONE ? WW : 560, h: 170, series: [
    { type: "bar", vals: R.driverless, color: "var(--green)", name: "Driverless" },
    { type: "bar", vals: R.fleet.map((v, i) => v == null ? null : v - (R.driverless[i] ?? 0)), color: "var(--blue)", name: "With monitor" },
    { type: "step", vals: R.cities, color: "var(--amber)", axis: "r" },
  ], yfmtR: (v) => `${Math.round(v)}` });
  const rows = mk.map((m) => `<tr><td>${m.c}</td><td><span class="st st-${m.st[0]}">${m.st}</span></td><td class="n">${m.f.at(-1)}</td><td>${spark(m.f, { w: 70, h: 18, color: "var(--price)" })}</td><td class="n">${dir(pct(m.f.at(-1), m.f.at(-2)), "")}</td><td class="mu since">${m.since}</td></tr>`).join("");
  const table = `<table class="stock-table dt"><thead><tr><th>Market</th><th>Status</th><th class="n">Fleet</th><th>6Q trend</th><th class="n">QoQ</th><th class="since">Since</th></tr></thead><tbody>${PHONE ? rows.split("</tr>").slice(0, 6).join("</tr>") + "</tr>" : rows}</tbody></table>${PHONE ? `<p class="more">+6 more markets · Show all</p>` : ""}`;
  return panel("robotaxi", "Robotaxi fleet &amp; markets", "Fleet size by supervision level (bars) and active metros (step, right axis); US map with fleet by metro", `
    <div class="kvrow">${kpi("Fleet", fmtK(last(R.fleet)), "", dir(qoq(R.fleet)))}${kpi("Driverless share", Math.round(last(R.driverless) / last(R.fleet) * 100), "%", dir(pct(60.1, 53.3), "QoQ"))}${kpi("Active metros", last(R.cities), "", `<span class="mu">+3 QoQ · 2 planned</span>`)}${kpi("Paid miles (Q)", last(R.paidMiles), "M", dir(qoq(R.paidMiles)))}</div>
    <div class="split"><div>${ch}${legend([["Driverless", "var(--green)"], ["With safety monitor", "var(--blue)"], ["Active metros (right)", "var(--amber)", "ln"]])}${table}</div><div>${robotaxiMap()}</div></div>`, { wide: true, src: "Tesla quarterly update deck + earnings call (fleet, metros), Robotaxi app service-area announcements, state permits (CPUC/DMV, TX)" });
};

const cybercabPanel = () => panel("cybercab", "Cybercab production vs Robotaxi fleet", "Cybercab units built per quarter (bars) vs Cybercabs in the Robotaxi fleet and total fleet (lines)", `
  <div class="kvrow">${kpi("Built (Q)", fmtK(last(D.cybercab.built)), "", dir(qoq(D.cybercab.built)))}${kpi("Built (cum.)", fmtK(D.cybercab.built.reduce((a, b) => a + (b || 0), 0)), "", `<span class="mu">since start of production</span>`)}${kpi("Exit run-rate", last(D.cybercab.rate), "K/wk", dir(qoq(D.cybercab.rate)))}${kpi("Share of fleet", Math.round(last(D.cybercab.inFleet) / last(R.fleet) * 100), "%", dir(pct(65, 39)))}</div>
  ${chart({ labels: D.QL, w: HW, h: 160, series: [{ type: "bar", vals: D.cybercab.built, color: "var(--series-4)" }, { type: "line", vals: D.cybercab.inFleet, color: "var(--green)" }, { type: "line", vals: R.fleet, color: "var(--blue)", dash: "4 3" }], marks: [{ i: 7, t: "SOP" }] })}
  ${legend([["Cybercab built / quarter", "var(--series-4)"], ["Cybercabs in fleet", "var(--green)", "ln"], ["Total Robotaxi fleet", "var(--blue)", "ln dsh"]])}
  <p class="note">Gap between bars and green line = built but not yet deployed (validation, logistics, regulatory caps).</p>`, { src: "Tesla quarterly deck (production by product), earnings call; Giga Texas line commentary" });

const sgoPanel = () => {
  const tot = sum(D.sgo.kinds.map((k) => k.v)), rate = tot.map((v, i) => +(v / D.sgo.miles[i]).toFixed(1));
  const ch = chart({ labels: D.ML, w: PHONE ? WW : 640, h: 180, series: [...D.sgo.kinds.map((k) => ({ type: "bar", vals: k.v, color: k.c })), { type: "line", vals: rate.map((v, i) => i < 4 ? null : v), color: "var(--text)", axis: "r", dash: "4 2" }], yfmt: (v) => `${Math.round(v)}`, yfmtR: (v) => v.toFixed(0) });
  const sm = D.sgo.kinds.map((k) => { const a = k.v.slice(-3).reduce((x, y) => x + y), b = k.v.slice(-6, -3).reduce((x, y) => x + y); return `<div class="smc"><div class="smh"><i style="background:${k.c}"></i>${k.k}</div><div class="smv"><span class="kn">${a}</span><small>last 3 mo</small>${spark(k.v, { w: 110, h: 26, color: k.c, bars: true })}</div><div>${dir(pct(a, b), "vs prior 3 mo", true)} <span class="mu">· ${Math.round(a / tot.slice(-3).reduce((x, y) => x + y) * 100)}% of total</span></div></div>`; }).join("");
  return panel("nhtsa", "NHTSA crash reports (Standing General Order)", "Robotaxi (ADS) reports per month stacked by kind of issue; dashed line = reports per million driverless miles (right axis). L2 / FSD Supervised series via toggle.", `
    <div class="tg"><span class="tgl on">ADS · Robotaxi</span><span class="tgl">L2 · FSD Supervised</span><span class="sep"></span><span class="tgl on">Count</span><span class="tgl">Per M miles</span><span class="tgl">Severity</span></div>
    <div class="kvrow">${kpi("Reports, last 3 mo", tot.slice(-3).reduce((a, b) => a + b), "", dir(pct(tot.slice(-3).reduce((a, b) => a + b), tot.slice(-6, -3).reduce((a, b) => a + b)), "vs prior 3 mo", true))}${kpi("Per M miles", rate.at(-1), "", dir(pct(rate.at(-1), rate.at(-4)), "vs 3 mo ago", true))}${kpi("With injury, TTM", D.sgo.severity.injury.slice(-12).reduce((a, b) => a + b), "", dir(pct(15, 9), "YoY", true))}${kpi("Airbag deployed, TTM", D.sgo.severity.airbag.slice(-12).reduce((a, b) => a + b), "", `<span class="mu">flat</span>`)}</div>
    <div class="split s2"><div>${ch}${legend([...D.sgo.kinds.map((k) => [k.k, k.c]), ["Reports per M driverless miles (right)", "var(--text)", "ln dsh"]])}<p class="note">SGO reports include crashes where the Tesla was not at fault (e.g. rear-ended); kind-of-issue is derived from the report narrative and "crash with" / pre-crash movement fields. Monthly NHTSA releases lag ~1–2 months; latest month marked provisional.</p></div><div class="sm">${sm}</div></div>`, { wide: true, src: "NHTSA Standing General Order 2021-01 incident report data (ADS + Level 2 CSVs), filtered to Reporting Entity = Tesla; mileage denominator from Tesla disclosures" });
};

const fsdPanel = () => {
  const sm = D.fsd.regions.map((r) => `<div class="smc"><div class="smh"><i style="background:${r.c}"></i>${r.r} <span class="mu">· since ${r.launch}</span></div><div class="smv"><span class="kn">${last(r.v) >= 1 ? last(r.v).toFixed(2) + "M" : Math.round(last(r.v) * 1000) + "K"}</span>${spark(r.v, { w: 120, h: 28, color: r.c })}</div><div>${dir(qoq(r.v))} ${dir(yoy(r.v), "YoY")}</div></div>`).join("");
  return panel("fsd", "FSD adoption", "Active paid FSD (Supervised) users: subscriptions + purchases (bars), take rate of eligible fleet (line, right axis); regional small multiples with a region-share inset map", `
    <div class="kvrow">${kpi("Paid users", last(D.fsd.subs).toFixed(2), "M", dir(qoq(D.fsd.subs)) + dir(yoy(D.fsd.subs), "YoY"))}${kpi("Take rate", last(D.fsd.take), "%", `<span class="up">+1.6 pts QoQ</span>`)}${kpi("Supervised miles (cum.)", last(D.fsd.miles), "B", dir(qoq(D.fsd.miles)))}${kpi("Subscription share", 58, "%", `<span class="mu">vs outright purchase</span>`)}</div>
    <div class="split s3"><div>${chart({ labels: D.QL, w: PHONE ? WW : 520, h: 250, series: [...D.fsd.regions.map((r) => ({ type: "bar", vals: r.v, color: r.c })), { type: "line", vals: D.fsd.take, color: "var(--text)", axis: "r" }], yfmt: (v) => `${v.toFixed(1)}M`, yfmtR: (v) => `${Math.round(v)}%` })}${legend([...D.fsd.regions.map((r) => [r.r, r.c]), ["Take rate (right)", "var(--text)", "ln"]])}</div>
    <div><div class="sm s4">${sm}</div><div class="inset">${fsdInset()}<p class="note">Inset: region membership, shaded by share of paid users. Choice: small multiples are primary because only 4 regions are reported and the trend matters more than geography.</p></div></div></div>`, { wide: true, src: "Tesla quarterly update deck (active FSD subscriptions; already a reviewed-manual metric in the dashboard); regional split only when Tesla discloses it" });
};

const prodPanel = () => {
  const v = D.vehicles;
  return panel("prod", "Production &amp; deliveries", "Quarterly production (stacked by model) vs deliveries (line); QoQ / YoY table", `
    <div class="kvrow">${kpi("Production", fmtK(last(v.prod) * 1000), "", dir(qoq(v.prod)) + dir(yoy(v.prod), "YoY"))}${kpi("Deliveries", fmtK(last(v.deliv) * 1000), "", dir(qoq(v.deliv)) + dir(yoy(v.deliv), "YoY"))}${kpi("TTM deliveries", fmtK(v.deliv.slice(-4).reduce((a, b) => a + b) * 1000), "", dir(pct(v.deliv.slice(-4).reduce((a, b) => a + b), v.deliv.slice(-8, -4).reduce((a, b) => a + b)), "YoY"))}</div>
    ${chart({ labels: D.QL, w: HW, h: 160, series: [{ type: "bar", vals: v.byModel["Model 3/Y"], color: "var(--series-1)" }, { type: "bar", vals: v.byModel["Other models"], color: "var(--series-3)" }, { type: "line", vals: v.deliv, color: "var(--text)" }], yfmt: (x) => `${Math.round(x)}K` })}
    ${legend([["Produced · Model 3/Y", "var(--series-1)"], ["Produced · Other models", "var(--series-3)"], ["Delivered", "var(--text)", "ln"]])}
    <table class="stock-table dt"><thead><tr><th></th>${D.Q.slice(-5).map((x) => `<th class="n">${x.slice(0, 4).slice(2)}Q${x[5]}</th>`).join("")}</tr></thead><tbody>
    <tr><td>Produced</td>${v.prod.slice(-5).map((x) => `<td class="n">${x}K</td>`).join("")}</tr><tr><td>Delivered</td>${v.deliv.slice(-5).map((x) => `<td class="n">${x}K</td>`).join("")}</tr>
    <tr><td>Deliv. YoY</td>${v.deliv.slice(-5).map((x, i) => `<td class="n">${dir(pct(x, v.deliv.slice(-9)[i]), "")}</td>`).join("")}</tr></tbody></table>`, { src: "Tesla IR quarterly production &amp; deliveries press release (8-K, ~2nd day after quarter end); model split from quarterly deck" });
};
const invPanel = () => {
  const v = D.vehicles, build = v.prod.map((p, i) => p - v.deliv[i]);
  return panel("inventory", "Inventory &amp; days of supply", "Global vehicle days of supply (line) and quarterly inventory build / draw = production − deliveries (bars)", `
    <div class="kvrow">${kpi("Days of supply", last(v.dos), "d", dir(qoq(v.dos), "QoQ", true) + dir(yoy(v.dos), "YoY", true))}${kpi("Finished-goods units", last(v.inv), "K", dir(qoq(v.inv), "QoQ", true))}${kpi("Build (Q)", "+" + build.at(-1), "K", `<span class="mu">3rd straight build</span>`)}</div>
    ${(() => { const L = 40, n = build.length, w = HW, h = 160, ih = 110, bw = (w - L - 40) / n, mx = 50, y0 = 8 + ih / 2; let g = `<line x1="${L}" x2="${w - 40}" y1="${y0}" y2="${y0}" stroke="var(--control-line)"/>`; [-50, -25, 25, 50].forEach((t) => { const yy = y0 - (t / mx) * (ih / 2); g += `<line x1="${L}" x2="${w - 40}" y1="${yy}" y2="${yy}" stroke="var(--grid)"/><text x="${L - 5}" y="${yy + 3}" text-anchor="end" class="ax">${t > 0 ? "+" : ""}${t}K</text>`; }); build.forEach((b, i) => { const hh = (Math.abs(b) / mx) * (ih / 2); g += `<rect x="${L + i * bw + bw * 0.18}" y="${b > 0 ? y0 - hh : y0}" width="${bw * 0.64}" height="${hh}" fill="${b > 0 ? "var(--amber)" : "var(--series-1)"}" rx="1.5"/>`; }); const dm = 30; const d = v.dos.map((x, i) => `${i ? "L" : "M"}${L + i * bw + bw / 2},${8 + ih - (x / dm) * ih}`).join(""); g += `<path d="${d}" fill="none" stroke="var(--text)" stroke-width="1.8"/>`; [0, 10, 20, 30].forEach((t) => g += `<text x="${w - 35}" y="${8 + ih - (t / dm) * ih + 3}" class="ax">${t}d</text>`); D.QL.forEach((lb, i) => { const [a, b2] = lb.split("|"); g += `<text x="${L + i * bw + bw / 2}" y="${8 + ih + 14}" text-anchor="middle" class="ax">${a}</text>${b2 ? `<text x="${L + i * bw + 2}" y="${8 + ih + 26}" class="ax yr">${b2}</text>` : ""}`; }); return `<svg class="ch" viewBox="0 0 ${w} ${h}">${g}</svg>`; })()}
    ${legend([["Inventory build (prod > deliv)", "var(--amber)"], ["Inventory draw", "var(--series-1)"], ["Days of supply (right)", "var(--text)", "ln"]])}
    <p class="note">Regional view (US new-inventory listings by model, weekly) available as a toggle if a licensed listings feed is added.</p>`, { src: "Days of supply from Tesla quarterly deck (global DOS); build = IR production − deliveries; optional US listings feed (licensed third party)" });
};

const optimusPanel = () => panel("optimus", "Optimus progress", "Units built (cumulative, bars) and units doing useful work in Tesla factories (line); task count; milestone timeline", `
  <div class="kvrow">${kpi("Built (cum.)", last(D.optimus.built), "", dir(qoq(D.optimus.built)))}${kpi("In factory use", last(D.optimus.inUse), "", dir(qoq(D.optimus.inUse)))}${kpi("Tasks in production", last(D.optimus.tasks), "", `<span class="up">+9 QoQ</span>`)}</div>
  <div class="split"><div>${chart({ labels: D.QL, w: HW, h: 150, series: [{ type: "bar", vals: D.optimus.built, color: "var(--series-4)" }, { type: "line", vals: D.optimus.inUse, color: "var(--green)" }, { type: "step", vals: D.optimus.tasks, color: "var(--amber)", axis: "r" }], yfmtR: (v) => `${Math.round(v)}` })}
  ${legend([["Built (cumulative)", "var(--series-4)"], ["In factory use", "var(--green)", "ln"], ["Tasks (right)", "var(--amber)", "ln"]])}</div><div>${timeline([{ name: "Gen 2", sub: "prototype", items: [{ s: 2023.9, t: "unveil", st: "done" }] }, { name: "Gen 3", sub: "hands 22-DoF", items: [{ s: 2025.4, e: 2026.0, st: "done" }, { s: 2026.1, t: "unveil", st: "done" }] }, { name: "Pilot line", sub: "Fremont", items: [{ s: 2025.8, e: 2026.6, st: "done" }, { s: 2026.6, e: 2027.2, st: "slip", t: "ramp (slipped 1Q)" }] }, { name: "Volume line", sub: "Giga Texas", items: [{ s: 2027.0, e: 2028.0, st: "plan", t: "planned" }] }, { name: "External sales", items: [{ s: 2027.6, t: "target", st: "plan" }] }], { w: HW, start: 2023.5, end: 2028.2, label: PHONE ? 78 : 110, rowH: 30 })}${legend([["Done", "var(--green)", "dm"], ["Planned", "var(--blue)", "o"], ["Slipped", "var(--amber)"]])}</div></div>`, { wide: true, src: "Earnings call / quarterly deck commentary (rarely numeric); shareholder meeting; treat counts as low-confidence, milestone status as primary" });

const semiPanel = () => {
  const s = D.semi, cum = s.prodQ.reduce((a, v) => { a.push((a.at(-1) || 0) + (v || 0)); return a; }, []).map((v, i) => s.prodQ[i] == null ? null : v);
  const mini = (title, body, k) => `<div class="mini"><div class="smh">${title}</div>${k}${body}</div>`;
  return panel("semi", "Tesla Semi progress", "Three trends side by side: fleet customer contracts, units on order, and production (per quarter + cumulative); milestone timeline below", `
    <div class="split s4c">
    ${mini("Contracts signed (fleet customers, cum.)", chart({ labels: D.QL, w: PHONE ? WW : 380, h: 130, series: [{ type: "step", vals: s.contracts, color: "var(--series-1)" }, { type: "bar", vals: s.contracts.map((v, i) => i ? v - s.contracts[i - 1] : null), color: "var(--series-1)", hatch: true }] }), kpi("Customers", last(s.contracts), "", dir(qoq(s.contracts)) + dir(yoy(s.contracts), "YoY")))}
    ${mini("Orders received (units, cum.)", chart({ labels: D.QL, w: PHONE ? WW : 380, h: 130, series: [{ type: "area", vals: s.orders, color: "var(--series-3)" }, { type: "bar", vals: s.orders.map((v, i) => i ? v - s.orders[i - 1] : null), color: "var(--series-3)", hatch: true }] }), kpi("On order", last(s.orders), "", dir(qoq(s.orders)) + dir(yoy(s.orders), "YoY")))}
    ${mini("Production (per quarter + cumulative)", chart({ labels: D.QL, w: PHONE ? WW : 380, h: 130, series: [{ type: "bar", vals: s.prodQ, color: "var(--series-4)" }, { type: "line", vals: cum, color: "var(--text)", axis: "r" }], marks: [{ i: 7, t: "Nevada SOP" }], yfmtR: (v) => fmtK(v) }), kpi("Built (Q)", last(s.prodQ), "", dir(qoq(s.prodQ)) + ` <span class="mu">cum. ${cum.at(-1)} · backlog ${last(s.orders) - cum.at(-1)}</span>`))}
    </div>${legend([["Cumulative", "var(--series-1)", "ln"], ["Added in quarter (hatched)", "var(--muted)", "h"], ["Built per quarter", "var(--series-4)"], ["Cumulative built (right)", "var(--text)", "ln"]])}
    ${timeline([{ name: "Pilot fleet", sub: "Nevada, Pepsi etc.", items: [{ s: 2022.9, t: "first deliveries", st: "done" }, { s: 2023.0, e: 2025.5, st: "done" }] }, { name: "Semi factory", sub: "Reno, NV", items: [{ s: 2024.3, e: 2025.9, st: "done", t: "build" }, { s: 2025.9, t: "SOP", st: "slip" }] }, { name: "Volume ramp", sub: "50K/yr design", items: [{ s: 2026.0, e: 2027.3, st: "plan", t: "ramp" }] }, { name: "Megacharger net", sub: "corridors", items: [{ s: 2024.5, e: 2026.8, st: "done" }, { s: 2026.8, e: 2027.8, st: "plan", t: "46 sites target" }] }], { w: WW, start: 2022.5, end: 2028.2, label: PHONE ? 84 : 150 })}`, { wide: true, src: "Earnings deck (Semi status line), customer/fleet press releases and 8-Ks for contracts; orders and contracts are rarely disclosed — manual, low-confidence entries" });
};

const factoriesPanel = () => {
  const rows = [
    { name: "Giga Texas", sub: "Y · Cybertruck · Cybercab", items: [{ s: 2023.0, e: 2025.0, st: "done" }, { s: 2025.6, t: "Cybercab line", st: "done" }, { s: 2026.3, e: 2027.2, st: "plan", t: "Optimus volume line" }] },
    { name: "Giga Nevada", sub: "Semi · 4680 cells", items: [{ s: 2023.2, e: 2025.9, st: "done", t: "Semi factory" }, { s: 2026.0, e: 2026.9, st: "slip", t: "4680 expansion" }] },
    { name: "Giga Berlin", sub: "Model Y", items: [{ s: 2023.0, e: 2024.5, st: "done" }, { s: 2025.2, e: 2026.6, st: "done", t: "phase 2 permit" }, { s: 2026.8, e: 2027.6, st: "plan", t: "capacity +" }] },
    { name: "Giga Shanghai", sub: "Model 3/Y · Megafactory", items: [{ s: 2023.0, e: 2025.0, st: "done" }, { s: 2025.1, t: "Megafactory SOP", st: "done" }] },
    { name: "Giga Mexico", sub: "next-gen vehicle", items: [{ s: 2024.0, e: 2026.0, st: "slip", t: "paused" }, { s: 2026.9, e: 2028.0, st: "plan", t: "restart (TBD)" }] },
    { name: "Lathrop / Houston", sub: "Megapack · LFP cells", items: [{ s: 2023.0, e: 2024.0, st: "done" }, { s: 2025.4, e: 2026.5, st: "done", t: "Houston Megafactory" }, { s: 2026.5, e: 2027.0, st: "plan", t: "ramp" }] },
    { name: "Cortex / AI compute", sub: "Giga Texas", items: [{ s: 2024.6, e: 2025.3, st: "done", t: "Cortex 1" }, { s: 2025.9, e: 2026.9, st: "done", t: "Cortex 2" }] },
  ];
  const cap = [["California", 650, 550], ["Shanghai", 950, 950], ["Berlin", 375, 375], ["Texas", 250, 250], ["Texas · Cybercab", 300, 30], ["Nevada · Semi", 50, 2]];
  const capT = `<table class="stock-table dt"><thead><tr><th>Site · line</th><th class="n">Installed cap. (K/yr)</th><th>Utilization proxy</th></tr></thead><tbody>${cap.map(([n, c, u]) => `<tr><td>${n}</td><td class="n">${c}</td><td><div class="hb"><i style="width:${Math.min(100, u / c * 100)}%"></i></div></td></tr>`).join("")}</tbody></table>`;
  return panel("factories", "New factory progress", "Milestone timeline per site: ◆ done · ○ planned · bars = construction / ramp phases (amber = slipped vs first guidance); installed capacity table from the deck", `
    <div class="split s5"><div>${timeline(rows, { w: PHONE ? WW : 820, start: 2023, end: 2028, label: PHONE ? 90 : 170, rowH: 30 })}${legend([["Done", "var(--green)", "dm"], ["Planned", "var(--blue)", "o"], ["Slipped / paused", "var(--amber)"]])}</div><div>${capT}<p class="note">Slip tracking: each milestone keeps its first-guided quarter; the bar turns amber when the current guide is later.</p></div></div>`, { wide: true, src: "Quarterly deck 'Vehicle capacity' + 'Core technology' tables (10-Q/8-K EX-99.1); permits and local filings for construction milestones (manual)" });
};

const energyDeployPanel = () => {
  const tot = sum([D.energy.mega, D.energy.pw]), ttm = tot.map((_, i) => i < 3 ? null : +tot.slice(i - 3, i + 1).reduce((a, b) => a + b).toFixed(1));
  return panel("energy-deploy", "Energy storage deployments", "GWh deployed per quarter (Megapack + Powerwall, stacked) with trailing-4Q total (line, right axis); world map by country, trailing 4Q", `
    <div class="kvrow">${kpi("Deployed (Q)", last(tot).toFixed(1), " GWh", dir(qoq(tot)) + dir(yoy(tot), "YoY"))}${kpi("Trailing 4Q", last(ttm), " GWh", dir(pct(last(ttm), ttm.at(-5)), "YoY"))}${kpi("Megapack share", Math.round(last(D.energy.mega) / last(tot) * 100), "%", `<span class="mu">of GWh</span>`)}${kpi("Storage gross margin", 30.4, "%", `<span class="mu">from 10-Q segment</span>`)}</div>
    <div class="split"><div>${chart({ labels: D.QL, w: PHONE ? WW : 560, h: 180, series: [{ type: "bar", vals: D.energy.mega, color: "var(--series-5)" }, { type: "bar", vals: D.energy.pw, color: "var(--series-6)" }, { type: "line", vals: ttm, color: "var(--text)", axis: "r" }], yfmt: (v) => `${Math.round(v)}`, yfmtR: (v) => `${Math.round(v)}` })}${legend([["Megapack GWh", "var(--series-5)"], ["Powerwall GWh", "var(--series-6)"], ["Trailing 4Q GWh (right)", "var(--text)", "ln"]])}</div><div>${energyMap()}</div></div>`, { wide: true, src: "Tesla IR production/deliveries release (storage GWh, quarterly); country split NOT disclosed — map would come from project announcements / utility filings (estimated, lower confidence)" });
};
const pipelinePanel = () => {
  const p = D.energy.pipeline;
  return panel("energy-pipe", "Energy projects pipeline", "Known Megapack projects by stage, GWh at quarter end (stacked area-style bars); Megafactory capacity &amp; utilization", `
    ${chart({ labels: D.QL, w: HW, h: 150, series: [{ type: "bar", vals: p.commissioning, color: "var(--green)" }, { type: "bar", vals: p.construction, color: "var(--series-5)" }, { type: "bar", vals: p.announced, color: "var(--series-5)", hatch: true }], yfmt: (v) => `${Math.round(v)}` })}
    ${legend([["Commissioning", "var(--green)"], ["Under construction", "var(--series-5)"], ["Announced / contracted", "var(--series-5)", "h"]])}
    <div class="kvrow">${kpi("Pipeline", 102, " GWh", dir(pct(102, 92)))}${kpi("Projects tracked", 64, "", `<span class="up">+7 QoQ</span>`)}${kpi("Median size", 1.2, " GWh", `<span class="mu">up from 0.8</span>`)}</div>
    <table class="stock-table dt"><thead><tr><th>Megafactory</th><th class="n">GWh/yr</th><th>Utilization (est.)</th></tr></thead><tbody>${D.energy.factories.map((f) => `<tr><td>${f.n}</td><td class="n">${f.cap}</td><td><div class="hb"><i style="width:${f.util}%"></i></div><span class="mu"> ${f.util}%</span></td></tr>`).join("")}</tbody></table>`, { src: "Project-level data is not reported by Tesla: utility interconnection queues (e.g. ERCOT, CAISO), developer press releases, state PUC filings — manually curated list; Megafactory capacity from the quarterly deck" });
};
const newsPanel = () => {
  const n = D.news, wl = n.vol.map((_, i) => `${i % 4 === 0 ? "W" + (i + 1) : ""}|${i === 0 ? "Apr" : i === 13 ? "Jul" : ""}`);
  return panel("energy-news", "Energy news trend", "Weekly article volume (bars) and net sentiment (line, right axis, −1…+1), last 26 weeks; topic small multiples — no article list", `
    <div class="kvrow">${kpi("Articles / wk", n.vol.at(-1), "", dir(pct(n.vol.slice(-4).reduce((a, b) => a + b), n.vol.slice(-8, -4).reduce((a, b) => a + b)), "4w"))}${kpi("Net sentiment", "+0.27", "", `<span class="up">▲ +0.06 4w</span>`)}${kpi("Share negative", 21, "%", dir(-6, "4w", true))}</div>
    ${chart({ labels: wl, w: HW, h: 140, series: [{ type: "bar", vals: n.vol, color: "var(--series-5)" }, { type: "line", vals: n.sent.map((v) => v + 0), color: "var(--green)", axis: "r" }], yfmt: (v) => `${Math.round(v)}`, yfmtR: (v) => `+${v.toFixed(2)}` })}
    <table class="stock-table dt"><thead><tr><th>Topic</th><th>26-week volume</th><th class="n">Vol 4w Δ</th><th class="n">Net sent.</th><th>Mix</th></tr></thead><tbody>${n.topics.map((t) => { const a = t.v.slice(-4).reduce((x, y) => x + y), b = t.v.slice(-8, -4).reduce((x, y) => x + y); return `<tr><td>${t.t}</td><td>${spark(t.v, { w: 110, h: 18, color: "var(--series-5)", bars: true })}</td><td class="n">${dir(pct(a, b), "")}</td><td class="n ${t.s > 0.05 ? "up" : t.s < -0.05 ? "dn" : "mu"}">${t.s > 0 ? "+" : ""}${t.s.toFixed(2)}</td><td><div class="hb sm2"><i style="width:${Math.round(a / 2.2)}%;background:${t.s >= 0 ? "var(--green)" : "var(--red)"}"></i></div></td></tr>`; }).join("")}</tbody></table>`, { src: "Existing dashboard news collector + sentiment scoring, filtered to energy topics (keyword/classifier tags); weekly aggregation" });
};
const chargersPanel = () => {
  const c = D.chargers, tot = sum(c.regions.map((r) => r.sites)), stalls = sum(c.regions.map((r) => r.stalls));
  return panel("chargers", "Chargers", "Supercharger and Semi Megacharger sites (map, two marker styles with toggles); site growth by region (stacked bars), stalls per site and non-Tesla share", `
    <div class="kvrow">${kpi("Supercharger sites", fmtK(tot.at(-1)), "", dir(qoq(tot)) + dir(yoy(tot), "YoY"))}${kpi("Connectors", stalls.at(-1).toFixed(1), "K", dir(qoq(stalls)) + dir(yoy(stalls), "YoY"))}${kpi("Stalls / site", (stalls.at(-1) * 1000 / tot.at(-1)).toFixed(1), "", `<span class="up">+0.2 YoY</span>`)}${kpi("Megacharger sites", last(c.mega), "", dir(qoq(c.mega)))}${kpi("Non-Tesla sessions", last(c.nonTeslaShare), "%", `<span class="up">+3 pts QoQ</span>`)}</div>
    <div class="split"><div>${chargerMap()}</div><div>${chart({ labels: D.QL, w: PHONE ? WW : 560, h: 170, series: [...c.regions.map((r) => ({ type: "bar", vals: r.sites, color: r.c })), { type: "line", vals: c.mega, color: "var(--amber)", axis: "r" }], yfmtR: (v) => `${Math.round(v)}` })}${legend([...c.regions.map((r) => [r.r, r.c]), ["Megacharger sites (right)", "var(--amber)", "ln"]])}
    <div class="sm s4">${c.regions.map((r) => `<div class="smc tight"><div class="smh"><i style="background:${r.c}"></i>${r.r}</div><div class="smv"><span class="kn">${fmtK(r.sites.at(-1))}</span>${spark(r.stalls, { w: 80, h: 20, color: r.c })}</div><div>${dir(yoy(r.sites), "sites YoY")}</div></div>`).join("")}</div></div></div>`, { wide: true, src: "Tesla quarterly deck (Supercharger stations &amp; connectors, global); regional split + site locations from public charger maps (supercharge.info community data, NREL AFDC/OpenChargeMap for US) — licence check needed" });
};

const html = `
<header class="stock-heading"><div class="stock-heading-copy"><h2>TSLA · Tesla, Inc.</h2><p class="stock-company-description">$000.00 <span class="up">▲ 0.00%</span> · Updated Oct 18 · <span class="ex">EXAMPLE DATA — static design mock, numbers are invented</span></p></div><a class="stock-dashboard-link" href="#">← Back to dashboard</a></header>
<nav class="tabs"><span class="tb">Overview</span><span class="tb">KPIs</span><span class="tb">Fundamentals</span><span class="tb">Calls</span><span class="tb on">Deep dive · Tesla</span></nav>
<div class="banner">${EX} Every value, map marker and trend on this page is example data for layout review. Real values would come from the sources listed under each panel.</div>
${PHONE ? `<nav class="jump">${["Forecast", "Robotaxi", "Energy", "Semi", "Chargers", "FSD", "Secondary"].map((x, i) => `<span class="tgl ${i ? "" : "on"}">${x}</span>`).join("")}</nav>` : ""}
<section class="panel tp wide" id="scoreboard"><header class="panel-header"><div><h2>Trend scoreboard ${EX}</h2><p class="panel-subtitle">Latest value, 11-quarter sparkline, QoQ / YoY for each section. Inverse metrics (reports, days of supply) color a decline as good.</p></div><div class="ph-r"><span class="chip">As of 2026Q3</span></div></header><div class="panel-body">${scoreboard()}</div></section>
${forecastPanel()}
${group("autonomy", "Robotaxi &amp; autonomy", "Fleet · Cybercab · NHTSA")}
${robotaxiPanel()}${cybercabPanel()}${opsPanel()}${sgoPanel()}
${group("energy", "Commercial energy", "Production · deployments")}
${energyProdPanel()}${energyDeployPanel()}
${group("semi", "Tesla Semi", "Contracts · orders · production")}
${semiPanel()}
${group("chargers", "Chargers", "Supercharger &amp; Megacharger network")}
${chargersPanel()}
${group("fsd", "FSD", "Paid users by region")}
${fsdPanel()}
<h3 class="stock-section-title grp sec">Secondary<span class="grp-n">lower-priority trends · collapsed by default on phone</span></h3>
${group("vehicles", "Vehicles", "Production · deliveries · inventory")}
${prodPanel()}${invPanel()}
${group("robotics", "Optimus", "Humanoid robot progress")}
${optimusPanel()}
${group("factories", "Manufacturing footprint", "New factories &amp; capacity")}
${factoriesPanel()}
${group("energy2", "Energy projects &amp; news", "Pipeline · news trend")}
${pipelinePanel()}${newsPanel()}
<p class="foot">EXAMPLE DATA · design mock for issue #242 · Not investment advice.</p>`;
function opsPanel() {
  const vpd = [null,null,null,null,null,40,85,120,150,172,190], wait = [null,null,null,null,null,null,9.5,8.1,7.0,6.2,5.4];
  return panel("rt-ops", "Robotaxi utilization", "Paid miles per quarter (bars) and miles per vehicle per day (line, right axis); wait time and rides as tiles", `
  <div class="kvrow">${kpi("Paid miles (Q)", last(R.paidMiles), "M", dir(qoq(R.paidMiles)))}${kpi("Miles / vehicle / day", last(vpd), "", dir(qoq(vpd)))}${kpi("Median wait", last(wait), " min", dir(qoq(wait), "QoQ", true))}${kpi("Rides (Q)", "1.1", "M", dir(88))}</div>
  ${chart({ labels: D.QL, w: HW, h: 160, series: [{ type: "bar", vals: R.paidMiles, color: "var(--series-1)" }, { type: "line", vals: vpd, color: "var(--green)", axis: "r" }], yfmt: (v) => `${v.toFixed(0)}M`, yfmtR: (v) => `${v.toFixed(0)}` })}
  ${legend([["Paid miles (M)", "var(--series-1)"], ["Miles / vehicle / day (right)", "var(--green)", "ln"]])}
  <p class="note">Wait time / rides only if Tesla discloses them or a ride-sampling panel is licensed; otherwise these tiles show "not reported".</p>`, { src: "Earnings deck/call (cumulative paid miles, rides); third-party ride sampling optional" });
}
function semiTeaser() { return ""; }

// Pair the half-width cybercab panel with a half-width "rate" companion: put robotaxi rate stats next to it.
document.getElementById("root").innerHTML = `<div class="tpage">${html}</div>`;
const only = q.get("only");
if (only) { document.querySelectorAll(".tpage > *").forEach((el) => { if (el.id !== only) el.style.display = "none"; }); document.getElementById(only).classList.add("wide"); }
document.body.dataset.ready = "1";
