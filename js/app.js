'use strict';
/* ايه الإفيه - تطبيق صفحة واحدة */
const $ = (s, el) => (el || document).querySelector(s);
const app = document.getElementById('app');
const ALL = (window.ITEMS || []).filter(x => !x.placeholder);
const MEDIA = (window.ITEMS || []).filter(x => x.placeholder);
const CATS = ['الكل', 'مثل', 'فيلم', 'مين قال', 'فزورة', 'ميديا'];
const AR = ['٠','١','٢','٣','٤','٥','٦','٧','٨','٩'];
const num = n => String(n).replace(/\d/g, d => AR[+d]);

const S = { cat: 'الكل', mode: null, deck: [], i: 0, score: 0, correct: 0, asked: 0,
  players: [], turn: 0, round: 1, perRound: 1 };

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function shuffle(a) {
  const x = a.slice();
  for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; }
  return x;
}
function pool(cat) {
  if (cat === 'ميديا') return MEDIA.slice();
  if (cat === 'الكل') return ALL.slice();
  return ALL.filter(x => x.cat === cat);
}
function deckFor(cat, n) {
  const p = shuffle(pool(cat));
  return p.slice(0, Math.min(n, p.length));
}
function toast(msg) {
  let t = $('.toast');
  if (!t) { t = document.createElement('div'); t.className = 'toast'; document.body.appendChild(t); }
  t.textContent = msg; t.classList.add('show');
  clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 1700);
}
function topbar(right, left) {
  return '<div class="topbar"><div>' + (right || '') + '</div><div>' + (left || '') + '</div></div>';
}
function backBtn() { return '<button class="back" data-act="home">‹ الرئيسية</button>'; }

function renderHome() {
  S.mode = null;
  if (S.timer) { clearInterval(S.timer); S.timer = null; }
  if (S.wl) { try { S.wl.release(); } catch (e) {} S.wl = null; }
  const counts = { 'مثل': ALL.filter(x => x.cat === 'مثل').length, 'فيلم': ALL.filter(x => x.cat === 'فيلم').length,
    'مين قال': ALL.filter(x => x.cat === 'مين قال').length, 'فزورة': ALL.filter(x => x.cat === 'فزورة').length };
  app.innerHTML =
    topbar('<div class="brand">ايه <span>الإفيه</span></div>', '<span class="pill">' + num(ALL.length) + ' سؤال</span>') +
    '<h1>امسح بإيدك،<br>والإجابة تبان.</h1>' +
    '<p class="lede">أمثال مصرية وإفيهات أفلام وفزازير. موبايل واحد، والأجوبة تحت الفويل.</p>' +
    '<div class="chips">' + CATS.map(c =>
      '<button class="chip" data-act="cat" data-cat="' + esc(c) + '" aria-pressed="' + (S.cat === c) + '">' + esc(c) +
      (c !== 'الكل' && c !== 'ميديا' ? ' <span style="opacity:.55">' + num(counts[c]) + '</span>' : '') + '</button>').join('') +
    '</div>' +
    '<div class="section-label">اختار طريقة اللعب</div>' +
    '<div class="modes">' +
      '<button class="mode" data-act="mode" data-mode="single"><h2><span class="num">١</span> سينجل</h2><p>انت لوحدك. سؤال ورا سؤال، امسح واكشف، واحسب لنفسك.</p></button>' +
      '<button class="mode" data-act="mode" data-mode="judge"><h2><span class="num">٢</span> حكم ماسك الموبايل</h2><p>واحد بيقرا الأسئلة على القاعدة، وشايف الإجابة معاه. هو اللي بيحسب مين عرف.</p></button>' +
      '<button class="mode" data-act="mode" data-mode="pass"><h2><span class="num">٣</span> الموبايل قدام الكل</h2><p>الموبايل بيلف على اللاعبين. كل واحد يشوف سؤاله لوحده وبعدها يسلّمه.</p></button>' +
      '<button class="mode" data-act="mode" data-mode="nowords"><h2><span class="num">٤</span> بدون كلام</h2><p>فريقين. واحد بيشرح الإفيه بإيديه من غير كلام، وفريقه يخمّن قبل ما الوقت يخلص.</p></button>' +
    '</div>' +
    '<p class="foot">النسخة الأولى نص بس. الصور والأصوات وفيديوهات التيك توك هتتضاف في النسخة الجاية.</p>';
}

