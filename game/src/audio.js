// Synthesized sound: no audio files, everything is WebAudio oscillators and
// filtered noise — a card snap, a splash, a thud, a win arpeggio.
(function () {
  'use strict';
  var FG = window.FG = window.FG || {};
  var ctx = null, muted = false;

  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); }
    catch (e) { ctx = null; }
    return ctx;
  }
  function tone(freq, dur, type, gain, slideTo, delay) {
    if (muted || !ensure()) return;
    var t = ctx.currentTime + (delay || 0);
    var osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t + dur);
    g.gain.setValueAtTime(gain || 0.12, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g); g.connect(ctx.destination);
    osc.start(t); osc.stop(t + dur + 0.02);
  }
  function noise(dur, gain, filterFreq, delay) {
    if (muted || !ensure()) return;
    var t = ctx.currentTime + (delay || 0);
    var len = Math.floor(ctx.sampleRate * dur);
    var buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    var data = buffer.getChannelData(0);
    for (var i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    var src = ctx.createBufferSource(); src.buffer = buffer;
    var filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = filterFreq;
    var g = ctx.createGain(); g.gain.value = gain;
    src.connect(filter); filter.connect(g); g.connect(ctx.destination);
    src.start(t);
  }

  FG.sound = {
    toggleMute: function () { muted = !muted; return muted; },
    isMuted: function () { return muted; },
    unlock: function () { ensure(); },
    select: function () { tone(660, 0.07, 'triangle', 0.06, 880); },
    play: function () { noise(0.09, 0.18, 2400); tone(220, 0.1, 'triangle', 0.1, 160); },
    draw: function () { noise(0.06, 0.07, 3200); },
    combo: function () { tone(880, 0.12, 'triangle', 0.1, 1320); tone(1320, 0.14, 'sine', 0.08, null, 0.06); },
    damage: function () { tone(140, 0.18, 'sawtooth', 0.1, 70); noise(0.12, 0.1, 700); },
    shield: function () { tone(520, 0.16, 'sine', 0.09, 780); },
    dam: function () { tone(180, 0.25, 'triangle', 0.12, 120); noise(0.2, 0.06, 500); },
    flood: function () {
      noise(0.9, 0.28, 900); noise(0.7, 0.18, 1600, 0.12);
      tone(90, 0.8, 'sine', 0.16, 45);
    },
    clash: function () { noise(0.14, 0.16, 1200); tone(196, 0.16, 'square', 0.05, 147); },
    win: function () {
      [523, 659, 784, 1047].forEach(function (f, i) { tone(f, 0.32, 'triangle', 0.12, null, i * 0.11); });
      noise(0.5, 0.06, 3000, 0.1);
    },
    lose: function () {
      [392, 330, 262, 196].forEach(function (f, i) { tone(f, 0.36, 'triangle', 0.11, null, i * 0.14); });
    },
    draft: function () { tone(784, 0.14, 'triangle', 0.1, 1175); }
  };
})();
