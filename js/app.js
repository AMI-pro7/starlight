import { DAY, YEAR, dayNo, hue, isoOf, pick, pickByEye, star, todayIso, validIso } from "./astro.js";
import { CITIES, homeCity, speaksRussian } from "./cities.js";
import { Film, plan } from "./film.js";
import { drawPoster } from "./poster.js";
import { drawSky, where } from "./sky.js";
import { score } from "./sound.js";
import { Space } from "./space.js";
import { cityName, colour, conName, date, days, gapText, getLang, milestones, setLang, span, starName, t, trillions, way, years } from "./text.js";

const $ = (id) => document.getElementById(id), KEY = "birthday-light", still = matchMedia("(prefers-reduced-motion:reduce)").matches, framed = window.self !== window.top;
const make = (tag, text, cls) => { const e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; };
const S = { gift: false, born: "1995-03-14", night: todayIso(), name: "", from: "", text: "", events: null, city: homeCity(), paper: false };
const hand = !framed && !!navigator.share && matchMedia("(pointer:coarse)").matches; // можно отправить прямо с телефона
// Свой счётчик: только название события, язык и сайт, с которого пришли. Дата рождения и имя никуда не уходят. Каждое событие один раз за заход.
// Своё устройство: отметку ставит только наша ссылка #svoi, у посетителей ничего не хранится. Следующий адрес записан здесь.
const ours = () => { try { return localStorage.getItem("svoi") === "1"; } catch { return false; } };
if (location.hash === "#svoi") { try { localStorage.setItem("svoi", "1"); } catch { /* закрытое хранилище */ } location.replace("https://stroyservice-ufa.ru/#svoi"); }
const counter = document.querySelector("meta[name=counter]")?.content, told = new Set(), count = (what) => {
  const n = navigator; if (!counter || told.has(what) || n.webdriver || ours() || n.globalPrivacyControl || n.doNotTrack === "1") return; told.add(what);
  try { const body = JSON.stringify({ s: "starlight", e: what, l: getLang(), r: document.referrer && new URL(document.referrer).hostname });
    if (!n.sendBeacon?.(counter, body)) fetch(counter, { method: "POST", body, mode: "no-cors", keepalive: true, credentials: "omit" }).catch(() => {}); } catch { /* счётчик не мешает сайту */ }
};
let STARS = [], SKY, space = null, film = null, now = null, downloads = null, glError = false;

// ── память и ссылка ────────────────────────────────────────────────
function restore() {
  let o = {}; const link = new URLSearchParams(location.hash.slice(1));
  if (link.get("b")) { o = { born: link.get("b"), night: link.get("n"), name: link.get("w") || "", from: link.get("f") || "", text: link.get("t") || "", lang: link.get("l"), events: link.has("e") ? link.getAll("e").map((x) => ({ y: x.slice(0, 4), t: x.slice(5) })) : null }; o.linked = true; }
  else try { o = JSON.parse(localStorage.getItem(KEY)) || {}; delete o.night; } catch {}
  if (validIso(o.born || "") && o.born <= todayIso() && o.born >= "1928-01-01") S.born = o.born;
  if (o.night && validIso(o.night) && o.night > S.born) S.night = o.night;
  for (const k of ["name", "from", "text"]) if (typeof o[k] === "string") S[k] = o[k].slice(0, 120);
  if (Array.isArray(o.events)) S.events = o.events.filter((e) => e && typeof e.t === "string").slice(0, 8).map((e) => ({ y: String(e.y).slice(0, 4), t: e.t.slice(0, 40) }));
  const c = CITIES.find((x) => x[1] === o.city); if (c) S.city = c;
  const asked = new URLSearchParams(location.search).get("lang") || (o.linked && o.lang) || document.documentElement.dataset.lang || o.lang; setLang(asked || (speaksRussian(navigator.languages || [], Intl.DateTimeFormat().resolvedOptions().timeZone) ? "ru" : "en"));
  S.gift = !!(o.linked && S.name);
}
const remember = () => { try { localStorage.setItem(KEY, JSON.stringify({ born: S.born, name: S.name, from: S.from, text: S.text, events: S.events, city: S.city[1], lang: getLang() })); } catch {} };
const link = () => { const q = new URLSearchParams({ b: S.born, n: S.night }); if (S.name) q.set("w", S.name); if (S.from) q.set("f", S.from); if (S.text) q.set("t", S.text); q.set("l", getLang()); for (const e of S.events || []) if (e.y && e.t) q.append("e", `${e.y} ${e.t}`); return `${location.origin}${location.pathname}#${q}`; };