function qCard(it, opts) {
  opts = opts || {};
  const media = it.media && it.placeholder
    ? '<div class="media-slot">مكان ' + (it.media.type === 'video' ? 'فيديو' : it.media.type === 'audio' ? 'صوت' : 'صورة') +
      ' لسه فاضي<br><code>' + esc(it.media.src) + '</code></div>' : '';
  return '<div class="qcard">' +
    '<span class="tag">' + esc(it.cat) + '</span>' +
    '<p class="prompt">' + esc(it.prompt) + '</p>' +
    (it.hint ? '<button class="hintbtn" data-act="hint">محتاج تلميح؟</button><p class="hint" hidden>' + esc(it.hint) + '</p>' : '') +
    (opts.open ? openAnswer(it) : scratchAnswer(it)) +
    media + '</div>';
}
function openAnswer(it) {
  return '<div class="judge answerbox" style="margin-top:14px"><span class="lbl">الإجابة (للحكم بس)</span>' +
    '<span class="val">' + esc(it.answer) + '</span>' +
    (it.src ? '<span class="film">' + esc(it.src) + '</span>' : '') + '</div>';
}
function scratchAnswer(it) {
  return '<div class="scratch" data-scratch>' +
    '<div class="answer"><span class="lbl">الإجابة</span><span class="val">' + esc(it.answer) + '</span>' +
    (it.src ? '<span class="film">' + esc(it.src) + '</span>' : '') + '</div>' +
    '<canvas></canvas></div>' +
    '<div class="btnrow" style="margin-top:10px">' +
    '<button class="btn small ghost" data-act="reset">امسح تاني</button>' +
    '<button class="btn small ghost" data-act="reveal">اكشف</button></div>';
}

function mountScratch(scope, onReveal) {
  const wrap = $('.scratch', scope); if (!wrap) return;
  const canvas = $('canvas', wrap), note = $('.scratch-note', wrap);
  const ctx = canvas.getContext('2d');
  let drawing = false, last = null, done = false, lastCheck = 0;

  function paint() {
    const r = wrap.getBoundingClientRect();
    const w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#e8c37e'); g.addColorStop(.42, '#b8873c'); g.addColorStop(.7, '#ddb369'); g.addColorStop(1, '#8d6227');
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 240; i++) {
      ctx.fillStyle = 'rgba(255,255,255,' + (Math.random() * .16).toFixed(3) + ')';
      ctx.beginPath(); ctx.arc(Math.random() * w, Math.random() * h, Math.random() * 1.7 + .3, 0, 7); ctx.fill();
    }
    const sh = ctx.createLinearGradient(0, 0, w, 0);
    sh.addColorStop(0, 'rgba(255,255,255,0)'); sh.addColorStop(.5, 'rgba(255,255,255,.20)'); sh.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sh; ctx.fillRect(0, h * .18, w, h * .2);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(40,27,9,.6)';
    ctx.font = '700 15px "Noto Kufi Arabic","Cairo",system-ui,sans-serif';
    ctx.fillText('امسح بإيدك', w / 2, h / 2 - 9);
    ctx.font = '400 12px "Noto Kufi Arabic",system-ui,sans-serif';
    ctx.fillText('الإجابة تحت الفويل', w / 2, h / 2 + 14);
  }
  function pt(e) {
    const r = canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }
  function erase(p) {
    ctx.globalCompositeOperation = 'destination-out';
    ctx.lineWidth = 46; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.arc(p.x, p.y, 23, 0, 7); ctx.fill();
    if (last) { ctx.beginPath(); ctx.moveTo(last.x, last.y); ctx.lineTo(p.x, p.y); ctx.stroke(); }
    last = p;
  }
  function coverage() {
    const step = 14;
    let data;
    try { data = ctx.getImageData(0, 0, canvas.width, canvas.height).data; } catch (e) { return 0; }
    let clear = 0, total = 0;
    for (let y = 0; y < canvas.height; y += step) for (let x = 0; x < canvas.width; x += step) {
      total++; if (data[(y * canvas.width + x) * 4 + 3] < 24) clear++;
    }
    return total ? clear / total : 0;
  }
  function reveal() {
    if (done) return; done = true;
    canvas.classList.add('gone');
    if (navigator.vibrate) { try { navigator.vibrate(14); } catch (e) {} }
    if (note) note.style.opacity = '0';
    wrap.classList.add('revealed');
    if (onReveal) onReveal();
  }
  function check() {
    const t = performance.now();
    if (t - lastCheck < 170) return;
    lastCheck = t;
    if (coverage() > .55) reveal();
  }
  canvas.addEventListener('pointerdown', e => {
    if (done) return;
    e.preventDefault(); drawing = true; last = null;
    try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
    erase(pt(e)); check();
  });
  canvas.addEventListener('pointermove', e => {
    if (!drawing || done) return;
    e.preventDefault(); erase(pt(e)); check();
  });
  const stop = () => { drawing = false; last = null; };
  canvas.addEventListener('pointerup', stop);
  canvas.addEventListener('pointercancel', stop);
  canvas.addEventListener('pointerleave', stop);
  wrap._reset = function () { done = false; last = null; paint(); canvas.classList.remove('gone'); if (note) note.style.opacity = ''; };
  wrap._reveal = reveal;
  paint();
  window.addEventListener('resize', () => { if (!done) paint(); });
}
function wireQuestion(scope) {
  mountScratch(scope, null);
  const box = $('.scratch', scope);
  const resetBtn = $('[data-act="reset"]', scope);
  const revealBtn = $('[data-act="reveal"]', scope);
  if (resetBtn && box) resetBtn.onclick = () => box._reset();
  if (revealBtn && box) revealBtn.onclick = () => box._reveal();
}

