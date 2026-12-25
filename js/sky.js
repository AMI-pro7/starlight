// Окно в небо: что видно, если повернуться к звезде в лучшее время.
import { R, altaz, bestTime, gmst, hue, moon, separation } from "./astro.js";
import { conName, getLang, starName, t } from "./text.js";

export function where(star, night, city, sky) {
  const best = bestTime(star, night, city[2], city[3]);
  if (!best || best.alt < 3) return null;
  const L = getLang() === "ru" ? 5 : 6;
  const near = sky.stars.filter((s) => s[5] && s[2] < 2.6).map((s) => [separation([star.ra, star.dec], s), s]).filter((x) => x[0] > 0.3).sort((a, b) => a[0] - b[0])[0];
  return { ...best, near: near && { deg: Math.max(1, Math.round(near[0])), name: near[1][L] } };
}

export function drawSky(canvas, star, spot, city, sky) {
  const w = canvas.clientWidth, h = canvas.clientHeight, q = Math.min(2, devicePixelRatio || 1); if (!w || !h) return;
  canvas.width = w * q; canvas.height = h * q; const g = canvas.getContext("2d"); g.scale(q, q);
  const bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, "#0a0916"); bg.addColorStop(0.7, "#1a1330"); bg.addColorStop(1, "#4a2a45"); g.fillStyle = bg; g.fillRect(0, 0, w, h);
  if (!spot) return;
  const lst = gmst(spot.ms) + city[3], a0 = Math.min(52, Math.max(26, spot.alt * 0.62 + 6)) * R, z0 = spot.az * R, k = Math.max(w * 0.56, h * 0.78), cy = h * 0.52;
  const at = (alt, az) => { const a = alt * R, d = az * R - z0, c = 1 + Math.sin(a0) * Math.sin(a) + Math.cos(a0) * Math.cos(a) * Math.cos(d); return c < 0.35 ? null : [w / 2 + (k * 2 * Math.cos(a) * Math.sin(d)) / c / 1.45, cy - (k * 2 * (Math.cos(a0) * Math.sin(a) - Math.sin(a0) * Math.cos(a) * Math.cos(d))) / c / 1.45]; };
  const eq = (ra, dec) => { const [alt, az] = altaz(ra, dec, city[2], lst); return alt < -4 ? null : at(alt, az); };
  g.lineWidth = 1; g.lineCap = "round";
  for (const [id, parts] of sky.lines) { const own = id.slice(0, 3) === star.con; g.strokeStyle = own ? "rgba(255,255,255,.62)" : "rgba(190,196,235,.2)"; for (const part of parts) { g.beginPath(); let prev = null; for (const p of part) { const c = eq(p[0], p[1]); if (c && prev && Math.hypot(c[0] - prev[0], c[1] - prev[1]) < w) { g.moveTo(...prev); g.lineTo(...c); } prev = c; } g.stroke(); } }
  for (const s of sky.stars) { if (s[2] > 5.6) break; const c = eq(s[0], s[1]); if (!c || c[0] < 0 || c[0] > w || c[1] < 0 || c[1] > h) continue; g.globalAlpha = Math.min(1, 1.15 - s[2] * 0.14); g.fillStyle = `rgb(${hue(s[3] * 1.15)})`; g.beginPath(); g.arc(c[0], c[1], Math.max(0.6, 3.6 - s[2] * 0.62), 0, 7); g.fill(); }
  g.globalAlpha = 1; const box = []; const me = eq(star.ra, star.dec);
  const label = (text, x, y, font, color, must) => { g.font = font; const W = g.measureText(text).width, b = [x - 4, y - 11, x + W + 4, y + 11]; if (!must && (b[0] < 4 || b[2] > w - 4 || b[1] < 4 || b[3] > h - 34 || box.some((o) => b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1]))) return; box.push(b); g.fillStyle = color; g.textBaseline = "middle"; g.fillText(text, x, y); };
  const F = '"Golos Text",system-ui,sans-serif', c = hue(star.c), name = starName(star); g.textAlign = "left";
  if (me) { box.push([me[0] - 22, me[1] - 22, me[0] + 22, me[1] + 22]); g.font = `600 17px ${F}`; const W = g.measureText(name).width; const x = me[0] + 26 + W > w - 6 ? me[0] - 26 - W : me[0] + 26; box.push([x - 4, me[1] - 12, x + W + 4, me[1] + 12]); }
  const L = getLang() === "ru" ? 5 : 6; for (const s of sky.stars) { if (s[2] > 2.7) break; if (!s[5]) continue; const p = eq(s[0], s[1]); if (p) label(s[L], p[0] + 9, p[1], `500 14px ${F}`, "#d9d4e6"); }
  for (const id in sky.con) { const o = sky.con[id], p = eq(o[2], o[3]); if (p) label(conName(sky, id), p[0] - 30, p[1], `400 14px ${F}`, id === star.con ? "#ffffff" : "rgba(196,190,220,.62)"); }
  const m = moon(spot.ms), mp = altaz(...m, city[2], lst)[0] > 0 && eq(...m); if (mp) { g.fillStyle = "#f4efdf"; g.beginPath(); g.arc(mp[0], mp[1], 9, 0, 7); g.fill(); label(t("moon"), mp[0] + 14, mp[1], `500 14px ${F}`, "#f4efdf"); }
  g.fillStyle = "#1d1226"; g.beginPath(); let first = true; for (let d = -100; d <= 100; d += 4) { const p = at(0, spot.az + d); if (!p) continue; if (first) { g.moveTo(p[0], p[1]); first = false; } else g.lineTo(p[0], p[1]); } g.lineTo(w + 900, h + 900); g.lineTo(-900, h + 900); g.fill();
  g.textAlign = "center"; g.fillStyle = "#e9e2ee"; g.font = `600 15px ${F}`; for (const [az, id] of [[0, "N"], [90, "E"], [180, "S"], [270, "W"]]) { const p = at(0, az); if (p && p[0] > 14 && p[0] < w - 14) g.fillText(t(id), p[0], Math.min(h - 14, p[1] + 18)); }
  if (me) { const z = g.createRadialGradient(me[0], me[1], 0, me[0], me[1], 34); z.addColorStop(0, "#fff"); z.addColorStop(0.12, `rgba(${c},.9)`); z.addColorStop(1, `rgba(${c},0)`); g.fillStyle = z; g.beginPath(); g.arc(me[0], me[1], 34, 0, 7); g.fill(); g.strokeStyle = `rgb(${c})`; g.lineWidth = 2; g.beginPath(); g.arc(me[0], me[1], 17, 0, 7); g.stroke(); g.textAlign = "left"; g.font = `600 17px ${F}`; g.textBaseline = "middle"; const W = g.measureText(name).width; g.fillStyle = "#fff"; g.shadowColor = "#0a0916"; g.shadowBlur = 8; g.fillText(name, me[0] + 26 + W > w - 6 ? me[0] - 26 - W : me[0] + 26, me[1]); g.shadowBlur = 0; }
}