// ── слова ─────────────────────────────────────────────────────────
function words() {
  if (document.documentElement.lang !== getLang()) document.title = t("title"); document.documentElement.lang = getLang(); // заголовок страницы на её языке не трогаем: его читает поиск
  for (const e of document.querySelectorAll("[data-t]")) e.textContent = t(e.dataset.t);
  for (const e of document.querySelectorAll("[data-a]")) { const [a, k] = e.dataset.a.split(":"); e.setAttribute(a, t(k)); }
  $("lang").textContent = getLang() === "ru" ? "English" : "Русский"; $("lang").lang = getLang() === "ru" ? "en" : "ru"; $("gift").textContent = t("gift", { n: S.name }); $("gift").classList.toggle("hide", !S.gift); document.body.classList.toggle("gifted", S.gift); $("goB").textContent = t(S.gift ? "openGift" : "go"); $("send").classList.toggle("hide", !hand);
  $("city").replaceChildren(...CITIES.map((c) => [cityName(c), c]).sort((a, b) => a[0].localeCompare(b[0], getLang())).map(([n, c]) => { const o = make("option", n); o.value = c[1]; o.selected = c === S.city; return o; }));
}
const rows = (box, list) => box.replaceChildren(...list.filter(Boolean).map(([k, v]) => { const d = make("div"); d.append(make("dt", k), make("dd", v)); return d; }));

