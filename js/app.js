'use strict';
/* ايه الإفيه - تطبيق صفحة واحدة */
const $ = (s, el) => (el || document).querySelector(s);
const app = document.getElementById('app');
const ALL = (window.ITEMS || []).slice();
const CATS = ['الكل', 'ميم', 'مثل', 'جملة'];
const AR = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
const num = n => (+n === 0 ? '0' : String(n).replace(/\d/g, d => AR[+d]));

/* ---------- مطابقة الإجابة المصرية ---------- */
const TASH = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g;
function normAr(v) {
  return String(v == null ? '' : v)
    .replace(TASH, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/[^\u0621-\u064Aa-zA-Z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}
const stripAl = t => t.replace(/(^|\s)ال/g, '$1');
const looseAr = t => t.replace(/[اوي\s]/g, '');
function answerMatches(guess, target) {
  const g = normAr(guess), t = normAr(target);
  if (!g || !t) return false;
  if (g === t) return true;
  const g2 = stripAl(g), t2 = stripAl(t);
  if (g2 === t2) return true;
  const g3 = looseAr(g2), t3 = looseAr(t2);
  if (g3.length >= 2 && g3 === t3 && Math.abs(g.length - t.length) <= 2) return true;
  return false;
}
const S = {
  cat: 'الكل', mode: null, deck: [], i: 0, score: 0, correct: 0, asked: 0,
  players: [], scores: [], turn: 0, round: 1, n: 4, seconds: 60,
  team: 0, teams: [0, 0], nwHits: 0, nwSkips: 0, timer: null, left: 0, locked: false, wakeLock: null
};

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function shuffle(a) {
  const x = a.slice();
  for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = x[i]; x[i] = x[j]; x[j] = t; }
  return x;
}
function pool(cat) { return cat === 'الكل' ? ALL.slice() : ALL.filter(x => x.cat === cat); }
function deckFor(cat, n) { const p = shuffle(pool(cat)); return p.slice(0, Math.min(n, p.length)); }
function sfx(name) { try { if (window.SFX && window.SFX[name]) window.SFX[name](); } catch (e) {} }
function buzz(ms) { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) {} }

function toast(msg) {
  let t = $('.toast');
  if (!t) { t = document.createElement('div'); t.className = 'toast'; document.body.appendChild(t); }
  t.textContent = msg; t.classList.add('show');
  clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 1800);
}

const CONFETTI_COLORS = ['#D2232A', '#1E7F72', '#E0A03C', '#14201F', '#B4372C', '#EFE0BE'];
function confetti(n) {
  const wrap = document.createElement('div');
  wrap.className = 'confetti';
  const k = n || 46;
  for (let i = 0; i < k; i++) {
    const s = document.createElement('i');
    s.className = 'conf';
    s.style.left = (Math.random() * 100) + '%';
    s.style.background = CONFETTI_COLORS[i % CONFETTI_COLORS.length];
    s.style.setProperty('--x', (Math.random() * 120 - 60) + 'px');
    s.style.setProperty('--rot', (Math.random() * 720 - 360) + 'deg');
    s.style.setProperty('--d', (0.9 + Math.random() * 0.7) + 's');
    s.style.animationDelay = (Math.random() * 0.25) + 's';
    s.style.width = (6 + Math.random() * 7) + 'px';
    s.style.height = (9 + Math.random() * 9) + 'px';
    wrap.appendChild(s);
  }
  document.body.appendChild(wrap);
  setTimeout(() => wrap.remove(), 1900);
}

function soundBtn() {
  const m = window.SFX && window.SFX.isMuted();
  return '<button class="soundbtn" id="sndbtn" data-act="sound" aria-label="' + (m ? 'شغّل الصوت' : 'اقفل الصوت') + '">' + (m ? 'صامت' : 'صوت') + '</button>';
}
function brand() { return '<div class="brand">ايه <em>الإفيه</em></div>'; }
function backBtn() { return '<button class="back" data-act="home">‹ الرئيسية</button>'; }
function pill(txt, cls) { return '<span class="pill' + (cls ? ' ' + cls : '') + '">' + txt + '</span>'; }
function topbar(right, left) { return '<div class="topbar"><div>' + (right || brand()) + '</div><div>' + (left || '') + '</div></div>'; }
function screen(html) {
  app.innerHTML = soundBtn() + '<div class="screen">' + html + '</div>';
  window.scrollTo(0, 0);
}
function bump(el) { if (!el) return; el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }

/* ---------- قطع الوسائط ---------- */
function shot(src, cls) {
  if (!src) return '';
  return '<div class="shot' + (cls ? ' ' + cls : '') + '"><img src="' + esc(src) + '" alt=""></div>';
}
function ansbox(it, big) {
  return '<div class="ansbox' + (big ? ' big' : '') + '"><span class="lbl">الإجابة</span><span class="val">' + esc(it.answer) + '</span>' +
    (it.src ? '<span class="src">' + esc(it.src) + '</span>' : '') + '</div>';
}
function videoCard(it) {
  const v = it.video || {};
  const url = 'https://www.youtube.com/watch?v=' + v.id + (v.start ? '&t=' + v.start + 's' : '');
  return '<div class="vid" data-act="play" data-id="' + esc(v.id) + '" data-start="' + (v.start || 0) + '" data-end="' + (v.end || 0) + '">' +
    '<div class="playarea">' + shot(it.reveal, 'poster') +
    '<button class="playbtn" type="button">▶ شغّل الفيديو</button></div>' +
    '<a class="vidlink" href="' + esc(url) + '" target="_blank" rel="noopener">مش شغال؟ افتحه على يوتيوب</a></div>';
}
function mediaBlock(it) {
  if (it.video) return videoCard(it);
  if (it.reveal) return shot(it.reveal, 'big');
  return '';
}

/* ---------- الرئيسية ---------- */
const MODES = [
  { key: 'single', cls: 'm1', n: '١', ico: '', name: 'سينجل بائس', desc: 'لوحدك مع الموبايل. اكشف الإجابة وقول عرفت ولا لأ.' },
  { key: 'judge', cls: 'm2', n: '٢', ico: '', name: 'الحكم نو فير', desc: 'انت الحكم. بتقرا السؤال والإجابة، وبتقرر مين عرف.' },
  { key: 'pass', cls: 'm3', n: '٣', ico: '', name: 'عالمكشوف', desc: 'الموبايل بيلف. كل واحد يمسح بإيده ويكشف إجابته.' },
  { key: 'nowords', cls: 'm4', n: '٤', ico: '', name: 'صوتك ميطلعش', desc: 'فريقين. شرح بالإيماء بس، والوقت بيجري.' }
];

function renderHome() {
  S.mode = null;
  const counts = {};
  CATS.forEach(c => { counts[c] = pool(c).length; });
  const chips = CATS.map(c =>
    '<button class="chip' + (S.cat === c ? ' on' : '') + '" data-act="cat" data-cat="' + esc(c) + '">' +
    esc(c) + (c !== 'الكل' ? '<b>' + num(counts[c]) + '</b>' : '') + '</button>').join('');
  const cards = shuffle(MODES).map((m, mi) =>
    '<button class="mode ' + m.cls + '" data-act="mode" data-mode="' + m.key + '">' +
    '<span class="band"><span class="n">' + num(mi + 1) + '</span></span>' +
    '<span class="body"><span class="txt"><span class="name">' + m.name + '</span>' +
    '<span class="desc">' + m.desc + '</span></span></span></button>').join('');
  screen(
    topbar(brand(), pill(num(ALL.length) + ' سؤال')) +
    '<div class="hero"><h1>امسح. اكشف.<br>واضحك.</h1><div class="sub">' + num(ALL.length) + ' سؤال مصري في أربع ألعاب</div></div>' +
    '<div class="chips">' + chips + '</div>' +
    '<div class="modes">' + cards + '</div>' +
    '<p class="foot">أمثال وجمل وميمز. شغالة أوفلاين وبتتثبّت على الشاشة.</p>'
  );
}

/* ---------- كارت السؤال ---------- */
function qCard(it, opts) {
  opts = opts || {};
  const hint = it.hint ? '<p class="hint">' + esc(it.hint) + '</p>' : '';
  return '<div class="qcard' + (opts.open ? ' judge' : '') + '">' +
    '<div class="band"><span>' + esc(it.cat || 'سؤال') + '</span><span>' + esc(opts.label || 'ايه الإفيه') + '</span></div>' +
    '<div class="body">' + shot(it.img) +
    '<p class="prompt">' + esc(it.prompt) + '</p>' + hint +
    (opts.open ? ansbox(it, true) : '') + '</div></div>';
}

