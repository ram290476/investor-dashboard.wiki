// EXAMPLE DATA ONLY. Every number in this file is invented for layout. None of it is a real Tesla figure.
export const Q = ["2024Q1","2024Q2","2024Q3","2024Q4","2025Q1","2025Q2","2025Q3","2025Q4","2026Q1","2026Q2","2026Q3"];
export const QL = Q.map((q, i) => `Q${q[5]}|${q[5] === "1" || i === 0 ? q.slice(0, 4) : ""}`);
export const M = ["Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec","Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep"];
export const ML = M.map((m, i) => `${m.slice(0, 1)}|${i === 0 ? "2025" : i === 9 ? "2026" : ""}`);
export const robotaxi = {
  fleet: [null,null,null,null,null,30,120,310,620,1050,1680],
  cities: [null,null,null,null,null,1,2,4,6,9,12],
  driverless: [null,null,null,null,null,0,10,80,260,560,1010],
  paidMiles: [null,null,null,null,null,0.01,0.2,0.9,2.6,5.4,9.8], // M miles per quarter
  markets: [
    { c: "Austin", st: "Driverless", f: [10,40,90,160,240,330], since: "Jun 2025" },
    { c: "SF Bay Area", st: "Safety driver", f: [20,80,150,210,260,300], since: "Jul 2025" },
    { c: "Phoenix", st: "Driverless", f: [0,0,30,90,170,250], since: "Nov 2025" },
    { c: "Las Vegas", st: "Driverless", f: [0,0,20,60,110,170], since: "Dec 2025" },
    { c: "Dallas", st: "Driverless", f: [0,0,0,40,90,150], since: "Feb 2026" },
    { c: "Houston", st: "Safety driver", f: [0,0,0,30,70,130], since: "Mar 2026" },
    { c: "Miami", st: "Safety driver", f: [0,0,0,0,40,95], since: "May 2026" },
    { c: "Atlanta", st: "Safety driver", f: [0,0,0,0,30,80], since: "Jun 2026" },
    { c: "San Diego", st: "Safety driver", f: [0,0,0,0,20,65], since: "Jun 2026" },
    { c: "Orlando", st: "Validation", f: [0,0,0,0,0,40], since: "Aug 2026" },
    { c: "Denver", st: "Validation", f: [0,0,0,0,0,30], since: "Aug 2026" },
    { c: "Nashville", st: "Validation", f: [0,0,0,0,0,20], since: "Sep 2026" },
  ],
  planned: ["Los Angeles", "Seattle"],
};
export const cybercab = { built: [null,null,null,null,null,null,null,40,380,1450,3900], inFleet: [null,null,null,null,null,null,null,0,60,410,1100], rate: [null,null,null,null,null,null,null,0.1,0.6,1.8,4.2] };
// NHTSA SGO-style monthly report counts by kind (ADS = Robotaxi, L2 = FSD Supervised)
export const sgo = {
  kinds: [
    { k: "Rear-ended by other vehicle", c: "var(--series-1)", v: [1,1,2,2,3,3,4,4,5,5,6,7,7,8,9,9,10,11] },
    { k: "Low-speed contact w/ fixed object", c: "var(--series-2)", v: [0,1,1,2,2,2,3,2,3,4,3,4,4,5,4,5,5,6] },
    { k: "Side-swipe / lane change", c: "var(--series-3)", v: [0,0,1,1,1,2,1,2,2,2,3,2,3,3,3,4,3,4] },
    { k: "Intersection / turning", c: "var(--series-4)", v: [0,0,0,1,1,1,1,2,1,2,2,2,2,3,2,2,3,3] },
    { k: "Vulnerable road user", c: "var(--series-5)", v: [0,0,0,0,1,0,0,1,0,1,0,1,1,0,1,1,1,1] },
    { k: "Other / unknown", c: "var(--muted)", v: [0,0,1,0,0,1,1,1,1,1,1,1,2,1,2,1,2,2] },
  ],
  miles: [0.03,0.05,0.08,0.12,0.18,0.25,0.33,0.42,0.55,0.70,0.86,1.05,1.30,1.58,1.90,2.30,2.80,3.30], // M driverless miles / month
  severity: { injury: [0,0,0,0,1,0,1,1,0,1,1,1,1,1,2,1,2,2], airbag: [0,0,0,0,0,0,0,0,1,0,0,0,1,0,0,1,0,1] },
};
export const fsd = {
  subs: [0.62,0.66,0.72,0.79,0.86,0.94,1.05,1.18,1.31,1.48,1.66], // M active paid (subs+purchases)
  take: [10.5,11.2,12.0,12.9,13.6,14.4,15.6,16.9,18.0,19.6,21.2], // % of fleet
  miles: [1.3,1.6,2.0,2.4,2.9,3.4,4.1,4.9,5.8,6.9,8.1], // B cumulative supervised miles (quarterly)
  regions: [
    { r: "North America", k: "NA", c: "var(--series-1)", v: [0.55,0.58,0.62,0.67,0.72,0.77,0.83,0.90,0.97,1.05,1.13], launch: "2020" },
    { r: "China", k: "CN", c: "var(--series-2)", v: [0,0,0,0,0.02,0.05,0.08,0.11,0.13,0.16,0.19], launch: "Feb 2025" },
    { r: "Europe", k: "EU", c: "var(--series-3)", v: [0,0,0,0,0,0,0.01,0.03,0.06,0.10,0.15], launch: "Sep 2025" },
    { r: "APAC (ex-China)", k: "AP", c: "var(--series-4)", v: [0.07,0.08,0.10,0.12,0.12,0.12,0.13,0.14,0.15,0.17,0.19], launch: "2025" },
  ],
};
export const vehicles = {
  prod: [433,411,470,459,363,410,447,434,410,452,489], // K
  deliv: [387,444,463,496,337,384,497,418,398,446,470],
  byModel: { "Model 3/Y": [413,387,443,436,345,389,425,409,382,419,447], "Other models": [20,24,27,23,18,21,22,25,28,33,42] },
  dos: [27,22,20,13,25,23,10,15,18,17,16], // days of supply
  inv: [148,115,122,85,111,137,87,103,115,121,140], // K units, end of quarter
};
export const optimus = {
  built: [null,null,null,null,2,5,12,25,60,140,320], // cumulative hundreds? (units)
  inUse: [null,null,null,null,0,2,8,18,40,95,210],
  tasks: [null,null,null,null,3,5,8,12,18,26,35],
};
export const semi = {
  contracts: [3,4,5,6,8,10,13,17,22,28,35], // cumulative fleet customers
  orders: [80,95,110,135,170,210,260,340,450,600,780], // cumulative units on order
  prodQ: [null,null,null,null,null,null,null,12,40,110,240],
};
export const energy = {
  mega: [3.8,8.6,6.1,10.0,9.2,8.9,11.2,13.4,10.1,12.8,13.0], // GWh
  pw: [0.3,0.8,0.8,1.0,1.1,0.7,1.3,1.1,1.0,1.1,1.3],
  regions: [
    { r: "United States", g: 18.4, d: 12 }, { r: "Australia", g: 5.2, d: 30 }, { r: "United Kingdom", g: 3.1, d: 18 },
    { r: "Germany", g: 2.4, d: 41 }, { r: "China", g: 4.6, d: 95 }, { r: "Japan", g: 1.8, d: 22 }, { r: "Chile", g: 1.5, d: 8 },
    { r: "Canada", g: 1.2, d: 15 }, { r: "Saudi Arabia", g: 2.0, d: 160 }, { r: "Netherlands", g: 0.9, d: -5 }, { r: "New Zealand", g: 0.4, d: 10 }, { r: "Spain", g: 0.8, d: 33 },
  ],
  pipeline: { // GWh by stage, end of quarter
    announced: [18,20,24,27,30,34,37,41,46,50,55], construction: [9,11,12,15,17,19,22,25,27,31,34], commissioning: [3,4,5,5,6,7,8,9,10,11,13],
  },
  factories: [ { n: "Lathrop Megafactory", cap: 40, util: 82 }, { n: "Shanghai Megafactory", cap: 40, util: 64 }, { n: "Houston (LFP cells)", cap: 50, util: 12 }, { n: "Megapack 3 line", cap: 20, util: 5 } ],
};
export const news = { // weekly article counts + net sentiment (-1..1), last 26 weeks
  vol: [22,25,19,30,28,26,35,41,33,29,31,27,38,52,47,36,34,40,44,39,58,63,49,45,51,55],
  sent: [0.12,0.18,0.10,0.22,0.15,0.08,0.25,0.31,0.20,0.14,0.18,0.05,0.10,0.28,0.24,0.19,0.12,0.16,0.21,0.09,0.30,0.34,0.22,0.18,0.25,0.27],
  topics: [
    { t: "Utility-scale deals", v: [8,9,7,11,10,9,13,16,12,11,12,10,14,20,18,13,12,15,16,14,22,24,18,16,19,21], s: 0.32 },
    { t: "Megafactory / supply", v: [5,6,4,7,6,6,8,9,8,7,7,6,9,12,11,9,8,9,11,9,13,15,12,11,12,13], s: 0.18 },
    { t: "Tariffs / cell sourcing", v: [3,4,3,5,6,5,6,7,6,5,6,6,7,9,8,6,7,8,8,8,10,11,9,9,10,10], s: -0.21 },
    { t: "Fires / safety", v: [1,1,2,1,1,2,2,2,1,1,1,2,2,3,2,2,1,2,2,2,3,2,2,2,2,2], s: -0.44 },
    { t: "Powerwall / VPP", v: [5,5,3,6,5,4,6,7,6,5,5,3,6,8,8,6,6,6,7,6,10,11,8,7,8,9], s: 0.26 },
  ],
};
export const chargers = {
  regions: [ // sites by region (end of quarter)
    { r: "North America", c: "var(--series-1)", sites: [2650,2760,2880,3000,3110,3230,3360,3490,3610,3740,3880], stalls: [28.1,29.6,31.2,32.9,34.4,36.1,37.9,39.8,41.6,43.5,45.6] },
    { r: "Europe", c: "var(--series-3)", sites: [1210,1260,1310,1360,1410,1460,1510,1570,1630,1690,1750], stalls: [14.2,14.9,15.6,16.3,17.0,17.7,18.5,19.4,20.3,21.2,22.1] },
    { r: "China", c: "var(--series-2)", sites: [1900,1960,2020,2090,2150,2210,2270,2340,2400,2460,2530], stalls: [10.1,10.5,10.9,11.3,11.7,12.1,12.5,12.9,13.3,13.7,14.2] },
    { r: "APAC / other", c: "var(--series-4)", sites: [420,440,460,480,500,525,550,575,600,630,660], stalls: [3.1,3.3,3.5,3.7,3.9,4.1,4.3,4.6,4.9,5.2,5.5] },
  ],
  mega: [2,3,3,4,5,6,8,11,14,18,25], // Semi Megacharger sites (cumulative)
  nonTeslaShare: [3,5,8,11,14,17,20,23,26,29,32], // % of sessions from non-Tesla EVs
};
export const FQ = [...Q, "2026Q4", "2027Q1", "2027Q2", "2027Q3"];
export const FQL = FQ.map((q, i) => `Q${q[5]}|${q[5] === "1" || i === 0 ? q.slice(0, 4) : ""}`);
export const forecast = { // $B; EXAMPLE model output — the model does not exist yet
  revA: [21.3,25.5,25.2,25.7,19.3,22.5,28.1,26.2,22.9,26.6,27.4],
  revF: [null,null,null,null,null,null,null,null,null,null,27.4,29.6,27.8,30.9,33.0],
  lo:   [null,null,null,null,null,null,null,null,null,null,27.4,28.1,25.6,27.9,29.2],
  hi:   [null,null,null,null,null,null,null,null,null,null,27.4,31.0,30.1,34.0,37.1],
  prior: [null,null,null,null,null,null,null,27.0,23.8,25.9,28.1], // prior next-Q projection made one quarter earlier
  segments: [
    { s: "Automotive", a: 19.1, f: 20.4, lo: 19.3, hi: 21.6, cons: 20.0, t: [16.5,19.9,20.0,19.8,14.0,16.7,21.2,19.0,16.4,18.9,19.1] },
    { s: "Energy generation & storage", a: 3.5, f: 3.9, lo: 3.4, hi: 4.4, cons: 3.7, t: [1.6,3.0,2.4,3.1,2.7,2.8,3.4,3.6,3.0,3.4,3.5] },
    { s: "Services & other (incl. Supercharging)", a: 3.2, f: 3.4, lo: 3.2, hi: 3.6, cons: 3.3, t: [2.3,2.6,2.8,2.8,2.6,3.0,3.5,3.3,3.1,3.2,3.2] },
    { s: "FSD / software (deferred rev. release)", a: 0.9, f: 1.1, lo: 0.9, hi: 1.3, cons: null, t: [0.3,0.3,0.4,0.4,0.4,0.4,0.5,0.6,0.7,0.8,0.9] },
    { s: "Robotaxi (ride revenue)", a: 0.04, f: 0.08, lo: 0.05, hi: 0.12, cons: null, t: [0,0,0,0,0,0,0.001,0.004,0.01,0.02,0.04] },
    { s: "Semi", a: 0.06, f: 0.09, lo: 0.06, hi: 0.13, cons: null, t: [0,0,0,0,0,0,0,0.002,0.01,0.03,0.06] },
  ],
  eps: { a: 0.58, f: 0.66, lo: 0.55, hi: 0.78, cons: 0.62 },
};
export const energyProd = { // Megapack output by factory, GWh produced / quarter
  lathrop: [5.0,7.5,8.2,9.0,9.4,9.8,10.0,10.2,10.1,10.4,10.6], shanghai: [null,null,null,null,0.5,1.4,2.6,3.8,4.6,5.5,6.1], houston: [null,null,null,null,null,null,null,null,null,0.3,0.9],
};
