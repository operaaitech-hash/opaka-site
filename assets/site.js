/* Opaka site: product demos and scroll motion. No dependencies. */
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var ease = function (t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
  // Phones, upright or on their side. Same query as the phone block in site.css.
  var phone = window.matchMedia('(max-width: 720px), (max-height: 520px)');
  // Safari's address bar changes innerHeight while you scroll; only a new width (rotation) counts as a new screen.
  var vw = window.innerWidth, vh = window.innerHeight;
  function onScreen(el) { var b = el.getBoundingClientRect(); return b.bottom > 0 && b.top < window.innerHeight; }
  var SPIN = ['◐', '◓', '◑', '◒'];

  /* ---------- header ---------- */
  var top = $('#top');
  function onHeader() { if (top) top.classList.toggle('solid', window.scrollY > 24); }

  /* ---------- reveal on scroll ---------- */
  var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
  }, { rootMargin: '0px 0px -8% 0px' }) : null;
  document.querySelectorAll('.reveal').forEach(function (el) { io ? io.observe(el) : el.classList.add('in'); });

  /* ---------- agent log lines ---------- */
  var LOGS = {
    api: ['> add rate limits to /v2/orders', '⏺ Read src/routes/orders.ts', '⏺ Update src/middleware/limit.ts', '  ⎿ Added 24 lines', '⏺ Bash npm test -- limit', '  ⎿ <i>18 passed</i>'],
    web: ['> fix the layout shift on /pricing', '⏺ Read app/pricing/page.tsx', '⏺ Update components/Plan.tsx', '  ⎿ Reserved image height', '⏺ Bash npx playwright test', '  ⎿ <i>9 passed</i>'],
    billing: ['> prorate mid-cycle upgrades', '⏺ Read lib/billing/invoice.ts', '⏺ Update lib/billing/prorate.ts', '  ⎿ Added 41 lines', '⏺ Bash pnpm vitest prorate', '  ⎿ <i>12 passed</i>'],
    auth: ['> rotate the session secret', '⏺ Read config/session.ts', '⏺ Update config/session.ts', '  ⎿ Reads two keys while rotating', 'Allow edit to .env.example?', '<b>  1. Yes   2. No</b>'],
    mobile: ['> dark mode for settings', '⏺ Read screens/Settings.tsx', '⏺ Update theme/colors.ts', '  ⎿ 6 tokens added', '⏺ Bash yarn lint', '  ⎿ <i>No problems</i>'],
    docs: ['> document the webhooks API', '⏺ Read src/webhooks/*.ts', '⏺ Write docs/webhooks.md', '  ⎿ 212 lines', '⏺ Bash npm run docs:check', '  ⎿ <i>Links OK</i>'],
    infra: ['> cut the CI time', '⏺ Read .github/workflows/ci.yml', '⏺ Update .github/workflows/ci.yml', '  ⎿ Cached node_modules', '⏺ Bash act -j test', '  ⎿ <i>4m 10s to 1m 52s</i>'],
    search: ['> typo tolerance in search', '⏺ Read lib/search/query.ts', '⏺ Update lib/search/fuzzy.ts', '  ⎿ Added edit distance 1', '⏺ Bash npm test search', '  ⎿ <i>27 passed</i>'],
    payments: ['> retry failed webhooks', '⏺ Read src/stripe/handler.ts', '⏺ Update src/stripe/retry.ts', '  ⎿ Exponential backoff', 'Run database migration?', '<b>  1. Yes   2. No</b>'],
    ios: ['> fix the widget refresh', '⏺ Read Widget/Provider.swift', '⏺ Update Widget/Provider.swift', '  ⎿ Timeline every 15 min', '⏺ Bash xcodebuild test', '  ⎿ <i>Test Succeeded</i>'],
    android: ['> crash on rotate', '⏺ Read ui/OrderActivity.kt', '⏺ Update ui/OrderViewModel.kt', '  ⎿ State survives rotation', '⏺ Bash ./gradlew test', '  ⎿ <i>BUILD SUCCESSFUL</i>'],
    landing: ['> new hero copy', '⏺ Read site/index.html', '⏺ Update site/index.html', '  ⎿ Headline and lede', '⏺ Bash npm run build', '  ⎿ <i>Built in 3.1s</i>'],
    pipeline: ['> backfill March events', '⏺ Read jobs/backfill.py', '⏺ Update jobs/backfill.py', '  ⎿ Batches of 5,000', '⏺ Bash python -m pytest jobs', '  ⎿ <i>31 passed</i>'],
    admin: ['> export users to CSV', '⏺ Read admin/users.tsx', '⏺ Write admin/export.ts', '  ⎿ Streams rows', '⏺ Bash npm test export', '  ⎿ <i>6 passed</i>'],
    emails: ['> receipt email template', '⏺ Read emails/base.tsx', '⏺ Write emails/receipt.tsx', '  ⎿ 88 lines', '⏺ Bash npm run email:preview', '  ⎿ <i>Rendered</i>'],
    tests: ['> flaky checkout test', '⏺ Read e2e/checkout.spec.ts', '⏺ Update e2e/checkout.spec.ts', '  ⎿ Waits for the network', '⏺ Bash npx playwright test --repeat-each 20', '  ⎿ <i>20 of 20 passed</i>']
  };
  var NAMES = Object.keys(LOGS);

  function makeTerm(name, cls) {
    var t = document.createElement('div');
    t.className = 'term' + (cls ? ' ' + cls : '');
    t.innerHTML = '<div class="bar"><span class="glyph">✳</span>' + name + '</div><pre></pre><span class="tag">Needs you</span>';
    t._name = name; t._glyph = t.querySelector('.glyph'); t._pre = t.querySelector('pre');
    t._pre.innerHTML = LOGS[name].slice(0, 2).join('\n');
    return t;
  }

  /* Live agent: works through its log with a spinner, then settles as done. */
  function Agent(term, opts) {
    this.t = term; this.lines = LOGS[term._name]; this.i = 2; this.state = 'idle';
    this.onDone = opts && opts.onDone; this.onStart = opts && opts.onStart; this.tick = 0;
  }
  Agent.prototype.start = function () { this.state = 'work'; this.i = 1; this.t._pre.innerHTML = this.lines[0]; if (this.onStart) this.onStart(this.t); };
  Agent.prototype.step = function () {
    if (this.state !== 'work') return;
    this.tick++;
    this.t._glyph.textContent = SPIN[this.tick % 4];
    if (this.tick % 3 === 0) {
      this.i++;
      this.t._pre.innerHTML = this.lines.slice(0, this.i).join('\n');
      if (this.i >= this.lines.length) { this.state = 'done'; this.t._glyph.textContent = '✳'; if (this.onDone) this.onDone(this.t); }
    }
  };

  /* ---------- hero grid ---------- */
  var grid = $('#grid16'), mbCount = $('#mbCount');
  var heroAgents = [];
  if (grid) {
    var waiting = [];
    NAMES.forEach(function (n) { var t = makeTerm(n); grid.appendChild(t); });
    var terms = Array.prototype.slice.call(grid.children);
    // phones show fewer terminals, so only the ones you can see are counted
    function shown(t) { return t.offsetWidth > 0; }
    function setCount() { var n = waiting.filter(shown).length; mbCount.textContent = n ? String(n) : ''; }
    terms.forEach(function (t) {
      heroAgents.push(new Agent(t, {
        onStart: function (tt) { tt.classList.remove('wait'); var k = waiting.indexOf(tt); if (k > -1) waiting.splice(k, 1); setCount(); },
        onDone: function (tt) { if (shown(tt) && waiting.filter(shown).length < 2) { tt.classList.add('wait'); waiting.push(tt); setCount(); } }
      }));
    });
    if (reduce) {
      terms.forEach(function (t) { t._pre.innerHTML = LOGS[t._name].join('\n'); });
      terms[3].classList.add('wait'); mbCount.textContent = '1';
    } else {
      // stagger the agents so the grid always has some working and some done
      heroAgents.forEach(function (a, k) { setTimeout(function () { a.start(); }, 300 + k * 520); });
      setInterval(function () {
        if (!onScreen(grid)) return;
        heroAgents.forEach(function (a) { a.step(); });
        // restart a finished agent now and then (as if you answered it)
        if (Math.random() < 0.12) {
          var done = heroAgents.filter(function (a) { return a.state === 'done' && shown(a.t); });
          if (done.length > 5) done[Math.floor(Math.random() * done.length)].start();
        }
      }, 240);
    }
  }

  /* ---------- hero tilt: the screen lies back, then stands up as you scroll ---------- */
  var screen = $('#screen');
  function onHero() {
    if (!screen || reduce) return;
    var small = phone.matches;
    // measured on the stage, which doesn't move as the screen tilts
    var t = screen.parentNode.getBoundingClientRect().top;
    // phone: upright by the time it's in the middle of the screen, since it starts below the words
    var p = small ? clamp((vh * 0.8 - t) / (vh * 0.58), 0, 1) : clamp(1 - (t - vh * 0.12) / (vh * 0.75), 0, 1);
    var e = ease(p), tilt = small ? 36 : 22, from = small ? 0.74 : 0.94;
    screen.style.setProperty('--tilt', (tilt * (1 - e)).toFixed(2) + 'deg');
    screen.style.setProperty('--scale', (from + (1 - from) * e).toFixed(4));
    screen.style.setProperty('--lift', (small ? 0 : -30 * e).toFixed(1) + 'px');
  }

  /* ---------- problem: a messy desk that locks into a grid as you scroll ---------- */
  var desk = $('#desk'), deskState = $('#deskState'), deskWins = [];
  if (desk) {
    var names = ['api', 'web', 'billing', 'auth', 'mobile', 'docs', 'infra', 'search', 'payments', 'ios', 'android', 'tests'];
    var mess = [ // left%, top%, width%, height%, rotate
      [4, 8, 30, 44, -2], [22, 18, 34, 46, 1.5], [44, 4, 30, 40, -1], [60, 22, 34, 50, 2], [10, 40, 36, 48, 1], [34, 46, 30, 42, -2.5],
      [56, 50, 32, 42, 1], [70, 6, 28, 40, -1.5], [2, 58, 30, 38, 2], [28, 10, 26, 36, 3], [48, 30, 30, 44, -1], [76, 44, 22, 46, 1.5]
    ];
    var site = { site: true, mess: [38, 26, 40, 56, -0.5] };
    var messTall = [ // the same mess on a tall, narrow desk
      [2, 3, 46, 25, -3], [30, 9, 48, 26, 2], [51, 2, 46, 24, -1.5], [49, 21, 48, 26, 3], [3, 27, 50, 26, 1.5], [25, 36, 48, 25, -3],
      [50, 44, 47, 25, 1.5], [2, 49, 45, 25, -2], [7, 67, 49, 26, 2.5], [35, 58, 48, 25, -1.5], [51, 71, 46, 26, -2], [24, 73, 46, 25, 2]
    ];
    site.messWide = site.mess; site.messTall = [11, 20, 76, 34, -1.2];
    var all = names.map(function (n, k) { return { name: n, mess: mess[k], messWide: mess[k], messTall: messTall[k] }; });
    all.splice(5, 0, site);
    // target: site big on the left, 12 terminals in a 6 x 2 grid on the right
    all.forEach(function (w, k) {
      var el = document.createElement('div');
      el.className = 'win' + (w.site ? ' site' : '');
      el.innerHTML = w.site
        ? '<div class="bar">localhost:3000/billing</div><div class="page"><span style="width:40%"></span><span></span><span style="width:80%"></span><span style="width:60%"></span></div>'
        : '<div class="bar">✳ ' + w.name + '</div><pre>' + LOGS[w.name].slice(0, 4).join('\n') + '</pre>';
      el.style.zIndex = String(k + 1);
      desk.appendChild(el);
      w.el = el;
      deskWins.push(w);
    });
    var tiles = deskWins.filter(function (w) { return !w.site; });
    // Wide screens: the site on the left, 12 terminals in 6 x 2. Narrow screens: the site on top, terminals in 3 x 4.
    window.__deskLayout = function () {
      var wide = desk.clientWidth / Math.max(desk.clientHeight, 1) > 1.25;
      var g = 0.8, gx = wide ? g : 1.6;
      deskWins.forEach(function (w) { w.mess = wide ? w.messWide : w.messTall; });
      if (wide) {
        site.grid = [g, g * 1.6, 28 - g * 1.5, 100 - g * 3.2];
        tiles.forEach(function (w, k) {
          var col = k % 6, row = Math.floor(k / 6), x0 = 28, cw = (100 - x0 - g) / 6, rh = (100 - g * 1.6) / 2;
          w.grid = [x0 + col * cw + g / 2, g * 1.6 / 2 + row * rh + g / 2, cw - g, rh - g * 1.2];
        });
      } else {
        var top = 20;
        site.grid = [gx, g * 1.2, 100 - gx * 2, top - g * 1.4];
        tiles.forEach(function (w, k) {
          var col = k % 3, row = Math.floor(k / 3), cw = (100 - gx) / 3, rh = (100 - top - g * 0.6) / 4;
          w.grid = [gx / 2 + col * cw + gx / 2, top + row * rh + g / 2, cw - gx, rh - g];
        });
      }
    };
    // Phones: the words scroll by first, then the desk has the whole screen to itself with its caption above it.
    var pin = desk.closest('.pin'), head = $('.chaos-head', pin), intro = document.createElement('div');
    intro.className = 'wrap pin-intro';
    window.__deskPlace = function () {
      var flow = phone.matches;
      if (flow === pin.classList.contains('flow')) return;
      pin.classList.toggle('flow', flow);
      if (flow) { intro.appendChild(head); pin.insertBefore(intro, pin.firstChild); }
      else { desk.parentNode.insertBefore(head, desk.parentNode.firstChild); intro.remove(); }
    };
    window.__deskPlace();
    window.__deskLayout();
    // the ones that are waiting while the desk is a mess
    ['auth', 'payments', 'docs'].forEach(function (n) { var w = deskWins.filter(function (x) { return x.name === n; })[0]; if (w) w.waitMess = true; });
  }
  function onDesk() {
    if (!desk) return;
    var pin = desk.closest('.pin'), r = pin.getBoundingClientRect(), p;
    if (reduce) p = 1;
    else if (pin.classList.contains('flow')) {
      var start = $('.pin-intro', pin).getBoundingClientRect().bottom, run = r.bottom - start - $('.sticky', pin).offsetHeight;
      p = clamp((-start - run * 0.1) / (run * 0.62), 0, 1);
    } else {
      var total = r.height - vh;
      p = clamp((-r.top - total * 0.18) / (total * 0.6), 0, 1);
    }
    var e = ease(p);
    deskWins.forEach(function (w) {
      var m = w.mess, t = w.grid, lerp = function (a, b) { return a + (b - a) * e; };
      w.el.style.left = lerp(m[0], t[0]) + '%';
      w.el.style.top = lerp(m[1], t[1]) + '%';
      w.el.style.width = lerp(m[2], t[2]) + '%';
      w.el.style.height = lerp(m[3], t[3]) + '%';
      w.el.style.transform = 'rotate(' + (m[4] * (1 - e)).toFixed(2) + 'deg)';
      w.el.style.boxShadow = e > 0.98 ? 'none' : '';
      if (!w.site) {
        w.el.classList.toggle('wait', p > 0.98 && !!w.waitMess);
      }
    });
    if (deskState) deskState.textContent = p > 0.98 ? 'Every window in place. The three that need you are ringed.' : '13 windows, 3 waiting, no way of telling which';
  }

  /* ---------- edges demo: the shared line moves, everything sharing it follows ---------- */
  var edges = $('#edges');
  if (edges) {
    $('#edgesT1').innerHTML = LOGS.billing.join('\n');
    $('#edgesT2').innerHTML = LOGS.api.join('\n');
    $('#edgesT3').innerHTML = LOGS.payments.join('\n');
    $('#edgesT4').innerHTML = LOGS.web.join('\n');
  }
  var edgeT = 0;
  // A drag in four beats: hold, drag right, hold, drag back. Both rows share the line, so all four windows move.
  function edgeShare(t) {
    var cyc = 6400, k = (t % cyc) / cyc, e;
    if (k < 0.15) e = 0; else if (k < 0.45) e = ease((k - 0.15) / 0.3); else if (k < 0.6) e = 1; else if (k < 0.9) e = 1 - ease((k - 0.6) / 0.3); else e = 0;
    return 0.42 + 0.2 * e;
  }
  function frameEdges(dt) {
    if (!edges || reduce) return;
    var r = edges.getBoundingClientRect();
    if (r.bottom < 0 || r.top > window.innerHeight) return;
    edgeT += dt;
    var s = edgeShare(edgeT);
    edges.style.setProperty('--c1', s.toFixed(4) + 'fr');
    edges.style.setProperty('--c2', (1 - s).toFixed(4) + 'fr');
    var pad = 10, inner = r.width - pad * 2 - 8;
    edges.style.setProperty('--hx', (pad + inner * s + 4).toFixed(1) + 'px');
  }

  /* ---------- rings demo ---------- */
  var ringRow = $('#ringRow'), ringCount = $('#ringCount');
  if (ringRow) {
    var rn = ['auth', 'search', 'payments', 'emails'];
    var rAgents = [], rWaiting = [];
    rn.forEach(function (n) { ringRow.appendChild(makeTerm(n)); });
    var rTerms = Array.prototype.slice.call(ringRow.children);
    function rSet() { ringCount.textContent = rWaiting.length ? String(rWaiting.length) : ''; }
    rTerms.forEach(function (t, k) {
      rAgents.push(new Agent(t, {
        onStart: function (tt) {
          // a ring only clears once another agent is waiting, so there's always one to see
          if (rWaiting.length > 1) { tt.classList.remove('wait'); var i = rWaiting.indexOf(tt); if (i > -1) rWaiting.splice(i, 1); rSet(); }
        },
        onDone: function (tt) { if (rWaiting.indexOf(tt) < 0) { tt.classList.add('wait'); rWaiting.push(tt); rSet(); } }
      }));
    });
    // start with one already waiting
    rTerms[0]._pre.innerHTML = LOGS.auth.join('\n'); rTerms[0].classList.add('wait'); rWaiting.push(rTerms[0]); rSet();
    if (reduce) { rTerms.forEach(function (t) { t._pre.innerHTML = LOGS[t._name].join('\n'); }); }
    else {
      var order = [1, 2, 3, 0], oi = 0;
      var next = function () { var a = rAgents[order[oi % 4]]; oi++; a.start(); };
      var started = false;
      new IntersectionObserver(function (es) { if (es[0].isIntersecting && !started) { started = true; next(); setInterval(next, 2600); } }, { threshold: 0.3 }).observe(ringRow);
      setInterval(function () { if (!onScreen(ringRow)) return; rAgents.forEach(function (a) { a.step(); }); }, 240);
    }
  }

  /* ---------- setups demo ---------- */
  var list = $('#setupList'), setupState = $('#setupState');
  if (list) {
    var steps = [
      ['Locked two rows of eight on the main display', ''],
      ['billing', 'claude --resume 7c41e0a2-58d3-4f0e-9b1c-2e6a4d93f8b1'],
      ['api', 'claude --resume 19be83f4-0c7a-4d2b-a5e9-71f3c06b2d48'],
      ['payments', 'claude --resume e05d2c17-9b48-4a61-8f3d-c2a7e1094b5e'],
      ['web', 'claude --resume 4a9f61bd-3e25-47c8-b0a1-58d9f2e6c317'],
      ['localhost:3000/billing', 'Chrome, Billing profile'],
      ['dashboard.stripe.com', 'Chrome, Billing profile'],
      ['Placed 16 windows', '']
    ];
    steps.forEach(function (s) {
      var li = document.createElement('li');
      li.innerHTML = '<span class="st">✓</span><span>' + s[0] + (s[1] ? '  <code>' + s[1] + '</code>' : '') + '</span>';
      list.appendChild(li);
    });
    var lis = Array.prototype.slice.call(list.children);
    var run = function () {
      lis.forEach(function (li) { li.classList.remove('on'); });
      setupState.textContent = 'Opening';
      lis.forEach(function (li, k) { setTimeout(function () { li.classList.add('on'); if (k === lis.length - 1) setupState.textContent = 'Done'; }, 500 + k * 420); });
    };
    if (reduce) { lis.forEach(function (li) { li.classList.add('on'); }); setupState.textContent = 'Done'; }
    else {
      var sStarted = false;
      new IntersectionObserver(function (es) { if (es[0].isIntersecting && !sStarted) { sStarted = true; run(); setInterval(run, 8000); } }, { threshold: 0.25 }).observe(list);
    }
  }
  var pairT = $('#pairT'); if (pairT) pairT.innerHTML = LOGS.billing.join('\n');

  /* ---------- loop ---------- */
  var last = performance.now(), ticking = false;
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(function () { onHeader(); onHero(); onDesk(); ticking = false; }); } }
  window.addEventListener('scroll', onScroll, { passive: true });
  function onSize() {
    if (window.innerWidth !== vw || !phone.matches) { vw = window.innerWidth; vh = window.innerHeight; }
    if (window.__deskLayout) { window.__deskPlace(); window.__deskLayout(); }
    onScroll();
  }
  window.addEventListener('resize', onSize);
  if (phone.addEventListener) phone.addEventListener('change', onSize);
  function loop(now) { frameEdges(now - last); last = now; requestAnimationFrame(loop); }
  onHeader(); onHero(); onDesk();
  // Safari can run this before the styles are in, so measure again whenever the desk settles at a new size.
  if (desk && 'ResizeObserver' in window) new ResizeObserver(function () { window.__deskLayout(); onDesk(); }).observe(desk);
  window.addEventListener('load', function () { onHeader(); onHero(); onDesk(); });
  if (!reduce) requestAnimationFrame(loop);
})();