/* ---------- سينجل بائس ---------- */
function startSingle() {
  S.mode = 'single'; S.deck = deckFor(S.cat, 10); S.i = 0; S.score = 0;
  if (!S.deck.length) { toast('مفيش أسئلة في القسم ده'); return; }
  renderSingle();
}
function renderSingle() {
  if (S.i >= S.deck.length) return renderSingleEnd();
  const it = S.deck[S.i];
  screen(
    topbar(backBtn(), pill('سؤال ' + num(S.i + 1) + ' من ' + num(S.deck.length))) +
    qCard(it) +
    (mediaBlock(it) ? '<div class="answer hidden" id="ans">' + mediaBlock(it) + '</div>' : '') +
    '<div class="actions" id="actbox">' +
    '<div class="guessrow" id="guessrow"><input id="guess" type="text" inputmode="text" dir="rtl" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="done" placeholder="اكتب إجابتك هنا"><button class="btn primary" data-act="s-check">اكد</button></div>' +
    '<button class="btn ghost sm" data-act="s-reveal" id="reveal">مش عارف، وريني الإجابة</button>' +
    '<div class="verdict" id="verdict"></div>' +
    '<button class="btn primary" data-act="s-next" id="nextbtn" style="display:none">السؤال اللي بعده</button>' +
    '<div class="scorebar"><span class="lbl">عرفت لحد دلوقتي</span>' +
    '<span class="val"><b id="score">' + S.score + '</b><i>من ' + S.deck.length + '</i></span></div></div>'
  );
  const inp = $('#guess');
  if (inp) {
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); checkSingle(false); } });
    inp.addEventListener('focus', () => setTimeout(() => { try { inp.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (err) {} }, 350));
  }
}
function checkSingle(skip) {
  const it = S.deck[S.i]; if (!it) return;
  const inp = $('#guess');
  const guess = inp ? inp.value : '';
  if (!skip && !guess.trim()) { toast('اكتب إجابتك الأول'); if (inp) inp.focus(); return; }
  const ok = skip ? false : answerMatches(guess, it.answer);
  if (ok) { S.score++; sfx('correct'); buzz(16); } else { sfx('wrong'); }
  const a = $('#ans'); if (a) { a.classList.remove('hidden'); a.classList.add('revealed'); }
  const qc = $('.qcard'); if (qc) qc.classList.add('revealed');
  const v = $('#verdict');
  if (v) {
    v.className = 'verdict show ' + (ok ? 'good' : 'bad');
    v.innerHTML = (ok ? 'صح ✔' : (skip ? 'الإجابة الصح:' : 'غلط ✘ — الإجابة الصح:')) +
      '<span class="ansv">' + esc(it.answer) + '</span>';
  }
  const sc = $('#score'); if (sc) sc.textContent = S.score;
  const gr = $('#guessrow'); if (gr) gr.style.display = 'none';
  const rv = $('#reveal'); if (rv) rv.style.display = 'none';
  const nb = $('#nextbtn'); if (nb) nb.style.display = 'block';
}
function renderSingleEnd() {
  const pct = S.deck.length ? Math.round(S.score / S.deck.length * 100) : 0;
  const line = pct >= 80 ? 'جامد، انت بتفهم في الإفيهات.' : pct >= 50 ? 'نص ونص. محتاج جولة تانية.' : 'الموضوع محتاج تدريب يا صاحبي.';
  if (pct >= 80) { confetti(60); sfx('win'); } else { sfx('tap'); }
  screen(
    topbar(backBtn(), '') +
    '<h1>خلصت الجولة</h1><p class="lede">' + esc(line) + '</p>' +
    '<div class="board"><div class="row win"><span>عرفت</span><b>' + num(S.score) + ' من ' + num(S.deck.length) + '</b></div>' +
    '<div class="row"><span>النسبة</span><b>' + num(pct) + '٪</b></div></div>' +
    '<div class="btnrow" style="margin-top:6px"><button class="btn ghost" data-act="home">الرئيسية</button>' +
    '<button class="btn primary" data-act="s-again">جولة تانية</button></div>'
  );
}

