/* ============================================================
   assist.js — المساعد الصوتي المشترك: يبدأ لوحده، ويفهم صيغاً كثيرة
   ============================================================ */
(function (root) {
  'use strict';
  var V = root.Voice, P = root.Player, UI = root.UI || {};
  var A = { started: false, cmds: {}, opts: {}, heard: '', banner: null };

  function announce(msg, urgent) {
    var el = document.getElementById(urgent ? 'alert' : 'live');
    if (!el) return;
    el.textContent = '';
    setTimeout(function () { el.textContent = msg; }, 60);
  }
  function say(text) { if (P) P.play('', text); else if (V) V.speak(text); }
  function sayKey(key, text) {
    if (P && (key || text)) P.play(key, text);
    else if (V && text) V.speak(text);
  }

  function status(msg) {
    var s = document.getElementById('voice-status');
    if (s) s.textContent = msg;
  }

  function parseNum(text) {
    var t = V ? V.norm(text) : text;
    var map = { 'الاول': 1, 'اول': 1, '1': 1, 'الاولى': 1, 'الثاني': 2, 'التاني': 2, 'ثاني': 2, '2': 2, 'الثالث': 3, 'التالت': 3, 'ثالث': 3, '3': 3, 'الرابع': 4, 'رابع': 4, '4': 4, 'الخامس': 5, 'خامس': 5, '5': 5 };
    var words = t.split(' ');
    for (var i = 0; i < words.length; i++) if (map[words[i]]) return map[words[i]];
    var m = t.match(/[1-5]/);
    return m ? +m[0] : 0;
  }

  function run(intent, raw) {
    var fn = A.cmds[intent];
    if (!fn) return false;
    try { fn(raw); } catch (e) { return false; }
    return true;
  }

  function handleText(text, alts) {
    if (!text) return;
    A.heard = text;
    status('سمعت: ' + text);
    var list = alts && alts.length ? alts : [text];
    var best = null;
    list.forEach(function (t) {
      var m = V.matchIntent(t);
      if (m && (!best || m.score > best.score)) best = m;
    });
    if (best && A.cmds[best.intent]) {
      announce('أمر: ' + best.phrase);
      run(best.intent, text);
      return;
    }
    if (root.Acts && root.Acts.answerVoice && root.Acts.answerVoice(text)) {
      announce('إجابتك: ' + text);
      return;
    }
    announce('لم أفهم: ' + text + '. قل مساعدة لسماع الأوامر.');
    sayKey('ui-notunderstood', UI['ui-notunderstood'] || 'لم أفهم الأمر. قل مساعدة لسماع كل الأوامر.');
  }

  function startListening() {
    if (!V || !V.recSupported()) { status('المتصفح لا يدعم التعرف على الكلام. استخدم الكيبورد.'); return false; }
    return V.listen({
      onText: handleText,
      onState: function (st) {
        if (st === 'listening') status('🎤 أستمع إليك. قل أمرك.');
        else if (st === 'denied') {
          status('الميكروفون غير مسموح. اسمح به من المتصفح، أو استخدم الكيبورد.');
          announce('الميكروفون غير مسموح. كل الأوامر متاحة بالكيبورد.', true);
          sayKey('ui-mic-denied', UI['ui-mic-denied'] || 'الميكروفون غير مسموح. استخدم الكيبورد.');
        }
        else if (st === 'idle') status('المساعد متوقف. اضغط زر الميكروفون لتشغيله.');
        else if (st === 'unsupported') {
          status('المتصفح لا يدعم التعرف على الكلام. استخدم الكيبورد.');
          sayKey('ui-no-rec', UI['ui-no-rec'] || 'المتصفح لا يدعم التعرف على الكلام. استخدم الكيبورد.');
        }
      }
    });
  }

  function begin() {
    if (A.started) return;
    A.started = true;
    if (V) V.unlock();
    var b = document.getElementById('voice-banner');
    if (b) b.hidden = true;
    var g = A.opts.greeting || '';
    if (g && !A.greeted) { A.greeted = true; sayKey(A.opts.greetingKey, g); announce(g); }
    status('🎤 المساعد شغال.');
    setTimeout(startListening, 900);
    document.documentElement.setAttribute('data-voice', 'on');
  }

  function bindKeys() {
    document.addEventListener('keydown', function (e) {
      if (!A.started) { begin(); }
      var t = e.target || {};
      var tag = (t.tagName || '').toLowerCase();
      var typing = tag === 'input' || tag === 'textarea' || tag === 'select' || t.isContentEditable;
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      var k = e.key;
      if (typing) { if (k === 'Escape') t.blur(); return; }
      var map = {
        ' ': 'start', 'Spacebar': 'start',
        'ArrowLeft': 'next', 'ArrowRight': 'prev',
        'PageDown': 'next', 'PageUp': 'prev',
        'r': 'repeat', 'R': 'repeat',
        's': 'stop', 'S': 'stop',
        'h': 'help', 'H': 'help',
        'm': 'menu', 'M': 'menu',
        'Escape': 'stop'
      };
      var intent = map[k];
      if (intent && A.cmds[intent]) { e.preventDefault(); run(intent, ''); }
    }, true);
  }

  function buildBanner() {
    var host = document.getElementById('voice-banner');
    if (!host) return;
    host.hidden = false;
    host.textContent = '';
    var p = document.createElement('p');
    p.className = 'vb-text';
    var strong = document.createElement('strong');
    strong.textContent = 'المساعد الصوتي جاهز.';
    p.appendChild(strong);
    var span = document.createElement('span');
    span.textContent = V && V.speechSupported
      ? ' اضغط أي زر في الكيبورد أو المس الشاشة مرة واحدة، وسيبدأ الكلام ويستمع إليك.'
      : ' المتصفح لا يدعم النطق. استخدم قارئ الشاشة، وكل الأوامر متاحة بالكيبورد.';
    p.appendChild(span);
    host.appendChild(p);
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn primary big';
    btn.textContent = '▶ ابدأ الصوت والمساعد';
    btn.addEventListener('click', function () { begin(); });
    host.appendChild(btn);
    host.setAttribute('role', 'region');
    host.setAttribute('aria-label', 'بدء المساعد الصوتي');
  }

  A.init = function (opts) {
    A.opts = opts || {};
    A.cmds = opts.commands || {};
    bindKeys();
    buildBanner();
    ['pointerdown', 'touchstart', 'mousedown'].forEach(function (ev) {
      document.addEventListener(ev, function () { if (!A.started) begin(); }, { passive: true });
    });
    if (opts.greeting) {
      setTimeout(function () {
        if (A.started || A.greeted) return;
        var canClip = P && opts.greetingKey && P.has(opts.greetingKey);
        if (!canClip && !(V && V.speechSupported)) return;
        A.greeted = true;
        sayKey(opts.greetingKey, opts.greeting);
        announce(opts.greeting || '');
        status('🎤 المساعد بيتكلم. اضغط أي زر لو مسمعتش.');
      }, 600);
    }
  };

  A.begin = begin;
  A.announce = announce;
  A.say = say;
  A.status = status;
  A.parseNum = parseNum;
  A.handleText = handleText;
  A.sayKey = sayKey;
  A.listen = startListening;
  A.stopListen = function () { if (V) V.listenStop(); };
  A.listening = function () { return V && V.listening(); };
  A.heardText = function () { return A.heard; };
  root.Assist = A;
})(window);
