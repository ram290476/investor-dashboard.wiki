// Tiny SVG chart helpers for the static Tesla deep-dive mock. Theme colors come from CSS custom properties.
export const fmtK = (v) => Math.abs(v) >= 1e6 ? `${+(v / 1e6).toFixed(2)}M` : Math.abs(v) >= 1e3 ? `${+(v / 1e3).toFixed(v >= 1e5 ? 0 : 1)}K` : `${+v.toFixed(1)}`;
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
function niceMax(v) { if (v <= 0) return 1; const p = 10 ** Math.floor(Math.log10(v)); const n = v / p; return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 3 ? 3 : n <= 4 ? 4 : n <= 5 ? 5 : n <= 6 ? 6 : n <= 8 ? 8 : 10) * p; }
const tickN = (m) => { const p = 10 ** Math.floor(Math.log10(m)), n = Math.round(m / p); return n === 3 || n === 6 ? 3 : n === 5 || n === 10 || n === 1 ? 5 : 4; };

/** chart({labels, series:[{type:'bar'|'line'|'step'|'area', vals, color, name, axis:'r', dash}], h, yfmt, yfmtR, stack}) */
export function chart({ labels, series, w = 560, h = 150, yfmt = fmtK, yfmtR = fmtK, stack = true, years = true, ticks = 4, marks = [] }) {
  const L = 40, R = series.some((s) => s.axis === "r") ? 40 : 8, T = 8, B = years ? 30 : 18;
  const iw = w - L - R, ih = h - T - B, n = labels.length, bw = iw / n;
  const bars = series.filter((s) => s.type === "bar" && s.axis !== "r");
  const left = series.filter((s) => s.axis !== "r"), right = series.filter((s) => s.axis === "r");
  const maxOf = (ss, stacked) => {
    if (!ss.length) return 1;
    let m = 0;
    for (let i = 0; i < n; i++) {
      const b = ss.filter((s) => s.type === "bar");
      const sb = stacked ? b.reduce((a, s) => a + (s.vals[i] ?? 0), 0) : Math.max(0, ...b.map((s) => s.vals[i] ?? 0));
      m = Math.max(m, sb, ...ss.filter((s) => s.type !== "bar").map((s) => (s.type === "band" ? s.hi[i] : s.vals[i]) ?? 0));
    }
    return niceMax(m * 1.05);
  };
  const mL = maxOf(left, stack); let mR = maxOf(right, false);
  const y = (v, m) => T + ih - (v / m) * ih;
  ticks = tickN(mL);
  { const st = mR / ticks, p = 10 ** Math.floor(Math.log10(st)), m = [1, 2, 2.5, 5, 10].find((k) => k * p >= st); mR = m * p * ticks; }
  let g = "";
  for (let k = 0; k <= ticks; k++) {
    const v = (mL / ticks) * k, yy = y(v, mL);
    g += `<line x1="${L}" x2="${w - R}" y1="${yy}" y2="${yy}" stroke="var(--grid)" stroke-width="1"/>`;
    g += `<text x="${L - 5}" y="${yy + 3}" text-anchor="end" class="ax">${esc(yfmt(v))}</text>`;
    if (right.length) g += `<text x="${w - R + 5}" y="${yy + 3}" class="ax">${esc(yfmtR((mR / ticks) * k))}</text>`;
  }
  const gw = stack ? bw * 0.68 : (bw * 0.78) / Math.max(1, bars.length);
  for (let i = 0; i < n; i++) {
    let acc = 0;
    bars.forEach((s, j) => {
      const v = s.vals[i]; if (v == null) { if (j === 0) g += `<rect x="${L + i * bw + bw * 0.16}" y="${T + ih - 2}" width="${bw * 0.68}" height="2" fill="var(--line)"/>`; return; }
      const x = stack ? L + i * bw + bw * 0.16 : L + i * bw + bw * 0.11 + j * gw;
      const y0 = y(acc + v, mL), y1 = y(acc, mL);
      g += `<rect x="${x.toFixed(1)}" y="${y0.toFixed(1)}" width="${(gw - (stack ? 0 : 1)).toFixed(1)}" height="${Math.max(0.5, y1 - y0).toFixed(1)}" fill="${s.color}" ${s.hatch ? `fill-opacity=".35" stroke="${s.color}" stroke-dasharray="2 2"` : ""} rx="1.5"/>`;
      if (stack) acc += v;
    });
  }
  for (const s of series.filter((q) => q.type === "band")) {
    const up = [], dn = []; s.lo.forEach((v, i) => { if (v == null) return; const x = L + i * bw + bw / 2; up.push(`${x.toFixed(1)},${y(s.hi[i], mL).toFixed(1)}`); dn.unshift(`${x.toFixed(1)},${y(v, mL).toFixed(1)}`); });
    g += `<polygon points="${up.join(" ")} ${dn.join(" ")}" fill="${s.color}" fill-opacity=".16" stroke="${s.color}" stroke-opacity=".4" stroke-dasharray="2 2"/>`;
  }
  for (const s of series.filter((q) => q.type !== "bar" && q.type !== "band")) {
    const m = s.axis === "r" ? mR : mL;
    const pts = s.vals.map((v, i) => v == null ? null : [L + i * bw + bw / 2, y(v, m)]);
    let d = "", prev = null;
    pts.forEach((p) => { if (!p) { prev = null; return; } if (!prev) d += `M${p[0].toFixed(1)},${p[1].toFixed(1)}`; else if (s.type === "step") d += `H${p[0].toFixed(1)}V${p[1].toFixed(1)}`; else d += `L${p[0].toFixed(1)},${p[1].toFixed(1)}`; prev = p; });
    if (s.type === "area") { const f = pts.filter(Boolean); g += `<path d="${d}L${f.at(-1)[0]},${T + ih}L${f[0][0]},${T + ih}Z" fill="${s.color}" fill-opacity=".14"/>`; }
    g += `<path d="${d}" fill="none" stroke="${s.color}" stroke-width="${s.width ?? 1.8}" ${s.dash ? `stroke-dasharray="${s.dash}"` : ""}/>`;
    const last = pts.filter(Boolean).at(-1); if (last && !s.nodot) g += `<circle cx="${last[0]}" cy="${last[1]}" r="2.6" fill="${s.color}"/>`;
  }
  for (const mk of marks) { const x = L + mk.i * bw + bw / 2; g += `<line x1="${x}" x2="${x}" y1="${T}" y2="${T + ih}" stroke="var(--amber)" stroke-dasharray="3 3"/><text x="${x + 3}" y="${T + 9}" class="ax" fill="var(--amber)">${esc(mk.t)}</text>`; }
  const step = n > 14 ? Math.ceil(n / 12) : 1;
  labels.forEach((lb, i) => {
    const [a, b] = String(lb).split("|");
    if (i % step === 0) g += `<text x="${L + i * bw + bw / 2}" y="${T + ih + 12}" text-anchor="middle" class="ax">${esc(a)}</text>`;
    if (years && b) g += `<text x="${L + i * bw + 2}" y="${T + ih + 24}" class="ax yr">${esc(b)}</text><line x1="${L + i * bw}" x2="${L + i * bw}" y1="${T + ih}" y2="${T + ih + 26}" stroke="var(--control-line)" stroke-opacity=".5"/>`;
  });
  return `<svg class="ch" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid meet" role="img">${g}</svg>`;
}

