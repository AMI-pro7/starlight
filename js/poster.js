// Открытка А4: настоящее небо вокруг звезды и луч, который пришёл к человеку.
import { R, hue, separation } from "./astro.js";
import { conName, date, getLang, span, starName, t, trillions } from "./text.js";

export function drawPoster(canvas, W, order, p, sky, paper) {
  const H = Math.round(W * 1.41429), g = canvas.getContext("2d"), s = p.star, u = W / 100, F = '"Golos Text",system-ui,sans-serif', D = '"Svet Digits",Prata,Georgia,serif'; canvas.width = W; canvas.height = H;
  const ink = paper ? "#1b1430" : "#ffffff", soft = paper ? "#564c70" : "#cfc6dc", c = hue(s.c), hot = paper ? c.map((x) => Math.round(x * 0.62)) : c;
  if (paper) { g.fillStyle = "#ffffff"; g.fillRect(0, 0, W, H); } else { const b = g.createLinearGradient(0, 0, 0, H); b.addColorStop(0, "#090815"); b.addColorStop(0.62, "#171029"); b.addColorStop(1, "#3c2138"); g.fillStyle = b; g.fillRect(0, 0, W, H); }
  const X = W / 2, Y = H * 0.33, k = W * 1.02, d0 = s.dec * R, limit = H * 0.63;
  const at = (ra, dec) => { const a = (ra - s.ra) * R, d = dec * R, q = Math.sin(d0) * Math.sin(d) + Math.cos(d0) * Math.cos(d) * Math.cos(a); return q < 0.3 ? null : [X - (k * Math.cos(d) * Math.sin(a)) / q, Y - (k * (Math.cos(d0) * Math.sin(d) - Math.sin(d0) * Math.cos(d) * Math.cos(a))) / q]; };
  const fade = (y) => Math.min(1, Math.max(0, (limit - y) / (H * 0.14)));
  g.lineCap = "round"; for (const [id, parts] of sky.lines) { const own = id.slice(0, 3) === s.con; for (const part of parts) for (let i = 1; i < part.length; i++) { const a = at(...part[i - 1]), b = at(...part[i]); if (!a || !b) continue; const f = Math.min(fade(a[1]), fade(b[1])); if (f <= 0) continue; g.globalAlpha = f * (own ? 0.75 : 0.22); g.strokeStyle = ink; g.lineWidth = u * (own ? 0.16 : 0.1); g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); } }
  for (const z of sky.stars) { const a = at(z[0], z[1]); if (!a || a[0] < 0 || a[0] > W || a[1] < 0 || a[1] > limit) continue; g.globalAlpha = fade(a[1]) * Math.min(1, 1.2 - z[2] * 0.12); g.fillStyle = paper ? ink : `rgb(${hue(z[3] * 1.15)})`; g.beginPath(); g.arc(a[0], a[1], Math.max(0.09, 0.62 - z[2] * 0.085) * u, 0, 7); g.fill(); }
  g.textBaseline = "middle"; g.textAlign = "center"; const L = getLang() === "ru" ? 5 : 6;
  for (const z of sky.stars) { if (z[2] > 2.8) break; const a = z[5] && at(z[0], z[1]); if (!a || a[0] < u * 9 || a[0] > W - u * 9 || a[1] < u * 4 || separation([s.ra, s.dec], z) < 3) continue; g.globalAlpha = fade(a[1]) * 0.8; g.fillStyle = soft; g.font = `400 ${u * 1.8}px ${F}`; g.fillText(z[L], a[0], a[1] + u * 2); }
  g.globalAlpha = 1; const end = H * 0.655, l = g.createLinearGradient(0, Y, 0, end); l.addColorStop(0, `rgba(${hot},1)`); l.addColorStop(1, `rgba(${hot},.15)`); g.strokeStyle = l; g.lineWidth = u * 0.3; g.beginPath(); g.moveTo(X, Y); g.lineTo(X, end); g.stroke();
  const o = g.createRadialGradient(X, Y, 0, X, Y, u * 11); o.addColorStop(0, paper ? `rgba(${hot},1)` : "#fff"); o.addColorStop(0.07, `rgba(${hot},.9)`); o.addColorStop(0.3, `rgba(${hot},.22)`); o.addColorStop(1, `rgba(${hot},0)`); g.fillStyle = o; g.beginPath(); g.arc(X, Y, u * 11, 0, 7); g.fill(); g.strokeStyle = `rgb(${hot})`; g.lineWidth = u * 0.22; g.beginPath(); g.arc(X, Y, u * 3.4, 0, 7); g.stroke();
  const wrap = (text, font, size, color, y, max, lead = 1.42) => { g.font = font.replace("$", size); g.fillStyle = color; const out = []; let cur = ""; for (const x of text.split(/[^\S\u00a0]+/)) { const n = cur ? cur + " " + x : x; if (g.measureText(n).width > max && cur) { out.push(cur); cur = x; } else cur = n; } out.push(cur); for (const x of out) { g.fillText(x, X, y); y += size * lead; } return y; };
  const name = order.name || date(p.born); let z = u * 8.6; g.font = `400 ${z}px ${D}`; const m = g.measureText(name).width; if (m > W * 0.84) z *= (W * 0.84) / m;
  let y = wrap(name, `400 $px ${D}`, z, ink, H * 0.705, W * 0.9) - z * 0.42 + u * 1.2; if (order.name) y = wrap(date(p.born), `500 $px ${F}`, u * 2.7, soft, y + u * 0.6, W * 0.8) + u * 0.9;
  if (order.text) y = wrap(order.text.slice(0, 160), `400 $px ${D}`, u * 2.9, ink, y + u * 1, W * 0.74); if (order.from) y = wrap(order.from.slice(0, 60), `500 $px ${F}`, u * 2.2, soft, y + u * 0.3, W * 0.74);
  g.globalAlpha = 0.95; let f = H * 0.874; for (const x of [`${starName(s)}, ${conName(sky, s.con)}`, t("m8", { a: date(p.left), b: date(p.night) }), `${t("f1")} ${span(s.d)}, ${trillions(s.d)}`]) f = wrap(x, `500 $px ${F}`, u * 2.5, soft, f, W * 0.92); g.globalAlpha = 1;
  g.font = `500 ${u * 2.1}px ${F}`; g.fillStyle = soft; g.fillText(t("brand"), X, H * 0.968);
}
