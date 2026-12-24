// A month of coin flips, and one simple rule that looks at it every evening.
// Runs only on this page. Stores nothing and makes no network request.
(function () {
  "use strict";
  var DAYS = 30, MOOD_WEIGHTS = [10, 20, 40, 20, 10];
  var HABITS = [["Morning walk", "a morning walk"], ["Cup of tea", "tea"], ["Read a book", "a book"],
    ["Called a friend", "a phone call"], ["Odd socks", "odd socks"], ["Saw a dog", "a dog"],
    ["Took the stairs", "the stairs"], ["Early night", "an early night"]];

  // A small seeded generator, so that one number is always the same month.
  function generator(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function tCutoff(df) { // p < 0.05, two-sided
    var z = 1.959964, z3 = z * z * z, z5 = z3 * z * z, z7 = z5 * z * z;
    return z + (z3 + z) / (4 * df) + (5 * z5 + 16 * z3 + 3 * z) / (96 * df * df) +
      (3 * z7 + 19 * z5 + 17 * z3 - 15 * z) / (384 * df * df * df);
  }

  // The gap in average mood if the rule shows a pattern, otherwise 0.
  // The rule: 5 days with, 5 without, and a t-test with p < 0.05.
  function gapShown(done, mood, days) {
    var n = [0, 0], s = [0, 0], q = [0, 0];
    for (var d = 0; d < days; d++) { var k = done[d] ? 1 : 0; n[k]++; s[k] += mood[d]; q[k] += mood[d] * mood[d]; }
    if (n[0] < 5 || n[1] < 5) return 0;
    var gap = s[1] / n[1] - s[0] / n[0], df = n[0] + n[1] - 2;
    var spread = (q[0] - s[0] * s[0] / n[0] + q[1] - s[1] * s[1] / n[1]) / df;
    if (spread <= 1e-12) return 0;
    return Math.abs(gap) / Math.sqrt(spread * (1 / n[0] + 1 / n[1])) > tCutoff(df) ? gap : 0;
  }

  function month(seed) {
    var r = generator(seed), done = HABITS.map(function () { return []; }), mood = [];
    for (var d = 0; d < DAYS; d++) {
      done.forEach(function (row) { row.push(r() < 0.5); });
      var x = r() * 100, m = 0;
      while (m < 4 && x >= MOOD_WEIGHTS[m]) { x -= MOOD_WEIGHTS[m]; m++; }
      mood.push(m + 1);
    }
    return { seed: seed, done: done, mood: mood };
  }

  // For each habit: the gap shown on each evening, 0 where nothing is shown.
  function evenings(m) {
    return m.done.map(function (row) {
      var out = []; for (var d = 1; d <= DAYS; d++) out.push(gapShown(row, m.mood, d)); return out;
    });
  }
  function anyShown(m) { return evenings(m).some(function (row) { return row.some(Boolean); }); }

  window.TendFlip = { month: month, evenings: evenings, anyShown: anyShown };

  var root = document.getElementById("flip");
  if (!root) return;
  var $ = function (id) { return document.getElementById(id); };
  var rows = $("flip-rows"), say = $("flip-say"), go = $("flip-go"), send = $("flip-send"), many = $("flip-many");
  var hundred = $("flip-hundred"), timer = null, current = null, sent = null;
  var still = window.matchMedia("(prefers-reduced-motion: reduce)");

  function freshSeed() { return 1 + Math.floor(Math.random() * 999999); }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }

  function build() {
    rows.textContent = "";
    ["Mood"].concat(HABITS.map(function (h) { return h[0]; })).forEach(function (name, i) {
      var row = el("div", i ? "frow" : "frow mood"), head = el("div", "fhead"), dots = el("div", "dots");
      head.append(el("b", "", name), el("span", "", ""));
      dots.setAttribute("aria-hidden", "true");
      for (var d = 0; d < DAYS; d++) dots.append(el("i"));
      row.append(head, dots); rows.append(row);
    });
  }

  function words(gap) { return "Mood " + Math.abs(gap).toFixed(1) + (gap > 0 ? " higher" : " lower") + " with it"; }

  function draw(m, shown, day) {
    Array.prototype.forEach.call(rows.children, function (row, i) {
      var dots = row.lastChild.children;
      for (var d = 0; d < DAYS; d++) {
        dots[d].className = d >= day ? "" : i ? (m.done[i - 1][d] ? "yes" : "no") : "m" + m.mood[d];
      }
      if (!i) { row.firstChild.lastChild.textContent = day ? "Day " + day : ""; return; }
      var past = shown[i - 1].slice(0, day), gap = day ? past[day - 1] : 0, first = past.findIndex(Boolean);
      row.classList.toggle("hit", !!gap);
      row.firstChild.lastChild.textContent = gap ? words(gap) : first >= 0 ? "Seen on day " + (first + 1) + ", now gone" : "";
    });
  }

  function finish(m, shown) {
    var seen = [];
    shown.forEach(function (row, i) {
      if (!row.some(Boolean)) return;
      var first = row.findIndex(Boolean);
      seen.push({ i: i, gap: row[first], first: first + 1, last: !!row[DAYS - 1] });
    });
    seen.sort(function (a, b) { return Math.abs(b.gap) - Math.abs(a.gap); });
    say.textContent = "";
    if (seen.length) {
      var top = seen[0];
      say.append(el("strong", "", "\u201cYour mood tends to be " + (top.gap > 0 ? "higher" : "lower") + " on days with " +
        HABITS[top.i][1] + ".\u201d"), " That is what the rule said on day " + top.first + ".");
      say.append(" This month showed " + (seen.length === 1 ? "1 pattern" : seen.length + " patterns") +
        ", and " + (seen.filter(function (s) { return s.last; }).length || "none") + " lasted to day 30. Every dot was a random number.");
    } else {
      say.append(el("strong", "", "Nothing this time."), " Eight habits, 30 days and no pattern. That is the right answer, and about 1 month in 4 gets it.");
    }
    go.textContent = "Flip another month"; send.hidden = false; many.hidden = false;
    rows.setAttribute("aria-label", "30 random days, 8 habits. " + say.textContent);
  }

  function play(seed) {
    clearInterval(timer);
    current = month(seed);
    var m = current, shown = evenings(m), day = 0;
    $("flip-sent").textContent = "";
    if (root.getBoundingClientRect().top < 0 || root.getBoundingClientRect().bottom > innerHeight) root.scrollIntoView({ behavior: still.matches ? "auto" : "smooth" });
    say.textContent = "Flipping. Every evening, the rule asks if days with a habit look different."; send.hidden = true;
    if (still.matches) { draw(m, shown, DAYS); finish(m, shown); return; }
    draw(m, shown, 0);
    timer = setInterval(function () {
      day++; draw(m, shown, day);
      if (day === DAYS) { clearInterval(timer); finish(m, shown); }
    }, 130);
  }

  go.addEventListener("click", function () { var s = sent || freshSeed(); sent = null; play(s); });

  many.addEventListener("click", function () {
    var hits = 0, grid = $("flip-grid"); grid.textContent = "";
    for (var i = 0; i < 100; i++) { var hit = anyShown(month(freshSeed())); hits += hit; grid.append(el("i", hit ? "yes" : "no")); }
    $("flip-count").textContent = hits + " of 100 random months showed at least one pattern.";
    hundred.hidden = false; many.textContent = "Flip 100 more";
  });

  send.addEventListener("click", function () {
    var url = location.href.split("#")[0] + "#month=" + current.seed;
    var note = $("flip-sent"), text = "I flipped coins for a month. Look what a simple rule found.";
    if (navigator.share) { navigator.share({ text: text, url: url }).catch(function () {}); return; }
    var done = function () { note.textContent = "Link copied. It opens this exact month."; };
    var show = function () { note.textContent = "Copy this link: " + url; };
    if (navigator.clipboard) navigator.clipboard.writeText(url).then(done, show); else show();
  });

  build();
  function fromLink() {
    var asked = /^#month=(\d{1,6})$/.exec(location.hash);
    if (!asked || +asked[1] < 1) return;
    sent = +asked[1]; go.textContent = "Watch this month";
    say.textContent = "Someone sent you a month of coin flips. See what the rule finds in it.";
  }
  fromLink();
  window.addEventListener("hashchange", fromLink);
})();
