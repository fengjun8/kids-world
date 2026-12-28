/* ==========================================================================
   audio.js — 英文语音 + 音效
   说明：正式版应替换为预录制 MP3；当前用系统语音合成（en-US）实现零资源依赖，
   并在不可用时自动降级为静音提示，不阻塞玩法。
   ========================================================================== */
(function (NS) {
  const A = (NS.audio = {});
  const store = () => NS.store;

  let ac = null, voices = [], ready = false, currentTxt = '';

  function initVoices() {
    if (!('speechSynthesis' in window)) return;
    voices = window.speechSynthesis.getVoices() || [];
    if (!voices.length) setTimeout(initVoices, 250);
  }
  if ('speechSynthesis' in window) {
    initVoices();
    window.speechSynthesis.onvoiceschanged = initVoices;
  }

  function pickVoice() {
    if (!voices.length) voices = window.speechSynthesis.getVoices() || [];
    const en = voices.filter((v) => /^en(-|_)?/i.test(v.lang));
    if (!en.length) return null;
    const us = en.filter((v) => /US/i.test(v.lang));
    const pool = us.length ? us : en;
    return pool.find((v) => /female|samantha|zira|aria|jenny|google us/i.test(v.name)) || pool[0];
  }

  A.unlock = function () {
    try {
      if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === 'suspended') ac.resume();
    } catch (e) { ac = null; }
  };
  A.ready = () => ready;

  A.stop = function () {
    try { window.speechSynthesis && window.speechSynthesis.cancel(); } catch (e) {}
    currentTxt = '';
  };

  /* 朗读一句英文；done 在朗读结束（或不可用时立即）回调 */
  A.say = function (text, opt) {
    opt = opt || {};
    currentTxt = text;
    if (!('speechSynthesis' in window)) { if (opt.done) setTimeout(opt.done, Math.min(2600, 600 + text.length * 55)); return false; }
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      const v = pickVoice();
      if (v) u.voice = v;
      u.lang = 'en-US';
      u.rate = opt.rate || 0.86;
      u.pitch = opt.pitch || 1.12;
      u.volume = 1;
      let fired = false;
      const fin = () => { if (fired) return; fired = true; if (opt.done) opt.done(); };
      u.onend = fin;
      u.onerror = fin;
      window.speechSynthesis.speak(u);
      // 兜底：某些浏览器不触发 onend
      const guard = Math.min(6000, 900 + text.length * 80);
      setTimeout(fin, guard);
      ready = true;
      return true;
    } catch (e) {
      if (opt.done) setTimeout(opt.done, 800);
      return false;
    }
  };

  /* ---------------- 音效（WebAudio 合成，无外部资源） ---------------- */
  function beep(freq, dur, at, type, endFreq, vol) {
    if (!ac) return;
    const t = ac.currentTime + (at || 0);
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t);
    if (endFreq) o.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol || 0.18, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(ac.destination);
    o.start(t); o.stop(t + dur + 0.02);
  }

  const on = () => !NS.store || NS.store.settings().sfx !== false;

  A.sfx = function (name) {
    if (!on()) return;
    if (!ac) A.unlock();
    if (!ac) return;
    switch (name) {
      case 'tap': beep(520, .08, 0, 'sine', 720, .10); break;
      case 'pop': beep(320, .1, 0, 'sine', 780, .14); break;
      case 'correct':
        [660, 880, 1320].forEach((f, i) => beep(f, .18, i * .075, 'triangle', f, .14));
        break;
      case 'wrong':
        beep(300, .16, 0, 'sine', 240, .12);
        beep(240, .2, .1, 'sine', 200, .1);
        break;
      case 'star': beep(1040, .16, 0, 'triangle', 1560, .12); beep(780, .2, .06, 'sine', 780, .08); break;
      case 'win':
        [523, 659, 784, 1047, 1319].forEach((f, i) => beep(f, .28, i * .12, 'triangle', f, .16));
        break;
      case 'flip': beep(440, .07, 0, 'sine', 620, .08); break;
      case 'paint': beep(240, .18, 0, 'triangle', 520, .1); break;
      case 'badge': [784, 988, 1319].forEach((f, i) => beep(f, .25, i * .1, 'triangle', f, .13)); break;
    }
  };
})(window.LLW = window.LLW || {});