/* ---------- سينجل ---------- */
function startSingle() {
  S.mode = 'single'; S.deck = deckFor(S.cat, 10); S.i = 0; S.score = 0;
  if (!S.deck.length) { toast('مفيش أسئلة في القسم ده'); return; }
  renderSingle();
}
function renderSingle() {
  if (S.i >= S.deck.length) return renderSingleEnd();
  const it = S.deck[S.i];
  app.innerHTML = topbar(backBtn(), '<span class="pill">سؤال ' + num(S.i + 1) + ' من ' + num(S.deck.length) + '</span>') +
    '<div class="game">' + qCard(it) +
    '<div class="btnrow"><button class="btn no" data-act="s-no">معرفتش</button><button class="btn ok" data-act="s-ok">عرفت</button></div>' +
    '<div class="meta"><span>عرفت <b>' + num(S.score) + '</b></span><span>' + esc(S.cat) + '</span></div></div>';
  wireQuestion(app);
}
function renderSingleEnd() {
  const pct = S.deck.length ? Math.round(S.score / S.deck.length * 100) : 0;
  const line = pct >= 80 ? 'جامد، انت بتفهم في الإفيهات.' : pct >= 50 ? 'نص ونص. محتاج جولة تانية.' : 'الموضوع محتاج تدريب يا صاحبي.';
  app.innerHTML = topbar(backBtn(), '') +
    '<h1>خلصت الجولة</h1><p class="lede">' + esc(line) + '</p>' +
    '<div class="board"><div class="row win"><span>عرفت</span><b>' + num(S.score) + ' من ' + num(S.deck.length) + '</b></div>' +
    '<div class="row"><span>النسبة</span><b>' + num(pct) + '٪</b></div></div>' +
    '<div class="btnrow" style="margin-top:16px"><button class="btn ghost" data-act="home">الرئيسية</button>' +
    '<button class="btn primary" data-act="s-again">جولة تانية</button></div>';
}

