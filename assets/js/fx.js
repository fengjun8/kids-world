/* ==========================================================================
   fx.js — 礼花、飘字、星星飞入、弹窗
   ========================================================================== */
(function (NS) {
  const F = (NS.fx = {});
  const layer = () => document.getElementById('fx');
  const reduce = () => {
    const s = NS.store && NS.store.settings();
    return document.documentElement.getAttribute('data-motion') === 'off' || (s && s.motion === false);
  };

  const COLORS = ['#ffd23f', '#ef5b86', '#3b9bf0', '#4cb84e', '#8f66e3', '#ff8b3d', '#22b7a4', '#fff'];

  F.confetti = function (n, opts) {
    n = reduce() ? Math.min(12, n || 40) : n || 40;
    opts = opts || {};
    const host = layer();
    const cx = opts.x == null ? innerWidth / 2 : opts.x;
    const cy = opts.y == null ? innerHeight * .3 : opts.y;
    for (let i = 0; i < n; i++) {
      const el = document.createElement('i');
      el.className = 'confetti';
      const c = COLORS[(Math.random() * COLORS.length) | 0];
      const size = 7 + Math.random() * 10;
      el.style.cssText = `left:${cx}px;top:${cy}px;width:${size}px;height:${size * (0.6 + Math.random())}px;background:${c};border-radius:${Math.random() > .5 ? '50%' : '3px'};`;
      host.appendChild(el);
      const ang = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.5;
      const dist = 120 + Math.random() * 420;
      const dx = Math.cos(ang) * dist, dy = Math.sin(ang) * dist + 260;
      const dur = 1100 + Math.random() * 1300;
      el.animate(
        [{ transform: 'translate(0,0) rotate(0deg)', opacity: 1 },
         { transform: `translate(${dx}px,${dy}px) rotate(${(Math.random() * 720 - 360) | 0}deg)`, opacity: 0 }],
        { duration: dur, easing: 'cubic-bezier(.2,.6,.4,1)' }
      ).onfinish = () => el.remove();
    }
  };

  F.rain = function (n) {
    n = reduce() ? 10 : (n || 46);
    const host = layer();
    for (let i = 0; i < n; i++) {
      const el = document.createElement('i');
      el.className = 'confetti';
      const size = 8 + Math.random() * 10;
      el.style.cssText = `left:${Math.random() * innerWidth}px;top:-30px;width:${size}px;height:${size}px;background:${COLORS[(Math.random() * COLORS.length) | 0]};`;
      host.appendChild(el);
      el.animate(
        [{ transform: 'translateY(0) rotate(0)', opacity: 1 },
         { transform: `translateY(${innerHeight + 80}px) rotate(${(Math.random() * 900 - 450) | 0}deg)`, opacity: .9 }],
        { duration: 1800 + Math.random() * 2200, easing: 'linear', delay: Math.random() * 700 }
      ).onfinish = () => el.remove();
    }
  };

  F.text = function (x, y, text, opt) {
    opt = opt || {};
    const el = document.createElement('div');
    el.className = 'float-text';
    el.textContent = text;
    el.style.cssText = `left:${x}px;top:${y}px;font-size:${opt.size || 30}px;color:${opt.color || '#fff'};`;
    layer().appendChild(el);
    el.animate(
      [{ transform: 'translate(-50%,-50%) scale(.6)', opacity: 0 },
       { transform: `translate(-50%,-${opt.rise || 90}px) scale(1.08)`, opacity: 1, offset: .3 },
       { transform: `translate(-50%,-${(opt.rise || 90) + 40}px) scale(1)`, opacity: 0 }],
      { duration: opt.ms || 1100, easing: 'cubic-bezier(.2,.8,.4,1)' }
    ).onfinish = () => el.remove();
  };

  F.stars = function (fromEl, toEl, n) {
    if (!fromEl || !toEl) return;
    const a = fromEl.getBoundingClientRect(), b = toEl.getBoundingClientRect();
    for (let i = 0; i < (n || 6); i++) {
      const el = document.createElement('div');
      el.className = 'star-fly';
      el.innerHTML = NS.art.starSvg(true);
      el.style.cssText = `left:${a.left + a.width / 2}px;top:${a.top + a.height / 2}px;width:26px;height:26px;`;
      layer().appendChild(el);
      const jx = (Math.random() - .5) * 90, jy = (Math.random() - .5) * 90;
      el.animate(
        [{ transform: 'translate(0,0) scale(.5)', opacity: 0 },
         { transform: `translate(${jx}px,${jy}px) scale(1.1)`, opacity: 1, offset: .35 },
         { transform: `translate(${b.left + b.width / 2 - a.left - a.width / 2}px,${b.top + b.height / 2 - a.top - a.height / 2}px) scale(.5)`, opacity: .2 }],
        { duration: 800 + i * 40, delay: i * 55, easing: 'cubic-bezier(.4,0,.6,1)' }
      ).onfinish = () => el.remove();
    }
  };

  F.dialog = function (html, onClose) {
    const root = document.getElementById('dialog');
    root.innerHTML = `<div class="dialog">${html}</div>`;
    root.hidden = false;
    root.onclick = (e) => { if (e.target === root) close(); };
    function close() { root.hidden = true; root.innerHTML = ''; if (onClose) onClose(); }
    root.querySelectorAll('[data-close]').forEach((b) => (b.onclick = close));
    return close;
  };

  F.mascotSay = function (text) {
    return `<div class="mascot-tip">${NS.art.mascotSvg('mascot')}<span>${text}</span></div>`;
  };
})(window.LLW = window.LLW || {});
