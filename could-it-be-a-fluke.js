// "Could it be a fluke?" Slide a habit out of step with a mood and see whether the gap survives.
// Plain JavaScript, no libraries. Everything runs on the page; nothing is stored or sent.
// The people are made up here, from a seed. `Fluke.study()` is where the page's own numbers come from:
//   node could-it-be-a-fluke.js
"use strict";
const Fluke = (() => {
  // ---- counting: whole numbers all the way, so "as wide" is never a matter of rounding
  // days: [{level: 1..5, isGood, isWith}], oldest first. Lined up is position 0; the ends are joined.
  function test(days, expectsMore = true) {
    const n = days.length, isWith = days.map(d => d.isWith), isGood = days.map(d => d.isGood);
    const nWith = isWith.filter(Boolean).length, nWithout = n - nWith, good = isGood.filter(Boolean).length;
    if (Math.min(nWith, nWithout) < 5) return null;
    const goodWith = Array(n).fill(0);
    for (let w = 0; w < n; w++) if (isWith[w]) for (let k = 0; k < n; k++) if (isGood[(w + k) % n]) goodWith[k]++;
    const signed = k => goodWith[k] * nWithout - (good - goodWith[k]) * nWith;
    const wideAt = k => Math.abs(signed(k)) >= Math.abs(signed(0));
    // One or two days either way is nearly the same comparison, so it is not a try.
    const positions = Array.from({ length: Math.max(n - 5, 0) }, (_, i) => i + 3);
    const asWide = positions.filter(wideAt).length, tries = positions.length + 1, wide = asWide + 1;
    const outcome = signed(0) === 0 ? "noGap" : (signed(0) > 0) !== expectsMore ? "otherWay" : tries < 20 ? "tooFew"
      : wide * 20 <= tries ? "rare" : wide * 5 <= tries ? "some" : "common";
    const position = s => ((s % n) + n) % n;
    return { days, n, nWith, nWithout, positions, asWide, outcome, wideAt, position,
      goodWith: k => goodWith[k], goodWithout: k => good - goodWith[k],
      gap: k => Math.abs(signed(k)) / (nWith * nWithout), steps: p => p * 2 > n ? p - n : p };
  }

  // ---- where each tried position's dot stands: at or past the mark exactly when it counts as "this wide"
  // Room at both ends for the mark's head and one dot past it.
  const EDGE = 8;
  function pile(t, width, height) {
    const top = Math.max(.4, ...[0, ...t.positions].map(t.gap)), real = t.gap(0);
    let pitch, columns, tallest;
    for (pitch of [6, 5, 4, 3]) {
      const count = {}; columns = {};
      for (const k of t.positions) {
        const c = Math.floor((t.gap(k) - real) / top * Math.max(width - 2 * EDGE, 1) / pitch);
        columns[k] = t.wideAt(k) ? Math.max(c, 0) : Math.min(c, -1);
        count[columns[k]] = (count[columns[k]] || 0) + 1;
      }
      tallest = Math.max(1, ...Object.values(count));
      if (tallest * pitch <= height) break;
    }
    const rise = Math.min(pitch, height / tallest), scale = Math.max(width - 2 * EDGE, 1) / top, mark = EDGE + real * scale;
    return { mark, pitch, place: g => EDGE + g * scale, dots(tried) {
      const up = {};
      return tried.map(k => { const c = columns[k], row = up[c] = (up[c] ?? -1) + 1; return { x: mark + (c + .5) * pitch, up: (row + .5) * rise, wide: c >= 0 }; });
    } };
  }

  // ---- words
  const day = n => `${n} ${n === 1 ? "day" : "days"}`;
  const place = s => s === 0 ? "lined up" : `${day(Math.abs(s))} out of step`;
  function whole(t) {
    const n = t.positions.length, w = t.asWide;
    const count = w === 0 ? `None of the ${n} other positions had a gap this wide` : w === n ? `All ${n} other positions had a gap this wide` : `${w} of ${n} other positions had a gap this wide`;
    return { rare: `${count}. So a fluke is less likely, but not ruled out.`, some: `${count}. It could still be a fluke. More days may tell.`,
      common: `${count}, so these days alone don’t settle it.`, tooFew: `${count}. That is too few positions to tell a link from a fluke. More days will help.`,
      noGap: "Counted by whole days, there is no gap to test, so this page can’t back the finding up.",
      otherWay: "Counted by whole days, the gap leans the other way, so this page doesn’t back the finding up." }[t.outcome];
  }
  function verdict(t, tried, at) {
    if (tried.length >= t.positions.length) return whole(t);
    const s = Math.abs(t.steps(at));
    if (s > 0 && s <= 2) return "This close, the days are almost the same, so it doesn’t count as a try. Keep sliding.";
    if (!tried.length) return "This is how the days really lined up. Each position you try leaves a dot.";
    const w = tried.filter(t.wideAt).length;
    return `${tried.length} of ${t.positions.length} other positions tried. ${w || "None"} had a gap this wide.`;
  }

  // ---- a made-up person: a mood that lasts a while, a habit that comes in runs, and a link only if `effect` isn't 0
  function dice(seed) {
    let a = seed >>> 0;
    return () => { a = a + 0x6D2B79F5 >>> 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }
  function person(seed, effect, n = 60) {
    const r = dice(seed), bell = () => (r() + r() + r() + r() + r() + r() - 3) * 1.414;
    let drift = bell(), had = r() < .4;
    return Array.from({ length: n }, () => {
      drift = .5 * drift + .8 * bell(); had = r() < (had ? .55 : .3);
      const level = Math.min(5, Math.max(1, Math.round(3.1 + .75 * drift + (had ? effect : 0) + .45 * bell())));
      return { level, isGood: level >= 4, isWith: had };
    });
  }
  // The people the page shows: half have a link built in, half have none, and all have a gap wide enough to notice.
  const WIDE = .2, EFFECT = .8;
  function someone(seed) {
    const r = dice(seed ^ 0x5bd1e995), linked = r() < .5;
    for (let i = 0; ; i++) {
      const days = person((seed + i * 7919) >>> 0, linked ? EFFECT : 0), t = test(days);
      if (t && t.nWith >= 10 && t.goodWith(0) / t.nWith - t.goodWithout(0) / t.nWithout >= WIDE) return { linked, days, t };
    }
  }
  function study(people = 10000) {
    const out = { people, days: 60, linked: {}, luck: {}, anyLuck: 0 };
    for (let i = 0; i < people; i++) { const p = someone(1e6 + i), side = p.linked ? out.linked : out.luck; side[p.t.outcome] = (side[p.t.outcome] || 0) + 1; }
    // Before anyone is picked for a wide gap: how often luck alone reads "less likely".
    let all = 0;
    for (let i = 0; i < people; i++) { const t = test(person(5e7 + i, 0)); if (!t) continue; all++; if ((t.asWide + 1) * 20 <= t.positions.length + 1) out.anyLuck++; }
    out.anyLuckOf = all;
    return out;
  }

  // ---- drawing, as the app draws it. c: colors. slide: days to the right, between two days while a finger moves it
  const PITCH = 15, LAND = 134, LANE = 44, dot = (x, a, b, r) => { x.moveTo(a + r, b); x.arc(a, b, r, 0, 7); };
  function fit(canvas, w, h) {
    const d = Math.min(window.devicePixelRatio || 1, 3);
    if (canvas.width !== Math.round(w * d) || canvas.height !== Math.round(h * d)) { canvas.width = Math.round(w * d); canvas.height = Math.round(h * d); }
    const x = canvas.getContext("2d"); x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, w, h); return x;
  }
  function hill(x, w, top, rise, near) {
    const X = v => w * v / 375, Y = v => top + rise * v;
    x.beginPath();
    if (near) { x.moveTo(0, Y(.66)); x.bezierCurveTo(X(100), Y(.84), X(190), Y(.48), w, Y(.68)); }
    else { x.moveTo(0, Y(.4)); x.bezierCurveTo(X(80), Y(.1), X(170), Y(.16), X(240), Y(.36)); x.bezierCurveTo(X(310), Y(.56), X(350), Y(.46), w, Y(.28)); }
    x.lineTo(w, LAND); x.lineTo(0, LAND); x.closePath(); x.fill();
  }
  function rows(canvas, w, t, slide, running, c) {
    const x = fit(canvas, w, LAND + LANE), sky = x.createLinearGradient(0, 0, 0, LAND);
    sky.addColorStop(0, c.skyTop); sky.addColorStop(1, c.skyLow); x.fillStyle = sky; x.fillRect(0, 0, w, LAND);
    x.fillStyle = c.far; hill(x, w, LAND - 70, 70, false); x.fillStyle = c.near; hill(x, w, LAND - 52, 52, true);
    x.fillStyle = c.card; x.fillRect(0, LAND, w, LANE);
    const shown = Math.min(t.n, Math.floor(w / PITCH)), left = (w - shown * PITCH) / 2 + PITCH / 2, first = t.n - shown, near = Math.round(slide);
    x.lineCap = "round"; x.setLineDash([1, 4]); x.lineWidth = 1.2; x.strokeStyle = c.ink;
    const cols = Array.from({ length: shown }, (_, i) => ({ x: left + i * PITCH, y: 18 + (5 - t.days[first + i].level) * 20, on: !running && t.days[t.position(first + i - near)].isWith }));
    for (const m of cols) { x.globalAlpha = m.on ? .65 : .2; x.beginPath(); x.moveTo(m.x, m.y + 9); x.lineTo(m.x, LAND - 4); x.stroke(); }
    x.setLineDash([]); x.globalAlpha = .75; x.lineWidth = 1.5; x.beginPath(); for (const m of cols) if (!m.on) dot(x, m.x, m.y, 4); x.stroke();
    x.globalAlpha = 1; x.fillStyle = c.accent; x.beginPath(); for (const m of cols) if (m.on) dot(x, m.x, m.y, 6); x.fill();
    const w0 = Math.floor(slide), part = slide - w0, y = LAND + LANE / 2;
    // Between two days, the one coming in on the left appears as the one on the right goes.
    for (let i = part > 0 ? -1 : 0; i < shown; i++) {
      const big = t.days[t.position(first + i - w0)].isWith;
      x.globalAlpha = (running ? .4 : 1) * (i < 0 ? part : i === shown - 1 ? 1 - part : 1);
      x.fillStyle = big ? c.accent : c.mute; x.beginPath(); dot(x, left + (i + part) * PITCH, y, big ? 6 : 2); x.fill();
    }
    x.globalAlpha = 1;
  }
  const ROOM = 64, PILE = 18 + 26 + ROOM;
  function heap(canvas, w, t, tried, at, c, font) {
    const x = fit(canvas, w, PILE), p = pile(t, w, ROOM), g = PILE - 1, r = p.pitch * .4;
    x.strokeStyle = c.ink; x.globalAlpha = .3; x.lineWidth = 1; x.beginPath(); x.moveTo(0, g); x.lineTo(w, g); x.stroke(); x.globalAlpha = 1;
    const dots = p.dots(tried);
    for (const wide of [false, true]) { x.fillStyle = wide ? c.accent : c.mute; x.beginPath(); for (const d of dots) if (d.wide === wide) dot(x, d.x, g - 1 - d.up, r); x.fill(); }
    x.strokeStyle = x.fillStyle = c.accent; x.lineWidth = 1.5; x.beginPath(); x.moveTo(p.mark, 32); x.lineTo(p.mark, g); x.stroke(); x.beginPath(); dot(x, p.mark, 30, 6); x.fill();
    x.fillStyle = c.ink; x.font = font; x.textAlign = "center"; x.textBaseline = "top";
    const half = x.measureText("Lined up").width / 2; x.fillText("Lined up", Math.min(Math.max(p.mark, half), w - half), 2);
    if (at) { x.beginPath(); dot(x, p.place(t.gap(at)), g - 5, 5); x.fillStyle = c.paper; x.fill(); x.strokeStyle = c.ink; x.lineWidth = 2; x.stroke(); }
  }

  // ---- the state one toy has, and what a finger, a key and the button do to it (as `FlukePlay` in the app)
  const SECONDS = 2.4;
  function toy(t, changed, still) {
    const s = { t, slide: 0, steps: 0, tried: [], running: 0, shownTried: null };
    let raf = 0, from = 0, rest = [];
    const at = () => t.position(s.steps), isWhole = () => s.tried.length >= t.positions.length;
    const arrive = next => {
      if (next === s.steps) return;
      for (let d = next > s.steps ? 1 : -1, k = s.steps + d; ; k += d) { const p = t.position(k); if (t.positions.includes(p) && !s.tried.includes(p)) s.tried.push(p); if (k === next) break; }
      s.steps = next;
    };
    const glide = (to, seconds) => {
      cancelAnimationFrame(raf); const a = s.slide, t0 = performance.now();
      if (still()) { s.slide = to; return changed(); }
      const f = now => { const p = Math.min((now - t0) / 1000 / seconds, 1); s.slide = p === 1 ? to : a + (to - a) * (1 - (1 - p) ** 4); changed(); if (p < 1) raf = requestAnimationFrame(f); };
      raf = requestAnimationFrame(f);
    };
    const settle = () => { const w = t.steps(at()); s.slide += w - s.steps; s.steps = w; glide(w, .2); };
    const finish = () => { cancelAnimationFrame(raf); s.running = 0; s.shownTried = null; s.slide = s.steps = 0; s.tried.push(...rest); rest = []; changed(); };
    return Object.assign(s, { at, isWhole, finish,
      grab() { cancelAnimationFrame(raf); from = s.slide; },
      drag(days) { if (s.running) return; s.slide = from + days; arrive(Math.round(s.slide)); changed(); },
      drop() { if (!s.running) settle(); },
      step(d) { if (s.running) return; arrive(s.steps + d); settle(); },
      lineUp() { s.slide += t.steps(at()) - s.steps; s.steps = 0; glide(0, .36); },
      clear() { s.tried = []; changed(); },
      runAll() {
        cancelAnimationFrame(raf); rest = t.positions.filter(k => !s.tried.includes(k)); s.steps = s.slide = 0;
        if (still()) return finish();
        s.running = 1; const t0 = performance.now();
        const f = now => { if (!s.running) return; const p = Math.min((now - t0) / 1000 / SECONDS, 1); if (p === 1) return finish(); s.slide = p * t.n; s.shownTried = [...s.tried, ...rest.slice(0, Math.floor(p * rest.length))]; changed(); raf = requestAnimationFrame(f); };
        raf = requestAnimationFrame(f); changed();
      } });
  }
  return { test, pile, person, someone, study, place, whole, verdict, rows, heap, toy, PITCH, LAND, LANE, PILE, SECONDS };
})();

