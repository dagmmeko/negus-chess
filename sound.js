// All sound is made here: a plucked krar, a kebero drum and small effects. No recordings.
(function () {
  let ac, out, mus, on = true, music = true, timer;
  const SC = [0, 2, 4, 7, 9], hz = n => 146.8 * Math.pow(2, (SC[((n % 5) + 5) % 5] + 12 * Math.floor(n / 5)) / 12), bufs = {};
  function pluck(n, v = .3, t = 0, dst) {
    if (!ac) return; const f = hz(n); if (!bufs[n]) { const N = Math.round(ac.sampleRate / f), L = Math.round(ac.sampleRate * 1.7), b = ac.createBuffer(1, L, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < N; i++) d[i] = Math.random() * 2 - 1; for (let i = N; i < L; i++) d[i] = (d[i - N] + d[Math.max(0, i - N - 1)]) * .4975; for (let i = 0; i < 2000; i++) d[L - 1 - i] *= i / 2000; bufs[n] = b; }
    const s = ac.createBufferSource(), g = ac.createGain(), p = ac.createBiquadFilter(); p.type = 'lowpass'; p.frequency.value = 2600; s.buffer = bufs[n]; g.gain.value = v; s.connect(p).connect(g).connect(dst || out); s.start(ac.currentTime + t);
  }
  function drum(f = 95, v = .8, t = 0, dst) { if (!ac) return; const o = ac.createOscillator(), g = ac.createGain(), w = ac.currentTime + t; o.frequency.setValueAtTime(f * 1.9, w); o.frequency.exponentialRampToValueAtTime(f * .6, w + .16); g.gain.setValueAtTime(v, w); g.gain.exponentialRampToValueAtTime(.001, w + .38); o.connect(g).connect(dst || out); o.start(w); o.stop(w + .4); hiss(.03, 1800, v * .25, t, dst); }
  function hiss(len, f, v, t = 0, dst) { if (!ac) return; const b = ac.createBuffer(1, Math.ceil(ac.sampleRate * len), ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 2); const s = ac.createBufferSource(), p = ac.createBiquadFilter(), g = ac.createGain(); p.type = 'bandpass'; p.frequency.value = f; g.gain.value = v; s.buffer = b; s.connect(p).connect(g).connect(dst || out); s.start(ac.currentTime + t); }
  function tone(f, v, len) { if (!ac) return; const o = ac.createOscillator(), g = ac.createGain(), w = ac.currentTime; o.frequency.value = f; g.gain.setValueAtTime(v, w); g.gain.exponentialRampToValueAtTime(.0008, w + len); o.connect(g).connect(out); o.start(w); o.stop(w + len); }
  const RIFF = [[5, 7, 8, 7, 5, 4], [2, 4, 5, 4, 2, 0], [5, 8, 9, 8, 7, 5], [4, 5, 7, 5, 4, 2], [0, 2, 4, 5, 4, 2], [7, 9, 10, 9, 7, 5]];
  function bar() { if (!ac || !on || !music || document.hidden) return; const r = RIFF[Math.floor(Math.random() * RIFF.length)], q = .29; r.forEach((n, i) => { if (Math.random() < .78) pluck(n, .16 + Math.random() * .08, i * q, mus); }); pluck(r[0] - 5, .2, 0, mus); drum(72, .2, 0, mus); drum(118, .1, q * 3, mus); drum(118, .08, q * 5, mus); }
  self.Sound = {
    start() { if (!ac) { const A = self.AudioContext || self.webkitAudioContext; if (!A) return; ac = new A(); out = ac.createGain(); const c = ac.createDynamicsCompressor(); out.connect(c).connect(ac.destination); mus = ac.createGain(); mus.gain.value = .6; mus.connect(out); out.gain.value = on ? .9 : 0; timer = setInterval(bar, 1740); } if (ac.state === 'suspended') ac.resume().catch(() => {}); },
    rest(h) { if (ac) (h ? ac.suspend() : ac.resume()).catch(() => {}); },
    set(a, b) { on = a; music = b; if (out) out.gain.value = a ? .9 : 0; if (mus) mus.gain.value = b ? .6 : 0; },
    pick() { pluck(8, .22); }, step(i) { hiss(.05, 420, .3); drum(150, .1); }, land() { drum(120, .45); pluck(5, .25, .02); }, glide() { pluck(2, .2); pluck(4, .18, .09); pluck(7, .18, .18); },
    hit() { drum(70, 1); drum(105, .6, .07); hiss(.35, 900, .9); hiss(.5, 3200, .35, .05); }, check() { pluck(10, .4); pluck(9, .4, .12); drum(80, .7, .12); }, no() { drum(60, .3); },
    ring() { for (const [f, v] of [[3100, .07], [4150, .05], [5230, .04]]) tone(f, v, .16); hiss(.07, 6200, .35); }, shot() { drum(150, .4); hiss(.1, 2600, .5); },
    whoosh() { hiss(.16, 1500, .35); }, clang() { for (const [f, v] of [[1240, .2], [1870, .14], [2710, .1], [3950, .06]]) tone(f, v, .28); hiss(.05, 4200, .5); }, thud() { drum(62, .9); hiss(.12, 500, .7); }, hoof() { drum(190, .3); drum(160, .24, .07); }, stomp() { drum(48, 1); hiss(.12, 260, .6); },
    boom() { drum(38, 1.1); hiss(.7, 260, 1.4); hiss(.25, 1400, .7); }, holy() { [5, 7, 9, 10, 12, 15].forEach((n, i) => pluck(n, .3, i * .055)); tone(880, .08, 1); tone(1320, .05, 1.2); }, wing() { hiss(.14, 380, .6); },
    roar() { if (!ac) return; const o = ac.createOscillator(), g = ac.createGain(), f = ac.createBiquadFilter(), w = ac.currentTime; o.type = 'sawtooth'; o.frequency.setValueAtTime(95, w); o.frequency.linearRampToValueAtTime(150, w + .15); o.frequency.linearRampToValueAtTime(62, w + .7); f.type = 'lowpass'; f.frequency.value = 700; g.gain.setValueAtTime(0, w); g.gain.linearRampToValueAtTime(.4, w + .1); g.gain.linearRampToValueAtTime(0, w + .75); o.connect(f).connect(g).connect(out); o.start(w); o.stop(w + .8); hiss(.7, 420, 1); },
    end(w) { (w ? [5, 7, 8, 10, 12, 15] : [10, 8, 7, 5, 4, 0]).forEach((n, i) => { pluck(n, .45, i * .16); drum(i & 1 ? 110 : 75, .5, i * .16); }); }
  };
})();
