/* ============================================================
   app.js — منطق نسخة الموقع: إعدادات، قراءة، أنشطة، امتحان، مساعد
   ============================================================ */
(function (root) {
  'use strict';
  var V = root.Voice, A = root.Assist;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  var KEY = 'tsg-v2-settings';
  var DEFAULTS = { size: 100, theme: 'light', family: 'base', rate: 1, voice: '', autospeak: true };
  var S = {};

  function store() { try { return root.localStorage; } catch (e) { return null; } }
  function load() {
    var raw = null, ls = store();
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
    var sel = $('#theme'); if (sel) sel.value = S.theme;
    var fam = $('#family'); if (fam) fam.value = S.family;
    var rate = $('#rate'); if (rate) rate.value = String(S.rate);
    var auto = $('#autospeak'); if (auto) auto.checked = !!S.autospeak;
  }

  /* ---------- القراءة ---------- */
  function textOf(el) {
    if (!el) return '';
    var c = el.cloneNode(true);
    $$('button, .read, script, style', c).forEach(function (b) { b.parentNode.removeChild(b); });
    return (c.textContent || '').replace(/\s+/g, ' ').trim();
  }

  function readNode(el) {
    if (!el) return;
    var t = textOf(el);
    if (!t) return;
    V.speak(t);
    A.announce(t.slice(0, 120));
  }

  function currentSection() {
    var a = document.activeElement;
    var sec = a && a.closest ? a.closest('section.part') : null;
    return sec || $('main section.part');
  }

  function readCurrent() {
    var a = document.activeElement;
    var blk = a && a.closest ? a.closest('.block, .readable, article') : null;
    if (blk && blk !== document.body) { readNode(blk); return; }
    var sec = currentSection();
    if (sec) { readNode(sec); return; }
    readNode($('main'));
  }

  function initReading() {
    document.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-read]') : null;
      if (!b) return;
      e.preventDefault();
      var host = b.closest('.block') || b.closest('.readable') || b.parentElement;
      readNode(host);
    });
    var all = $('#read-all');
    if (all) all.addEventListener('click', function () { readNode($('main')); });
    var tPlay = $('#t-play'); if (tPlay) tPlay.addEventListener('click', function () { readCurrent(); });
    var tStop = $('#t-stop'); if (tStop) tStop.addEventListener('click', function () { V.stop(); A.announce('تم الإيقاف.'); });
    var tPause = $('#t-pause'); if (tPause) tPause.addEventListener('click', function () { V.pause(); A.announce('إيقاف مؤقت.'); });
    var tResume = $('#t-resume'); if (tResume) tResume.addEventListener('click', function () { V.resume(); A.announce('استكمال.'); });
    if (V) V.onstate(function (st) { document.documentElement.setAttribute('data-speaking', st); });
  }

  /* ---------- التنقل داخل الدرس ---------- */
  function initNav() {
    $$('.sections a').forEach(function (a) {
      a.addEventListener('click', function () {
        var id = (a.getAttribute('href') || '').replace('#', '');
        var sec = document.getElementById(id);
        var h = sec && sec.querySelector('h2');
        if (h) { h.setAttribute('tabindex', '-1'); setTimeout(function () { h.focus(); }, 30); }
      });
    });
  }

  function sections() { return $$('main section.part'); }

  function nextSection() {
    var list = sections(), a = document.activeElement;
    var sec = a && a.closest ? a.closest('section.part') : null;
    var i = sec ? list.indexOf(sec) : -1;
    if (i + 1 < list.length) {
      var h = list[i + 1].querySelector('h2');
      if (h) { h.setAttribute('tabindex', '-1'); h.focus(); h.scrollIntoView({ block: 'start' }); A.announce('القسم: ' + h.textContent); readNode(list[i + 1]); }
    } else {
      var nx = $('#next-lesson');
      if (nx) { A.announce('هذا آخر قسم. الانتقال إلى الدرس التالي.'); nx.click(); }
    }
  }

  function prevSection() {
    var list = sections(), a = document.activeElement;
    var sec = a && a.closest ? a.closest('section.part') : null;
    var i = sec ? list.indexOf(sec) : list.length;
    if (i - 1 >= 0) {
      var h = list[i - 1].querySelector('h2');
      if (h) { h.setAttribute('tabindex', '-1'); h.focus(); h.scrollIntoView({ block: 'start' }); A.announce('القسم: ' + h.textContent); readNode(list[i - 1]); }
    } else {
      var pv = $('#prev-lesson');
      if (pv) { A.announce('هذا أول قسم.'); pv.click(); }
    }
  }

  /* ---------- الأنشطة ---------- */
  function initActs() {
    var host = $('#acts-container');
    if (!host) return;
    var lesson = +host.dataset.lesson;
    var store2 = 'tsg-acts-' + lesson;
    root.Acts.init(host, lesson, {
      onScore: function (right, total, act) {
        A.announce('نتيجة النشاط: ' + right + ' من ' + total);
      }
    });
  }

  /* ---------- الامتحان ---------- */
  function initExam() {
    var exam = $('#exam');
    if (!exam) return;
    var fields = $$('fieldset.q', exam);
    var done = {};
    function scoreLine() {
      var n = Object.keys(done).length, right = 0;
      Object.keys(done).forEach(function (k) { if (done[k]) right++; });
      var res = $('#result');
      if (res) res.textContent = 'أجبت عن ' + n + ' من ' + fields.length + ' أسئلة. الإجابات الصحيحة: ' + right + '.';
      return { n: n, right: right };
    }
    exam.addEventListener('click', function (e) {
      var btn = e.target.closest ? e.target.closest('button[data-q]') : null;
      if (!btn) return;
      var fs = btn.closest('fieldset.q');
      if (!fs) return;
      var act = btn.dataset.q;
      if (act === 'read') { readNode(fs.querySelector('legend')); return; }
      if (act === 'opts') { readNode(fs.querySelector('.opts') || fs); return; }
      if (act !== 'check') return;
      var ans = (fs.dataset.answer || '').split(',').map(Number);
      var inputs = $$('input', fs).filter(function (i) { return i.type === 'radio' || i.type === 'checkbox'; });
      var chosen = inputs.filter(function (i) { return i.checked; }).map(function (i) { return +i.value; });
      var ok = chosen.length === ans.length && chosen.every(function (c) { return ans.indexOf(c) >= 0; });
      var fbEl = fs.querySelector('.feedback');
      var chosenEl = fs.querySelector('.chosen');
      var okTxt = fs.dataset.ok || 'إجابة صحيحة.';
      var noTxt = fs.dataset.no || 'الإجابة الصحيحة غير ذلك.';
      if (!chosen.length) {
        if (fbEl) fbEl.textContent = 'اختر إجابة أولاً.';
        A.announce('اختر إجابة أولاً.');
        return;
      }
      if (fbEl) { fbEl.textContent = ok ? okTxt : noTxt; fbEl.className = 'feedback ' + (ok ? 'ok' : 'no'); }
      if (chosenEl) chosenEl.textContent = '';
      done[fs.dataset.qid || (fs.dataset.qid = 'q' + Math.random().toString(36).slice(2))] = ok;
      A.announce(ok ? okTxt : noTxt);
      var st = scoreLine();
      if (st.n === fields.length) { finish(); }
      if (fbEl) { fbEl.setAttribute('tabindex', '-1'); fbEl.focus(); }
      var res = $('#result');
      if (res) { res.setAttribute('tabindex', '-1'); }
    });
    function finish() {
      var s = scoreLine();
      var pct = Math.round(s.right / fields.length * 100);
      var res = $('#result');
      var msg = 'نتيجتك: ' + s.right + ' من ' + fields.length + '، بنسبة ' + pct + '%. ' + (pct >= 80 ? 'أحسنت، لقد نجحت.' : 'تحتاج إلى إعادة المحاولة.');
      if (res) { res.textContent = msg; res.setAttribute('tabindex', '-1'); res.focus(); }
      A.announce(msg);
      V.speak(msg);
      try { var ls = store(); if (ls) ls.setItem('tsg-exam-' + (window.LESSON || 1), String(pct)); } catch (e) {}
    }
    var submit = $('#exam-submit');
    if (submit) submit.addEventListener('click', finish);
    var readRes = $('#result-read');
    if (readRes) readRes.addEventListener('click', function () { readNode($('#result')); });
    var retry = $('#exam-retry') || $('#retry');
    if (retry) retry.addEventListener('click', function () {
      done = {};
      $$('input', exam).forEach(function (i) { i.checked = false; });
      $$('.feedback', exam).forEach(function (f) { f.textContent = ''; f.className = 'feedback'; });
      var res = $('#result'); if (res) res.textContent = 'لم تظهر النتيجة بعد.';
      var first = exam.querySelector('legend');
      if (first) { first.setAttribute('tabindex', '-1'); first.focus(); }
      A.announce('تمت إعادة الامتحان.');
    });
  }

  /* ---------- الإعدادات ---------- */
  function initSettings() {
    var set = $('#settings'), tSet = $('#t-set');
    if (tSet && set) {
      tSet.addEventListener('click', function () {
        var open = set.hidden;
        set.hidden = !open;
        tSet.setAttribute('aria-expanded', String(open));
        if (open) { var h = $('#set-h'); if (h) { h.setAttribute('tabindex', '-1'); h.focus(); } }
      });
    }
    var fu = $('#font-up'), fd = $('#font-down');
    if (fu) fu.addEventListener('click', function () { S.size = Math.min(200, S.size + 10); apply(); save(); A.announce('حجم الخط ' + S.size + '%'); });
    if (fd) fd.addEventListener('click', function () { S.size = Math.max(90, S.size - 10); apply(); save(); A.announce('حجم الخط ' + S.size + '%'); });
    var th = $('#theme');
    if (th) th.addEventListener('change', function () { S.theme = th.value; apply(); save(); A.announce('تم تغيير الألوان.'); });
    var fam = $('#family');
    if (fam) fam.addEventListener('change', function () { S.family = fam.value; apply(); save(); });
    var rate = $('#rate');
    if (rate) rate.addEventListener('input', function () { S.rate = +rate.value; apply(); save(); });
    var auto = $('#autospeak');
    if (auto) auto.addEventListener('change', function () { S.autospeak = auto.checked; save(); });
    var vsel = $('#voice');
    if (vsel && V) {
      var vs = V.voices();
      vsel.textContent = '';
      if (!V.hasArabicVoice()) {
        vsel.appendChild(new Option('لا يوجد صوت عربي مثبّت على هذا الجهاز', ''));
        vsel.disabled = true;
      } else {
        vs.filter(function (v) { return /^ar/i.test(v.lang) || /arabic|عربي/i.test(v.name); }).forEach(function (v) {
          var o = new Option(v.name + ' — ' + v.lang, v.name);
          vsel.appendChild(o);
        });
        vsel.value = S.voice || (vsel.options[0] && vsel.options[0].value) || '';
        vsel.addEventListener('change', function () { S.voice = vsel.value; apply(); save(); });
      }
    }
    var tv = $('#test-voice');
    if (tv) tv.addEventListener('click', function () { V.speak('هذا صوت القراءة. الكائنات الحية تتغذى وتتنفس وتنمو.'); });
    var reset = $('#reset-settings');
    if (reset) reset.addEventListener('click', function () { S = Object.assign({}, DEFAULTS); apply(); save(); A.announce('تمت استعادة الإعدادات الافتراضية.'); });
  }

  /* ---------- المساعد ---------- */
  function initAssistant() {
    var lesson = window.LESSON || 0;
    var cmds = {
      start: function () { readCurrent(); },
      stop: function () { V.stop(); A.announce('تم الإيقاف.'); },
      pause: function () { V.pause(); A.announce('إيقاف مؤقت.'); },
      resume: function () { if (V.state() === 'paused') V.resume(); else readCurrent(); },
      next: function () { nextSection(); },
      prev: function () { prevSection(); },
      repeat: function () { V.replay(); A.announce('إعادة القراءة.'); },
      help: function () {
        var t = 'الأوامر: ابدأ أو شغل للقراءة، التالي والسابق للتنقل، أعد للتكرار، وقف للإيقاف، مساعدة للأوامر، القائمة للرئيسية، افتح الدرس ورقمه، الامتحان للتقويم، أسرع وأبطأ لسرعة القراءة. وكلها بالكيبورد: المسافة للتشغيل، الأسهم للتنقل، حرف ر للتكرار، حرف س للإيقاف، حرف ه للمساعدة.';
        A.announce(t); V.speak(t);
      },
      menu: function () { location.href = 'index.html'; },
      lesson: function (raw) {
        var n = A.parseNum(raw || '');
        if (n >= 1 && n <= 5) location.href = 'lesson' + n + '.html';
        else { A.announce('أي درس؟ قل: افتح الدرس الأول أو الثاني أو الثالث أو الرابع أو الخامس.'); V.speak('أي درس؟'); }
      },
      readpage: function () { readNode($('main')); },
      quiz: function () {
        var q = $('#quiz');
        if (q) { var h = q.querySelector('h2'); h.setAttribute('tabindex', '-1'); h.focus(); A.announce('التقويم والنتيجة'); readNode(q); }
      },
      faster: function () { S.rate = Math.min(2, +(S.rate + 0.1).toFixed(1)); apply(); save(); A.announce('السرعة ' + S.rate.toFixed(1)); },
      slower: function () { S.rate = Math.max(0.5, +(S.rate - 0.1).toFixed(1)); apply(); save(); A.announce('السرعة ' + S.rate.toFixed(1)); },
      mic: function () { A.listen(); },
      micOff: function () { A.stopListen(); }
    };
    var micBtn = $('#t-mic');
    if (micBtn) {
      micBtn.addEventListener('click', function () {
        if (!A.started) { A.begin(); return; }
        if (A.listening()) { A.stopListen(); micBtn.setAttribute('aria-pressed', 'false'); A.status('المساعد متوقف.'); }
        else { A.listen(); micBtn.setAttribute('aria-pressed', 'true'); }
      });
    }
    A.init({
      commands: cmds,
      greeting: 'أهلاً بك في الدليل البصري الرقمي الناطق. أنا مساعدك الصوتي. قل: ابدأ، أو اقرأ، أو التالي، أو مساعدة. وكل الأوامر متاحة بالكيبورد كمان.'
    });
  }

  /* ---------- بدء ---------- */
  document.addEventListener('DOMContentLoaded', function () {
    load(); apply();
    initReading(); initNav(); initSettings(); initActs(); initExam(); initAssistant();
    $$('.skip').forEach(function (a) {
      a.addEventListener('click', function () {
        var m = $('#main'); if (m) { m.setAttribute('tabindex', '-1'); m.focus(); }
      });
    });
    if (V) V.onUnlock(function () { if (S.autospeak) readCurrent(); });
  });
  root.App = { readCurrent: readCurrent, readNode: readNode, S: function () { return S; } };
})(window);