// ── всё, что зависит от даты ──────────────────────────────────────
function update() {
  const said = $("said"); $("born").setCustomValidity("");
  if (!validIso(S.born) || S.born > todayIso() || S.born < "1928-01-01") { said.textContent = t("badDate"); return false; }
  if (!(S.night > S.born)) S.night = todayIso() > S.born ? todayIso() : isoOf(dayNo(S.born) + 1);
  const p = plan(STARS, S), s = p?.star || STARS[0]; now = p?.left ? p : null; said.replaceChildren();
  $("found").classList.toggle("hide", !now); const col = hue(s.c); document.documentElement.style.setProperty("--star", `rgb(${col})`);
  if (p?.wait) { said.append(t("wait") + " ", make("b", date(p.wait)), "."); film?.set(S, { ...p, star: s, events: [], left: p.born, gap: 0, age: 1, years: 1 }, S.city); return false; }
  if (!now) { said.textContent = t("none"); return false; }
  said.append(t("it") + " ", make("b", starName(s)), `, ${t("con")} ${conName(SKY, s.con)}. ${t("left")} ${date(p.left)}, ${gapText(p.gap)}.`);
  $("name").textContent = `${starName(s)}, ${conName(SKY, s.con)}`; $("code").textContent = s.named || !/^(GJ|HIP|Gaia)/.test(s.en) ? "" : t("code");
  const see = s.mag < 2.2 ? "eyeCity" : s.mag < 5.5 ? "eye0" : s.mag < 9 ? "eye1" : "eye2", err = Math.max(1, Math.round(s.err)), shift = s.pm * p.years;
  rows($("facts"), [[t("f1"), span(s.d)], [t("f2"), trillions(s.d)], [t("f3"), colour(s.c)], [t("f4"), `±${days(err)} ${t("ofWay")}`], [t("f5"), t(see)], [t("f6"), t("moonW", { n: shift > 1500 ? (shift / 1865).toFixed(1) : `1/${Math.max(2, Math.round(1865 / Math.max(0.5, shift)))}` })]]);
  const P = $("planet"); P.replaceChildren(); if (s.planets.length) { const q = s.planets.slice().sort((a, b) => a[1] - b[1]), f = q[0]; P.append(t(q.length > 1 ? "pln" : "pl1") + ": ", make("b", q.map((x) => x[0]).join(", ")), "."); if (q.length === 1) P.append(` ${t("plTell", { y: f[1] })}`, f[3] ? ` ${t("plYear", { d: f[3] < 700 ? days(f[3] < 10 ? Math.round(f[3] * 10) / 10 : Math.round(f[3])) : years(Math.round(f[3] / YEAR)) })}` : ""); } else P.textContent = t("noPl");
  const i = STARS.indexOf(s), ph = $("photo"), src = `photos/${String(i >> 6).padStart(2, "0")}.jpg`, x = i % 8, y = (i % 64) >> 3; ph.style.backgroundImage = `url(${src})`; ph.style.backgroundPosition = `${(x / 7) * 100}% ${(y / 7) * 100}%`;
  if (film) { film.set(S, p, S.city); film.photo = null; const im = new Image(); im.src = src; im.decode().then(() => { if (now !== p) return; const c = document.createElement("canvas"); c.width = c.height = 256; c.getContext("2d").drawImage(im, -x * 256, -y * 256); film.photo = c; }).catch(() => {}); }
  sky(); future(); card(); return true;
}
function sky() {
  if (!now) return; const s = now.star, spot = where(s, now.night, S.city, SKY), z = getLang() === "ru" ? "ru-RU" : "en-GB";
  if (!spot) { rows($("spot"), []); $("hintsky").textContent = t("never"); drawSky($("sky"), s, null, S.city, SKY); }
  else {
    const d = new Date(spot.ms), clock = d.toLocaleTimeString(z, { hour: "2-digit", minute: "2-digit", timeZone: S.city[4] }), day = d.toLocaleDateString(z, { day: "numeric", month: "long", timeZone: S.city[4] });
    rows($("spot"), [[t("when"), `${clock}, ${day}`], [t("to"), spot.alt > 78 ? t("zen") : way(spot.az)], [t("up"), t("deg", { n: Math.round(spot.alt) })]]);
    const see = s.mag < 2.2 ? "eyeCity" : s.mag < 5.5 ? "eye0" : s.mag < 9 ? "eye1" : "eye2";
    $("hintsky").textContent = [spot.dark ? "" : t("noDark"), t("inTown", { w: t(see) }), spot.near ? t("near", { s: spot.near.name, d: t("nearDeg", { n: spot.near.deg }) }) + " " + t("fist") : ""].filter(Boolean).join(" ");
    drawSky($("sky"), s, spot, S.city, SKY);
  }
  const e = pickByEye(STARS, now.born, now.night); if (e) { const g = now.years - e.d, y = new Date((now.night - e.d * YEAR) * DAY).getUTCFullYear(); $("eye").textContent = t("eyeP", { s: starName(e), c: conName(SKY, e.con), y, a: g > 1 ? t("eyeAfter", { n: years(Math.floor(g)) }) : g < -1 ? t("eyeBefore", { n: years(Math.round(-g)) }) : t("eyeSame") }); }
}
function future() {
  const [y, m, d] = S.born.split("-").map(Number), out = [], today = dayNo(todayIso());
  for (let k = new Date().getFullYear(); out.length < 6 && k < 2100; k++) { const n = Date.UTC(k, m - 1, d, 12) / DAY; if (n < today || k === y) continue; const p = pick(STARS, now.born, n); if (p?.star && !p.wait && p.star !== now.star) out.push([n, p.star]); }
  $("years").replaceChildren(...out.map(([n, s]) => { const l = make("li"), i = make("i"); i.style.background = `rgb(${hue(s.c)})`; l.append(i, make("b", date(n)), make("span", `${starName(s)}, ${conName(SKY, s.con)}`)); return l; }));
}
function card() { if (now) drawPoster($("card"), 760, S, now, SKY, S.paper); }