/* ---------- الحكم نو فير ---------- */
function startJudge() {
  S.mode = 'judge'; S.deck = deckFor(S.cat, 999); S.i = 0; S.correct = 0; S.asked = 0;
  if (!S.deck.length) { toast('مفيش أسئلة في القسم ده'); return; }
  renderJudge();
}
function renderJudge() {
  if (S.i >= S.deck.length) S.deck = S.deck.concat(deckFor(S.cat, 40));
  const it = S.deck[S.i];
  screen(
    topbar(backBtn(), pill('صح ' + num(S.correct) + ' من ' + num(S.asked), 'teal')) +
    '<div class="meta"><span>اقرا السؤال بصوت عالي</span><b>سؤال ' + num(S.i + 1) + '</b></div>' +
    qCard(it, { open: true }) +
    mediaBlock(it) +
    '<div class="btnrow"><button class="btn no" data-act="j-no">محدش عرف</button>' +
    '<button class="btn ok" data-act="j-ok">حد عرف</button></div>' +
    '<div class="meta"><span>الإجابة اللي فوق ليك انت بس.</span></div>'
  );
}
function judgeAnswer(ok) {
  S.asked++;
  if (ok) { S.correct++; sfx('correct'); } else { sfx('wrong'); }
  S.i++; renderJudge();
}

