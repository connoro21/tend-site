/* Draws Tend's printable sheets as SVG, in millimetres. Used in the browser and, once, by node to write the first
   picture into each page. Nothing is stored and nothing is sent. */
(function (root) {
  const INK = '#262321', SOFT = '#595249', LINE = '#8f877b', FAINT = '#c9c1b3', GREEN = '#52684A';
  const PAPER = { letter: [215.9, 279.4], a4: [210, 297] };
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const MOOD = ['Great', 'Good', 'Okay', 'Low', 'Rough'], ENERGY = ['Buzzing', 'Charged', 'Steady', 'Low', 'Drained'];
  const PALETTES = {
    meadow: ['#E0A95E', '#A9BE8C', '#DCE3D5', '#9DB0C4', '#6B6A8E'],
    dusk: ['#F0B77D', '#D98C7A', '#B77C93', '#7C6A97', '#434567'],
    sea: ['#F1D79B', '#A5D0C0', '#69A7A8', '#4A7A95', '#354A6B'],
  };
  const n = v => +v.toFixed(2);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const text = (x, y, s, o = {}) => `<text x="${n(x)}" y="${n(y)}" font-size="${o.size || 3.3}" fill="${o.fill || INK}"${o.serif ? ' font-family="Newsreader,Georgia,serif"' : ''}${o.bold ? ' font-weight="600"' : ''}${o.it ? ' font-style="italic"' : ''}${o.at ? ` text-anchor="${o.at}"` : ''}>${esc(s)}</text>`;
  const path = (d, o = {}) => `<path d="${d}" fill="${o.fill || 'none'}"${o.fill && !o.line ? '' : ` stroke="${o.line || LINE}" stroke-width="${o.w || .2}"`}${o.round ? ' stroke-linecap="round"' : ''}/>`;
  const hline = (x, y, w, o) => path(`M${n(x)} ${n(y)}h${n(w)}`, o);
  const box = (x, y, w, h) => `M${n(x)} ${n(y)}h${n(w)}v${n(h)}h${n(-w)}z`;
  const dot = (x, y, r) => `M${n(x - r)} ${n(y)}a${n(r)} ${n(r)} 0 1 0 ${n(2 * r)} 0a${n(r)} ${n(r)} 0 1 0 ${n(-2 * r)} 0z`;
  const daysIn = (y, m) => new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  const weekday = (y, m, d) => new Date(Date.UTC(y, m, d)).getUTCDay();

  // Tend's face. k: 0 = Great ... 4 = Rough.
  function face(x, y, r, k, fill = GREEN) {
    const bend = [.5, .28, 0, -.24, -.42][k] * r, my = y + r * (k > 2 ? .42 : .3), w = r * .42;
    return path(dot(x, y, r), { fill }) + path(dot(x - r * .33, y - r * .18, r * .12) + dot(x + r * .33, y - r * .18, r * .12), { fill: '#fff' })
      + `<path d="M${n(x - w)} ${n(my)}Q${n(x)} ${n(my + bend * 1.5)} ${n(x + w)} ${n(my)}" fill="none" stroke="#fff" stroke-width="${n(r * .15)}" stroke-linecap="round"/>`;
  }
  // One-pen marks: how full the box is says how good the day was, so it reads without color.
  function mark(x, y, s, k, round) {
    const m = s * .5;
    const inside = [box(x, y, s, s), box(x, y + s / 2, s, s / 2), '', '', ''][k];
    let out = inside ? path(round && k === 0 ? dot(x + m, y + m, m) : round ? `M${n(x)} ${n(y + m)}a${n(m)} ${n(m)} 0 0 0 ${n(s)} 0z` : inside, { fill: INK }) : '';
    const i = round ? s * .15 : 0;
    if (k === 4) out += path(`M${n(x + m - .5)} ${n(y + m)}a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0z`, { fill: INK });
    if (k === 3) out += path(`M${n(x + i)} ${n(y + s - i)}L${n(x + s - i)} ${n(y + i)}`, { line: INK, w: .4 });
    if (k === 2) out += path(`M${n(x + i)} ${n(y + s - i)}L${n(x + s - i)} ${n(y + i)}M${n(x + i)} ${n(y + i)}L${n(x + s - i)} ${n(y + s - i)}`, { line: INK, w: .4 });
    return out;
  }
  // A made-up person, always the same one, for the filled-in examples. Some days are blank on purpose.
  function madeUp(seed) { let r = seed || 7, v = 2; const next = () => (r = (r * 16807) % 2147483647) / 2147483647; return () => { v = Math.max(0, Math.min(4, v + (next() - .5) * 2.1 + (1.4 - v) * .16)); return next() < .09 ? -1 : Math.round(v); }; }
  const cell = (x, y, s, round) => round ? dot(x + s / 2, y + s / 2, s / 2) : box(x, y, s, s);

  function frame(o, label, body) {
    const [W, H] = PAPER[o.paper] || PAPER.letter;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}" font-family="'Plus Jakarta Sans',Arial,sans-serif"><path d="M0 0h${W}v${H}H0z" fill="#fff"/>${body}`
      + text(12, H - 8.5, 'A blank day means nothing was written down. It never means a bad day.', { size: 2.7, fill: SOFT })
      + text(W - 12, H - 8.5, 'connoro21.github.io/tend-site', { size: 2.7, fill: SOFT, at: 'end' }) + '</svg>';
  }
  const field = (x, y, w, label) => text(x, y, label, { size: 3, fill: SOFT }) + hline(x + label.length * 1.62 + 1.5, y + .6, w - label.length * 1.62 - 1.5);

  // One block of rows (mood or energy) over `cols` columns.
  function scale(name, words, x, y, lab, cw, rh, cols, faces, groups) {
    const w = cw * cols;
    let d = '', s = text(x, y - 2.4, name, { serif: 1, size: 5.4 });
    for (let r = 0; r <= 5; r++) d += `M${n(x + lab)} ${n(y + r * rh)}h${n(w)}`;
    for (let c = 0; c <= cols; c++) d += `M${n(x + lab + c * cw)} ${n(y)}v${n(rh * 5)}`;
    s += path(d);
    if (groups) { let g = ''; for (let c = 0; c <= cols; c += groups) g += `M${n(x + lab + c * cw)} ${n(y - 6)}v${n(rh * 5 + 6)}`; s += path(g, { line: SOFT, w: .4 }); }
    words.forEach((t, r) => {
      const cy = y + r * rh + rh / 2;
      if (faces) s += face(x + 2.4, cy, 2.3, r);
      s += text(x + (faces ? 6.3 : 0), cy + 1.1, t, { size: 3.1 });
    });
    return s;
  }
  const habitsOf = o => (o.habits || []).map(h => String(h).trim().slice(0, 36)).filter(Boolean).slice(0, 5);
  const said = o => { const h = habitsOf(o); return h.length ? ` Habits: ${h.join(', ')}.` : o.blankHabits ? ' Three empty lines for habits.' : ''; };
  function habitRows(o, x, y, lab, cw, rh, cols) {
    const names = habitsOf(o), rows = Math.max(names.length, o.blankHabits ? 3 : 0);
    if (!rows) return ['', y];
    let d = '', s = text(x, y - 2.4, 'Habits', { serif: 1, size: 5.4 });
    for (let r = 0; r <= rows; r++) d += `M${n(x + lab)} ${n(y + r * rh)}h${n(cw * cols)}`;
    for (let c = 0; c <= cols; c++) d += `M${n(x + lab + c * cw)} ${n(y)}v${n(rh * rows)}`;
    s += path(d);
    for (let r = 0; r < rows; r++) {
      const t = names[r];
      if (!t) { s += hline(x, y + r * rh + rh - 1, lab - 3); continue; }
      // Long names go on two lines, never cut.
      let a = t, b = '';
      if (t.length > 15) {
        const spaces = [...t].map((c, i) => c === ' ' ? i : -1).filter(i => i > 0);
        const at = spaces.sort((p, q) => Math.max(p, t.length - p) - Math.max(q, t.length - q))[0];
        if (at) { a = t.slice(0, at); b = t.slice(at + 1); }
      }
      const wide = u => [...u].reduce((v, c) => v + (/[MWmw@]/.test(c) ? .95 : /[A-Z0-9]/.test(c) ? .72 : /[ilIjtf .,']/.test(c) ? .36 : .57), 0);
      const size = n(Math.min(3.1, (lab - 2.5) / Math.max(wide(a), wide(b))));
      const cy = y + r * rh + rh / 2;
      s += b ? text(x, cy - .3, a, { size }) + text(x, cy + size + .1, b, { size }) : text(x, cy + 1.1, a, { size });
    }
    if (o.sample) for (let r = 0; r < names.length; r++) { const f = madeUp(o.sample * 7 + r * 13); let d = ''; for (let c = 0; c < cols; c++) { const k = f(), cx = x + lab + (c + .5) * cw, cy = y + (r + .5) * rh, u = Math.min(cw, rh) * .3; if (k >= 0) d += k < 2 ? `M${n(cx - u)} ${n(cy)}l${n(u * .7)} ${n(u * .8)}l${n(u * 1.3)} ${n(-u * 1.7)}` : `M${n(cx - u)} ${n(cy)}h${n(u * 2)}`; } s += path(d, { line: GREEN, w: .5, round: 1 }); }
    s += text(x, y + rows * rh + 4.6, 'Check = did it.  Dash = didn’t.  Blank = don’t know.', { size: 2.8, fill: SOFT });
    return [s, y + rows * rh + 5];
  }
  function notes(x, y, w, bottom, label) {
    let s = text(x, y, label, { serif: 1, size: 5.4 });
    for (let l = y + 9; l <= bottom; l += 8.5) s += hline(x, l, w);
    return s;
  }

  function week(o) {
    const [W, H] = PAPER[o.paper], x = 12, lab = 30, cw = (W - 24 - lab) / 21, start = o.monday ? 1 : 0;
    let s = text(x, 21, 'A week of mood' + (o.energy ? ' and energy' : ''), { serif: 1, size: 9 }) + field(W - 82, 21, 70, 'Week of');
    let y = 40;
    const head = yy => Array.from({ length: 7 }, (_, d) => text(x + lab + (d * 3 + 1.5) * cw, yy - 6.8, DAYS[(d + start) % 7].slice(0, 3), { bold: 1, at: 'middle', size: 3.3 })
      + ['AM', 'noon', 'PM'].map((t, i) => text(x + lab + (d * 3 + i + .5) * cw, yy - 1.6, t, { size: 2.3, fill: SOFT, at: 'middle' })).join('')).join('');
    s += head(y) + scale('Mood', MOOD, x, y, lab, cw, 9, 21, true, 3); y += 45;
    if (o.energy) { y += 16; s += head(y) + scale('Energy', ENERGY, x, y, lab, cw, 9, 21, false, 3); y += 45; }
    if (habitsOf(o).length || o.blankHabits) { const [h, e] = habitRows(o, x, y + 14, lab, cw * 3, 8.5, 7); s += h; y = e; }
    y += 13; s += text(x, y, 'One line a day', { serif: 1, size: 5.4 }); y += 3;
    const step = Math.min((H - 16 - y) / 7, 13);
    for (let d = 0; d < 7; d++) s += text(x, y + step * (d + 1) - 1, DAYS[(d + start) % 7], { size: 3, fill: SOFT }) + hline(x + 22, y + step * (d + 1), W - 24 - 22);
    return frame(o, `A one-week chart. Mood${o.energy ? ' and energy' : ''}, five levels, three times a day.${said(o)}`, s);
  }

  function month(o) {
    const [W, H] = PAPER[o.paper], dated = o.month >= 0, cols = dated ? daysIn(o.year, o.month) : 31, x = 12, lab = 28, cw = (W - 24 - lab) / cols;
    const title = dated ? `${MONTHS[o.month]} ${o.year}` : 'A month of mood' + (o.energy ? ' and energy' : '');
    let s = text(x, 21, title, { serif: 1, size: 9 });
    s += dated ? field(W - 97, 21, 85, 'Time of day I do this') : field(W - 72, 21, 60, 'Month');
    let y = 38;
    const head = yy => Array.from({ length: cols }, (_, c) => (dated ? text(x + lab + (c + .5) * cw, yy - 4.4, DAYS[weekday(o.year, o.month, c + 1)][0], { size: 2.3, fill: SOFT, at: 'middle' }) : '')
      + text(x + lab + (c + .5) * cw, yy - 1.4, c + 1, { size: 2.6, at: 'middle' })).join('');
    // A soft band behind Saturdays and Sundays, so weeks can be seen at a glance.
    const band = (yy, h) => { let d = ''; if (dated) for (let c = 0; c < cols; c++) if (weekday(o.year, o.month, c + 1) % 6 === 0) d += box(x + lab + c * cw, yy, cw, h); return d ? path(d, { fill: '#F1ECDF' }) : ''; };
    const rh = o.energy ? 8.4 : 11;
    const trace = (seed, yy) => { if (!o.sample) return ''; const f = madeUp(seed); let d = ''; for (let c = 0; c < cols; c++) { const k = f(); if (k >= 0) d += dot(x + lab + (c + .5) * cw, yy + (k + .5) * rh, Math.min(cw, rh) * .34); } return path(d, { fill: GREEN }); };
    s += band(y, rh * 5) + head(y) + scale('Mood', MOOD, x, y, lab, cw, rh, cols, true) + trace(o.sample, y); y += rh * 5;
    if (o.energy) { y += 15; s += band(y, rh * 5) + head(y) + scale('Energy', ENERGY, x, y, lab, cw, rh, cols, false) + trace(o.sample * 31, y); y += rh * 5; }
    if (habitsOf(o).length || o.blankHabits) { y += 15; const rows = Math.max(habitsOf(o).length, o.blankHabits ? 3 : 0); const [h, e] = habitRows(o, x, y, lab, cw, 8.4, cols); s += band(y, 8.4 * rows) + head(y) + h; y = e; }
    s += notes(x, y + 13, W - 24, H - 16, 'Days worth remembering');
    return frame(o, `A chart for ${dated ? title : 'one month'}. Mood${o.energy ? ' and energy' : ''}, five levels, one box a day.${said(o)}`, s);
  }

  // Months across, days down. Every date sits in its month's column.
  function months(o, x, y, stepX, stepY, draw) {
    let s = '';
    for (let m = 0; m < 12; m++) {
      s += text(x + (m + .5) * stepX, y - 2, MONTHS[m].slice(0, stepX > 10 ? 3 : 1), { at: 'middle', size: 3.1, bold: 1 });
      for (let d = 1; d <= (o.year ? daysIn(o.year, m) : [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m]); d++) draw(x + m * stepX, y + (d - 1) * stepY, m, d);
    }
    for (let d = 1; d <= 31; d++) s += text(x - 1.8, y + (d - .5) * stepY + .9, d, { size: 2.5, fill: SOFT, at: 'end' });
    return s;
  }
  function year(o) {
    const [W, H] = PAPER[o.paper], x = 18, y = 45, sx = (W - 12 - x) / 12, sy = (H - 16 - y) / 31, w = sx - 1.6, h = sy - 1;
    let s = text(12, 21, o.year ? `Mood and energy, ${o.year}` : 'A year of mood and energy', { serif: 1, size: 9 });
    s += text(12, 28.5, 'Two boxes a day. Left is mood, right is energy. Write 1 to 5, or color them in.', { size: 3.1, fill: SOFT });
    s += text(12, 34, `Mood: 5 Great, 4 Good, 3 Okay, 2 Low, 1 Rough.   Energy: 5 Buzzing, 4 Charged, 3 Steady, 2 Low, 1 Drained.`, { size: 3.1, fill: SOFT });
    let d = '';
    s += months(o, x, y, sx, sy, (cx, cy) => { d += box(cx + .8, cy + .5, w, h) + `M${n(cx + .8 + w / 2)} ${n(cy + .5)}v${n(h)}`; });
    return frame(o, `A chart for ${o.year || 'a whole year'}. Every day has one box for mood and one for energy.`, s + path(d));
  }

  function pixels(o) {
    const [W, H] = PAPER[o.paper], y = 37, sy = (H - 16 - y) / 31, sx = Math.min(sy * 1.32, 10.4), c = Math.min(sy, sx) - 1, x = 18, round = o.shape === 'circle';
    const marks = o.key === 'marks', pal = PALETTES[o.key], kx = x + sx * 12 + 9, kw = W - 12 - kx;
    const who = o.sample ? madeUp(o.sample) : null, fills = ['', '', '', '', '']; let marked = '';
    let s = text(12, 21, o.year ? `My ${o.year} in pixels` : 'My year in pixels', { serif: 1, size: 9 });
    let d = '', soft = '';
    s += months(o, x, y, sx, sy, (cx, cy, m, day) => { const p = cell(cx + (sx - c) / 2, cy + (sy - c) / 2, c, round), k = who ? who() : -1; if (k >= 0 && pal) fills[k] += p; if (k >= 0 && marks) marked += mark(cx + (sx - c) / 2, cy + (sy - c) / 2, c, k, round); if (o.year && weekday(o.year, m, day) % 6 === 0) soft += p; else d += p; });
    fills.forEach((f, k) => { if (f) s += path(f, { fill: pal[k] }); });
    s += marked + path(d, { w: .25 }) + (soft ? path(soft, { fill: '#F6F1E6', line: LINE, w: .25 }) : '');
    let ky = y + 1; s += text(kx, ky, 'Key', { serif: 1, size: 5.4 });
    MOOD.forEach((t, k) => {
      const yy = ky + 5 + k * 10;
      s += path(cell(kx, yy, 7, round), { w: .25 });
      if (pal) s += path(cell(kx, yy, 7, round), { fill: pal[k] });
      if (marks) s += mark(kx, yy, 7, k, round) + path(cell(kx, yy, 7, round), { w: .25 });
      s += text(kx + 9.5, yy + 4.6, t, { size: 3.4 });
    });
    ky += 57;
    const small = t => { s += text(kx, ky, t, { size: 2.8, fill: SOFT }); ky += 4; };
    if (marks) ['Fuller box,', 'better day.', 'One pen is enough.'].forEach(small);
    else if (!pal) ['Pick five colors', 'and fill these first.'].forEach(small);
    small('Blank = not written down.'); if (o.year) small('Tinted = weekend.');
    ky += 9; s += text(kx, ky, 'At the end', { serif: 1, size: 5.4 }); ky += 7;
    ['Most common', 'Best month', 'Hardest month', 'What I notice'].forEach((t, i) => { s += text(kx, ky, t, { size: 3, fill: SOFT }); ky += 9; s += hline(kx, ky, kw); ky += 8; if (i === 3) for (; ky < H - 18; ky += 9) s += hline(kx, ky, kw); });
    return frame(o, `A year in pixels${o.year ? ' for ' + o.year : ''}: one ${round ? 'circle' : 'square'} for each day, twelve months across. ${marks ? 'Key for one pen: a full box is great, half a box good, a cross okay, a line low, a dot rough.' : pal ? 'The key is already colored in.' : 'The key is blank, for your own five colors.'}`, s);
  }

  // A page of words: groups of [word, meaning].
  function words(o) {
    const [W, H] = PAPER[o.paper], cw = (W - 24 - 10) / 2, gap = (H - 49) / 40;
    let s = text(12, 21, 'Better words than fine', { serif: 1, size: 9 }) + text(12, 28, `Start with the green word. Is one of these closer?`, { size: 3.3, fill: SOFT });
    o.groups.forEach((g, i) => {
      const x = 12 + (i % 2) * (cw + 10); let y = 40 + Math.floor(i / 2) * gap * 10;
      s += text(x, y, g.name, { serif: 1, it: 1, size: 6.2, fill: GREEN }) + hline(x, y + 2, cw);
      g.words.forEach(([w, m]) => { y += gap; s += text(x, y + 1.6, w, { bold: 1, size: 3.05 }) + text(x + 28, y + 1.6, m, { size: 3, fill: INK }); });
    });
    return frame({ ...o }, 'A printable list of feeling words with a short meaning for each.', s).replace('A blank day means nothing was written down. It never means a bad day.', 'Need to talk to someone now? In the US, call or text 988.');
  }

  // The fridge page: eight checks.
  function checks(o) {
    const [W, H] = PAPER[o.paper], step = (H - 95) / o.checks.length;
    let s = text(W / 2, 32, 'Tired, hungry or sad?', { serif: 1, size: 13, at: 'middle' }) + text(W / 2, 41, 'Can’t tell what’s wrong? Start here.', { size: 4.2, fill: SOFT, at: 'middle' });
    o.checks.forEach(([q, a], i) => { const y = 58 + i * step; s += path(dot(23, y + 1, 4), { w: .4, line: GREEN }) + text(33, y + .4, q, { serif: 1, size: 6.6 }) + text(33, y + 7, a, { size: 3.7, fill: SOFT }); });
    s += text(20, H - 28, 'Then look again in an hour. This is a list of ordinary things, not a diagnosis.', { size: 3.4 })
      + text(20, H - 22, 'Low on most days for a couple of weeks? Tell a doctor. In a crisis in the US, call or text 988.', { size: 3.4 });
    return frame(o, 'A one-page list of eight ordinary things to check when you feel off.', s).replace('A blank day means nothing was written down. It never means a bad day.', 'From Tend.');
  }

  const kinds = { week, month, year, pixels, words, checks };
  const api = { draw: o => { o = { ...o, paper: PAPER[o.paper] ? o.paper : 'letter' }; return (kinds[o.kind] || month)(o); }, MONTHS, PAPER, face };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.TendSheets = api;
})(this);
