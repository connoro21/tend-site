/* The controls of the two printable pages. Everything happens on this page; nothing is stored or sent. */
(function () {
  const form = document.getElementById('make'), sheet = document.getElementById('sheet'), size = document.createElement('style');
  if (!form || !window.TendSheets) return;
  document.head.append(size);
  const kind = form.dataset.kind, now = new Date(), el = form.elements, said = document.getElementById('said');
  const val = name => { const f = el[name]; return f ? (f.type === 'checkbox' ? f.checked : f.value) : undefined; };
  const set = (name, v) => { const f = el[name]; if (!f) return; if (f.type === 'checkbox') f.checked = v === '1'; else f.value = v; };
  if (el.year && el.year.options) {
    // Late in a year, people print the next one.
    const y0 = now.getFullYear(), first = kind === 'pixels' && now.getMonth() > 9 ? y0 + 1 : y0;
    el.year.innerHTML = ''; for (let y = y0; y < y0 + 8; y++) el.year.add(new Option(y, y));
    if (kind === 'pixels') el.year.add(new Option('No year', 0));
    el.year.value = first;
    if (el.month) { const next = new Date(now.getFullYear(), now.getMonth() + (now.getDate() > 20 ? 1 : 0), 1); el.month.value = next.getMonth(); el.year.value = next.getFullYear(); }
  }
  const habits = () => [...form.querySelectorAll('.habit')].map(i => i.value.trim()).filter(Boolean);
  const plain = ['kind', 'paper', 'year', 'month', 'energy', 'monday', 'shape', 'key'];
  // The part of an address after # never leaves the browser.
  // The tab remembers the sheet while it is open, so Back and reload work. The address does not change.
  function read() {
    const q = new URLSearchParams(history.state && history.state.sheet || location.hash.slice(1));
    plain.forEach(k => { if (q.has(k)) { const f = el[k], v = q.get(k); if (!f) return; const ok = f.type === 'checkbox' || [...(f.options || f)].some(o => o.value === v); if (ok) set(k, v); } });
    const names = q.getAll('h').slice(0, 5); if (names.length) form.querySelectorAll('.habit').forEach((i, n) => { i.value = (names[n] || '').slice(0, 36); });
  }
  function link() {
    const q = new URLSearchParams();
    plain.forEach(k => { const v = val(k); if (v !== undefined && el[k]) q.set(k, v === true ? '1' : v === false ? '0' : v); });
    habits().forEach(h => q.append('h', h));
    return location.href.split('#')[0] + '#' + q;
  }
  function draw() {
    const o = { kind: kind || val('kind'), paper: val('paper') };
    o.year = +val('year'); o.month = val('month') === undefined ? 0 : +val('month');
    o.energy = !!val('energy'); o.monday = !!val('monday'); o.shape = val('shape'); o.key = val('key');
    o.habits = habits(); o.blankHabits = o.habits.length === 0;
    form.dataset.show = o.kind;
    // One empty line at a time, up to five.
    const yr = document.getElementById('yrbox'); if (yr) yr.hidden = o.kind === 'month' && o.month < 0;
    let room = true; form.querySelectorAll('.habit').forEach(i => { i.hidden = !room && !i.value && i !== document.activeElement; room = room && !!i.value; });
    sheet.innerHTML = TendSheets.draw(o);
    size.textContent = '@page{size:' + (o.paper === 'a4' ? 'A4' : 'letter') + ';margin:0}';
  }
  const keep = () => { try { history.replaceState({ sheet: link().split('#')[1] }, '', location.pathname + location.search); } catch (e) { /* a file opened from disk */ } };
  let wait;
  read(); draw();
  form.addEventListener('input', () => { said.textContent = ''; draw(); keep(); clearTimeout(wait); wait = setTimeout(() => { document.getElementById('now').textContent = 'The sheet is now: ' + sheet.firstChild.getAttribute('aria-label'); }, 900); });
  form.addEventListener('focusin', draw);
  window.addEventListener('pageshow', () => { read(); draw(); });
  form.addEventListener('submit', e => { e.preventDefault(); window.print(); });
  window.addEventListener('hashchange', () => { read(); draw(); });
  document.getElementById('copy').addEventListener('click', async () => {
    const l = link();
    try { await navigator.clipboard.writeText(l); said.textContent = habits().length ? 'Copied. Your habit names are inside the link.' : 'Copied.'; }
    catch (e) { location.hash = l.split('#')[1]; said.textContent = 'The address of this page now opens this exact sheet. Bookmark it or copy it.' + (habits().length ? ' Your habit names are inside it.' : ''); }
  });
  document.documentElement.classList.add('ready');
})();