/* ---------- عالمكشوف (الموبايل بيلف) ---------- */
function startPass() {
  S.mode = 'pass';
  if (!pool(S.cat).length) { toast('مفيش أسئلة في القسم ده'); return; }
  renderPassSetup();
}
function renderPassSetup() {
  screen(
    topbar(backBtn(), pill(esc(S.cat))) +
    '<h1>عالمكشوف</h1>' +
    '<p class="lede">الموبايل بيلف على اللاعبين. كل واحد ياخده لوحده، يمسح بإيده ويكشف إجابته، ويحسب لنفسه.</p>' +
    '<div class="setup"><span class="lbl">عدد اللاعبين</span><div class="stepper">' +
    '<button data-act="p-minus" aria-label="أقل">−</button><span class="n">' + num(S.n) + '</span>' +
    '<button data-act="p-plus" aria-label="أكتر">+</button></div></div>' +
    '<button class="btn primary" data-act="p-go" style="margin-top:6px">يلا نبدأ</button>'
  );
}
function passStart() {
  S.players = []; for (let i = 0; i < S.n; i++) S.players.push('لاعب ' + num(i + 1));
  S.scores = S.players.map(() => 0); S.turn = 0; S.round = 1;
  S.deck = deckFor(S.cat, 999);
  renderHandoff();
}
function renderHandoff() {
  screen(
    topbar(backBtn(), pill('جولة ' + num(S.round))) +
    '<div class="handoff"><div class="who">سلّم الموبايل لـ</div><div class="name">' + esc(S.players[S.turn]) + '</div>' +
    '<p class="note">محدش يبص معاك. امسح بإيدك على الورق، وبعدها قول عرفت ولا لأ.</p>' +
    '<button class="btn primary" data-act="p-ready" style="max-width:320px">أنا جاهز</button></div>'
  );
}
function renderPassTurn() {
  const it = S.deck[S.turn % S.deck.length];
  screen(
    topbar(pill(esc(S.players[S.turn]), 'red'), pill('جولة ' + num(S.round))) +
    qCard(it) +
    '<div class="guessrow" id="guessrow"><input id="guess" type="text" inputmode="text" dir="rtl" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="done" placeholder="اكتب إجابتك"><button class="btn primary" data-act="p-check">اكد</button></div>' +
    '<div class="scratch" id="sc">' +
    '<div class="under">' + (it.reveal && !it.video ? shot(it.reveal, 'underimg') : '') + ansbox(it, true) + '</div>' +
    '<canvas id="scv"></canvas></div>' +
    '<div class="verdict" id="verdict"></div>' +
    '<div class="btnrow" id="passbtns" style="display:none">' +
    '<button class="btn no" data-act="p-miss">معرفتش</button>' +
    '<button class="btn ok" data-act="p-hit">عرفت</button></div>' +
    '<button class="btn ghost sm" id="skipscratch" data-act="p-skip">مش عارف تمسح؟ دوس هنا</button>' +
    '<div class="meta"><span>امسح الورق بإيدك</span><b>' + esc(S.players[S.turn]) + '</b></div>'
  );
  S.locked = false;
  const inp = $('#guess');
  if (inp) {
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); checkPass(); } });
    inp.addEventListener('focus', () => setTimeout(() => { try { inp.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (err) {} }, 350));
  }
  requestAnimationFrame(() => mountScratch());
}
function checkPass() {
  const it = S.deck[S.turn % S.deck.length];
  const inp = $('#guess');
  const guess = inp ? inp.value : '';
  if (!guess.trim()) { toast('اكتب إجابتك الأول'); if (inp) inp.focus(); return; }
  const ok = answerMatches(guess, it.answer);
  const v = $('#verdict'), gr = $('#guessrow'), pb = $('#passbtns'), sk = $('#skipscratch');
  if (gr) gr.style.display = 'none';
  if (sk) sk.style.display = 'none';
  if (ok) {
    sfx('correct'); buzz(16);
    if (v) { v.className = 'verdict show good'; v.innerHTML = 'صح ✔ — الإجابة: <span class="ansv">' + esc(it.answer) + '</span>'; }
    if (pb) { pb.style.display = 'flex'; pb.innerHTML = '<button class="btn ok" data-act="p-hit">اللي بعده</button>'; }
    const cv = $('#scv'); if (cv) cv.classList.add('gone');
    S.locked = true;
  } else {
    sfx('wrong');
    if (v) { v.className = 'verdict show bad'; v.innerHTML = 'غلط ✘ — الإجابة الصح: <span class="ansv">' + esc(it.answer) + '</span>'; }
    if (pb) { pb.style.display = 'flex'; pb.innerHTML = '<button class="btn no" data-act="p-miss">اللي بعده</button>'; }
    const cv = $('#scv'); if (cv) cv.classList.add('gone');
    S.locked = true;
  }
}
function scratchDone() {
  if (S.locked) return;
  S.locked = true;
  const cv = $('#scv'), btns = $('#passbtns'), sk = $('#skipscratch');
  if (cv) cv.classList.add('gone');
  if (btns) btns.style.display = 'flex';
  if (sk) sk.style.display = 'none';
  sfx('stamp'); buzz(14);
}
function mountScratch() {
  const wrap = $('#sc'), cv = $('#scv');
  if (!wrap || !cv) return;
  const rect = wrap.getBoundingClientRect();
  const w = Math.max(1, Math.round(rect.width)), h = Math.max(1, Math.round(rect.height));
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
  const ctx = cv.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = '#EFE0BE'; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = 'rgba(20,32,31,.10)';
  for (let y = 6; y < h; y += 9) for (let x = 6; x < w; x += 9) { ctx.beginPath(); ctx.arc(x, y, 1.1, 0, 7); ctx.fill(); }
  ctx.strokeStyle = 'rgba(20,32,31,.18)'; ctx.lineWidth = 3;
  ctx.strokeRect(10, 10, w - 20, h - 20);
  ctx.fillStyle = 'rgba(20,32,31,.62)';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = '900 17px Cairo, system-ui, sans-serif';
  ctx.fillText('امسح بإيدك', w / 2, h / 2 - 8);
  ctx.font = '900 12px Cairo, system-ui, sans-serif';
  ctx.fillText('كشف الإجابة', w / 2, h / 2 + 16);

  const cell = 22, cols = Math.ceil(w / cell), rows = Math.ceil(h / cell);
  const seen = new Set(); const total = cols * rows;
  let drawing = false, last = null;

  function mark(x, y, r) {
    const x0 = Math.max(0, Math.floor((x - r) / cell)), x1 = Math.min(cols - 1, Math.floor((x + r) / cell));
    const y0 = Math.max(0, Math.floor((y - r) / cell)), y1 = Math.min(rows - 1, Math.floor((y + r) / cell));
    for (let cy = y0; cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) seen.add(cy * cols + cx);
  }
  function erase(x, y) {
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath(); ctx.arc(x, y, 24, 0, 7); ctx.fill();
    if (last) { ctx.lineWidth = 48; ctx.lineCap = 'round'; ctx.strokeStyle = 'rgba(0,0,0,1)'; ctx.beginPath(); ctx.moveTo(last.x, last.y); ctx.lineTo(x, y); ctx.stroke(); }
    ctx.globalCompositeOperation = 'source-over';
    mark(x, y, 26);
    last = { x: x, y: y };
    if (seen.size / total >= 0.5) scratchDone();
  }
  function pos(e) {
    const r = cv.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }
  cv.addEventListener('pointerdown', e => {
    e.preventDefault(); drawing = true; last = null;
    try { cv.setPointerCapture(e.pointerId); } catch (err) {}
    const p = pos(e); erase(p.x, p.y); sfx('erase');
  });
  cv.addEventListener('pointermove', e => {
    if (!drawing) return; e.preventDefault();
    const p = pos(e); erase(p.x, p.y);
  });
  cv.addEventListener('pointerup', e => { drawing = false; last = null; });
  cv.addEventListener('pointercancel', () => { drawing = false; last = null; });
}
function passScore(hit) {
  S.scores[S.turn] += hit ? 1 : 0;
  if (hit) { sfx('correct'); buzz(18); } else { sfx('wrong'); }
  nextTurn();
}
function nextTurn() {
  S.turn++;
  if (S.turn >= S.players.length) { S.turn = 0; return renderBoard(false); }
  renderHandoff();
}
function renderBoard(final) {
  const best = Math.max.apply(null, S.scores);
  const rows = S.players.map((p, i) =>
    '<div class="row' + (S.scores[i] === best && best > 0 ? ' win' : '') + '"><span>' + esc(p) + '</span><b>' + num(S.scores[i]) + '</b></div>').join('');
  if (final) {
    const w = S.players[S.scores.indexOf(best)]; confetti(70); sfx('win');
    screen(topbar(backBtn(), '') + '<h1>الكسبان: ' + esc(w) + '</h1><div class="board">' + rows + '</div>' +
      '<div class="btnrow" style="margin-top:10px"><button class="btn ghost" data-act="home">الرئيسية</button>' +
      '<button class="btn primary" data-act="p-again">لعبة تانية</button></div>');
    return;
  }
  sfx('tap');
  screen(topbar(backBtn(), pill('جولة ' + num(S.round) + ' خلصت')) +
    '<h1>النتيجة لحد دلوقتي</h1><div class="board">' + rows + '</div>' +
    '<div class="btnrow" style="margin-top:10px"><button class="btn ghost" data-act="p-final">اقفل اللعبة</button>' +
    '<button class="btn primary" data-act="p-nextround">جولة كمان</button></div>');
}

