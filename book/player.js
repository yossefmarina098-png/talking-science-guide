/* ============================================================
   player.js — يشغّل التسجيلات الصوتية الجاهزة (ملفات mp3)
   ويرجع لنطق الجهاز فقط لو الملف مش موجود.
   كل ملف عربي مسجّل بصوت بشري، فما بيحتاجش صوت عربي على الجهاز.
   ============================================================ */
(function (root) {
  'use strict';
  var V = root.Voice;
  var cur = null, list = [], idx = 0, onDone = null, paused = false, last = null, gen = 0;

  function src(key) {
    var m = root.CLIPS || {};
    return (key && m[key]) || '';
  }
  function state(st) {
    document.documentElement.setAttribute('data-speaking', st);
  }
  function clearCur() {
    if (cur) {
      try { cur.onended = null; cur.onerror = null; cur.pause(); cur.currentTime = 0; } catch (e) {}
      cur = null;
    }
    paused = false;
  }
  function stop() {
    gen++;
    list = []; idx = 0; onDone = null;
    clearCur();
    if (V) V.stop();
    state('idle');
  }
  function fallback(text) { if (V && text) { try { V.speak(text); } catch (e) {} } }

  function playOne(key, text, done, myGen) {
    var s = key ? src(key) : '';
    if (!s) { fallback(text); if (done) setTimeout(function () { if (myGen === gen) done(); }, 60); return; }
    try {
      var a = new Audio(s);
      a.preload = 'auto';
      cur = a;
      a.onended = function () { if (myGen !== gen) return; cur = null; if (done) done(); };
      a.onerror = function () { if (myGen !== gen) return; cur = null; fallback(text); if (done) setTimeout(done, 60); };
      var p = a.play();
      if (p && p.catch) p.catch(function () { if (myGen !== gen) return; cur = null; fallback(text); if (done) setTimeout(done, 60); });
    } catch (e) { cur = null; fallback(text); if (done) setTimeout(done, 60); }
  }

  function play(key, text) {
    last = { key: key, text: text };
    stop();
    var myGen = gen;
    state('playing');
    playOne(key, text, function () { state('idle'); }, myGen);
  }

  function playList(items) {
    items = (items || []).filter(Boolean);
    last = { list: items.slice() };
    stop();
    var myGen = gen;
    list = items.slice(); idx = 0;
    state('playing');
    function next() {
      if (myGen !== gen) return;
      if (idx >= list.length) { state('idle'); if (onDone) { var f = onDone; onDone = null; f(); } return; }
      var it = list[idx++];
      playOne(it.key, it.text, next, myGen);
    }
    next();
  }

  function pause() {
    if (cur) { try { cur.pause(); paused = true; state('paused'); return; } catch (e) {} }
    if (V) V.pause();
    state('paused');
  }
  function resume() {
    if (cur && paused) { try { cur.play(); paused = false; state('playing'); return; } catch (e) {} }
    if (V) V.resume();
    state('playing');
  }
  function replay() {
    if (!last) return;
    if (last.list) playList(last.list);
    else play(last.key, last.text);
  }
  function playing() {
    return !!(cur && !paused && !cur.paused && !cur.ended);
  }

  root.Player = {
    play: play, playList: playList, stop: stop, pause: pause, resume: resume, replay: replay,
    say: play,
    playing: playing,
    has: function (k) { return !!src(k); },
    count: function () { return Object.keys(root.CLIPS || {}).length; },
    state: function () { return document.documentElement.getAttribute('data-speaking') || 'idle'; }
  };
})(window);
