/* ============================================================
   book.js — نسخة الكتاب: 16:9، صفحتان متقابلتان، تقليب من المنتصف
   ============================================================ */
(function (root) {
  'use strict';
  var V = root.Voice, A = root.Assist;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  var PAGES = [], spreads = [], si = 0, turning = false;

  var KEY = 'tsg-book-settings';
  var DEFAULTS = { size: 100, theme: 'paper', family: 'naskh', rate: 1, voice: '' };
  var S = {};

  function store() { try { return root.localStorage; } catch (e) { return null; } }
  function load() {
    var ls = store(), raw = null;
    try { raw = ls && ls.getItem(KEY); } catch (e) {}
    try { S = Object.assign({}, DEFAULTS, raw ? JSON.parse(raw) : {}); } catch (e) { S = Object.assign({}, DEFAULTS); }
  }
  function save() { var ls = store(); try { if (ls) ls.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
  function apply() {
    var h = document.documentElement;
    h.style.fontSize = (16 * S.size / 100) + 'px';
    h.setAttribute('data-theme', S.theme);
    h.setAttribute('data-family', S.family);
    var fv = $('#font-val'); if (fv) fv.textContent = S.size + '%';
    var rv = $('#rate-val'); if (rv) rv.textContent = S.rate.toFixed(1) + '×';
    if (V) { V.setRate(S.rate); V.setVoice(S.voice); }
  }

  function textOf(el) {
    if (!el) return '';
    var c = el.cloneNode(true);
    $$('button, .read', c).forEach(function (b) { b.parentNode.removeChild(b); });
    return (c.textContent || '').replace(/\s+/g, ' ').trim();
  }

  /* ---------- بناء المقاطع ---------- */
  function build() {
    var data = JSON.parse($('#book-data').textContent);
    PAGES = data.pages;
    spreads = [];
    var i = 0;
    // صفحة الغلاف وحدها على اليمين
    spreads.push({ right: 0, left: null });
    i = 1;
    while (i < PAGES.length) {
      spreads.push({ right: i, left: i + 1 < PAGES.length ? i + 1 : null });
      i += 2;
    }
  }

  function spreadOf(pageIndex) {
    for (var i = 0; i < spreads.length; i++) {
      if (spreads[i].right === pageIndex || spreads[i].left === pageIndex) return i;
    }
    return 0;
  }

  function fillToc() {
    var t = $('#bk-toc');
    if (!t) return;
    t.textContent = '';
    PAGES.forEach(function (pg, i) {
      if (/^الدرس /.test(pg.t)) {
        var o = new Option(pg.t, String(spreadOf(i)));
        o.dataset.page = String(i);
        t.appendChild(o);
      }
    });
    t.addEventListener('change', function () {
      var opt = t.options[t.selectedIndex];
      focusTarget = opt && opt.dataset.page != null ? +opt.dataset.page : null;
      turn(0, +t.value);
    });
  }

  function pageEl(p) {
    if (p == null) return '';
    var pg = PAGES[p];
    return '<h2 class="bk-h" tabindex="-1">' + pg.t + '</h2><div class="bk-body">' + pg.h + '</div>';
  }

  function render(announce) {
    var sp = spreads[si];
    var L = $('#pL'), R = $('#pR');
    R.innerHTML = pageEl(sp.right);
    R.dataset.page = String(sp.right);
    L.innerHTML = pageEl(sp.left);
    L.dataset.page = sp.left == null ? '' : String(sp.left);
    L.classList.toggle('bk-empty', sp.left == null);
    var st = $('#bk-status');
    if (st) {
      var shown = sp.left == null ? 'صفحة ' + (sp.right + 1) : 'صفحتان ' + (sp.right + 1) + ' و' + (sp.left + 1);
      st.textContent = shown + ' من ' + PAGES.length + ' — ' + PAGES[sp.right].t;
    }
    var sel = $('#bk-jump');
    if (sel) sel.value = String(si);
    var t = PAGES[sp.right].t;
    if (announce) {
      A.announce('صفحة ' + (sp.right + 1) + ' من ' + PAGES.length + ': ' + t);
    }
    history.replaceState(null, '', '#' + (sp.right + 1));
  }

  var focusTarget = null;
  function focusPage() {
    var h = null;
    if (focusTarget != null) {
      var L = $('#pL'), R = $('#pR');
      if (L.dataset.page === String(focusTarget)) h = L.querySelector('.bk-h');
      else if (R.dataset.page === String(focusTarget)) h = R.querySelector('.bk-h');
    }
    if (!h) h = $('#pR .bk-h') || $('#pL .bk-h');
    focusTarget = null;
    if (h) { h.setAttribute('tabindex', '-1'); h.focus(); }
  }

  function readSpread() {
    var sp = spreads[si];
    var txt = PAGES[sp.right].t + '. ' + textOf($('#pR .bk-body'));
    if (sp.left != null) txt += ' ' + PAGES[sp.left].t + '. ' + textOf($('#pL .bk-body'));
    V.speak(txt);
    A.announce('قراءة الصفحة.');
  }

  /* ---------- التقليب ---------- */
  function turn(dir, jumpTo) {
    if (turning) return;
    var next = jumpTo != null ? jumpTo : si + dir;
    if (next < 0 || next >= spreads.length) {
      A.announce(dir > 0 ? 'هذه آخر صفحة.' : 'هذه أول صفحة.');
      return;
    }
    var turnEl = $('#turn');
    var reduce = root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce || !turnEl) { si = next; render(true); focusPage(); return; }
    turning = true;
    turnEl.innerHTML = pageEl(spreads[si].right);
    turnEl.hidden = false;
    turnEl.classList.add(dir > 0 ? 'fwd' : 'back');
    setTimeout(function () {
      si = next;
      render(true);
      turnEl.classList.remove('fwd', 'back');
      turnEl.hidden = true;
      turnEl.innerHTML = '';
      turning = false;
      focusPage();
    }, 620);
  }

  function next() { turn(1); }
  function prev() { turn(-1); }

  /* ---------- عناصر التحكم ---------- */
  function initUI() {
    var sel = $('#bk-jump');
    if (sel) {
      spreads.forEach(function (sp, i) {
        var label = 'صفحة ' + (sp.right + 1) + ': ' + PAGES[sp.right].t;
        sel.appendChild(new Option(label, String(i)));
      });
      sel.addEventListener('change', function () { turn(0, +sel.value); });
    }
    document.addEventListener('keydown', function (e) {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      var t = e.target || {}, tag = (t.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'select' || tag === 'textarea') return;
      if (e.key === 'Home') { e.preventDefault(); turn(0, 0); }
      else if (e.key === 'End') { e.preventDefault(); turn(0, spreads.length - 1); }
    });
    var nb = $('#bk-next'), pb = $('#bk-prev');
    if (nb) nb.addEventListener('click', next);
    if (pb) pb.addEventListener('click', prev);
    var rb = $('#bk-read'); if (rb) rb.addEventListener('click', readSpread);
    var sb = $('#bk-stop'); if (sb) sb.addEventListener('click', function () { V.stop(); A.announce('تم الإيقاف.'); });
    var toc = $('#bk-toc');
    if (toc) {
      toc.addEventListener('change', function () {
        var target = +toc.value;
        for (var i = 0; i < spreads.length; i++) {
          if (spreads[i].right === target || spreads[i].left === target) { turn(0, i); return; }
        }
      });
    }
    document.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-read]') : null;
      if (!b) return;
      e.preventDefault();
      var host = b.closest('.bk-body') || b.parentElement;
      V.speak(textOf(host));
    });
  }

  function initSettings() {
    var tSet = $('#t-set'), set = $('#settings');
    if (tSet && set) {
      tSet.addEventListener('click', function () {
        var open = set.hidden; set.hidden = !open;
        tSet.setAttribute('aria-expanded', String(open));
        if (open) { var h = $('#set-h'); if (h) { h.setAttribute('tabindex', '-1'); h.focus(); } }
      });
    }
    var fu = $('#font-up'), fd = $('#font-down');
    if (fu) fu.addEventListener('click', function () { S.size = Math.min(180, S.size + 10); apply(); save(); A.announce('حجم الخط ' + S.size + '%'); });
    if (fd) fd.addEventListener('click', function () { S.size = Math.max(90, S.size - 10); apply(); save(); A.announce('حجم الخط ' + S.size + '%'); });
    var th = $('#theme'); if (th) th.addEventListener('change', function () { S.theme = th.value; apply(); save(); });
    var fam = $('#family'); if (fam) fam.addEventListener('change', function () { S.family = fam.value; apply(); save(); });
    var rate = $('#rate'); if (rate) rate.addEventListener('input', function () { S.rate = +rate.value; apply(); save(); });
    var vsel = $('#voice');
    if (vsel && V) {
      vsel.textContent = '';
      if (!V.hasArabicVoice()) { vsel.appendChild(new Option('لا يوجد صوت عربي مثبّت على هذا الجهاز', '')); vsel.disabled = true; }
      else {
        V.voices().filter(function (v) { return /^ar/i.test(v.lang) || /arabic|عربي/i.test(v.name); }).forEach(function (v) {
          vsel.appendChild(new Option(v.name + ' — ' + v.lang, v.name));
        });
        vsel.value = S.voice || (vsel.options[0] && vsel.options[0].value) || '';
        vsel.addEventListener('change', function () { S.voice = vsel.value; apply(); save(); });
      }
    }
  }

  function initAssistant() {
    var cmds = {
      start: readSpread,
      stop: function () { V.stop(); A.announce('تم الإيقاف.'); },
      pause: function () { V.pause(); A.announce('إيقاف مؤقت.'); },
      resume: function () { if (V.state() === 'paused') V.resume(); else next(); },
      next: next,
      prev: prev,
      repeat: function () { V.replay(); A.announce('إعادة القراءة.'); },
      help: function () {
        var t = 'الأوامر: ابدأ أو شغل لقراءة الصفحة، التالي والسابق أو كمّل لتقليب الصفحات، أعد للتكرار، وقف للإيقاف، مساعدة للأوامر، الفهرس لقائمة الدروس، الأول والآخر للغلاف والنهاية، افتح الدرس ورقمه. وبالكيبورد: السهم الشمال للتالي، والسهم اليمين للسابق، والمسافة للقراءة، وحرف ه للمساعدة.';
        A.announce(t); V.speak(t);
      },
      menu: function () { var t = $('#bk-toc'); if (t) { t.setAttribute('tabindex', '-1'); t.focus(); A.announce('فهرس الكتاب.'); } },
      first: function () { turn(0, 0); },
      last: function () { turn(0, spreads.length - 1); },
      lesson: function (raw) {
        var n = A.parseNum(raw || '');
        var t = $('#bk-toc');
        var val = n ? String(n) : '';
        if (t && val !== '') {
          var opts = $$('option', t);
          var hit = opts.filter(function (o) { return o.textContent.indexOf('الدرس ' + ['', 'الأول', 'الثاني', 'الثالث', 'الرابع', 'الخامس'][n]) >= 0; })[0];
          if (hit) { focusTarget = +hit.dataset.page; turn(0, +hit.value); return; }
        }
        A.announce('أي درس؟ قل: افتح الدرس الأول أو الثاني أو الثالث أو الرابع أو الخامس.');
      },
      readpage: readSpread,
      faster: function () { S.rate = Math.min(2, +(S.rate + 0.1).toFixed(1)); apply(); save(); A.announce('السرعة ' + S.rate.toFixed(1)); },
      slower: function () { S.rate = Math.max(0.5, +(S.rate - 0.1).toFixed(1)); apply(); save(); A.announce('السرعة ' + S.rate.toFixed(1)); },
      mic: function () { A.listen(); },
      micOff: function () { A.stopListen(); }
    };
    A.init({
      commands: cmds,
      greeting: 'أهلاً بك في الكتاب الناطق. أنا مساعدك. قل: ابدأ لقراءة الصفحة، أو التالي لتقليب الصفحة، أو مساعدة لسماع الأوامر.'
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    load(); apply(); build(); render(false); initUI(); fillToc(); initSettings(); initAssistant();
    var m = location.hash.match(/#(\d+)/);
    if (m) {
      var target = +m[1] - 1;
      for (var i = 0; i < spreads.length; i++) if (spreads[i].right === target || spreads[i].left === target) { si = i; break; }
      render(false);
    }
    var micBtn = $('#t-mic');
    if (micBtn) micBtn.addEventListener('click', function () {
      if (!A.started) { A.begin(); return; }
      if (A.listening()) { A.stopListen(); micBtn.setAttribute('aria-pressed', 'false'); }
      else { A.listen(); micBtn.setAttribute('aria-pressed', 'true'); }
    });
    var n = spreads[si].right + 1;
    A.announce('الكتاب جاهز. صفحة ' + n + ' من ' + PAGES.length + '. اضغط أي زر للبدء.');
  });
  root.Book = { next: next, prev: prev, page: function () { return spreads[si].right + 1; }, count: function () { return PAGES.length; } };
})(window);
