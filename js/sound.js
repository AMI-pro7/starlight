// Музыка фильма: тихий гул космоса, колокол на каждой остановке, аккорд в конце. Всё считается в браузере.
const A = 220, SCALE = [0, 3, 7, 10, 12, 15, 19, 22, 24];
const hz = (n) => A * 2 ** (n / 12);

export function score(ctx, out, film, from = 0) {
  const now = ctx.currentTime + 0.05, end = film.length - from, T = film.T, at = (t) => now + t - from, nodes = [];
  const master = ctx.createGain(); master.gain.setValueAtTime(0, now); master.gain.linearRampToValueAtTime(0.85, now + 1.2); master.gain.setValueAtTime(0.85, now + Math.max(1.3, end - 2.2)); master.gain.linearRampToValueAtTime(0, now + end);
  const squash = ctx.createDynamicsCompressor(); master.connect(squash).connect(out);
  const room = ctx.createConvolver(), len = ctx.sampleRate * 3.4, ir = ctx.createBuffer(2, len, ctx.sampleRate); let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (rnd() * 2 - 1) * (1 - i / len) ** 3.2; }
  room.buffer = ir; const wet = ctx.createGain(); wet.gain.value = 0.42; room.connect(wet).connect(master);
  const voice = (f, type, t0, t1, peak, rise, fall, cut, pan = 0) => {
    if (t1 <= from) return; const o = ctx.createOscillator(), g = ctx.createGain(), l = ctx.createBiquadFilter(), p = ctx.createStereoPanner(), a = Math.max(at(t0), now), z = at(t1);
    o.type = type; o.frequency.value = f; l.type = "lowpass"; l.frequency.value = cut; p.pan.value = pan; g.gain.setValueAtTime(0.0001, a); g.gain.linearRampToValueAtTime(peak, Math.min(a + rise, z - 0.02)); g.gain.setValueAtTime(peak, Math.max(a + rise, z - fall)); g.gain.linearRampToValueAtTime(0.0001, z);
    o.connect(l).connect(g).connect(p); p.connect(master); p.connect(room); o.start(a); o.stop(z + 0.05); nodes.push(o);
  };
  const bell = (n, t, loud = 0.16) => { if (t < from) return; for (const [k, a, d] of [[1, 1, 3.4], [2.01, 0.42, 2.2], [3.02, 0.18, 1.3], [4.7, 0.07, 0.7]]) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = hz(n) * k; g.gain.setValueAtTime(0.0001, at(t)); g.gain.exponentialRampToValueAtTime(loud * a, at(t) + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, at(t) + d); o.connect(g); g.connect(master); g.connect(room); o.start(at(t)); o.stop(at(t) + d + 0.05); nodes.push(o); } };
  const pad = (chord, t0, t1, loud = 0.05) => chord.forEach((n, i) => { for (const d of [-0.05, 0.06]) voice(hz(n + d), "triangle", t0, t1, loud, 2.4, 2.6, 900 + i * 260, Math.min(0.8, (i - 1) * 0.35)); });
  voice(hz(-24), "sine", 0, film.length, 0.13, 3, 3, 300); voice(hz(-12.04), "triangle", 0, T.photo, 0.05, 5, 4, 260, -0.3);
  pad([-12, 3, 7], 0.5, T.leave + 1); bell(12, 0.7, 0.11); bell(7, T.star + 3, 0.12); bell(24, T.leave - 0.05, 0.2); bell(12, T.leave, 0.2);
  const roots = [[-12, 0, 7, 10], [-9, 3, 7, 10], [-14, -2, 5, 10], [-7, 0, 5, 8]], step = 6.6;
  for (let t = T.leave + 0.6, i = 0; t < T.land; t += step, i++) pad(roots[i % 4], t, Math.min(t + step + 2, T.land + 1.5), 0.042);
  film.stops.forEach((s, i) => { bell(SCALE[(i * 2 + 2) % SCALE.length], s.at, 0.17); bell(SCALE[(i * 2 + 4) % SCALE.length], s.at + 0.22, 0.09); });
  bell(19, T.home + 6.3, 0.14); pad([-9, -2, 3, 7, 10], T.land + 0.3, T.photo + 2, 0.045); bell(15, T.land + 3.1, 0.2); bell(22, T.land + 3.3, 0.12); bell(27, T.land + 3.5, 0.08);
  pad([-9, -2, 3, 7, 14], T.photo, film.length, 0.042); bell(10, T.photo + 0.9, 0.11); bell(3, T.card + 0.5, 0.15); bell(10, T.card + 0.8, 0.12); bell(15, T.card + 1.1, 0.12); bell(22, T.card + 1.5, 0.09);
  return { stop() { master.gain.cancelScheduledValues(ctx.currentTime); master.gain.setTargetAtTime(0, ctx.currentTime, 0.08); setTimeout(() => { for (const n of nodes) try { n.stop(); } catch {} master.disconnect(); squash.disconnect(); }, 400); } };
}
