// Фильм: свет звезды летит через жизнь человека. Кадр зависит только от времени,
// поэтому один и тот же код показывает фильм на сайте и собирает видео по кадрам.
import { DAY, R, YEAR, bestTime, dayNo, gmst, hue, pick, xyz } from "./astro.js";
import { look, vec } from "./space.js";
import { conName, date, milestones, starName, t as say, trillions, years } from "./text.js";

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = (x) => { x = clamp(x); return x * x * x * (x * (6 * x - 15) + 10); };
const lerp = (a, b, k) => a + (b - a) * k;
const show = (t, a, b, fade = 0.9) => clamp(Math.min((t - a) / fade, (b - t) / fade)); // плавно появиться и уйти
const SERIF = '"Svet Digits", Prata, Georgia, serif', SANS = '"Golos Text", system-ui, sans-serif';

export function plan(stars, order) {
  const born = dayNo(order.born), night = dayNo(order.night), hit = pick(stars, born, night);
  if (!hit || hit.wait) return { ...hit, born, night };
  const age = hit.age / YEAR;
  const own = (order.events || []).filter((e) => e.y && e.t).map((e) => [(Date.UTC(+e.y, 6, 1) / DAY - born) / YEAR, e.t.trim(), +e.y]).filter((e) => e[0] > -0.6 && e[0] < age);
  const events = (order.events ? own : milestones(age).map(([a, w]) => [a, w, new Date((born + a * YEAR) * DAY).getUTCFullYear()])).map(([a, w, y]) => [clamp(a / age, 0.02, 0.97), w, y]).sort((a, b) => a[0] - b[0]).slice(0, 8);
  return { ...hit, born, night, years: age, events };
}