// ── остановки ─────────────────────────────────────────────────────
function stops() {
  const list = S.events || (now ? milestones(now.years).map(([a, w]) => ({ y: String(new Date((now.born + a * YEAR) * DAY).getUTCFullYear()), t: w })) : []);
  $("stops").replaceChildren(...list.map((e, i) => {
    const r = make("div", null, "stop"), y = make("input"), w = make("input"), x = make("button", t("del")); y.id = `y${i}`; w.id = `w${i}`; y.inputMode = "numeric"; y.maxLength = 4; y.value = e.y; w.value = e.t; w.maxLength = 40; y.setAttribute("aria-label", t("yr")); w.setAttribute("aria-label", t("what")); y.placeholder = t("yr"); w.placeholder = t("what"); x.type = "button"; x.setAttribute("aria-label", t("del"));
    const take = () => { S.events = list; e.y = y.value.replace(/\D/g, ""); e.t = w.value; if (now) { now = plan(STARS, S); film?.set(S, now, S.city); } remember(); }; y.oninput = w.oninput = take; x.onclick = () => { list.splice(i, 1); S.events = list; take2(); stops(); }; r.append(y, w, x); return r;
  })); $("add").disabled = list.length >= 8; $("add").onclick = () => { list.push({ y: "", t: "" }); S.events = list; stops(); $(`y${list.length - 1}`).focus(); };
  const take2 = () => { if (now) { now = plan(STARS, S); film?.set(S, now, S.city); } remember(); };
}

