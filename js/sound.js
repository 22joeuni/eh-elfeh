/* أصوات اللعبة - كلها متولدة بالكود، مفيش أي ملفات صوت */
(function () {
  var KEY = 'efeh_mute';
  var muted = false;
  try { muted = localStorage.getItem(KEY) === '1'; } catch (e) {}
  var ctx = null, master = null;

  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') { ctx.resume().catch(function () {}); } return ctx; }
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try { ctx = new AC(); master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination); } catch (e) { ctx = null; }
    return ctx;
  }
  function tone(freq, dur, type, vol, delay, slideTo) {
    if (muted) return; var c = ensure(); if (!c) return;
    var t0 = c.currentTime + (delay || 0);
    var o = c.createOscillator(), g = c.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol || 0.3, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + dur + 0.02);
  }
  function noise(dur, vol, freq, delay) {
    if (muted) return; var c = ensure(); if (!c) return;
    var t0 = c.currentTime + (delay || 0);
    var len = Math.max(1, Math.floor(c.sampleRate * dur));
    var buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    var src = c.createBufferSource(); src.buffer = buf;
    var f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq || 1600; f.Q.value = 1.1;
    var g = c.createGain(); g.gain.value = vol || 0.18;
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(f); f.connect(g); g.connect(master); src.start(t0);
  }
  var S = {
    unlock: function () { ensure(); },
    tap: function () { tone(680, 0.06, 'square', 0.15); },
    open: function () { noise(0.22, 0.1, 1200); tone(300, 0.22, 'sine', 0.18, 0, 620); },
    slide: function () { tone(520, 0.14, 'sine', 0.15, 0, 260); noise(0.1, 0.06, 2400); },
    stamp: function () { tone(150, 0.13, 'square', 0.3, 0, 70); noise(0.09, 0.16, 700); },
    correct: function () { tone(660, 0.1, 'triangle', 0.26, 0); tone(880, 0.1, 'triangle', 0.24, 0.08); tone(1180, 0.16, 'triangle', 0.22, 0.16); },
    wrong: function () { tone(220, 0.22, 'sawtooth', 0.17, 0, 110); },
    tick: function () { tone(1400, 0.04, 'square', 0.09); },
    win: function () { var n = [523, 659, 784, 1046]; for (var i = 0; i < n.length; i++) tone(n[i], 0.16, 'triangle', 0.24, i * 0.1); noise(0.5, 0.09, 3200, 0.36); },
    erase: function () { noise(0.06, 0.09, 900 + Math.random() * 900); },
    isMuted: function () { return muted; },
    setMuted: function (v) { muted = !!v; try { localStorage.setItem(KEY, muted ? '1' : '0'); } catch (e) {} if (!muted) { ensure(); S.tap(); } }
  };
  window.SFX = S;
})();