/* ---------- صوتك ميطلعش ---------- */
function nwPool() {
  const ok = r => r.cat !== 'فزورة' && r.cat !== 'جملة';
  let p = ALL.filter(ok);
  if (S.cat !== 'الكل') {
    const narrow = p.filter(r => r.cat === S.cat);
    if (narrow.length) p = narrow;
    else toast('القسم ده مش ينفع هنا، جبنالك من الكل');
  }
  return p;
}
function startNoWords() {
  S.mode = 'nowords'; S.team = 0; S.teams = [0, 0]; S.round = 1;
  S.nwDeck = shuffle(nwPool()); S.nwIdx = 0; S.nwStarted = false;
  if (!S.nwDeck.length) { toast('مفيش أسئلة في القسم ده'); return; }
  renderNwSetup();
}
function renderNwSetup() {
  screen(
    topbar(backBtn(), pill(esc(S.cat))) +
    '<h1>صوتك ميطلعش</h1>' +
    '<p class="lede">فريقين. واحد بيشرح من غير ما ينطق ولا كلمة، وفريقه بيحزر. الوقت بيجري وانت بتعدّي.</p>' +
    '<div class="setup"><span class="lbl">وقت الدور</span><div class="stepper">' +
    '<button data-act="nw-minus" aria-label="أقل">−</button><span class="n">' + num(S.seconds) + '</span>' +
    '<button data-act="nw-plus" aria-label="أكتر">+</button></div></div>' +
    '<button class="btn primary" data-act="nw-go" style="margin-top:6px">يلا نبدأ</button>' +
    '<div class="meta"><span>٣٠ لـ ١٨٠ ثانية. الافتراضي دقيقة.</span></div>'
  );
}
function renderNwCover() {
  screen(
    topbar(backBtn(), pill('جولة ' + num(S.round))) +
    '<div class="handoff"><div class="who">الدور على</div><div class="name">' + esc(S.team === 0 ? 'فريق أ' : 'فريق ب') + '</div>' +
    '<p class="note">اللي هيشرح هو اللي يبص على الشاشة. الباقي يقفل عينه لحد ما تقول ابدأ.</p>' +
    '<button class="btn primary" data-act="nw-ready" style="max-width:320px">أنا جاهز</button></div>'
  );
}
function renderNwTurn() {
  const it = S.nwDeck[S.nwIdx % S.nwDeck.length];
  const head = S.nwStarted
    ? '<div class="timer" id="nwtimer">' + num(S.left) + '</div>'
    : '<button class="btn primary" data-act="nw-start">ابدأ المؤقت</button>';
  const acts = S.nwStarted
    ? '<div class="btnrow"><button class="btn no" data-act="nw-miss">عدّيها</button>' +
      '<button class="btn ok" data-act="nw-hit">عرفوها</button></div>' +
      '<button class="btn ghost sm" data-act="nw-stop">خلصنا الدور</button>'
    : '<div class="meta"><span>اقرا الكارت كويس قبل ما تبدأ</span></div>';
  screen(
    topbar(pill(esc(S.team === 0 ? 'فريق أ' : 'فريق ب'), 'red'), pill('جولة ' + num(S.round))) +
    head +
    '<div class="qcard nw"><div class="band"><span>' + esc(it.cat) + '</span><span>اشرح من غير كلام</span></div>' +
    '<div class="body">' + shot(it.img) +
    '<p class="prompt small">' + esc(it.prompt) + '</p>' +
    ansbox(it, true) + '</div></div>' +
    acts +
    '<div class="meta"><span>النقاط</span><b id="nwpts">' + num(S.teams[S.team]) + '</b></div>'
  );
}
function lockScreen() {
  try { if ('wakeLock' in navigator) navigator.wakeLock.request('screen').then(l => { S.wakeLock = l; }).catch(() => {}); } catch (e) {}
}
function unlockScreen() { try { if (S.wakeLock) { S.wakeLock.release(); S.wakeLock = null; } } catch (e) {} }
function nwBegin() {
  S.nwStarted = true; S.left = S.seconds;
  renderNwTurn(); lockScreen();
  clearInterval(S.timer);
  S.timer = setInterval(() => {
    S.left--;
    const t = $('#nwtimer');
    if (t) {
      t.textContent = num(S.left);
      if (S.left <= 10) t.classList.add('warn');
    }
    if (S.left <= 10 && S.left > 0) sfx('tick');
    if (S.left <= 0) nwEndTurn();
  }, 1000);
}
function nwNextCard() {
  S.nwIdx++;
  if (S.nwIdx >= S.nwDeck.length) { S.nwDeck = shuffle(nwPool()); S.nwIdx = 0; }
  renderNwTurn();
}
function nwEndTurn() {
  clearInterval(S.timer); S.timer = null; unlockScreen();
  sfx('win'); confetti(30);
  const rows = ['فريق أ', 'فريق ب'].map((p, i) =>
    '<div class="row' + (S.teams[i] > S.teams[1 - i] ? ' win' : '') + '"><span>' + p + '</span><b>' + num(S.teams[i]) + '</b></div>').join('');
  screen(
    topbar(backBtn(), pill('الدور خلص')) +
    '<h1>' + num(S.teams[S.team]) + ' نقطة</h1>' +
    '<p class="lede">' + esc(S.team === 0 ? 'فريق أ' : 'فريق ب') + ' خلص دوره. النتيجة دلوقتي:</p>' +
    '<div class="board">' + rows + '</div>' +
    '<div class="btnrow" style="margin-top:10px"><button class="btn ghost" data-act="nw-finish">اقفل اللعبة</button>' +
    '<button class="btn primary" data-act="nw-next-team">الدور على ' + (S.team === 0 ? 'فريق ب' : 'فريق أ') + '</button></div>'
  );
  S.nwStarted = false;
}
function nwNextTeam() {
  S.team = 1 - S.team;
  if (S.team === 0) S.round++;
  renderNwCover();
}
function nwFinish() {
  const best = Math.max(S.teams[0], S.teams[1]);
  const winner = S.teams[0] === S.teams[1] ? 'تعادل' : (S.teams[0] > S.teams[1] ? 'فريق أ' : 'فريق ب');
  confetti(80); sfx('win');
  screen(topbar(backBtn(), '') +
    '<h1>' + (winner === 'تعادل' ? 'تعادل!' : 'الكسبان: ' + winner) + '</h1>' +
    '<div class="board"><div class="row"><span>فريق أ</span><b>' + num(S.teams[0]) + '</b></div>' +
    '<div class="row"><span>فريق ب</span><b>' + num(S.teams[1]) + '</b></div></div>' +
    '<div class="btnrow" style="margin-top:10px"><button class="btn ghost" data-act="home">الرئيسية</button>' +
    '<button class="btn primary" data-act="nw-again">لعبة تانية</button></div>');
}