export function spark(vals, { w = 90, h = 24, color = "var(--price)", bars = false } = {}) {
  const f = vals.filter((v) => v != null), mn = bars ? 0 : Math.min(...f), mx = Math.max(...f), r = mx - mn || 1;
  const X = (i) => 1 + (i * (w - 4)) / (vals.length - 1 || 1), Y = (v) => h - 2 - ((v - mn) / r) * (h - 5);
  if (bars) { const bw = (w - 2) / vals.length; return `<svg class="sp" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${vals.map((v, i) => `<rect x="${1 + i * bw}" y="${Y(v)}" width="${bw * 0.7}" height="${h - 2 - Y(v)}" fill="${i === vals.length - 1 ? color : "var(--muted)"}" fill-opacity="${i === vals.length - 1 ? 1 : 0.45}"/>`).join("")}</svg>`; }
  const d = vals.map((v, i) => `${i ? "L" : "M"}${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join("");
  return `<svg class="sp" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"><path d="${d}" fill="none" stroke="${color}" stroke-width="1.5"/><circle cx="${X(vals.length - 1)}" cy="${Y(vals.at(-1))}" r="2.2" fill="${color}"/></svg>`;
}

/** Direction mark like the company page: colored word + ▲/▼ move. */
export function dir(pct, label = "QoQ", inverse = false) {
  if (pct == null) return `<span class="direction-mark direction-mark-flat"><span class="mono">${label}</span> <span class="direction-word">n/a</span></span>`;
  const up = pct > 0.05, dn = pct < -0.05, good = inverse ? dn : up, bad = inverse ? up : dn;
  const cls = good ? "up" : bad ? "down" : "flat";
  return `<span class="direction-mark direction-mark-${cls}"><span class="mono">${label}</span> <span class="direction-word">${up ? "▲" : dn ? "▼" : "■"} ${Math.abs(pct).toFixed(1)}%</span></span>`;
}
export const pct = (a, b) => (b ? ((a - b) / b) * 100 : null);

/** Milestone timeline: rows [{name, sub, items:[{s,e?,t,st:'done'|'plan'|'slip'}]}], range [start,end] in fractional years. */
export function timeline(rows, { w = 1180, start = 2023, end = 2028, rowH = 26, label = 150, now = 2026.8 } = {}) {
  const iw = w - label - 10, X = (t) => label + ((t - start) / (end - start)) * iw, h = rows.length * rowH + 36;
  let g = "";
  for (let yv = Math.ceil(start); yv <= end; yv++) g += `<line x1="${X(yv)}" x2="${X(yv)}" y1="0" y2="${h - 16}" stroke="var(--grid)"/><text x="${X(yv) + 3}" y="${h - 4}" class="ax">${yv}</text>`;
  g += `<line x1="${X(now)}" x2="${X(now)}" y1="0" y2="${h - 16}" stroke="var(--blue)" stroke-dasharray="3 3"/><text x="${X(now)}" y="8" text-anchor="middle" class="ax" fill="var(--blue)">today</text>`;
  rows.forEach((r, i) => {
    const cy = i * rowH + rowH / 2 + 14;
    g += `<text x="0" y="${cy + 1}" class="tl-n">${esc(r.name)}</text>${r.sub ? `<text x="0" y="${cy + 11}" class="ax">${esc(r.sub)}</text>` : ""}`;
    g += `<line x1="${label}" x2="${w - 10}" y1="${cy}" y2="${cy}" stroke="var(--line)"/>`;
    for (const it of r.items) {
      const c = it.st === "done" ? "var(--green)" : it.st === "slip" ? "var(--amber)" : "var(--blue)";
      if (it.e) g += `<rect x="${X(it.s)}" y="${cy - 4}" width="${X(it.e) - X(it.s)}" height="8" rx="3" fill="${c}" fill-opacity="${it.st === "plan" ? 0.25 : 0.55}" ${it.st === "plan" ? `stroke="${c}" stroke-dasharray="2 2"` : ""}/>`;
      else g += it.st === "plan" ? `<circle cx="${X(it.s)}" cy="${cy}" r="4" fill="var(--surface)" stroke="${c}" stroke-width="1.6"/>` : `<path d="M${X(it.s)},${cy - 5}l5,5l-5,5l-5,-5z" fill="${c}"/>`;
      if (it.t) { let x = it.e ? X(it.s) + 2 : X(it.s) + 7, a = "start"; if (x + it.t.length * 5.6 > w) { x = (it.e ? X(it.e) : X(it.s) - 7); a = "end"; } g += `<text x="${x}" y="${it.e ? cy - 7 : cy + 3}" text-anchor="${a}" class="ax tl-t">${esc(it.t)}</text>`; }
    }
  });
  return `<svg class="ch" viewBox="0 0 ${w} ${h}" role="img">${g}</svg>`;
}