/* ---------- حكم ---------- */
function startJudge() {
  S.mode = 'judge'; S.deck = deckFor(S.cat, 999); S.i = 0; S.correct = 0; S.asked = 0;
  if (!S.deck.length) { toast('مفيش أسئلة في القسم ده'); return; }
  renderJudge();
}
function renderJudge() {
  if (S.i >= S.deck.length) S.deck = S.deck.concat(deckFor(S.cat, 30));
  const it = S.deck[S.i];
  app.innerHTML = topbar(backBtn(), '<span class="pill">صح ' + num(S.correct) + ' من ' + num(S.asked) + '</span>') +
    '<div class="game">' +
    '<div class="meta"><span>اقرا السؤال بصوت عالي</span><span>سؤال ' + num(S.i + 1) + '</span></div>' +
    qCard(it, { open: true }) +
    '<div class="btnrow"><button class="btn no" data-act="j-no">محدش عرف</button><button class="btn ok" data-act="j-ok">حد عرف</button></div>' +
    '<div class="meta"><span>الإجابة اللي فوق للحكم بس، متقولهاش قبل ما تسمع التخمين.</span></div></div>';
  wireQuestion(app);
}

/* ---------- الموبايل قدام الكل ---------- */
function startPass() {
  S.mode = 'pass'; S.n = S.n || 4; S.deck = deckFor(S.cat, 999);
  if (!S.deck.length) { toast('مفيش أسئلة في القسم ده'); return; }
  renderPassSetup();
}
function renderPassSetup() {
  app.innerHTML = topbar(backBtn(), '<span class="pill">' + esc(S.cat) + '</span>') +
    '<h1>كام لاعب؟</h1>' +
    '<p class="lede">كل واحد هياخد الموبايل لوحده، يمسح ويكشف إجابته ويحسب لنفسه، وبعدها يسلّمه للي بعده.</p>' +
    '<div class="setup"><span>عدد اللاعبين</span><div class="stepper">' +
    '<button data-act="p-minus" aria-label="أقل">−</button><span class="n" id="pn">' + num(S.n) + '</span>' +
    '<button data-act="p-plus" aria-label="أكتر">+</button></div></div>' +
    '<div class="btnrow" style="margin-top:16px"><button class="btn primary" data-act="p-go">يلا بينا</button></div>';
}
function passStart() {
  S.players = Array.from({ length: S.n }, () => ({ score: 0 }));
  S.turn = 0; S.round = 1; S.i = 0;
  renderHandoff();
}
function renderHandoff() {
  app.innerHTML = topbar(backBtn(), '<span class="pill">جولة ' + num(S.round) + '</span>') +
    '<div class="pass-screen"><div class="who">سلّم الموبايل لـ</div><div class="name">لاعب ' + num(S.turn + 1) + '</div>' +
    '<p class="note">محدش يبص على الشاشة غير اللي ماسك الموبايل.</p>' +
    '<button class="btn primary" data-act="p-start" style="width:100%;max-width:300px">أنا لاعب ' + num(S.turn + 1) + '، يلا</button></div>';
}
function renderPassTurn() {
  if (S.i >= S.deck.length) S.deck = S.deck.concat(deckFor(S.cat, 30));
  const it = S.deck[S.i];
  app.innerHTML = topbar('<span class="pill">لاعب ' + num(S.turn + 1) + '</span>', '<span class="pill">جولة ' + num(S.round) + '</span>') +
    '<div class="game">' + qCard(it) +
    '<div class="btnrow"><button class="btn no" data-act="p-no">معرفتش</button><button class="btn ok" data-act="p-ok">عرفت</button></div>' +
    '<div class="meta"><span>لوحدك دلوقتي. امسح واكشف، وبعدين احسب لنفسك.</span></div></div>';
  wireQuestion(app);
}
function nextTurn() {
  S.i++; S.turn++;
  if (S.turn >= S.players.length) { S.turn = 0; return renderBoard(false); }
  renderHandoff();
}
function renderBoard(final) {
  const rows = S.players.map((p, i) => ({ i, score: p.score })).sort((a, b) => b.score - a.score);
  const top = rows.length ? rows[0].score : 0;
  app.innerHTML = topbar(backBtn(), '<span class="pill">جولة ' + num(S.round) + '</span>') +
    '<h1>' + (final ? 'النتيجة النهائية' : 'نتيجة الجولة') + '</h1>' +
    '<p class="lede">' + (final ? 'شكراً على اللعب.' : 'اللي بعده جولة تانية، أو اقفل هنا.') + '</p>' +
    '<div class="board">' + rows.map((r, k) =>
      '<div class="row' + (r.score === top && top > 0 ? ' win' : '') + '"><span>' + num(k + 1) + '. لاعب ' + num(r.i + 1) + '</span><b>' + num(r.score) + '</b></div>').join('') + '</div>' +
    '<div class="btnrow" style="margin-top:16px">' +
    (final ? '<button class="btn ghost" data-act="home">الرئيسية</button>' : '<button class="btn ghost" data-act="p-final">خلصنا</button>') +
    (final ? '<button class="btn primary" data-act="p-restart">لعبة جديدة</button>' : '<button class="btn primary" data-act="p-next">جولة كمان</button>') +
    '</div>';
}

