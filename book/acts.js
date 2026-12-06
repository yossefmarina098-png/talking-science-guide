/* ============================================================
   acts.js — أنشطة الاستماع والكلام (بدون اختيار من متعدد)
   كل نشاط له طريق صوتي وطريق كيبورد/كتابة، ولا يعتمد على المايك.
   ============================================================ */
(function (root) {
  'use strict';

  var V = root.Voice;

  /* ---------------- بيانات الأنشطة ---------------- */
  var DATA = {
    1: [
      { kind: 'pair', type: 'فرّق بين الحي وغير الحي', title: 'حي أم غير حي؟',
        hint: 'اسمع اسم الشيء، ثم اختر: حي، أو غير حي. تقدر تقولها بصوتك.',
        labels: ['حي', 'غير حي'],
        items: [
          { say: 'شجرة', a: 0, why: 'الشجرة نبات، والنبات كائن حي يتغذى وينمو.' },
          { say: 'صخرة', a: 1, why: 'الصخرة لا تتغذى ولا تتنفس ولا تنمو، فهي غير حية.' },
          { say: 'قطة', a: 0, why: 'القطة حيوان يتغذى ويتنفس ويتحرك.' },
          { say: 'ماء', a: 1, why: 'الماء شيء غير حي، لكن الكائنات الحية تحتاجه.' },
          { say: 'عصفور', a: 0, why: 'العصفور طائر، وهو كائن حي.' }
        ] },
      { kind: 'answer', type: 'وصف الكائن', title: 'من أنا؟',
        hint: 'اسمع الوصف، ثم قل اسم الكائن أو اكتبه.',
        say: 'كائن حي له ريش ومنقار وجناحان، يطير في الهواء ويبني عشه على الشجرة.',
        answers: ['عصفور', 'طائر'], keys: ['عصفور', 'طائر', 'ريش'], model: 'العصفور: طائر له ريش ومنقار وجناحان.' },
      { kind: 'answer', type: 'أكمل الجملة', title: 'أكمل الجملة',
        hint: 'اسمع الجملة الناقصة، ثم قل الكلمة الناقصة.',
        say: 'الكائنات الحية تتغذى وتتنفس و...',
        answers: ['تنمو', 'نمو'], keys: ['تنمو', 'نمو', 'تكبر'], model: 'الكائنات الحية تتغذى وتتنفس وتنمو.' },
      { kind: 'answer', type: 'المحقق الصغير', title: 'المحقق الصغير',
        hint: 'اسمع الأدلة واحداً واحداً، ثم خمّن الكائن. اضغط «دليل آخر» لو محتاج.',
        clues: ['أنا في مكاني لا أتحرك.', 'لي جذع وفروع وأوراق.', 'أصنع غذائي بنفسي من ضوء الشمس.'],
        answers: ['شجرة'], keys: ['شجرة', 'نبات'], model: 'الشجرة: نبات له جذع وفروع وأوراق.' }
    ],
    2: [
      { kind: 'order', type: 'رتّب المراحل', title: 'رتّب خطوات الملاحظة',
        hint: 'اختر الخطوة الأولى، ثم التي تليها، حتى تكتمل الخطوات.',
        steps: ['أختار شيئاً حولي وأسمّيه', 'أستخدم العدسة المكبرة أو أستمع جيداً', 'أسجل ما أراه أو أسمعه في بطاقة', 'أقارن وأستنتج'] },
      { kind: 'answer', type: 'وصف الأداة', title: 'ما الأداة؟',
        hint: 'اسمع الوصف، ثم قل اسم الأداة.',
        say: 'أداة صغيرة نمسكها بيدنا، تساعدنا على رؤية التفاصيل الصغيرة جداً.',
        answers: ['عدسة مكبرة', 'عدسه مكبره', 'مكبرة'], keys: ['عدسه', 'مكبره', 'مكبر'], model: 'العدسة المكبرة.' },
      { kind: 'answer', type: 'أكمل الجملة', title: 'أكمل الجملة',
        hint: 'اسمع الجملة الناقصة، ثم قل الكلمة الناقصة.',
        say: 'ورقة النبات يتوسطها خط رئيسي تتفرع منه ... أصغر.',
        answers: ['عروق'], keys: ['عروق', 'عروق الورقة'], model: 'تتفرع منه عروق أصغر.' },
      { kind: 'sound', type: 'تعرّف على الصوت', title: 'تعرّف على الصوت',
        hint: 'اسمع الصوت، ثم خمّن صاحبه. يمكنك إعادة الصوت كما تريد.',
        sound: 'bird', answers: ['عصفور', 'طائر'], keys: ['عصفور', 'طائر', 'طيور'], model: 'الصوت لعصفور.' }
    ],
    3: [
      { kind: 'pair', type: 'التصنيف', title: 'حشرة أم طائر؟',
        hint: 'اسمع اسم الكائن، ثم اختر: حشرة، أو طائر.',
        labels: ['حشرة', 'طائر'],
        items: [
          { say: 'فراشة', a: 0, why: 'الفراشة حشرة لها ست أرجل وأربعة أجنحة.' },
          { say: 'عصفور', a: 1, why: 'العصفور طائر له ريش ومنقار.' },
          { say: 'جرادة', a: 0, why: 'الجرادة حشرة لها ست أرجل ورجلان خلفيتان طويلتان.' },
          { say: 'حمامة', a: 1, why: 'الحمامة طائر له جناحان وريش.' },
          { say: 'نملة', a: 0, why: 'النملة حشرة لها ست أرجل.' }
        ] },
      { kind: 'answer', type: 'وصف الكائن', title: 'من أنا؟',
        hint: 'اسمع الوصف، ثم قل اسم الكائن.',
        say: 'لي ثماني أرجل، وجسمي مقسم إلى جزأين، وأنا لست حشرة.',
        answers: ['عنكبوت'], keys: ['عنكبوت', 'عنكبوت'], model: 'العنكبوت: له ثماني أرجل.' },
      { kind: 'answer', type: 'أكمل الجملة', title: 'أكمل الجملة',
        hint: 'اسمع الجملة، ثم قل الكلمة الناقصة.',
        say: 'جسم السحلية مغطى بـ...',
        answers: ['حراشف', 'حراشف'], keys: ['حراشف', 'حرشف'], model: 'جسم السحلية مغطى بالحراشف.' },
      { kind: 'order', type: 'رتّب المراحل', title: 'رتّب أجزاء الحشرة',
        hint: 'رتّب أجزاء جسم الحشرة من الأمام إلى الخلف.',
        steps: ['الرأس', 'الصدر', 'البطن'] }
    ],
    4: [
      { kind: 'pair', type: 'التصنيف', title: 'نيل أم صحراء؟',
        hint: 'اسمع اسم الكائن، ثم اختر البيئة التي يعيش فيها.',
        labels: ['ضفاف النيل', 'الصحراء'],
        items: [
          { say: 'لوتس', a: 0, why: 'اللوتس نبات مائي يعيش في مياه النيل.' },
          { say: 'سنط', a: 1, why: 'السنط نبات صحراوي يتحمل الجفاف.' },
          { say: 'ضفدع', a: 0, why: 'الضفدع يحتاج ماءً وفيراً.' },
          { say: 'يربوع', a: 1, why: 'اليربوع حيوان صحراوي يقفز بسرعة.' },
          { say: 'برتقال', a: 0, why: 'البرتقال يحتاج تربة رطبة وماءً.' }
        ] },
      { kind: 'answer', type: 'وصف المكان', title: 'أي بيئة؟',
        hint: 'اسمع الوصف، ثم قل اسم البيئة.',
        say: 'بيئة مياهها قليلة جداً، وتربتها جافة، وحرارتها شديدة في النهار.',
        answers: ['صحراء', 'الصحراء'], keys: ['صحراء'], model: 'الصحراء.' },
      { kind: 'answer', type: 'أكمل الجملة', title: 'أكمل الجملة',
        hint: 'اسمع الجملة، ثم قل الكلمة الناقصة.',
        say: 'أوراق السنط صغيرة، وهذا يقلل فقد ...',
        answers: ['الماء', 'ماء'], keys: ['ماء', 'الماء'], model: 'يقلل فقد الماء.' },
      { kind: 'answer', type: 'ماذا يحدث لو؟', title: 'ماذا يحدث لو؟',
        hint: 'اسمع الموقف، ثم اشرح النتيجة المتوقعة بكلماتك.',
        say: 'ماذا يحدث للنبات إذا لم يحصل على الماء؟',
        answers: ['يذبل', 'يموت', 'يجف'], keys: ['يذبل', 'ذبل', 'يموت', 'موت', 'يجف', 'جفاف', 'يضعف'], model: 'يذبل النبات ثم يجف ويموت، لأن الماء ضروري له.' }
    ],
    5: [
      { kind: 'pair', type: 'التصنيف', title: 'يساعده على التكيف أم لا؟',
        hint: 'اسمع الصفة، ثم اختر: تساعد على التكيف، أو لا تساعد.',
        labels: ['تساعد على التكيف', 'لا تساعد'],
        items: [
          { say: 'أذنان كبيرتان لثعلب الفنك', a: 0, why: 'الأذنان الكبيرتان تخرج منهما الحرارة الزائدة.' },
          { say: 'فرو كثيف في باطن قدمي الفنك', a: 0, why: 'الفرو يحمي القدمين من الرمال الساخنة.' },
          { say: 'رجلان خلفيتان طويلتان لليربوع', a: 0, why: 'تساعدانه على القفز السريع.' },
          { say: 'جلد رقيق بلا فرو في الصحراء', a: 1, why: 'هذه الصفة لا تحمي من حرارة الصحراء.' }
        ] },
      { kind: 'answer', type: 'وصف الكائن', title: 'من أنا؟',
        hint: 'اسمع الوصف، ثم قل اسم الحيوان.',
        say: 'حيوان صحراوي صغير، له أذنان كبيرتان جداً، ويخرج من جسمه الحرارة الزائدة.',
        answers: ['فنك', 'ثعلب الفنك'], keys: ['فنك'], model: 'ثعلب الفنك.' },
      { kind: 'answer', type: 'أكمل الجملة', title: 'أكمل الجملة',
        hint: 'اسمع الجملة، ثم قل الكلمة الناقصة.',
        say: 'رجلا اليربوع الخلفيتان الطويلتان تساعدانه على ...',
        answers: ['القفز', 'قفز'], keys: ['قفز', 'القفز', 'ينط'], model: 'تساعدانه على القفز بسرعة.' },
      { kind: 'answer', type: 'المحقق الصغير', title: 'المحقق الصغير',
        hint: 'اسمع الأدلة، ثم خمّن الحيوان.',
        clues: ['أنا صغير الحجم.', 'أقفز على رجليّ الخلفيتين.', 'أنام في جحر بارد في النهار.'],
        answers: ['يربوع'], keys: ['يربوع'], model: 'اليربوع.' }
    ]
  };

  /* ---------------- أصوات مولّدة (بدون ملفات) ---------------- */
  var ac = null;
  function audio() {
    if (!ac) { var C = root.AudioContext || root.webkitAudioContext; if (C) ac = new C(); }
    if (ac && ac.state === 'suspended' && ac.resume) ac.resume();
    return ac;
  }
  function playSound(kind) {
    var a = audio(); if (!a) return false;
    var t = a.currentTime;
    if (kind === 'bird') {
      for (var i = 0; i < 4; i++) {
        var o = a.createOscillator(), g = a.createGain();
        o.type = 'sine';
        var s = t + i * 0.28;
        o.frequency.setValueAtTime(2200, s);
        o.frequency.exponentialRampToValueAtTime(3200, s + 0.06);
        o.frequency.exponentialRampToValueAtTime(1900, s + 0.16);
        g.gain.setValueAtTime(0.0001, s);
        g.gain.exponentialRampToValueAtTime(0.25, s + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, s + 0.2);
        o.connect(g); g.connect(a.destination); o.start(s); o.stop(s + 0.22);
      }
      return true;
    }
    var buf = a.createBuffer(1, a.sampleRate * 1.4, a.sampleRate), d = buf.getChannelData(0);
    for (var j = 0; j < d.length; j++) d[j] = (Math.random() * 2 - 1) * (1 - j / d.length);
    var src = a.createBufferSource(), f = a.createBiquadFilter(), gg = a.createGain();
    src.buffer = buf; f.type = kind === 'wind' ? 'lowpass' : 'bandpass'; f.frequency.value = kind === 'wind' ? 500 : 1200;
    gg.gain.value = 0.2; src.connect(f); f.connect(gg); gg.connect(a.destination); src.start();
    return true;
  }

  /* ---------------- أدوات مساعدة ---------------- */
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  var P = root.Player, UI = root.UI || {};
  function say(text) { if (P) P.play('', text); else if (V) V.speak(text); }
  function sayClip(key, text) { if (P) P.play(key, text); else if (V) V.speak(text); }
  function sayList(items) {
    if (P) { P.playList(items); return; }
    if (V) V.speak(items.map(function (i) { return i.text || ''; }).join(' '));
  }
  function fb(node, text, kind) {
    node.textContent = text;
    node.className = 'act-fb' + (kind ? ' ' + kind : '');
  }
  function clean(s) { return V ? V.norm(s) : String(s || '').toLowerCase(); }
  function matches(text, keys, answers) {
    var t = clean(text);
    if (!t) return false;
    var tt = V ? V.tokens(text) : t.split(' ');
    var all = [].concat(keys || [], answers || []);
    for (var i = 0; i < all.length; i++) {
      var k = clean(all[i]);
      if (!k) continue;
      if (t === k) return true;
      var kt = V ? V.tokens(all[i]) : k.split(' ');
      var hit = 0;
      kt.forEach(function (kw) { tt.forEach(function (tw) { if (V ? V.sim(kw, tw) >= 0.8 : kw === tw) hit++; }); });
      if (hit >= kt.length) return true;
    }
    return false;
  }

  /* ---------------- محرك النشاط ---------------- */
  var current = null;   // النشاط الذي ينتظر إجابة صوتية

  function base(act, opts, idx) {
    var K = 'act-' + opts.lesson + '-' + idx;
    var box = el('div', 'act');
    box.dataset.kind = act.kind;
    box.dataset.idx = idx;
    var h = el('h3', null, act.title);
    h.id = 'acth-' + opts.lesson + '-' + idx;
    box.setAttribute('aria-labelledby', h.id);
    box.appendChild(h);
    box.appendChild(el('p', 'act-type', act.type));
    box.appendChild(el('p', 'act-hint', act.hint));
    var fbNode = el('p', 'act-fb');
    fbNode.setAttribute('role', 'status');
    var score = el('p', 'act-score', 'النتيجة: 0 من 0');
    var row = el('div', 'row');
    var hear = el('button', 'btn', 'اسمع التعليمات');
    hear.type = 'button';
    hear.addEventListener('click', function () { sayClip(K + '-intro', act.type + '. ' + act.hint); });
    row.appendChild(hear);
    box.appendChild(row);
    return { box: box, fb: fbNode, score: score, row: row, K: K };
  }

  function finishScore(st, opts, act) {
    st.score.textContent = 'النتيجة: ' + st.right + ' من ' + st.total;
    if (opts.onScore) opts.onScore(st.right, st.total, act);
  }

  function renderPair(act, opts, idx) {
    var b = base(act, opts, idx), K = b.K;
    var i = 0, right = 0, total = 0;
    var item = el('p', 'act-item');
    var prog = el('p', 'act-prog');
    var btns = el('div', 'row');
    act.labels.forEach(function (lab, k) {
      var btn = el('button', 'btn big', lab);
      btn.type = 'button';
      btn.dataset.ans = String(k);
      btn.addEventListener('click', function () { answer(k); });
      btns.appendChild(btn);
    });
    var hear = el('button', 'btn', 'اسمع العنصر');
    hear.type = 'button';
    hear.addEventListener('click', function () { if (act.items[i]) sayClip(K + '-item-' + i, act.items[i].say); });
    btns.appendChild(hear);
    b.box.appendChild(item); b.box.appendChild(prog); b.box.appendChild(btns);
    b.box.appendChild(b.fb); b.box.appendChild(b.score);

    function show() {
      if (i >= act.items.length) {
        item.textContent = 'انتهى النشاط.';
        prog.textContent = '';
        btns.hidden = true;
        fb(b.fb, 'أحسنت. نتيجتك ' + right + ' من ' + total + '.', right === total ? 'ok' : '');
        sayClip('ui-act-end', 'انتهى النشاط. نتيجتك ' + right + ' من ' + total);
        current = null;
        finishScore({ right: right, total: total, score: b.score }, opts, act);
        return;
      }
      item.textContent = act.items[i].say;
      prog.textContent = 'العنصر ' + (i + 1) + ' من ' + act.items.length;
      fb(b.fb, '');
      finishScore({ right: right, total: total, score: b.score }, opts, act);
      current = { box: b.box, answer: answerText };
    }
    function answer(k) {
      if (i >= act.items.length) return;
      total++;
      var it = act.items[i];
      var ok = +k === it.a;
      if (ok) right++;
      fb(b.fb, (ok ? 'صحيح. ' : 'ليس صحيحاً. ') + it.why, ok ? 'ok' : 'no');
      sayList([
        { key: ok ? 'ui-act-right' : 'ui-act-wrong', text: ok ? 'صحيح.' : 'ليس صحيحاً.' },
        { key: K + '-why-' + i, text: it.why }
      ]);
      i++;
      finishScore({ right: right, total: total, score: b.score }, opts, act);
      setTimeout(show, 900);
    }
    function answerText(txt) {
      var t = clean(txt);
      var labs = act.labels.map(function (l, k) { return { k: k, t: clean(l) }; }).sort(function (a, c) { return c.t.length - a.t.length; });
      for (var j = 0; j < labs.length; j++) {
        if (t === labs[j].t || (' ' + t + ' ').indexOf(' ' + labs[j].t + ' ') >= 0) return answer(labs[j].k);
        if (V && V.sim(labs[j].t, t) >= 0.78) return answer(labs[j].k);
      }
      fb(b.fb, 'لم أفهم إجابتك. اختر أحد الزرين، أو قل: ' + act.labels.join(' أو ') + '.', 'no');
    }
    b.box.addEventListener('focusin', function () { if (i < act.items.length) current = { box: b.box, answer: answerText }; });
    show();
    return b.box;
  }

  function renderAnswer(act, opts, idx) {
    var b = base(act, opts, idx), K = b.K;
    var id = 'in-' + opts.lesson + '-' + idx;
    var clueI = 0;
    var heard = el('p', 'act-heard');
    var label = el('label', null, 'إجابتك');
    label.setAttribute('for', id);
    var input = el('input');
    input.type = 'text'; input.id = id; input.autocomplete = 'off'; input.className = 'act-input';
    input.setAttribute('aria-describedby', '');
    var row = el('div', 'row');
    var check = el('button', 'btn primary', 'تحقق');
    check.type = 'button';
    var reveal = el('button', 'btn', 'اسمع الإجابة النموذجية');
    reveal.type = 'button';
    row.appendChild(check); row.appendChild(reveal);

    b.box.appendChild(heard);
    b.box.appendChild(label);
    b.box.appendChild(input);
    b.box.appendChild(row);

    if (act.clues) {
      var clueRow = el('div', 'row');
      var more = el('button', 'btn', 'دليل آخر');
      more.type = 'button';
      more.addEventListener('click', function () {
        if (clueI < act.clues.length) { sayClip(K + '-clue-' + clueI, act.clues[clueI]); b.fb.textContent = act.clues[clueI]; clueI++; }
      });
      var allClues = el('button', 'btn', 'اسمع كل الأدلة');
      allClues.type = 'button';
      allClues.addEventListener('click', function () {
        sayList(act.clues.map(function (c, j) { return { key: K + '-clue-' + j, text: c }; }));
        clueI = act.clues.length;
      });
      clueRow.appendChild(more); clueRow.appendChild(allClues);
      b.box.appendChild(clueRow);
    }
    if (act.sound) {
      var sndRow = el('div', 'row');
      var play = el('button', 'btn big', 'اسمع الصوت');
      play.type = 'button';
      play.addEventListener('click', function () { playSound(act.sound); });
      sndRow.appendChild(play);
      b.box.appendChild(sndRow);
    }
    var hearQ = el('button', 'btn', 'اسمع السؤال');
    hearQ.type = 'button';
    hearQ.addEventListener('click', function () {
      if (act.clues) sayClip(K + '-intro', act.hint);
      else sayClip(K + '-say', act.say);
    });
    b.row.appendChild(hearQ);

    b.box.appendChild(b.fb);
    b.box.appendChild(b.score);

    function ask() {
      if (act.clues) { sayClip(K + '-clue-0', act.clues[0]); b.fb.textContent = act.clues[0]; clueI = 1; }
      else sayClip(K + '-say', act.say);
    }
    function doCheck() {
      var val = input.value.trim();
      if (!val) { fb(b.fb, 'اكتب إجابتك أو قل «أجب بالصوت» ثم انطق بها.', 'no'); sayClip('ui-act-badinput', 'لم أفهم إجابتك.'); return; }
      var ok = matches(val, act.keys, act.answers);
      if (ok) {
        fb(b.fb, 'إجابة صحيحة. ' + act.model, 'ok');
        sayList([{ key: 'ui-act-right', text: 'إجابة صحيحة.' }, { key: K + '-model', text: act.model }]);
        b.score.textContent = 'النتيجة: 1 من 1';
        if (opts.onScore) opts.onScore(1, 1, act);
      } else if (act.type === 'ماذا يحدث لو؟') {
        fb(b.fb, 'إجابة قريبة. الإجابة النموذجية: ' + act.model, '');
        sayClip(K + '-model', act.model);
        b.score.textContent = 'النتيجة: 1 من 1';
        if (opts.onScore) opts.onScore(1, 1, act);
      } else {
        fb(b.fb, 'حاول مرة أخرى. ' + (act.clues ? 'اسمع دليلاً آخر.' : ''), 'no');
        sayClip('ui-wrong', 'حاول مرة أخرى.');
        b.score.textContent = 'النتيجة: 0 من 1';
        if (opts.onScore) opts.onScore(0, 1, act);
      }
    }
    check.addEventListener('click', doCheck);
    input.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); doCheck(); } });
    reveal.addEventListener('click', function () { sayClip(K + '-model', act.model); b.fb.textContent = act.model; });

    function focusMe() { try { input.focus(); } catch (e) {} }
    current = { box: b.box, answer: function (txt) { input.value = txt; doCheck(); }, focus: focusMe };
    b.box.addEventListener('focusin', function () { current = { box: b.box, answer: function (txt) { input.value = txt; doCheck(); }, focus: focusMe }; });
    return b.box;
  }

  function renderOrder(act, opts, idx) {
    var b = base(act, opts, idx), K = b.K;
    var built = [];
    var list = el('ol', 'act-built');
    var pool = el('div', 'row');
    var order = act.steps.map(function (s, i) { return i; });
    // خلط ثابت مختلف لكل درس
    var seed = opts.lesson * 7 + idx * 3;
    order.sort(function (a, c) { return ((a * 31 + seed) % 5) - ((c * 31 + seed) % 5); });

    function draw() {
      list.textContent = '';
      built.forEach(function (i, k) { list.appendChild(el('li', null, (k + 1) + '. ' + act.steps[i])); });
      pool.textContent = '';
      order.forEach(function (i) {
        if (built.indexOf(i) >= 0) return;
        var btn = el('button', 'btn', act.steps[i]);
        btn.type = 'button';
        btn.addEventListener('click', function () { pick(i); });
        pool.appendChild(btn);
      });
      b.score.textContent = 'الخطوات: ' + built.length + ' من ' + act.steps.length;
    }
    function pick(i) {
      var expected = built.length;
      if (i === expected) {
        built.push(i);
        fb(b.fb, 'صح. ' + act.steps[i] + ' هي الخطوة ' + (built.length) + '.', 'ok');
        sayClip(K + '-step-' + i, act.steps[i]);
        draw();
        if (built.length === act.steps.length) {
          fb(b.fb, 'أحسنت، رتبت كل الخطوات.', 'ok');
          sayClip('ui-act-order-done', 'أحسنت. رتبت كل الخطوات بالترتيب الصحيح.');
          if (opts.onScore) opts.onScore(1, 1, act);
          current = null;
        }
      } else {
        fb(b.fb, 'ليست الخطوة التالية. فكر في البداية أولاً.', 'no');
        sayClip('ui-act-nextstep', 'ليست الخطوة التالية. فكر في البداية أولاً.');
      }
    }
    var reset = el('button', 'btn', 'من جديد');
    reset.type = 'button';
    reset.addEventListener('click', function () { built = []; fb(b.fb, ''); draw(); });
    b.box.appendChild(list);
    b.box.appendChild(pool);
    b.row.appendChild(reset);
    b.box.appendChild(b.fb);
    b.box.appendChild(b.score);
    b.box.addEventListener('focusin', function () { current = { box: b.box, answer: function (txt) { var t = clean(txt); order.forEach(function (i) { if (built.indexOf(i) < 0 && (clean(act.steps[i]) === t || (V && V.sim(clean(act.steps[i]), t) > 0.75))) pick(i); }); } }; });
    draw();
    return b.box;
  }

  function labelButtons(box, act) {
    var bs = box.querySelectorAll('button');
    for (var i = 0; i < bs.length; i++) {
      var btn = bs[i];
      var t = (btn.getAttribute('aria-label') || btn.textContent || '').replace(/\s+/g, ' ').trim();
      if (!t) continue;
      btn.setAttribute('aria-label', t + ' — ' + act.title);
    }
    return box;
  }

  function render(act, opts, idx) {
    var box;
    if (act.kind === 'pair') box = renderPair(act, opts, idx);
    else if (act.kind === 'order') box = renderOrder(act, opts, idx);
    else box = renderAnswer(act, opts, idx);
    return labelButtons(box, act);
  }

  var API = {
    data: DATA,
    list: function (lesson) { return DATA[lesson] || []; },
    init: function (container, lesson, opts) {
      opts = opts || {}; opts.lesson = lesson;
      container.textContent = '';
      (DATA[lesson] || []).forEach(function (act, i) { container.appendChild(render(act, opts, i)); });
    },
    /* يستقبل نصاً منطوقاً: يرجع true لو استهلكه نشاط */
    answerVoice: function (text) {
      if (!current || !current.answer) return false;
      var box = current.box;
      if (!box || !document.body.contains(box)) return false;
      current.answer(text);
      return true;
    },
    focusActive: function () { if (current && current.focus) current.focus(); },
    hasActive: function () { return !!(current && current.box && document.body.contains(current.box)); },
    playSound: playSound
  };

  root.Acts = API;
})(window);
