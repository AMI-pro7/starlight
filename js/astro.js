// Расчёты без браузера: время, звёзды, небо. Этот же файл используют тесты и сборка фильма.
export const DAY = 864e5, YEAR = 365.25, R = Math.PI / 180;
const mod = (x, n) => ((x % n) + n) % n;

// Дата «гггг-мм-дд» → номер дня; полдень по Гринвичу, чтобы пояса ничего не сдвигали.
export const dayNo = (iso) => { const [y, m, d] = iso.split("-").map(Number); return Date.UTC(y, m - 1, d, 12) / DAY; };
export const isoOf = (n) => new Date(Math.round(n * DAY)).toISOString().slice(0, 10);
export const todayIso = (t = new Date()) => `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`;
export const validIso = (s) => /^\d{4}-\d\d-\d\d$/.test(s) && isoOf(dayNo(s)) === s;

const j2000 = (ms) => (ms - Date.UTC(2000, 0, 1, 12)) / DAY;
export const gmst = (ms) => mod(280.46061837 + 360.98564736629 * j2000(ms), 360);
const fromEcliptic = (lon, lat) => {
  const e = 23.4393 * R, l = lon * R, b = lat * R;
  return [mod(Math.atan2(Math.sin(l) * Math.cos(e) - Math.tan(b) * Math.sin(e), Math.cos(l)) / R, 360),
    Math.asin(Math.sin(b) * Math.cos(e) + Math.cos(b) * Math.sin(e) * Math.sin(l)) / R];
};
export function sun(ms) {
  const n = j2000(ms), g = (357.528 + 0.9856003 * n) * R;
  return fromEcliptic(280.46 + 0.9856474 * n + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g), 0);
}
export function moon(ms) {
  const n = j2000(ms), M = (134.963 + 13.064993 * n) * R, F = (93.272 + 13.22935 * n) * R, D = (297.85 + 12.190749 * n) * R;
  return fromEcliptic(218.316 + 13.176396 * n + 6.289 * Math.sin(M) + 1.274 * Math.sin(2 * D - M) + 0.658 * Math.sin(2 * D), 5.128 * Math.sin(F));
}
// Высота над горизонтом и азимут (0 — север, 90 — восток) в градусах.
export function altaz(ra, dec, lat, lst) {
  const h = (lst - ra) * R, d = dec * R, p = lat * R;
  const alt = Math.asin(Math.sin(d) * Math.sin(p) + Math.cos(d) * Math.cos(p) * Math.cos(h));
  return [alt / R, mod(Math.atan2(-Math.sin(h) * Math.cos(d), Math.sin(d) * Math.cos(p) - Math.cos(d) * Math.sin(p) * Math.cos(h)) / R, 360)];
}
export function separation(a, b) {
  const c = Math.sin(a[1] * R) * Math.sin(b[1] * R) + Math.cos(a[1] * R) * Math.cos(b[1] * R) * Math.cos((a[0] - b[0]) * R);
  return Math.acos(Math.min(1, Math.max(-1, c))) / R;
}

export const star = (r) => ({ ra: r[0], dec: r[1], d: r[2], err: r[3], mag: r[4], c: r[5], con: r[6], ru: r[7], en: r[8] || r[7], named: r[9], pm: r[10], planets: r[11] || [], id: r[12] });

// Видна ли звезда в тёмное время ночи с широты телескопа: Солнце ниже −12°, звезда выше 25°.
export const SITE_LAT = 45;
export function nightly(s, day, lat = SITE_LAT) {
  const [ra, dec] = sun(day * DAY);
  for (let lst = 0; lst < 360; lst += 5) if (altaz(ra, dec, lat, lst)[0] < -12 && altaz(s.ra, s.dec, lat, lst)[0] > 25) return true;
  return false;
}

// Звезда, чей свет придёт в ночь night и вышел ближе всего к дню born.
// При почти равной точности лучше звезда с именем, с планетами или яркая.
const bonus = (s) => (s.named ? 15 : 0) + (s.planets.length ? 10 : 0) + (s.mag < 7 ? 5 : 0);
export function pick(stars, born, night) {
  const age = night - born;
  if (age < stars[0].d * YEAR - 60) return { wait: born + Math.ceil(stars[0].d * YEAR), star: stars[0], age };
  const near = stars.map((s) => { const gap = s.d * YEAR - age; return [Math.hypot(gap, s.err) - bonus(s), gap, s]; }).filter((x) => x[0] < 1500).sort((a, b) => a[0] - b[0]);
  for (const [, gap, s] of near) if (nightly(s, night)) return { star: s, age, gap: Math.round(-gap), left: night - s.d * YEAR };
  return null;
}
// Звезда, которую видно глазом и чей свет ближе всего к дню рождения.
export function pickByEye(stars, born, night) {
  const age = (night - born) / YEAR;
  return stars.filter((s) => s.mag < 3.6 && nightly(s, night)).sort((a, b) => Math.abs(a.d - age) - Math.abs(b.d - age))[0] || null;
}

// Лучшее время посмотреть: звезда выше всего, пока темно. Возвращает миллисекунды и место на небе.
export function bestTime(s, day, lat, lon) {
  const noon = day * DAY - (lon / 360) * DAY;
  let best = null;
  for (let depth of [-12, -6, -1]) {
    for (let k = 0; k <= 288; k++) {
      const ms = noon + k * 3e5, lst = gmst(ms) + lon;
      if (altaz(...sun(ms), lat, lst)[0] > depth) continue;
      const [alt, az] = altaz(s.ra, s.dec, lat, lst);
      if (!best || alt > best.alt) best = { ms, alt, az, dark: depth === -12 };
    }
    if (best) break;
  }
  return best;
}

export function temperature(c) { // цвет BP−RP → температура, К: опорные точки главной последовательности
  const t = [[-0.1, 10500], [0.2, 8200], [0.5, 6800], [0.82, 5770], [1.1, 4900], [1.5, 4200], [1.9, 3800], [2.4, 3450], [3, 3150], [4, 2800], [5, 2500]];
  if (c <= t[0][0]) return t[0][1];
  for (let i = 1; i < t.length; i++) if (c <= t[i][0]) { const a = t[i - 1], b = t[i]; return Math.round((a[1] + (b[1] - a[1]) * (c - a[0]) / (b[0] - a[0])) / 50) * 50; }
  return 2500;
}
const HUES = [[-0.1, 170, 196, 255], [0.3, 214, 226, 255], [0.6, 250, 246, 255], [0.85, 255, 238, 204], [1.3, 255, 208, 150], [2, 255, 168, 112], [3.2, 255, 132, 92]];
export function hue(c) {
  if (c <= HUES[0][0]) return HUES[0].slice(1);
  for (let i = 1; i < HUES.length; i++) if (c <= HUES[i][0]) { const a = HUES[i - 1], b = HUES[i], t = (c - a[0]) / (b[0] - a[0]); return [1, 2, 3].map((j) => Math.round(a[j] + (b[j] - a[j]) * t)); }
  return HUES[6].slice(1);
}
export const xyz = (ra, dec, d = 1) => [d * Math.cos(dec * R) * Math.cos(ra * R), d * Math.cos(dec * R) * Math.sin(ra * R), d * Math.sin(dec * R)];