// ---- the website's page
if (typeof document !== "undefined" && document.getElementById("toy")) (() => {
  const $ = id => document.getElementById(id), css = getComputedStyle(document.documentElement);
  const calm = matchMedia("(prefers-reduced-motion: reduce)"), dark = matchMedia("(prefers-color-scheme: dark)");
  // The land's colors, mixed as the app mixes them.
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), out = v => `rgb(${v.map(Math.round)})`;
  let c, who, toy, told, asked = false, seed = 5;
  const paint = () => {
    const v = n => rgb(css.getPropertyValue(n).trim()), paper = v("--paper"), acc = v("--acc"), low = mix(paper, v("--card"), .55);
    c = { skyTop: out(mix(paper, acc, dark.matches ? .1 : .16)), skyLow: out(low), far: out(mix(low, acc, .16)), near: out(mix(low, acc, .3)),
      ink: out(v("--ink")), accent: out(v("--aink")), mute: out(v("--mute")), card: out(mix(v("--card"), paper, .45)), paper: out(v("--card")) };
  };
  const text = (id, s) => { if ($(id).textContent !== s) $(id).textContent = s; };
  function draw() {
    const { t } = who, at = toy.at(), run = !!toy.running, w = $("slide").clientWidth, done = toy.isWhole();
    if (!w) return;
    Fluke.rows($("rows"), w, t, toy.slide, run, c);
    Fluke.heap($("heap"), $("heap").clientWidth, t, toy.shownTried || toy.tried, run ? 0 : at, c, '600 14px "Plus Jakarta Sans",sans-serif');
    const spoken = run ? "trying every position" : Fluke.place(t.steps(at));
    text("place", spoken);
    const a = t.goodWith(at), b = t.goodWithout(at);
    text("n1", `${a} of ${t.nWith} days`); text("n2", `${b} of ${t.nWithout} days`);
    $("b1").style.width = `${100 * a / t.nWith}%`; $("b2").style.width = `${100 * b / t.nWithout}%`;
    const s = $("slide"); s.setAttribute("aria-valuenow", t.steps(at)); s.setAttribute("aria-valuetext", `${spoken}. Good or great: ${a} of ${t.nWith} days with a walk, ${b} of ${t.nWithout} without.`);
    if (!run) text("say", Fluke.verdict(t, toy.tried, at) + (done && !told ? " What do you think?" : ""));
    text("all", done ? "Meet someone else" : "Try every position"); $("all").disabled = run;
    $("all").parentElement.hidden = done && !told; $("all").parentElement.style.display = done && !told ? "none" : "";
    $("ask").hidden = !done || told;
    // The button that was pressed has gone: a keyboard goes on from the question.
    if (asked && done && !told) { asked = false; $("real").focus({ preventScroll: true }); }
  }
  function meet(next) { seed = next; who = Fluke.someone(seed); told = false; $("told").textContent = ""; toy = Fluke.toy(who.t, draw, () => calm.matches); draw(); }
  function tell(guess) {
    told = true;
    const passed = who.t.outcome === "rare", right = guess === who.linked;
    $("told").textContent = (right ? "Yes. " : "Not this time. ") + (who.linked
      ? "I built a link into this one: a walk lifts the mood that day." + (passed ? "" : " Sixty days just weren’t enough to show it.")
      : "There is no link here. The mood was made without looking at the walks." + (passed ? " It was luck, and it passed the test anyway." : ""));
    draw(); $("all").focus({ preventScroll: true });
  }
  $("all").onclick = () => {
    if (toy.isWhole()) { meet(Math.floor(Math.random() * 1e9)); $("toy").scrollIntoView({ block: "nearest", behavior: calm.matches ? "auto" : "smooth" }); return; }
    asked = true; toy.runAll(); draw();
  };
  $("real").onclick = () => tell(true); $("luck").onclick = () => tell(false);
  let hold = null;
  const s = $("slide");
  s.onpointerdown = e => { if (toy.running) return toy.finish(); if (e.button) return; hold = e.clientX; toy.grab(); s.setPointerCapture(e.pointerId); };
  s.onpointermove = e => { if (hold !== null) toy.drag((e.clientX - hold) / Fluke.PITCH); };
  s.onpointerup = s.onpointercancel = () => { if (hold !== null) { hold = null; toy.drop(); } };
  s.onkeydown = e => { const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 1, PageDown: -1 }[e.key]; if (d) { e.preventDefault(); toy.step(d); } else if (e.key === "Home") { e.preventDefault(); toy.lineUp(); } };
  dark.addEventListener("change", () => { paint(); draw(); }); addEventListener("resize", draw);
  paint(); meet(seed); document.fonts && document.fonts.ready.then(draw);
})();

if (typeof module !== "undefined") { module.exports = Fluke; if (require.main === module) console.log(JSON.stringify(Fluke.study(), null, 1)); }