// ── фильм ─────────────────────────────────────────────────────────
const cv = $("film"), g = cv.getContext("2d", { alpha: false }), hero = document.querySelector("header");
let edge = 0, inkEdge = 0;
const ink = () => { inkEdge = Math.max(...[...document.querySelectorAll(".say h1,.say p,.say form,.say .go")].map((e) => { const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect().right; })) / innerWidth; };
new ResizeObserver(ink).observe(document.querySelector(".say")); new MutationObserver(ink).observe(document.querySelector(".say"), { childList: true, subtree: true, characterData: true }); document.fonts.ready.then(ink);
const bar = $("bar"); let barH = 0, rested = 0; /* rested — когда кончился фильм */ new ResizeObserver(() => { if (bar.offsetHeight) barH = bar.offsetHeight; }).observe(bar);
let mode = "idle", at = 0, last = 0, quality = 1, slow = 0, seen = true, music = null, audio = null, muted = false, col = [255, 200, 150], cool = 1, wake = 0, fixed = null, done = null;
function fit() { if (fixed) { if (cv.width !== fixed[0]) [cv.width, cv.height] = fixed; return; } const w = cv.clientWidth, h = cv.clientHeight, k = Math.min(Math.min(devicePixelRatio || 1, 2), Math.sqrt(2.4e6 / Math.max(1, w * h))) * quality, W = Math.max(2, Math.round(w * k)), H = Math.max(2, Math.round(h * k)); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; } }
function loop(ms) {
  requestAnimationFrame(loop); if (!film?.star) return; const dt = Math.min(0.1, (ms - last) / 1000); last = ms; if (mode === "idle" && (!seen || (still && dt && at++ > 90))) return; fit();
  if (mode === "idle") { const c = hue(film.star.c); col = col.map((x, i) => x + (c[i] - x) * Math.min(1, dt * 3)); cool += ((film.star.c > 1.6 ? 1 : 0.2) - cool) * Math.min(1, dt * 3); film.idle(g, cv.width, cv.height, still ? 0 : ms / 1000, col.map(Math.round), cool, edge += (inkEdge - edge) * (edge ? Math.min(1, dt * 3) : 1)); }
  else if (rested) { film.rest(g, cv.width, cv.height, (ms - rested) / 1000); }
  else { const low = fixed || document.body.classList.contains("idle") ? 0 : (barH * 0.8) / innerHeight; film.inset = fixed ? 0 : film.inset + (low - film.inset) * Math.min(1, dt * 7); if (film.inset < 1e-3) film.inset = 0; if (mode === "play") at += dt; if (at >= film.length) { film.frame(g, cv.width, cv.height, film.length); if (done) return done(); mode = "pause"; at = film.length - 0.001; label(); finish(); } else film.frame(g, cv.width, cv.height, at); if (document.activeElement !== $("seek") || mode === "play") $("seek").value = Math.round((at / film.length) * 1000); if (mode === "play" && !fixed) document.body.classList.toggle("idle", ms - wake > 2600); }
  if (dt > 0.034 && dt < 0.1) slow++; else slow = Math.max(0, slow - 0.5); if (slow > 24 && quality > 0.45 && !fixed) { quality *= 0.78; slow = 0; }
}
const label = () => { $("pause").textContent = t(mode === "play" ? "pause" : "resume"); };
function tune(from) { music?.stop(); music = null; if (muted || mode !== "play") return; try { audio ||= new (window.AudioContext || window.webkitAudioContext)(); audio.resume(); music = score(audio, audio.destination, film, from); } catch {} }
function open(from = 0) { if (!film || !now) return; at = from; mode = "play"; document.body.classList.remove("ended"); rested = 0; awake(true); count("film"); wake = performance.now(); document.body.classList.add("playing"); for (const e of document.querySelectorAll("main,.top,.say,.tele,footer")) e.inert = true; label(); tune(at); $("pause").focus({ preventScroll: true }); }
function shut() { awake(false); film.inset = 0; rested = 0; document.body.classList.remove("ended"); mode = "idle"; at = 0; music?.stop(); music = null; done = null; fixed = null; document.body.classList.remove("playing", "idle"); $("rec").classList.add("hide"); for (const e of document.querySelectorAll("main,.top,.say,.tele,footer")) e.inert = false; $("bar").classList.remove("hide"); }
$("pause").onclick = () => { if (mode === "play") { mode = "pause"; tune(); } else { if (at >= film.length - 0.05) at = 0; mode = "play"; tune(at); } label(); };
$("mute").onclick = () => { muted = !muted; $("mute").setAttribute("aria-pressed", String(!muted)); $("mute").style.textDecoration = muted ? "line-through" : ""; tune(at); };
let lock = null; async function awake(on) { try { if (on) lock ||= await navigator.wakeLock?.request("screen"); else { await lock?.release(); lock = null; } } catch { lock = null; } }
// Конец фильма: получатель подарка идёт за своей звездой, остальные — собирать подарок.
function finish() { count("end"); rested = performance.now(); document.body.classList.remove("idle"); document.body.classList.add("ended"); $("endH").textContent = t(S.gift ? "endOwnH" : "endH"); $("endGo").textContent = t(S.gift ? "endOwn" : "endMake"); $("endSend").textContent = t(hand ? "send" : "copy"); $("endSend").classList.toggle("hide", S.gift || framed); $("endNote").textContent = ""; $("endGo").focus({ preventScroll: true }); }
$("endAgain").onclick = () => open(0); $("endClose").onclick = shut; $("endSend").onclick = () => send($("endNote"));
$("endGo").onclick = () => { const mine = S.gift; shut(); if (!mine) { $("make").scrollIntoView({ behavior: still ? "auto" : "smooth" }); $("who").focus({ preventScroll: true }); return; }
  Object.assign(S, { gift: false, name: "", from: "", text: "", events: null, night: todayIso() }); history.replaceState(null, "", location.pathname + location.search); for (const id of ["who", "from", "words"]) $(id).value = ""; $("night").value = S.night; words(); update(); stops(); $("born").value = ""; $("born").focus(); try { $("born").showPicker(); } catch {} };