/* ---------- الأحداث ---------- */
function toggleSound() {
  if (!window.SFX) return;
  window.SFX.setMuted(!window.SFX.isMuted());
  const b = $('#sndbtn'), now = window.SFX.isMuted();
  if (b) { b.textContent = now ? 'صامت' : 'صوت'; b.setAttribute('aria-label', now ? 'شغّل الصوت' : 'اقفل الصوت'); }
}
function playVideo(el) {
  const id = el.dataset.id, st = +el.dataset.start || 0, en = +el.dataset.end || 0;
  const q = '?autoplay=1&rel=0&modestbranding=1&playsinline=1' + (st ? '&start=' + st : '') + (en ? '&end=' + en : '');
  el.innerHTML = '<iframe src="https://www.youtube-nocookie.com/embed/' + esc(id) + q + '" title="فيديو الإجابة" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>';
  el.classList.add('playing');
  el.removeAttribute('data-act');
  sfx('open');
}
function goHome() {
  clearInterval(S.timer); S.timer = null; unlockScreen();
  renderHome();
}
function onClick(e) {
  if (e.target.closest('a')) return;
  const el = e.target.closest('[data-act]');
  if (!el) return;
  if (window.SFX) window.SFX.unlock();
  const act = el.dataset.act;
  switch (act) {
    case 'sound': toggleSound(); return;
    case 'home': goHome(); return;
    case 'cat': S.cat = el.dataset.cat; renderHome(); sfx('tap'); return;
    case 'mode': {
      sfx('open');
      const m = el.dataset.mode;
      if (m === 'single') startSingle();
      else if (m === 'judge') startJudge();
      else if (m === 'pass') startPass();
      else if (m === 'nowords') startNoWords();
      return;
    }
    case 'play': playVideo(el); return;

    case 's-reveal': checkSingle(true); return;
    case 's-check': checkSingle(false); return;
    case 's-next': S.i++; renderSingle(); return;
    case 's-no': S.i++; sfx('wrong'); renderSingle(); return;
    case 's-ok': S.i++; S.score++; sfx('correct'); renderSingle(); return;
    case 's-again': startSingle(); return;

    case 'j-ok': judgeAnswer(true); return;
    case 'j-no': judgeAnswer(false); return;

    case 'p-minus': if (S.n > 2) { S.n--; el.parentNode.querySelector('.n').textContent = num(S.n); sfx('tap'); } return;
    case 'p-plus': if (S.n < 12) { S.n++; el.parentNode.querySelector('.n').textContent = num(S.n); sfx('tap'); } return;
    case 'p-go': sfx('open'); passStart(); return;
    case 'p-ready': renderPassTurn(); sfx('open'); return;
    case 'p-check': checkPass(); return;
    case 'p-skip': scratchDone(); return;
    case 'p-hit': passScore(true); return;
    case 'p-miss': passScore(false); return;
    case 'p-nextround': S.round++; renderHandoff(); return;
    case 'p-final': renderBoard(true); return;
    case 'p-again': renderPassSetup(); return;

    case 'nw-minus': if (S.seconds > 30) { S.seconds -= 15; el.parentNode.querySelector('.n').textContent = num(S.seconds); sfx('tap'); } return;
    case 'nw-plus': if (S.seconds < 180) { S.seconds += 15; el.parentNode.querySelector('.n').textContent = num(S.seconds); sfx('tap'); } return;
    case 'nw-go': sfx('open'); renderNwCover(); return;
    case 'nw-ready': renderNwTurn(); sfx('open'); return;
    case 'nw-start': nwBegin(); sfx('open'); return;
    case 'nw-hit': S.teams[S.team]++; sfx('correct'); buzz(16); nwNextCard(); return;
    case 'nw-miss': sfx('wrong'); nwNextCard(); return;
    case 'nw-stop': nwEndTurn(); return;
    case 'nw-next-team': sfx('open'); nwNextTeam(); return;
    case 'nw-finish': nwFinish(); return;
    case 'nw-again': startNoWords(); return;
    default: sfx('tap');
  }
}

/* ---------- البداية ---------- */
function boot() {
  renderHome();
  document.addEventListener('click', onClick);
  document.addEventListener('pointerdown', function once() {
    if (window.SFX) window.SFX.unlock();
    document.removeEventListener('pointerdown', once);
  });
  const sp = document.getElementById('splash');
  if (sp) setTimeout(() => { sp.classList.add('out'); setTimeout(() => { if (sp.parentNode) sp.parentNode.removeChild(sp); }, 500); }, 1150);
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => { navigator.serviceWorker.register('sw.js').catch(() => {}); });
  }
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();
