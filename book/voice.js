/* ============================================================
   voice.js — محرك الكلام والمساعد الصوتي (مشترك بين النسختين)
   لا يحتاج إنترنت، ويعمل بقارئ الشاشة وبالكيبورد لو الصوت مش متاح.
   ============================================================ */
(function (root) {
  'use strict';

  /* ---------- 1) تطبيع النص العربي ---------- */
  var AR_DIGITS = { '٠': '0', '١': '1', '٢': '2', '٣': '3', '٤': '4', '٥': '5', '٦': '6', '٧': '7', '٨': '8', '٩': '9' };

  function norm(s) {
    if (!s) return '';
    s = String(s);
    s = s.replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '');   // تشكيل وتطويل
    s = s.replace(/[\u0623\u0625\u0622\u0671]/g, '\u0627');           // أ إ آ -> ا
    s = s.replace(/\u0649/g, '\u064A').replace(/\u0626/g, '\u064A');  // ى ئ -> ي
    s = s.replace(/\u0629/g, '\u0647').replace(/\u0624/g, '\u0648');  // ة -> ه ، ؤ -> و
    s = s.replace(/[٠-٩]/g, function (d) { return AR_DIGITS[d]; });
    s = s.replace(/[^\u0621-\u064A0-9a-zA-Z\s]/g, ' ');
    s = s.replace(/\s+/g, ' ').trim().toLowerCase();
    return s;
  }

  function stem(t) {
    if (t.length > 3 && t.charAt(0) === '\u0627' && t.charAt(1) === '\u0644') t = t.slice(2);
    if (t.length > 3 && /[\u064A\u0647]$/.test(t)) t = t.slice(0, -1);
    if (t.length > 3 && /[\u0648\u0646]$/.test(t)) t = t.slice(0, -1);
    return t;
  }

  function tokens(s) {
    return norm(s).split(' ').filter(Boolean).map(stem);
  }

  function lev(a, b) {
    if (a === b) return 0;
    var m = a.length, n = b.length, i, j, prev = [], cur = [];
    if (!m) return n;
    if (!n) return m;
    for (j = 0; j <= n; j++) prev[j] = j;
    for (i = 1; i <= m; i++) {
      cur[0] = i;
      for (j = 1; j <= n; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a.charAt(i - 1) === b.charAt(j - 1) ? 0 : 1));
      }
      prev = cur.slice();
    }
    return prev[n];
  }

  function sim(a, b) {
    if (!a || !b) return 0;
    if (a === b) return 1;
    var d = lev(a, b), L = Math.max(a.length, b.length);
    var s = 1 - d / L;
    if (a.length > 2 && b.length > 2 && a.charAt(0) === b.charAt(0)) s += 0.06;
    if (L > 3 && d === 1) s = Math.max(s, 0.82);
    return Math.min(1, s);
  }

  /* ---------- 2) جدول النوايا: كل نية لها صيغ كثيرة ---------- */
  var INTENTS = {
    start: ['شغل', 'شغلي', 'شغللي', 'شغل الكتاب', 'شغل الصوت', 'شغل الصفحه', 'ابدا', 'ابداي', 'ابدئي', 'ابتدي', 'ابتدي من الاول',
            'اقرا', 'اقري', 'اقراي', 'قرا', 'قرالي', 'اقرالي', 'قراءه', 'ابدا القراءه', 'ابدء', 'سمعني', 'اسمعني', 'سمعيني',
            'يلا', 'يالا', 'هيا', 'يلا نبدا', 'يلا بينا', 'قوم', 'قومي', 'من الاول', 'من البدايه', 'ابدأ من جديد',
            'start', 'play', 'go', 'read', 'resume reading'],
    stop: ['وقف', 'وقفي', 'اوقف', 'توقف', 'توقفي', 'اسكت', 'اسكتي', 'بس', 'بس كده', 'خلاص', 'كفايه', 'كافي', 'سكوت',
           'اقفل الصوت', 'اطفي الصوت', 'اقفل', 'بلاش صوت', 'مش عايز اسمع', 'stop', 'quiet', 'silence', 'shut up'],
    pause: ['ايقاف مؤقت', 'وقف مؤقت', 'مؤقت', 'استنى', 'استنيني', 'لحظه', 'لحظه واحده', 'برهه', 'ثواني', 'وقف شويه',
            'pause', 'wait', 'hold on'],
    resume: ['استكمل', 'استكملي', 'كمل', 'كملي', 'كمل القراءه', 'كمل من حيث وقفت', 'رجع الصوت', 'رجع القراءه', 'واصل', 'واصلي',
             'resume', 'continue', 'carry on'],
    next: ['التالي', 'تالي', 'التاليين', 'بعد', 'بعده', 'بعدين', 'اللي بعده', 'اللي بعدها', 'الصفحه اللي بعدها', 'صفحه بعد',
           'صفحه جديده', 'يلا كمل', 'كمل', 'كمّل', 'دوس', 'امام', 'قدام', 'عدي', 'عدّي', 'اقلب', 'اقلب الصفحه', 'حول', 'حولي',
           'next', 'forward', 'go on'],
    prev: ['السابق', 'سابق', 'ارجع', 'ارجعي', 'رجع', 'رجعي', 'رجوع', 'قبل', 'قبلي', 'الصفحه اللي قبلها', 'صفحه قبل',
           'ورا', 'لورا', 'خلف', 'back', 'previous', 'go back'],
    repeat: ['اعد', 'اعدي', 'اعيد', 'اعيدي', 'كرر', 'كرري', 'تاني', 'تاني مره', 'مره تانيه', 'قول تاني', 'اعد القراءه',
             'كرر القراءه', 'مش سامع', 'معرفتش اسمع', 'مسمعتش', 'ما سمعت', 'عيد', 'عيدي', 'repeat', 'again', 'say again', 'once more'],
    help: ['مساعده', 'مساعدة', 'ساعدني', 'ساعديني', 'ايه اللي اعمل', 'اعمل ايه', 'الاوامر', 'اوامر', 'قولي الاوامر',
           'ايه الاوامر', 'علمني', 'help', 'commands', 'what can i say'],
    menu: ['القائمه', 'الفهرس', 'قائمة الدروس', 'الدروس', 'كل الدروس', 'الرئيسيه', 'الصفحه الرئيسيه', 'الرئيسية', 'الفهرس كله',
           'menu', 'index', 'home', 'toc', 'contents'],
    first: ['الاول', 'الاولي', 'من البدايه', 'اول صفحه', 'الصفحه الاولي', 'بدايه الكتاب', 'الغلاف', 'رجع للغلاف', 'first', 'cover', 'beginning'],
    last: ['الاخير', 'الاخيره', 'النهايه', 'اخر صفحه', 'الصفحه الاخيره', 'اخر الكتاب', 'last', 'end', 'the end'],
    yes: ['نعم', 'ايوه', 'ايوه صح', 'صح', 'مظبوط', 'تمام', 'اكيد', 'بالتاكيد', 'طبعا', 'اه', 'اي', 'yes', 'correct', 'right', 'yep'],
    no: ['لا', 'لأ', 'لاء', 'غلط', 'مش', 'خطا', 'مش صح', 'مش مظبوط', 'no', 'wrong', 'incorrect', 'nope'],
    faster: ['اسرع', 'اسرعي', 'بسرعه', 'زود السرعه', 'سرعه اعلى', 'سرعه اكبر', 'علي السرعه', 'faster', 'speed up'],
    slower: ['ابطا', 'ابطي', 'بالراحه', 'علي مهلك', 'اقل سرعه', 'سرعه اقل', 'بطيء', 'بطي', 'slower', 'slow down'],
    louder: ['اعلي', 'اعلي الصوت', 'علي الصوت', 'زود الصوت', 'الصوت واطي', 'louder', 'volume up'],
    quieter: ['وطي', 'وطي الصوت', 'قلل الصوت', 'الصوت عالي', 'اخفض الصوت', 'quieter', 'volume down'],
    lesson: ['افتح الدرس', 'الدرس', 'درس', 'روح للدرس', 'وديني للدرس', 'lesson', 'open lesson', 'chapter'],
    readpage: ['اقرا الصفحه', 'اقرا الصفحه دي', 'اقرا الصفحة', 'اقرا الدرس', 'اقرا الفقره', 'اقرا السؤال', 'اقرا القسم',
               'اقرا الكلام', 'اقرا المحتوي', 'read page', 'read this', 'read lesson'],
    quiz: ['الامتحان', 'امتحان', 'التقويم', 'الاسئله', 'اختبرني', 'اختبريني', 'امتحني', 'quiz', 'test', 'exam'],
    activity: ['النشاط', 'الانشطه', 'نشاط', 'التمارين', 'تمرين', 'activity', 'exercise'],
    mic: ['شغل المايك', 'الميكروفون', 'شغل الميكروفون', 'المايك', 'اسمعني', 'مستعد', 'جاهز', 'خد امري', 'listen', 'mic'],
    micOff: ['اقفل المايك', 'اقفل الميكروفون', 'بلاش مايك', 'مش عايز مايك', 'وقف السمع', 'stop listening', 'mic off'],
    settings: ['الاعدادات', 'اعدادات', 'الضبط', 'الوان', 'الخط', 'حجم الخط', 'settings', 'options']
  };

  function matchIntent(text, intents, minScore) {
    intents = intents || INTENTS;
    var min = minScore == null ? 0.72 : minScore;
    var raw = norm(text);
    if (!raw) return null;
    var toks = tokens(text);
    var best = null;
    Object.keys(intents).forEach(function (name) {
      intents[name].forEach(function (phrase) {
        var p = norm(phrase);
        if (!p) return;
        var ptoks = p.split(' ');
        var score = 0, how = '';
        if (raw === p) { score = 1; how = 'exact'; }
        else if ((' ' + raw + ' ').indexOf(' ' + p + ' ') >= 0) { score = 0.96; how = 'contains'; }
        else {
          var sum = 0;
          ptoks.forEach(function (pt) {
            var b = 0;
            toks.forEach(function (tt) { var s = sim(pt, tt); if (s > b) b = s; });
            sum += b;
          });
          score = sum / ptoks.length;
          how = 'fuzzy';
          if (ptoks.length > 1 && score < 0.95) score *= 0.94;
        }
        if (score >= min && (!best || score > best.score + 0.0001 ||
            (Math.abs(score - best.score) < 0.0001 && p.length > norm(best.phrase).length))) {
          best = { intent: name, score: score, phrase: phrase, how: how, text: text };
        }
      });
    });
    if (best) return best;
    // محاولة تانية: الجمل القصيرة جداً (كلمة أو كلمتين) بنسبة أقل
    var toks2 = tokens(text);
    if (toks2.length <= 2) {
      var best2 = null;
      Object.keys(intents).forEach(function (name) {
        intents[name].forEach(function (phrase) {
          var ptoks = norm(phrase).split(' ').filter(Boolean);
          if (!ptoks.length) return;
          var sum = 0;
          ptoks.forEach(function (pt) {
            var b = 0;
            toks2.forEach(function (tt) { var sc = sim(pt, tt); if (sc > b) b = sc; });
            sum += b;
          });
          var score = sum / ptoks.length;
          if (score >= 0.66 && (!best2 || score > best2.score)) best2 = { intent: name, score: score, phrase: phrase, how: 'fuzzy2', text: text };
        });
      });
      if (best2) return best2;
    }
    return best;
  }

  /* ---------- 3) محرك الكلام ---------- */
  var synth = (typeof window !== 'undefined' && window.speechSynthesis) ? window.speechSynthesis : null;
  var S = {
    rate: 1, voiceName: '', pitch: 1,
    queue: [], qi: 0, token: 0, state: 'idle', paused: false, unlocked: false, last: null
  };
  var voices = [], hasArabic = false;
  var listeners = [];
  var RTL_LANG = 'ar-EG';

  function isArabic(v) { return /^ar/i.test(v.lang || '') || /arabic|عربي/i.test(v.name || ''); }

  function loadVoices() {
    if (!synth) return [];
    voices = synth.getVoices() || [];
    hasArabic = voices.some(isArabic);
    return voices;
  }

  function pickVoice() {
    if (!voices.length) loadVoices();
    var ar = voices.filter(isArabic);
    if (!ar.length) return null;
    if (S.voiceName) {
      var hit = ar.filter(function (v) { return v.name === S.voiceName; })[0];
      if (hit) return hit;
    }
    var eg = ar.filter(function (v) { return /^ar[-_]EG/i.test(v.lang); })[0];
    return eg || ar[0];
  }

  function chunk(text, n) {
    n = n || 170;
    text = String(text).replace(/\s+/g, ' ').trim();
    if (text.length <= n) return [text];
    var parts = text.split(/(?<=[\.\!\?؟،:؛])\s+/), out = [], cur = '';
    parts.forEach(function (p) {
      if ((cur + ' ' + p).trim().length <= n) cur = (cur + ' ' + p).trim();
      else { if (cur) out.push(cur); cur = p; }
    });
    if (cur) out.push(cur);
    var res = [];
    out.forEach(function (p) {
      while (p.length > n * 1.6) { res.push(p.slice(0, n)); p = p.slice(n); }
      res.push(p);
    });
    return res.filter(Boolean);
  }

  function emit() { listeners.forEach(function (f) { try { f(S.state); } catch (e) {} }); }

  function step() {
    if (S.paused || S.qi >= S.queue.length) {
      if (S.qi >= S.queue.length) { S.state = 'idle'; S.queue = []; emit(); }
      return;
    }
    var item = S.queue[S.qi];
    var mine = ++S.token;
    var u = new SpeechSynthesisUtterance(item.t);
    var v = pickVoice();
    if (v) { u.voice = v; u.lang = v.lang; } else { u.lang = RTL_LANG; }
    u.rate = S.rate; u.pitch = S.pitch; u.volume = 1;
    u.onend = function () {
      if (mine !== S.token || S.paused) return;
      S.qi++;
      setTimeout(function () { if (mine === S.token && !S.paused) step(); }, 140);
    };
    u.onerror = function (e) {
      if (mine !== S.token) return;
      var err = e && e.error;
      if (err === 'interrupted' || err === 'canceled') return;
      S.state = 'idle'; emit();
    };
    try { synth.speak(u); } catch (e) { S.state = 'idle'; emit(); }
  }

  function speak(input, opts) {
    opts = opts || {};
    if (!synth) return false;
    stop();
    var arr = Array.isArray(input) ? input : [input];
    S.queue = []; S.qi = 0; S.paused = false;
    arr.forEach(function (it) {
      if (!it) return;
      var t = typeof it === 'string' ? it : (it.textContent || '');
      chunk(t).forEach(function (c) { S.queue.push({ t: c }); });
    });
    if (!S.queue.length) return false;
    S.last = arr.slice();
    S.state = 'playing';
    emit();
    setTimeout(step, 40);
    return true;
  }

  function stop() {
    S.token++; S.paused = false; S.queue = []; S.qi = 0; S.state = 'idle';
    if (synth) { try { synth.cancel(); } catch (e) {} }
    emit();
  }
  function pause() {
    if (S.state !== 'playing') return;
    S.paused = true; S.state = 'paused';
    if (synth) { try { synth.cancel(); } catch (e) {} }
    emit();
  }
  function resume() {
    if (S.state !== 'paused') return;
    S.paused = false; S.state = 'playing'; step(); emit();
  }
  function toggle() {
    if (S.state === 'playing') pause();
    else if (S.state === 'paused') resume();
    else if (S.last) speak(S.last);
  }
  function replay() { if (S.last) speak(S.last); }

  /* ---------- 4) فتح الصوت بعد أول لمسة أو زر ---------- */
  var unlockCbs = [];
  function unlocked() { return S.unlocked; }
  function unlock() {
    if (S.unlocked) return;
    S.unlocked = true;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (AC) { var ac = new AC(); var b = ac.createBuffer(1, 1, 22050); var src = ac.createBufferSource(); src.buffer = b; src.connect(ac.destination); src.start(0); if (ac.resume) ac.resume(); }
    } catch (e) {}
    if (synth) { try { var u = new SpeechSynthesisUtterance(' '); u.volume = 0; synth.speak(u); } catch (e) {} }
    unlockCbs.forEach(function (f) { try { f(); } catch (e) {} });
    unlockCbs = [];
  }
  function onUnlock(fn) { if (S.unlocked) { try { fn(); } catch (e) {} } else unlockCbs.push(fn); }

  /* ---------- 5) التعرف على الكلام ---------- */
  var Rec = {
    supported: !!(typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition)),
    rec: null, on: false, onText: null, onState: null, err: '', lang: 'ar-EG', restarts: 0
  };

  function recSupported() { return Rec.supported; }

  function listenStart(opts) {
    opts = opts || {};
    if (opts.onText) Rec.onText = opts.onText;
    if (opts.onState) Rec.onState = opts.onState;
    if (!Rec.supported) { if (Rec.onState) Rec.onState('unsupported'); return false; }
    if (Rec.on) return true;
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    try {
      Rec.rec = new SR();
      Rec.rec.lang = Rec.lang;
      Rec.rec.continuous = true;
      Rec.rec.interimResults = false;
      Rec.rec.maxAlternatives = 3;
      Rec.rec.onresult = function (ev) {
        var res = ev.results[ev.results.length - 1];
        var alts = [];
        for (var i = 0; i < res.length; i++) alts.push(res[i].transcript);
        if (Rec.onText && alts.length) Rec.onText(alts[0], alts);
      };
      Rec.rec.onerror = function (ev) {
        Rec.err = ev.error || 'error';
        if (Rec.err === 'not-allowed' || Rec.err === 'service-not-allowed') {
          Rec.on = false;
          if (Rec.onState) Rec.onState('denied');
        } else if (Rec.err === 'no-speech' || Rec.err === 'aborted') {
          /* نكمل */
        } else if (Rec.onState) Rec.onState(Rec.err);
      };
      Rec.rec.onend = function () {
        if (!Rec.on) return;
        try { Rec.rec.start(); } catch (e) { setTimeout(function () { try { Rec.rec.start(); } catch (e2) {} }, 400); }
      };
      Rec.rec.start();
      Rec.on = true;
      if (Rec.onState) Rec.onState('listening');
      return true;
    } catch (e) {
      Rec.err = 'start-failed';
      if (Rec.onState) Rec.onState('error');
      return false;
    }
  }

  function listenStop() {
    Rec.on = false;
    if (Rec.rec) { try { Rec.rec.onend = null; Rec.rec.stop(); } catch (e) {} }
    if (Rec.onState) Rec.onState('idle');
  }

  /* ---------- 6) الواجهة العامة ---------- */
  var API = {
    norm: norm, sim: sim, matchIntent: matchIntent, INTENTS: INTENTS, tokens: tokens,
    speechSupported: !!synth,
    voices: function () { return loadVoices(); },
    hasArabicVoice: function () { if (!voices.length) loadVoices(); return hasArabic; },
    speak: speak, stop: stop, pause: pause, resume: resume, toggle: toggle, replay: replay,
    state: function () { return S.state; },
    setRate: function (r) { S.rate = Math.max(0.5, Math.min(2, +r || 1)); },
    setVoice: function (n) { S.voiceName = n || ''; },
    onstate: function (f) { listeners.push(f); },
    unlock: unlock, unlocked: unlocked, onUnlock: onUnlock,
    recSupported: recSupported, listen: listenStart, listenStop: listenStop,
    listening: function () { return Rec.on; },
    lastError: function () { return Rec.err; },
    chunk: chunk
  };

  root.Voice = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : this);