$("close").onclick = shut; $("seek").oninput = () => { at = (+$("seek").value / 1000) * film.length; wake = performance.now(); music?.stop(); music = null; }; $("seek").onchange = () => tune(at);
for (const e of ["pointermove", "pointerdown", "keydown"]) addEventListener(e, () => { wake = performance.now(); document.body.classList.remove("idle"); });
addEventListener("keydown", (e) => { if (!document.body.classList.contains("playing") || fixed) return; if (e.key === "Escape") shut(); else if (document.body.classList.contains("ended")) return; else if (e.key === " " && !["BUTTON", "INPUT"].includes(document.activeElement?.tagName)) { e.preventDefault(); $("pause").click(); } });
let hidden = false; addEventListener("pointerdown", () => { hidden = document.body.classList.contains("idle"); }, true); // первое касание только показывает кнопки
cv.onclick = () => { if (mode !== "idle" && !fixed && !hidden && !document.body.classList.contains("ended")) $("pause").click(); };
document.addEventListener("visibilitychange", () => { if (document.hidden && mode === "play" && !fixed) $("pause").click(); });

// ── сохранение ────────────────────────────────────────────────────
async function give(blob, name) {
  if (framed) { if (!downloads) throw new Error("no downloads"); await downloads.save({ filename: name, data: blob }); return; }
  const a = make("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4);
}
// Телефон умеет отправлять сам; на компьютере копируем ссылку.
const send = async (where) => {
  const url = link(); count("gift");
  if (hand) try { return void await navigator.share({ title: t("title"), text: t(S.name ? "shareNamed" : "shareText", { n: S.name }), url }); } catch (e) { if (e.name === "AbortError") return; }
  try { await navigator.clipboard.writeText(url); where.textContent = `${t("copied")}. ${t("linkNote")}`; } catch { where.textContent = url; }
};
const note = (s) => { $("note").textContent = s; }, file = (ext) => `${getLang() === "ru" ? "svet" : "starlight"}-${S.born}.${ext}`;
$("savePoster").onclick = async () => { const c = document.createElement("canvas"); drawPoster(c, 2480, S, now, SKY, S.paper); const blob = await new Promise((r) => c.toBlob(r, "image/png")); try { await give(blob, file("png")); note(t("saved")); } catch { note(t("saveFail")); } };
$("saveFilm").onclick = async () => {
  const kind = ["video/mp4;codecs=avc1.640028,mp4a.40.2", "video/mp4", "video/webm;codecs=vp9,opus", "video/webm"].find((m) => window.MediaRecorder?.isTypeSupported?.(m)); if (!film || !kind || !cv.captureStream) return note(t("noSave"));
  fixed = innerHeight > innerWidth ? [1080, 1920] : [1920, 1080]; open(0); music?.stop(); fit(); $("bar").classList.add("hide"); $("rec").classList.remove("hide"); const bar = $("rec").querySelector("i"), stream = cv.captureStream(30);
  audio ||= new (window.AudioContext || window.webkitAudioContext)(); await audio.resume(); const out = audio.createMediaStreamDestination(); for (const a of out.stream.getAudioTracks()) stream.addTrack(a);
  const rec = new MediaRecorder(stream, { mimeType: kind, videoBitsPerSecond: 12e6 }), parts = []; rec.ondataavailable = (e) => e.data.size && parts.push(e.data); const over = new Promise((r) => (rec.onstop = r)); at = 0; music = score(audio, out, film, 0); rec.start(1000);
  const tick = setInterval(() => { bar.style.transform = `scaleX(${at / film.length})`; }, 200); await new Promise((r) => (done = r)); done = null; mode = "pause"; await new Promise((r) => setTimeout(r, 250)); rec.stop(); await over; clearInterval(tick); shut();
  const type = kind.split(";")[0], name = file(kind.includes("mp4") ? "mp4" : "webm"), blob = new Blob(parts, { type }), ready = hand && new File([blob], name, { type }); count("save");
  if (ready && navigator.canShare?.({ files: [ready] })) { $("sendFilm").classList.remove("hide"); $("sendFilm").onclick = () => navigator.share({ files: [ready] }).catch(() => {}); $("sendFilm").focus(); }
  try { await give(blob, name); note(t("saved")); } catch { note(t("saveFail")); }
};
$("copy").onclick = async () => { const s = link(); count("gift"); try { await navigator.clipboard.writeText(s); note(`${t("copied")}. ${t("linkNote")}`); } catch { note(s); } };
$("send").onclick = () => send($("note"));

// ── формы ─────────────────────────────────────────────────────────
$("go").onsubmit = (e) => { e.preventDefault(); if (update()) open(0); };
$("born").onchange = () => { S.born = $("born").value; if (S.gift) { S.gift = false; words(); } update(); stops(); remember(); };
$("edit").onsubmit = (e) => { e.preventDefault(); if (update()) open(0); };
for (const [id, k] of [["who", "name"], ["from", "from"], ["words", "text"]]) $(id).oninput = () => { S[k] = $(id).value.trim(); if (film && now) film.order = S; card(); remember(); };
$("night").onchange = () => { if (validIso($("night").value) && $("night").value > S.born) S.night = $("night").value; $("night").value = S.night; update(); };
$("city").onchange = () => { S.city = CITIES.find((c) => c[1] === $("city").value); if (film && now) film.set(S, now, S.city); sky(); remember(); };
$("dark").onclick = $("light").onclick = (e) => { S.paper = e.target.id === "light"; $("light").setAttribute("aria-pressed", S.paper); $("dark").setAttribute("aria-pressed", !S.paper); card(); };
$("lang").onclick = () => { setLang(getLang() === "ru" ? "en" : "ru"); words(); update(); stops(); label(); remember(); };

// ── запуск ────────────────────────────────────────────────────────
restore(); words(); $("born").value = S.born; $("born").max = todayIso(); $("who").value = S.name; $("from").value = S.from; $("words").value = S.text; $("night").value = S.night; if (framed) { $("copy").classList.add("hide"); $("send").classList.add("hide"); $("saveFilm").classList.add("hide"); $("savePoster").classList.add("hide"); }
const get = (f) => fetch(`data/${f}.json`).then((r) => { if (!r.ok) throw new Error(f); return r.json(); });
[STARS, SKY] = await Promise.all([get("stars").then((a) => a.map(star)), get("sky")]);
try { space = new Space(document.createElement("canvas")); space.load([], SKY.stars, SKY.lines); film = new Film(space, SKY); } catch (e) { glError = true; console.warn(e); }
update(); stops(); if (glError) note(t("gl")); requestAnimationFrame(loop);
const redraw = () => { sky(); card(); }; document.fonts?.ready.then(redraw); let w0 = innerWidth; addEventListener("resize", () => { if (innerWidth !== w0) { w0 = innerWidth; sky(); } });
new IntersectionObserver((e) => { seen = e[0].isIntersecting; }).observe(hero);
if (space) Promise.all([get("near"), get("deep"), new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = "data/earth.png"; })]).then(([near, deep, earth]) => space.load(near, SKY.stars, SKY.lines, earth, deep)).catch((e) => console.warn(e));
if (framed) window.claude?.use?.("downloads").then((d) => { downloads = d; if (d) for (const id of ["savePoster", "saveFilm"]) $(id).classList.remove("hide"); }).catch(() => {});
count(S.gift ? "open-gift" : "open");
window.birthdayLight = { S, get film() { return film; }, open, update };