export class Film {
  constructor(space, sky) { this.space = space; this.sky = sky; this.photo = null; this.inset = 0; } // inset — доля высоты снизу, занятая кнопками
  set(order, planned, city) {
    this.order = order; this.p = planned; this.city = city;
    const s = this.star = planned.star; this.col = hue(s.c); this.dir = xyz(s.ra, s.dec); this.pos = xyz(s.ra, s.dec, s.d);
    this.space.own = this.pos; // саму звезду и её спутников рисуем отдельно
    const n = planned.events?.length || 0, flight = 5 + 3.3 * n;
    let at = 0; const T = this.T = {}; for (const [k, d] of [["title", 5], ["star", 8], ["leave", 5.4], ["fly", flight], ["home", 9], ["land", 8.5], ["photo", 6], ["card", 8]]) { T[k] = at; at += d; }
    this.length = at;
    // Остановки идут через равное время фильма, а путь между ними плавный.
    const X = [0, ...(planned.events || []).map((_, i) => 2.6 + 3.3 * i), flight], Y = [0, ...(planned.events || []).map((e) => e[0]), 1];
    this.stops = (planned.events || []).map((e, i) => ({ at: T.fly + 2.6 + 3.3 * i, u: e[0], text: e[1], year: e[2] }));
    const d = X.slice(1).map((x, i) => (Y[i + 1] - Y[i]) / Math.max(1e-6, x - X[i])), m = X.map((_, i) => (i === 0 ? d[0] * 0.4 : i === X.length - 1 ? d[i - 1] * 0.4 : d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i])));
    this.way = (x) => { x = clamp(x, 0, flight); let i = 0; while (i < X.length - 2 && x > X[i + 1]) i++; const h = X[i + 1] - X[i], q = (x - X[i]) / h; return (2 * q ** 3 - 3 * q * q + 1) * Y[i] + (q ** 3 - 2 * q * q + q) * h * m[i] + (3 * q * q - 2 * q ** 3) * Y[i + 1] + (q ** 3 - q * q) * h * m[i + 1]; };
    const [lat, lon] = [city[2], city[3]], best = bestTime(s, planned.night, lat, lon), ms = best ? best.ms : planned.night * DAY + 9 * 36e5;
    this.zenith = xyz(gmst(ms) + lon, lat); this.alt = best?.alt ?? 40;
    this.side = vec.norm(vec.cross(Math.abs(this.dir[2]) > 0.92 ? [1, 0, 0] : [0, 0, 1], this.dir)); this.up = vec.norm(vec.cross(this.dir, this.side));
  }
  turned(a, dip = 0) { const c = Math.cos(a), s = Math.sin(a), q = Math.cos(dip), z = Math.sin(dip); return look(this.dir.map((x, i) => (x * c + this.side[i] * s) * q - this.up[i] * z), this.up); }

  // Живая звезда на первом экране.
  // edge — где кончается текст, доля ширины: звезда встаёт правее него.
  idle(g, w, h, t, col, cool, edge = 0) {
    const S = this.space, wide = w > h; S.size(w, h);
    S.begin(this.turned(0.02 * Math.sin(t * 0.05)), [0, 0, 0], 62, 1, 0.8);
    const r = wide ? 0.66 : 0.74, xy = wide ? [Math.max(0.47, 2 * edge - 0.95 + (r * h) / w), 0.03] : [0.1, -0.97];
    S.sun(xy, r, col, t + 20, cool);
    g.drawImage(S.canvas, 0, 0, w, h);
  }

  // После фильма: звезда остаётся гореть над кнопками.
  rest(g, w, h, t) {
    const S = this.space, tall = h > w; S.size(w, h); S.begin(this.turned(0.35 + t * 0.004), [0, 0, 0], 62, 0.8, 0.9); S.glow([0, tall ? 0.5 : 0.52], 0.9 + 0.04 * Math.sin(t * 0.9), this.col, ease(t / 1.6)); g.globalAlpha = 1; g.drawImage(S.canvas, 0, 0, w, h);
  }

  frame(g, w, h, t) {
    const { T, space: S, col, star, p } = this, tall = h > w, u = Math.min(w, h), cool = star.c > 1.6 ? 1 : 0.2;
    t = clamp(t, 0, this.length - 1e-3); S.size(w, h); g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
    const mid = tall ? 0.24 : 0.27; let dark = 0;
    if (t < T.fly) {
      const a = t - T.star, b = t - T.leave, near = ease((t - 3) / 6.2), off = ease(b / 2.6), turn = ease((b - 1.9) / 3.3) * Math.PI;
      const rad = lerp(0.012, tall ? 0.72 : 0.56, near ** 2.2) * (1 - off) ** 3.2 + 0.0001, y = lerp(mid, 0, off);
      const fov = lerp(58, 74, off), cam = this.turned(turn, Math.atan(y * Math.tan((fov * R) / 2) * (h / u))); S.begin(cam, this.pos.map((x) => x * lerp(0.9995, 0.985, off)), fov, ease(t / 4) * lerp(1, 1.3, off), ease(t / 3) * lerp(1, 3.5, off));
      const at = S.project(this.dir); if (at) { const xy = at; if (rad > 0.02) S.sun(xy, rad, col, t, cool, ease(t / 3)); S.glow(xy, 0.34 + 0.5 * off * (1 - off) * 4 * 0.5, col, ease(t / 2.4) * clamp(1.1 - rad * 7)); if (b > -0.7) S.glow(xy, 2.6, col, Math.exp(-(((b + 0.05) / 0.42) ** 2)) * 0.9); }
      g.drawImage(S.canvas, 0, 0, w, h);
      if (b > 2.4) this.beam(g, w, h, 0, ease((b - 2.6) / 2.2));
      this.words(g, w, h, date(p.born), this.order.name || "", show(t, 0.5, 5.2, 1.1), tall ? 0.6 : 0.64, 1.5);
      this.words(g, w, h, say("m1"), "", show(t, 5.0, 7.6, 0.8), tall ? 0.8 : 0.83);
      this.words(g, w, h, [say(Math.abs(p.gap) <= 3 ? "m2a" : Math.abs(p.gap) <= 45 ? "m2b" : "m2c"), say("m2", { s: starName(star) })], say("m2s", { c: conName(this.sky, star.con), k: trillions(star.d) }), show(a, 2.9, 8.3), tall ? 0.79 : 0.83);
      this.words(g, w, h, say("m3"), "", show(b, 1.9, 5.3), tall ? 0.3 : 0.26);
    } else if (t < T.home) {
      const k = this.way(t - T.fly), eye = this.pos.map((x) => x * lerp(0.985, 0.004, k)), left = star.d * (1 - k);
      const cam = this.turned(Math.PI + 0.03 * Math.sin(t * 0.21)); S.begin(cam, eye, 74, 1.3, 4);
      const sunXY = S.project(this.dir.map((x) => -x)); S.glow(sunXY, 0.1 + 0.55 / (1 + left * 0.5), [255, 240, 205], clamp(0.25 + 1.6 / (1 + left * 0.35)));
      g.drawImage(S.canvas, 0, 0, w, h); this.beam(g, w, h, k, 1, sunXY);
      for (const s of this.stops) this.words(g, w, h, s.text, String(s.year), show(t, s.at - 1.35, s.at + 1.75, 0.7), tall ? 0.24 : 0.23, 1.1, true);
      this.hud(g, w, h, k, show(t, T.fly + 0.2, T.home + 0.3, 0.8));
    } else if (t < T.land) {
      const a = t - T.home, k = ease(a / 5.6), go = ease((a - 0.4) / 3.4); S.begin(this.turned(Math.PI + 0.5 * go), [0, 0, 0], 74, lerp(1.3, 1, k), lerp(4, 1.2, k));
      const sx = lerp(0, tall ? -2.6 : -1.75, go), sy = lerp(0, 0.42, go), er = 0.004 + (tall ? 0.8 : 0.68) * k ** 3.2; S.glow([sx, sy], lerp(0.7, 2.6, ease(a / 2.4)), [255, 241, 210], 1.35);
      const ey = tall ? 0.1 : 0.12; S.earth([0, ey * k], er, this.city[2] * 0.72, this.city[3] + lerp(-34, -8, ease(a / 9)), [-0.86, 0.36, -0.36], t, ease((a - 0.5) / 1.4)); if (er < 0.1) S.glow([0, ey * k], 0.2, [150, 190, 255], ease((a - 0.4) / 1.2) * (1 - er * 10));
      g.drawImage(S.canvas, 0, 0, w, h);
      const f = clamp((a - 4.6) / 3.1), q = S.place(this.city[2], this.city[3]), X = w / 2 + (q[0] * er * u) / 2, Y = h * (0.5 - (ey * k) / 2) - (q[1] * er * u) / 2; if (f > 0) this.arrive(g, w, h, X, Y, f);
      this.words(g, w, h, say("m4"), "", show(a, 0.3, 3.1, 0.7), tall ? 0.8 : 0.84); this.words(g, w, h, say("m5"), "", show(a, 3.6, 7.6, 0.8), tall ? 0.8 : 0.88);
      dark = ease((a - 8.1) / 0.9);
    } else if (t < T.photo) {
      const a = t - T.land, axis = vec.norm(vec.cross(this.dir, this.zenith)), tilt = -(tall ? 17 : 13) * R, c = Math.cos(tilt), s = Math.sin(tilt), X = vec.cross(axis, this.dir), f = this.dir.map((x, i) => x * c + X[i] * s);
      S.begin(look(f, this.zenith), [0, 0, 0], tall ? 58 : 60, lerp(1.2, 1.35, a / 9), 3.2); S.lines(ease((a - 0.8) / 1.6) * 0.45, star.con, ease((a - 1.2) / 1.6) * 0.75);
      const xy = S.project(this.dir), hit = ease((a - 2.6) / 0.7); S.glow(xy, 0.34 + 0.3 * hit * Math.exp(-(a - 3) * 0.7), col, 0.75 + 0.4 * hit); g.drawImage(S.canvas, 0, 0, w, h);
      this.ground(g, w, h, xy, clamp((a - 0.9) / 2.2), hit * Math.exp(-Math.max(0, a - 3.2) * 0.35)); this.words(g, w, h, say("m6"), date(p.night), show(a, 3.0, 8.4), tall ? 0.45 : 0.47, 1, true); dark = 1 - ease(a / 0.9);
    } else {
      const a = t - T.photo, b = t - T.card; S.begin(this.turned(0.35 + t * 0.004), [0, 0, 0], 62, 0.8, 0.9); if (b > -0.6) S.glow([0, tall ? 0.56 : 0.62], 0.7, col, ease((b + 0.6) / 1.5)); g.drawImage(S.canvas, 0, 0, w, h);
      const k = show(a, 0, 6.2, 0.9); if (k > 0) { const z = u * (tall ? 0.8 : 0.62), x = (w - z) / 2, y = h * (tall ? 0.42 : 0.42) - z / 2, zoom = 1 + a * 0.016; g.save(); g.globalAlpha = k; g.beginPath(); g.rect(x, y, z, z); g.clip(); g.fillStyle = "#05040a"; g.fillRect(x, y, z, z); if (this.photo) { g.imageSmoothingQuality = "high"; g.drawImage(this.photo, x - (z * (zoom - 1)) / 2, y - (z * (zoom - 1)) / 2, z * zoom, z * zoom); } g.restore(); g.save(); g.globalAlpha = k * ease((a - 0.9) / 0.9); g.strokeStyle = "rgba(255,255,255,.28)"; g.lineWidth = u * 0.002; g.strokeRect(x, y, z, z); g.strokeStyle = `rgb(${col})`; g.lineWidth = u * 0.0028; g.beginPath(); g.arc(w / 2, y + z / 2, z * lerp(0.2, 0.115, ease((a - 0.9) / 1.3)), 0, 7); g.stroke(); g.restore(); this.words(g, w, h, say("m7"), this.photoNote || say("m7s"), k, tall ? 0.78 : 0.86, 0.9); }
      if (b > -0.2) this.card(g, w, h, b);
      dark = a < 0.8 ? 1 - ease(a / 0.8) : ease((t - this.length + 1.1) / 1.1);
    }
    if (dark > 0) { g.globalAlpha = clamp(dark); g.fillStyle = "#07060c"; g.fillRect(0, 0, w, h); g.globalAlpha = 1; }
    this.logo(g, w, h, t < T.card ? 0.62 * ease(t / 2) : 0);
  }

  // Дорога света: годы уходят под зрителя, остановки — кольца.
  beam(g, w, h, k, alpha, sun = [0, 0]) {
    if (alpha <= 0) return; const tan = this.space.tan, ly = this.star.d, H = 0.34, cx = ((sun?.[0] ?? 0) + 1) / 2 * w, cy = (1 - (sun?.[1] ?? 0)) / 2 * h, y = (s) => cy + (H / s / tan[1]) * (h / 2), here = k * ly, c = this.col, u = Math.min(w, h);
    g.save(); g.globalCompositeOperation = "lighter"; g.globalAlpha = alpha;
    const head = 0.72, hy = y(head);
    for (const [z, k0, k1] of [[0.085, 0.012, 0.03], [0.068, 0.014, 0.035], [0.052, 0.016, 0.045], [0.038, 0.02, 0.06], [0.026, 0.03, 0.08], [0.016, 0.05, 0.14], [0.009, 0.1, 0.3], [0.0036, 0.4, 0.95]]) { const l = g.createLinearGradient(0, cy, 0, h); l.addColorStop(0, `rgba(${c},0)`); l.addColorStop(clamp((hy - cy) / (h - cy)), `rgba(${c},${k0})`); l.addColorStop(1, `rgba(${c},${k1})`); g.fillStyle = l; g.beginPath(); g.moveTo(cx - 0.5, cy); g.lineTo(cx + 0.5, cy); g.lineTo(cx + u * z, h); g.lineTo(cx - u * z, h); g.fill(); }
    const by = new Date(this.p.left * DAY).getUTCFullYear(), taken = new Set(this.stops.map((e) => e.year)); g.textBaseline = "middle"; g.textAlign = "left";
    for (let n = Math.ceil(here + 0.3); n < ly && n < here + 26; n++) { const s = n - here, r = (0.075 / s / tan[0]) * (w / 2), a = clamp(2.4 / s) * clamp((s - 0.3) * 5); g.fillStyle = `rgba(${c},${a * 0.8})`; g.fillRect(cx - r, y(s) - Math.max(0.6, r * 0.035), r * 2, Math.max(1.2, r * 0.07)); const z = (u * 0.045) / s; if (z > u * 0.011 && !taken.has(by + n)) { g.font = `500 ${z}px ${SANS}`; g.fillStyle = `rgba(236,229,238,${a * 0.75})`; g.fillText(String(by + n), cx + r * 1.35, y(s)); } }
    for (const e of this.stops) { const s = e.u * ly - here; if (s < 0.05 || s > 22) continue; const r = (0.62 / s / tan[0]) * (w / 2); g.strokeStyle = `rgba(${c},${clamp(1.8 / s, 0, 0.9) * clamp(s * 4)})`; g.lineWidth = Math.min(u * 0.012, u * 0.006 / s + 0.6); g.beginPath(); g.arc(cx, y(s), r, 0, 7); g.stroke(); }
    const z = u * 0.075, b = g.createRadialGradient(cx, hy, 0, cx, hy, z); b.addColorStop(0, "rgba(255,255,255,1)"); b.addColorStop(0.14, `rgba(${c},.9)`); b.addColorStop(0.42, `rgba(${c},.2)`); b.addColorStop(1, `rgba(${c},0)`); g.fillStyle = b; g.beginPath(); g.arc(cx, hy, z, 0, 7); g.fill(); g.restore();
  }
  hud(g, w, h, k, alpha) {
    if (alpha <= 0) return; const p = this.p, tall = h > w, u = Math.min(w, h), day = p.left + k * (p.night - p.left), y = new Date(Math.max(day, p.born) * DAY).getUTCFullYear(), age = Math.max(0, Math.floor((day - p.born) / YEAR + 1e-6)), m = u * 0.065, base = Math.min(h - m * (tall ? 2.4 : 1.1), this.inset ? h * (1 - this.inset) - u * 0.02 : h);
    g.save(); g.globalAlpha = alpha; g.shadowColor = "rgba(6,4,12,.9)"; g.shadowBlur = u * 0.02; g.fillStyle = "#fff"; g.textBaseline = "alphabetic"; g.textAlign = "left";
    g.font = `400 ${u * 0.115}px ${SERIF}`; g.fillText(String(y), m, base); g.font = `500 ${u * 0.036}px ${SANS}`; g.fillStyle = "#e6dfea"; g.fillText(age ? years(age) : say("m1"), m, base - u * 0.125);
    g.textAlign = "right"; g.fillStyle = "#fff"; g.font = `400 ${u * 0.115}px ${SERIF}`; g.fillText(String(Math.round(k * this.star.d * 9.4607)), w - m, base); g.font = `500 ${u * 0.036}px ${SANS}`; g.fillStyle = "#e6dfea"; g.fillText(say("km"), w - m, base - u * 0.125); g.restore();
  }
  arrive(g, w, h, x, y, f) {
    const c = this.col, u = Math.min(w, h), q = clamp(f / 0.42), e = q * q, x0 = x + u * 0.55, y0 = y - u * 0.9, X = lerp(x0, x, e), Y = lerp(y0, y, e); g.save(); g.globalCompositeOperation = "lighter";
    if (q < 1) { const l = g.createLinearGradient(X + (x0 - x) * 0.3, Y + (y0 - y) * 0.3, X, Y); l.addColorStop(0, `rgba(${c},0)`); l.addColorStop(1, `rgba(${c},.95)`); g.strokeStyle = l; g.lineWidth = u * 0.006; g.lineCap = "round"; g.beginPath(); g.moveTo(X + (x0 - x) * 0.3, Y + (y0 - y) * 0.3); g.lineTo(X, Y); g.stroke(); }
    const r = clamp((f - 0.4) / 0.6), z = u * (0.03 + 0.09 * Math.exp(-r * 3) * (q >= 1 ? 1 : 0.2)), b = g.createRadialGradient(X, Y, 0, X, Y, z); b.addColorStop(0, "rgba(255,255,255,.95)"); b.addColorStop(0.25, `rgba(${c},.75)`); b.addColorStop(1, `rgba(${c},0)`); g.fillStyle = b; g.beginPath(); g.arc(X, Y, z, 0, 7); g.fill();
    if (r > 0) for (const d of [0, 0.22]) { const s = clamp(r - d) * 1.25; if (s > 0 && s < 1) { g.strokeStyle = `rgba(${c},${(1 - s) * 0.7})`; g.lineWidth = u * 0.003; g.beginPath(); g.arc(x, y, u * 0.3 * s, 0, 7); g.stroke(); } } g.restore();
  }
  ground(g, w, h, xy, fly, hit) {
    const u = Math.min(w, h), tall = h > w, c = this.col, bx = w * (tall ? 0.36 : 0.34), by = h * (tall ? 0.855 : 0.80), sx = ((xy[0] + 1) / 2) * w, sy = ((1 - xy[1]) / 2) * h, ang = Math.atan2(sy - by, sx - bx), L = u * 0.13;
    const air = g.createLinearGradient(0, h * 0.55, 0, h); air.addColorStop(0, "rgba(40,26,58,0)"); air.addColorStop(1, "rgba(92,52,74,.62)"); g.fillStyle = air; g.fillRect(0, h * 0.5, w, h * 0.5);
    const mx = bx + Math.cos(ang) * L * 0.62, my = by + Math.sin(ang) * L * 0.62; g.save(); g.globalCompositeOperation = "lighter";
    if (fly > 0) { const e = fly * fly * (3 - 2 * fly), X = lerp(sx, mx, e), Y = lerp(sy, my, e), l = g.createLinearGradient(sx, sy, X, Y); l.addColorStop(0, `rgba(${c},.12)`); l.addColorStop(1, `rgba(${c},.9)`); g.strokeStyle = l; g.lineWidth = u * 0.0042; g.beginPath(); g.moveTo(sx, sy); g.lineTo(X, Y); g.stroke(); const z = u * 0.05, b = g.createRadialGradient(X, Y, 0, X, Y, z); b.addColorStop(0, "#fff"); b.addColorStop(0.2, `rgba(${c},.8)`); b.addColorStop(1, `rgba(${c},0)`); g.fillStyle = b; g.beginPath(); g.arc(X, Y, z, 0, 7); g.fill(); }
    if (hit > 0.01) { const z = u * 0.42, b = g.createRadialGradient(bx, by, 0, bx, by, z); b.addColorStop(0, `rgba(${c},${0.55 * hit})`); b.addColorStop(1, `rgba(${c},0)`); g.fillStyle = b; g.beginPath(); g.arc(bx, by, z, 0, 7); g.fill(); } g.restore();
    const hill = (f, base, amp, ph) => { g.fillStyle = f; g.beginPath(); g.moveTo(0, h); for (let i = 0; i <= 60; i++) { const q = i / 60; g.lineTo(q * w, h * base - u * amp * (Math.sin(q * 3.1 + ph) + 0.35 * Math.sin(q * 7.3 + ph * 2) + 0.12 * Math.sin(q * 19 + ph))); } g.lineTo(w, h); g.fill(); };
    hill("#20152b", tall ? 0.93 : 0.92, 0.035, 2.2); const foot = h * (tall ? 0.945 : 0.935); hill("#0c0811", tall ? 0.965 : 0.955, 0.028, 0.35);
    g.save(); g.strokeStyle = g.fillStyle = "#0c0811"; g.lineCap = "round"; g.lineJoin = "round"; g.lineWidth = u * 0.0085; for (const k of [-0.052, 0.004, 0.056]) { g.beginPath(); g.moveTo(bx, by); g.lineTo(bx + u * k, foot + u * 0.02); g.stroke(); }
    g.save(); g.translate(bx, by); g.rotate(ang); g.fillRect(-L * 0.5, -u * 0.0165, L * 1.02, u * 0.033); g.fillRect(L * 0.46, -u * 0.021, L * 0.16, u * 0.042); g.fillRect(-L * 0.66, -u * 0.009, L * 0.2, u * 0.018); g.fillStyle = `rgba(${c},${0.25 + 0.75 * hit})`; g.fillRect(L * 0.615, -u * 0.018, u * 0.004, u * 0.036); g.restore();
    const px = bx - u * 0.155, fy = foot + u * 0.018, H = u * 0.235; g.beginPath(); g.ellipse(px + H * 0.035, fy - H * 0.915, H * 0.066, H * 0.08, 0.2, 0, 7); g.fill(); g.beginPath(); g.moveTo(px - H * 0.1, fy - H * 0.77); g.quadraticCurveTo(px, fy - H * 0.87, px + H * 0.1, fy - H * 0.77); g.lineTo(px + H * 0.115, fy - H * 0.4); g.lineTo(px + H * 0.095, fy); g.lineTo(px + H * 0.02, fy); g.lineTo(px, fy - H * 0.36); g.lineTo(px - H * 0.03, fy); g.lineTo(px - H * 0.105, fy); g.lineTo(px - H * 0.12, fy - H * 0.42); g.closePath(); g.fill(); g.lineWidth = H * 0.055; g.beginPath(); g.moveTo(px + H * 0.08, fy - H * 0.74); g.quadraticCurveTo(px + H * 0.2, fy - H * 0.6, px + H * 0.33, fy - H * 0.68); g.stroke(); g.restore();
  }
  card(g, w, h, b) {
    const tall = h > w, u = Math.min(w, h), o = this.order, p = this.p; const name = o.name || date(p.born);
    this.words(g, w, h, name, o.name ? date(p.born) : "", ease((b - 0.4) / 1.4), tall ? 0.44 : 0.42, 1.55); if (o.text || o.from) this.words(g, w, h, "", [o.text, o.from].filter(Boolean), ease((b - 1.4) / 1.4), tall ? 0.62 : 0.655);
    this.words(g, w, h, "", [`${starName(this.star)}, ${conName(this.sky, this.star.con)}`, say("m8", { a: date(p.left), b: date(p.night) })], ease((b - 2.2) / 1.4) * 0.85, tall ? 0.82 : 0.84, 0.92); this.logo(g, w, h, ease((b - 0.4) / 1.4) * clamp(1 - this.inset * 25), true); // под кнопками логотип не нужен
  }
  // Крупная надпись по центру: большая строка шрифтом с засечками, под ней поясняющая.
  words(g, w, h, big, small, a, y, scale = 1, halo) {
    if (!(a > 0)) return; const u = Math.min(w, h), max = w * 0.88, lines = [];
    const put = (text, font, size, color, gap) => { let z = size; g.font = `${font.replace("$", z)}`; for (const para of [].concat(text).filter(Boolean)) { let cur = ""; for (const word of String(para).split(/[^\S\u00a0]+/)) { const next = cur ? cur + " " + word : word; if (g.measureText(next).width > max && cur) { lines.push([cur, z, font, color, gap]); cur = word; } else cur = next; } lines.push([cur, z, font, color, gap]); } };
    g.save(); let S1 = u * 0.074 * scale; for (const word of [].concat(big).join(" ").split(/[^\S\u00a0]+/)) { g.font = `400 ${S1}px ${SERIF}`; const m = g.measureText(word).width; if (m > max) S1 *= max / m; }
    put(big, `400 $px ${SERIF}`, S1, "#ffffff", 1.22); put(small, `500 $px ${SANS}`, u * 0.042 * (scale > 1.2 ? 1.15 : 1) * (scale < 1 ? scale : 1), "#ece5ee", 1.5);
    const H = lines.reduce((s, l) => s + l[1] * l[4], 0); let Y = h * y - H / 2; if (y > 0.6 && this.inset) Y = Math.min(Y, h * (1 - this.inset) - H); g.globalAlpha = clamp(a);
    if (halo) { const r = Math.max(w * 0.34, u * 0.5), b = g.createRadialGradient(0, 0, 0, 0, 0, 1); b.addColorStop(0, "rgba(7,5,14,.62)"); b.addColorStop(1, "rgba(7,5,14,0)"); g.save(); g.translate(w / 2, h * y); g.scale(r * 1.2, H * 1.25); g.fillStyle = b; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill(); g.restore(); }
    g.textAlign = "center"; g.textBaseline = "alphabetic"; g.shadowColor = "rgba(6,4,12,.95)"; g.shadowBlur = u * 0.028; for (const [s, z, f, c, k] of lines) { Y += z * k; g.font = f.replace("$", z); g.fillStyle = c; g.fillText(s, w / 2, Y - z * (k - 1) * 0.6); } g.restore();
  }
  logo(g, w, h, a, center) {
    if (a <= 0) return; const u = Math.min(w, h), z = u * 0.03, tall = h > w; g.save(); g.globalAlpha = a; g.font = `500 ${z}px ${SANS}`; g.textBaseline = "middle"; const text = say("brand"), tw = g.measureText(text).width, x = center ? (w - tw - z * 1.5) / 2 : u * 0.05, y = center ? h * (tall ? 0.945 : 0.945) : u * 0.06, c = this.col;
    g.strokeStyle = `rgb(${c})`; g.lineWidth = z * 0.12; g.lineCap = "round"; g.beginPath(); g.moveTo(x, y + z * 0.42); g.lineTo(x + z * 0.72, y - z * 0.26); g.stroke(); g.fillStyle = "#fff"; g.beginPath(); g.arc(x + z * 0.8, y - z * 0.34, z * 0.2, 0, 7); g.fill(); g.shadowColor = "rgba(6,4,12,.9)"; g.shadowBlur = u * 0.012; g.fillText(text, x + z * 1.45, y); g.restore();
  }
}