/* ---------- بدون كلام ---------- */
const TEAM_NAMES = ['فريق أ', 'فريق ب'];
function fmtSec(s) { return num(Math.max(0, s)) + ' ث'; }
function keepAwake() {
  try { if ('wakeLock' in navigator && !S.wl) navigator.wakeLock.request('screen').then(w => { S.wl = w; }).catch(() => {}); } catch (e) {}
}
function nwPool() {
  var src = (S.cat === 'الكل' || S.cat === 'فزورة' || S.cat === 'ميديا') ? ALL.slice() : ALL.filter(x => x.cat === S.cat);
  var ok = src.filter(x => x.cat !== 'فزورة');
  S.nwFallback = ok.length !== src.length && S.cat === 'فزورة';
  if (!ok.length) { S.nwFallback = true; ok = ALL.filter(x => x.cat !== 'فزورة'); }
  return ok;
}
function startNoWords() {
  S.mode = 'nowords'; S.teams = [0, 0]; S.team = 0; S.nwIdx = 0;
  S.seconds = S.seconds || 60;
  S.deck = shuffle(nwPool());
  if (!S.deck.length) { toast('مفيش أسئلة في القسم ده'); return; }
  renderNoWordsSetup();
}
function renderNoWordsSetup() {
  app.innerHTML = topbar(backBtn(), '<span class="pill">' + esc(S.cat) + '</span>') +
    '<h1>بدون كلام</h1>' +
    '<p class="lede">فريقين. واحد بيشرح الإفيه بإيديه، من غير كلام ولا كتابة ولا حروف. فريقه يخمّن قبل ما الوقت يخلص، وبعد كل دور الدور يروح للفريق التاني.</p>' +
    '<div class="setup"><span>مدة الدور</span><div class="stepper">' +
    '<button data-act="nw-minus" aria-label="أقل">−</button><span class="n">' + fmtSec(S.seconds) + '</span>' +
    '<button data-act="nw-plus" aria-label="أكتر">+</button></div></div>' +
    (S.nwFallback ? '<p class="foot" style="padding-top:12px">الفزازير مش بتنفع بالإيماء، فالوضع ده بياخد من الأمثال والأفيهات بس.</p>' : '') +
    '<p class="foot" style="padding-top:12px">الشرّاح بيشوف الإفيه لوحده، والشاشة بتتغطى قبل ما الدور يبدأ.</p>' +
    '<div class="btnrow" style="margin-top:16px"><button class="btn primary" data-act="nw-go">يلا بينا</button></div>';
}
function nwTurnStart() {
  app.innerHTML = topbar(backBtn(), '<span class="pill">' + num(S.teams[0]) + ' - ' + num(S.teams[1]) + '</span>') +
    '<div class="pass-screen"><div class="who">الدور على</div><div class="name">' + TEAM_NAMES[S.team] + '</div>' +
    '<p class="note">الشرّاح ياخد الموبايل لوحده ويشوف الإفيه. ممنوع الكلام والكتابة والإشارة للحروف.</p>' +
    '<button class="btn primary" data-act="nw-card" style="width:100%;max-width:320px">وريني الإفيه (للشرّاح بس)</button></div>';
}
function nwExplainerCard() {
  const it = S.deck[S.nwIdx % S.deck.length];
  app.innerHTML = topbar('<span class="pill">للشرّاح بس</span>', '<span class="pill">' + TEAM_NAMES[S.team] + '</span>') +
    '<div class="game"><div class="qcard"><span class="tag">' + esc(it.cat) + '</span>' +
    '<p class="prompt">' + esc(it.prompt) + '</p>' +
    '<div class="judge answerbox" style="margin-top:12px"><span class="lbl">الإجابة</span>' +
    '<span class="val">' + esc(it.answer) + '</span>' + (it.src ? '<span class="film">' + esc(it.src) + '</span>' : '') + '</div></div>' +
    '<p class="meta">متوريهاش لحد. اقراها كويس وبعدين أخفي الشاشة.</p>' +
    '<button class="btn primary" data-act="nw-cover">تمام، أخفي الشاشة</button></div>';
}
function nwCover() {
  app.innerHTML = '<div class="cover"><div class="cover-inner">' +
    '<div class="who">الموبايل في إيد الشرّاح بس</div>' +
    '<div class="big">' + TEAM_NAMES[S.team] + '</div>' +
    '<p class="note">الشاشة مقفولة عن الفريق. لما يكون جاهز، دوس ابدأ والوقت هيجري.</p>' +
    '<button class="btn primary" data-act="nw-start" style="width:100%;max-width:320px">ابدأ ' + fmtSec(S.seconds) + '</button>' +
    '</div></div>';
}
function nwRound() {
  S.nwScore = 0; S.remaining = S.seconds; S.nwRunning = true;
  keepAwake();
  paintRound();
  if (S.timer) clearInterval(S.timer);
  S.timer = setInterval(function () {
    S.remaining--;
    if (S.remaining <= 0) { S.remaining = 0; paintTimer(); return nwEndTurn(); }
    paintTimer();
  }, 1000);
}
function paintRound() {
  const it = S.deck[S.nwIdx % S.deck.length];
  app.innerHTML = '<div class="game">' +
    '<div class="roundtop"><div class="timer" id="timer">' + fmtSec(S.remaining) + '</div>' +
    '<div class="pill" id="nwscore">' + TEAM_NAMES[S.team] + ' · ' + num(S.nwScore) + '</div></div>' +
    '<div class="bar"><i id="bar" style="width:100%"></i></div>' +
    '<div class="qcard"><span class="tag" id="nwtag">' + esc(it.cat) + '</span>' +
    '<p class="prompt" id="nwprompt">' + esc(it.prompt) + '</p></div>' +
    '<div class="btnrow"><button class="btn no" data-act="nw-skip">عدّيها</button>' +
    '<button class="btn ok" data-act="nw-hit">عرفوها</button></div>' +
    '<button class="btn ghost" data-act="nw-end">اقفل الدور</button></div>';
}
function paintTimer() {
  const t = document.getElementById('timer');
  if (t) { t.textContent = fmtSec(S.remaining); t.className = 'timer' + (S.remaining <= 10 ? ' low' : ''); }
  const b = document.getElementById('bar');
  if (b) b.style.width = Math.max(0, Math.min(100, S.remaining / S.seconds * 100)) + '%';
}
function nwNext(hit) {
  if (hit) { S.nwScore++; S.teams[S.team]++; }
  S.nwIdx++;
  const it = S.deck[S.nwIdx % S.deck.length];
  const p = document.getElementById('nwprompt'), tg = document.getElementById('nwtag'), sc = document.getElementById('nwscore');
  if (p) p.textContent = it.prompt;
  if (tg) tg.textContent = it.cat;
  if (sc) sc.textContent = TEAM_NAMES[S.team] + ' · ' + num(S.nwScore);
  if (navigator.vibrate) { try { navigator.vibrate(hit ? 18 : 8); } catch (e) {} }
}
function nwEndTurn() {
  if (S.timer) { clearInterval(S.timer); S.timer = null; }
  if (S.wl) { try { S.wl.release(); } catch (e) {} S.wl = null; }
  const played = S.team, other = played === 0 ? 1 : 0;
  app.innerHTML = topbar(backBtn(), '') +
    '<h1>خلص الدور</h1>' +
    '<p class="lede">' + TEAM_NAMES[played] + ' جاب ' + num(S.nwScore) + ' في الدور ده.</p>' +
    '<div class="board">' +
    '<div class="row' + (S.teams[0] >= S.teams[1] && S.teams[0] > 0 ? ' win' : '') + '"><span>' + TEAM_NAMES[0] + '</span><b>' + num(S.teams[0]) + '</b></div>' +
    '<div class="row' + (S.teams[1] > S.teams[0] ? ' win' : '') + '"><span>' + TEAM_NAMES[1] + '</span><b>' + num(S.teams[1]) + '</b></div></div>' +
    '<div class="btnrow" style="margin-top:16px"><button class="btn ghost" data-act="home">الرئيسية</button>' +
    '<button class="btn primary" data-act="nw-next">دور ' + TEAM_NAMES[other] + '</button></div>';
}

/* ---------- التوجيه ---------- */
document.addEventListener('click', function (e) {
  const el = e.target.closest('[data-act]'); if (!el) return;
  const act = el.dataset.act;
  if (act === 'home') return renderHome();
  if (act === 'cat') { S.cat = el.dataset.cat; return renderHome(); }
  if (act === 'mode') {
    const m = el.dataset.mode;
    if (m === 'single') return startSingle();
    if (m === 'judge') return startJudge();
    if (m === 'nowords') return startNoWords();
    return startPass();
  }
  if (act === 'hint') { const h = el.parentNode.querySelector('.hint'); if (h) h.hidden = !h.hidden; return; }
  if (act === 's-ok') { S.score++; S.i++; return renderSingle(); }
  if (act === 's-no') { S.i++; return renderSingle(); }
  if (act === 's-again') { S.deck = deckFor(S.cat, 10); S.i = 0; S.score = 0; return renderSingle(); }
  if (act === 'j-ok') { S.correct++; S.asked++; S.i++; return renderJudge(); }
  if (act === 'j-no') { S.asked++; S.i++; return renderJudge(); }
  if (act === 'p-minus') { S.n = Math.max(2, S.n - 1); const p = $('#pn'); if (p) p.textContent = num(S.n); return; }
  if (act === 'p-plus') { S.n = Math.min(10, S.n + 1); const p = $('#pn'); if (p) p.textContent = num(S.n); return; }
  if (act === 'p-go') return passStart();
  if (act === 'p-start') return renderPassTurn();
  if (act === 'p-ok') { S.players[S.turn].score++; return nextTurn(); }
  if (act === 'p-no') return nextTurn();
  if (act === 'p-next') { S.round++; return renderHandoff(); }
  if (act === 'p-final') return renderBoard(true);
  if (act === 'p-restart') { S.players = Array.from({ length: S.n }, () => ({ score: 0 })); S.round = 1; S.turn = 0; return renderHandoff(); }
  if (act === 'nw-minus') { S.seconds = Math.max(30, (S.seconds || 60) - 15); return renderNoWordsSetup(); }
  if (act === 'nw-plus') { S.seconds = Math.min(180, (S.seconds || 60) + 15); return renderNoWordsSetup(); }
  if (act === 'nw-go') return nwTurnStart();
  if (act === 'nw-card') return nwExplainerCard();
  if (act === 'nw-cover') return nwCover();
  if (act === 'nw-start') return nwRound();
  if (act === 'nw-hit') return nwNext(true);
  if (act === 'nw-skip') return nwNext(false);
  if (act === 'nw-end') return nwEndTurn();
  if (act === 'nw-next') { S.team = S.team === 0 ? 1 : 0; return nwTurnStart(); }
});

renderHome();
if ('serviceWorker' in navigator) {
  window.addEventListener('load', function () {
    navigator.serviceWorker.register('sw.js').catch(function () {});
  });
}
