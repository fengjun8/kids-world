/* ==========================================================================
   engines.js — 玩法引擎（数据驱动，题目由关卡配置生成）
   引擎接口：
     build(level, theme)  -> 题目数组
     mount(q, root, api)  -> 渲染一题
     hint(q, root)        -> 提示正确答案
   api: { speak(text), submit(correct, el), level, theme }
   ========================================================================== */
(function (NS) {
  const D = NS.data, ART = NS.art;
  const E = (NS.engines = {});
  const el = (html) => { const d = document.createElement('div'); d.innerHTML = html.trim(); return d.firstElementChild; };
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const pick = (a) => a[(Math.random() * a.length) | 0];
  const itemOf = (themeId, id) => D.item(themeId, id) || { id, en: id, art: 'shape:circle' };

  /* ======================= 点选 ======================= */
  E.tap = {
    build(level, theme) {
      const qs = [];
      const isLetter = theme.id === 'letters';
      if (level.explore || level.choices === 0) {
        // 探索：全部展示，点一次读一次，点遍即过
        const ids = level.ids.slice(0, 6);
        qs.push({ type: 'tap', explore: true, ids, options: ids, kind: isLetter ? 'letter' : 'word', prompt: 'Tap and listen!' });
        return qs;
      }
      const pool = level.ids;
      for (let i = 0; i < level.rounds; i++) {
        const target = pool[i % pool.length];
        const others = shuffle(pool.filter((x) => x !== target)).slice(0, Math.max(1, level.choices - 1));
        const options = shuffle([target, ...others]);
        const item = itemOf(theme.id, target);
        qs.push({
          type: 'tap', target, options,
          kind: isLetter ? 'letter' : 'word',
          prompt: isLetter ? `Find the letter ${item.en}!` : `Find the ${item.en.toLowerCase()}!`,
          word: item.en
        });
      }
      return qs;
    },
    mount(q, root, api) {
      root.innerHTML = '';
      const cols = q.options.length <= 2 ? 2 : q.options.length === 3 ? 3 : (window.innerWidth > 880 ? 4 : 2);
      const grid = el(`<div class="answers answers--fill" style="--cols:${cols}"></div>`);
      const seen = new Set();
      q.options.forEach((id) => {
        const item = itemOf(api.theme.id, id);
        const card = el(`<button class="answer" data-id="${id}" aria-label="${item.en}">
            <div class="answer__stage">${ART.svgItem(item.art)}</div>
            <span class="answer__label">${item.en}</span>
          </button>`);
        card.onclick = () => {
          if (q.explore) {
            NS.audio.sfx('tap');
            NS.audio.say(q.kind === 'letter' ? 'letter ' + item.en : item.en, { rate: .82 });
            card.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.06)' }, { transform: 'scale(1)' }], { duration: 320 });
            seen.add(id);
            if (seen.size >= q.options.length) api.submit(true, card);
            return;
          }
          api.submit(id === q.target, card);
        };
        grid.append(card);
      });
      root.append(grid);
      if (q.explore) {
        const hint = el(`<div class="pill" style="margin:2px auto 0;font-size:clamp(10px,1.4vmin,13px);color:#6d4f32">Tap every picture to hear its name</div>`);
        root.append(hint);
      }
    },
    hint(q, root) {
      const c = root.querySelector(`[data-id="${q.target}"]`);
      if (c) c.classList.add('is-hint');
      root.querySelectorAll('.answer').forEach((a) => { if (a !== c) a.classList.add('is-dim'); });
    }
  };

  /* ======================= 数一数 ======================= */
  E.count = {
    build(level, theme) {
      const qs = [];
      const max = level.max || 5;
      const counter = level.counter || { art: 'animal:duck', en: 'ducks' };
      const nums = theme.items.map((i) => i.id);
      for (let i = 0; i < level.rounds; i++) {
        const n = 1 + ((Math.random() * max) | 0);
        const target = String(n);
        const others = shuffle(nums.filter((x) => x !== target && Math.abs(+x - n) <= 4))
          .slice(0, Math.max(1, level.choices - 1));
        const fallback = shuffle(nums.filter((x) => x !== target && others.indexOf(x) < 0));
        while (others.length < level.choices - 1 && fallback.length) others.push(fallback.pop());
        qs.push({
          type: 'count', n, target, options: shuffle([target, ...others]),
          prompt: `How many ${counter.en}?`, counter
        });
      }
      return qs;
    },
    mount(q, root, api) {
      root.innerHTML = '';
      const stage = el(`<div class="count-stage"></div>`);
      const small = q.n > 6;
      for (let i = 0; i < q.n; i++) {
        const w = el(`<div class="bob" style="animation-delay:${(i * .18).toFixed(2)}s">${ART.svgItem(q.counter.art)}</div>`);
        w.style.width = small ? 'clamp(46px,9vmin,96px)' : 'clamp(64px,15vmin,145px)';
        stage.append(w);
      }
      const cols = q.options.length <= 2 ? 2 : q.options.length === 3 ? 3 : 4;
      const grid = el(`<div class="answers" style="--cols:${cols};max-width:${cols * 186}px;margin:0 auto"></div>`);
      q.options.forEach((id) => {
        const item = itemOf(api.theme.id, id);
        const card = el(`<button class="answer" data-id="${id}" aria-label="${item.en}" style="min-height:clamp(64px,12vmin,130px)">
            <div class="answer__stage">${ART.svgItem(item.art)}</div>
          </button>`);
        card.onclick = () => api.submit(id === q.target, card);
        grid.append(card);
      });
      root.append(stage, grid);
    },
    hint(q, root) {
      const c = root.querySelector(`[data-id="${q.target}"]`);
      if (c) c.classList.add('is-hint');
    }
  };

  /* ======================= 记忆翻牌 ======================= */
  E.memory = {
    build(level, theme) {
      const pairs = level.pairs || 3;
      const ids = shuffle(level.ids).slice(0, pairs);
      const data = ids.map((id) => {
        const item = itemOf(theme.id, id);
        if (level.upperLower) {
          return { key: id, a: 'letter:' + id, b: 'letterLower:' + id.toLowerCase(), label: item.en, speech: 'letter ' + item.en };
        }
        return { key: id, a: item.art, b: item.art, label: item.en, speech: item.en };
      });
      return [{ type: 'memory', pairs: data, prompt: level.upperLower ? 'Match BIG and little!' : 'Find the matching pairs!' }];
    },
    mount(q, root, api) {
      root.innerHTML = '';
      const cards = [];
      q.pairs.forEach((p) => {
        cards.push({ key: p.key, art: p.a, label: p.label, speech: p.speech });
        cards.push({ key: p.key, art: p.b, label: p.label, speech: p.speech });
      });
      const deck = shuffle(cards);
      const cols = deck.length <= 6 ? 3 : 4;
      const grid = el(`<div class="memory" style="--cols:${cols}"></div>`);
      let open = [], lock = false, matched = 0;
      deck.forEach((c) => {
        const card = el(`<button class="flip" aria-label="card">
            <div class="flip__inner">
              <div class="flip__face flip__back">${ART.icon('star')}</div>
              <div class="flip__face flip__front">${ART.svgItem(c.art)}<span>${c.label}</span></div>
            </div>
          </button>`);
        card.dataset.key = c.key;
        card.onclick = () => {
          if (lock || card.classList.contains('is-open') || card.classList.contains('is-matched')) return;
          NS.audio.sfx('flip');
          card.classList.add('is-open');
          NS.audio.say(c.speech || c.label, { rate: .84 });
          open.push(card);
          if (open.length === 2) {
            const [a, b] = open;
            if (a.dataset.key === b.dataset.key) {
              setTimeout(() => {
                a.classList.add('is-matched'); b.classList.add('is-matched');
                open = []; matched++;
                NS.audio.sfx('star');
                if (matched === q.pairs.length) api.submit(true, b);
              }, 320);
            } else {
              lock = true;
              setTimeout(() => {
                a.classList.remove('is-open'); b.classList.remove('is-open');
                open = []; lock = false;
                api.submit(false, b);
              }, 850);
            }
          }
        };
        grid.append(card);
      });
      root.append(grid);
    },
    hint(q, root) { /* 翻牌不给提示，避免破坏玩法 */ }
  };

  /* ======================= 字母描红 ======================= */
  E.trace = {
    build(level, theme) {
      return level.ids.map((ch) => ({
        type: 'trace', letter: ch,
        example: (theme.examples || {})[ch] || null,
        prompt: `Trace the letter ${ch}!`
      }));
    },
    mount(q, root, api) {
      root.innerHTML = '';
      const wrap = el(`<div class="trace"></div>`);
      const cv = document.createElement('canvas');
      cv.setAttribute('aria-label', 'Trace the letter ' + q.letter);
      wrap.append(cv);
      const tip = el(`<div class="trace__hint">Draw over the letter with your finger</div>`);
      wrap.append(tip);
      root.append(wrap);

      const ctx = cv.getContext('2d');
      let size = 0, dpr = Math.min(2, window.devicePixelRatio || 1);
      let mask = null, pts = [], drawing = false, len = 0, done = false;

      function glyphFont(s) { return `800 ${Math.round(s * .72)}px "Baloo 2", Nunito, sans-serif`; }

      function resize() {
        const r = cv.getBoundingClientRect();
        size = Math.max(200, Math.round(r.width));
        cv.width = size * dpr; cv.height = size * dpr;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        // 参考字形蒙版（用于判定覆盖率）
        const off = document.createElement('canvas');
        off.width = size; off.height = size;
        const o = off.getContext('2d');
        o.font = glyphFont(size);
        o.textAlign = 'center'; o.textBaseline = 'middle';
        o.fillStyle = '#000';
        o.fillText(q.letter, size / 2, size / 2 + size * .02);
        mask = o.getImageData(0, 0, size, size).data;
        pts = []; len = 0; done = false;
        paint();
      }

      function paint() {
        ctx.clearRect(0, 0, size, size);
        ctx.font = glyphFont(size);
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        const ty = size / 2 + size * .02;
        // 字母底色 + 虚线描红引导
        ctx.fillStyle = '#ffe7b0';
        ctx.fillText(q.letter, size / 2, ty);
        ctx.setLineDash([size * .042, size * .03]);
        ctx.lineWidth = Math.max(4, size * .015);
        ctx.strokeStyle = 'rgba(178,126,66,.95)';
        ctx.strokeText(q.letter, size / 2, ty);
        ctx.setLineDash([]);
        // 已画轨迹
        if (pts.length > 1) {
          ctx.lineWidth = Math.max(12, size * .085);
          ctx.lineCap = 'round'; ctx.lineJoin = 'round';
          ctx.strokeStyle = 'rgba(59,155,240,.92)';
          ctx.beginPath();
          ctx.moveTo(pts[0][0], pts[0][1]);
          for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
          ctx.stroke();
          ctx.lineWidth = Math.max(4, size * .026);
          ctx.strokeStyle = 'rgba(255,255,255,.55)';
          ctx.stroke();
        }
      }

      function pos(e) {
        const r = cv.getBoundingClientRect();
        return [e.clientX - r.left, e.clientY - r.top];
      }

      function metrics() {
        if (!mask || !pts.length) return { inRatio: 0, cellRatio: 0, len };
        const G = 4, cells = new Set();
        const step = Math.max(2, Math.round(size / 110));
        for (let y = 0; y < size; y += step) {
          for (let x = 0; x < size; x += step) {
            if (mask[(y * size + x) * 4 + 3] > 128) cells.add(((y / size) * G | 0) + ',' + ((x / size) * G | 0));
          }
        }
        let inside = 0;
        const hit = new Map();
        pts.forEach(([x, y]) => {
          if (x < 0 || y < 0 || x >= size || y >= size) return;
          if (mask[((y | 0) * size + (x | 0)) * 4 + 3] > 128) {
            inside++;
            const k = ((y / size) * G | 0) + ',' + ((x / size) * G | 0);
            hit.set(k, (hit.get(k) || 0) + 1);
          }
        });
        let covered = 0;
        cells.forEach((k) => { if ((hit.get(k) || 0) >= 2) covered++; });
        return { inRatio: pts.length ? inside / pts.length : 0, cellRatio: cells.size ? covered / cells.size : 0, len };
      }

      cv.style.touchAction = 'none';
      cv.onpointerdown = (e) => { if (done) return; cv.setPointerCapture(e.pointerId); drawing = true; pts = [pts.concat([pos(e)])][0]; paint(); };
      cv.onpointermove = (e) => {
        if (!drawing || done) return;
        const p = pos(e);
        const last = pts[pts.length - 1];
        if (last) {
          const d = Math.hypot(p[0] - last[0], p[1] - last[1]);
          if (d < 3) return;
          len += d;
        }
        pts.push(p);
        paint();
      };
      cv.onpointerup = cv.onpointercancel = () => {
        if (!drawing) return;
        drawing = false;
        if (done) return;
        const m = metrics();
        if (m.cellRatio > .5 && m.inRatio > .5 && m.len > size * .22) {
          done = true;
          pts = pts.concat([]);
          paint();
          NS.audio.sfx('correct');
          if (q.example) {
            NS.audio.say(`${q.letter} is for ${q.example[0]}!`, { rate: .84 });
          }
          api.submit(true, cv);
        }
      };
      // 重画
      let last = 0;
      cv.addEventListener('dblclick', () => { pts = []; len = 0; paint(); });
      const ro = new ResizeObserver(() => { if (!done) { clearTimeout(last); last = setTimeout(resize, 120); } });
      ro.observe(cv);
      requestAnimationFrame(resize);
    },
    hint(q, root) {
      const cv = root.querySelector('canvas');
      if (cv) cv.animate([{ filter: 'brightness(1)' }, { filter: 'brightness(1.35)' }, { filter: 'brightness(1)' }], { duration: 700 });
    }
  };

  /* ======================= 涂色 ======================= */
  E.splash = {
    build(level, theme) {
      const qs = [];
      const paints = level.paint || theme.paintItems;
      const colors = theme.items;
      for (let i = 0; i < level.rounds; i++) {
        const paintItem = paints[i % paints.length];
        const target = level.ids[i % level.ids.length];
        const others = shuffle(colors.filter((c) => c.id !== target)).slice(0, Math.max(1, (level.choices || 4) - 1));
        const tColor = colors.find((c) => c.id === target);
        qs.push({
          type: 'splash', target, paintItem: paintItem,
          options: shuffle([tColor, ...others]).slice(0, level.choices || 4),
          prompt: `Paint the ${paintItem.en} ${target}!`
        });
      }
      return qs;
    },
    mount(q, root, api) {
      root.innerHTML = '';
      const box = el(`<div class="splash"></div>`);
      const palette = el(`<div class="splash__palette"></div>`);
      const canvas = el(`<div class="splash__canvas"></div>`);
      const artWrap = el(`<div style="position:relative;width:100%;height:100%;display:grid;place-items:center;filter:grayscale(1) brightness(1.3) contrast(.86);transition:filter .7s ease">${ART.svgItem(q.paintItem.art)}</div>`);
      artWrap.style.maxWidth = '100%';
      artWrap.querySelector('svg').style.cssText = 'width:min(100%,46vh);height:auto;max-height:100%';
      canvas.append(artWrap);
      const targetColor = (NS.data.theme('colors').items.find((c) => c.id === q.target) || {}).art || '#ef5b86';
      q.options.forEach((c) => {
        const hex = String(c.art).split(':')[1];
        const sw = el(`<button class="swatch" data-id="${c.id}" aria-label="${c.en}" style="background:radial-gradient(circle at 34% 28%, ${ART.light(hex, .55)}, ${hex} 55%, ${ART.dark(hex, .25)})"></button>`);
        sw.onclick = () => {
          NS.audio.say(c.en, { rate: .84 });
          if (c.id === q.target) {
            NS.audio.sfx('paint');
            sw.classList.add('is-on');
            artWrap.style.filter = 'none';
            artWrap.animate([{ transform: 'scale(.98)' }, { transform: 'scale(1.04)' }, { transform: 'scale(1)' }], { duration: 520, easing: 'ease-out' });
            api.submit(true, canvas);
          } else {
            sw.animate([{ transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'translateX(0)' }], { duration: 260 });
            artWrap.style.filter = 'saturate(.4) brightness(1.02)';
            api.submit(false, sw);
          }
        };
        palette.append(sw);
      });
      box.append(palette, canvas);
      root.append(box);
    },
    hint(q, root) {
      const c = root.querySelector(`[data-id="${q.target}"]`);
      if (c) c.classList.add('is-on');
    }
  };

  /* ======================= 打地鼠 ======================= */
  let WID = 0;
  const MOLE_LOOKS = [
    ['#ffc078', '#e8833a', '#fff0d6', '<path d="M150 22L120 4v36zM150 22l30-18v36z" fill="#ff4f8b"/><circle cx="150" cy="22" r="9" fill="#ff8ab4"/>'],
    ['#fff6e8', '#edd3b0', '#fff', '<path d="M88 24L82-18l22 18 16-28 16 28 22-18-6 42z" fill="#ffd52e"/><circle cx="120" cy="8" r="6" fill="#ff4f8b"/>'],
    ['#ffc4d6', '#f0849f', '#fff0f4', '<g fill="#fff"><circle cx="68" cy="6" r="12"/><circle cx="86" cy="18" r="12"/><circle cx="79" cy="39" r="12"/><circle cx="57" cy="39" r="12"/><circle cx="50" cy="18" r="12"/></g><circle cx="68" cy="24" r="11" fill="#ffd52e"/>'],
    ['#c9d2e3', '#8b97b3', '#f4f6fb', '<path d="M75 32Q80-14 120-12T165 32Z" fill="#1686f0"/><path d="M150 26q45-8 52 12l-42 2z" fill="#0d63c4"/>'],
    ['#d99a64', '#a8622f', '#f8dcb4', '<path d="M120-6Q85-32 76-6Q96 14 120-6ZM121-14Q150-40 166-16Q148 6 121-14Z" fill="#54c63a"/>'],
    ['#ffe58a', '#f2b822', '#fffbe3', '<path d="M88 30L122-28l32 58z" fill="#8b47e0"/><path d="M103 5l33 3M94 20l52 5" stroke="#ffd52e" stroke-width="7"/><circle cx="122" cy="-28" r="10" fill="#ff4f8b"/>'],
    ['#cdb4f6', '#9a74d6', '#f5edff', '<path d="M44 80C36-20 204-20 196 80" fill="none" stroke="#10b891" stroke-width="10"/><g fill="#10b891"><rect x="28" y="62" width="26" height="46" rx="13"/><rect x="186" y="62" width="26" height="46" rx="13"/></g>'],
    ['#b4ead2', '#63c29d', '#effff8', '<g fill="none" stroke="#e8442c" stroke-width="6"><circle cx="86" cy="76" r="27"/><circle cx="154" cy="76" r="27"/><path d="M113 74h14"/></g>'],
    ['#a9dcff', '#58a9e8', '#ecf8ff', '<path d="M72 30Q76-22 120-22T168 30Z" fill="#f4432c"/><rect x="66" y="22" width="108" height="16" rx="8" fill="#fff"/><circle cx="120" cy="-22" r="13" fill="#fff"/>']
  ];
  const moleEye = (x) => `<ellipse cx="${x}" cy="76" rx="16" ry="19" fill="#2a1406"/><circle cx="${x + 5}" cy="68" r="7" fill="#fff"/><circle cx="${x - 6}" cy="85" r="3.5" fill="#fff"/>`;
  const MOLE_EYES = {
    open: `<g stroke="none">${moleEye(86)}${moleEye(154)}</g>`,
    happy: '<path d="M70 82q16-24 32 0M138 82q16-24 32 0" fill="none" stroke-width="7"/>',
    dizzy: '<path d="M74 64l24 24m0-24l-24 24M142 64l24 24m0-24l-24 24" stroke-width="7"/>'
  };
  function moleSvg(shapeArt, look) {
    const f = 'wkg' + (++WID), dirt = 'wkd' + (++WID), cut = 'wkc' + (++WID);
    const [l, d, belly, hat] = MOLE_LOOKS[look % MOLE_LOOKS.length];
    return `<svg viewBox="0 -30 240 260" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
      <defs>
        <radialGradient id="${f}" cx=".4" cy=".3" r=".8"><stop stop-color="${l}"/><stop offset="1" stop-color="${d}"/></radialGradient>
        <radialGradient id="${dirt}"><stop offset=".55" stop-color="#2e1606"/><stop offset="1" stop-color="#6d3d18"/></radialGradient>
        <clipPath id="${cut}"><path d="M-20-40H260V188Q120 250-20 188Z"/></clipPath>
      </defs>
      <ellipse cx="120" cy="188" rx="116" ry="38" fill="#a86a2f" stroke="#6b3b17" stroke-width="4"/><ellipse cx="120" cy="184" rx="95" ry="25" fill="url(#${dirt})"/>
      <g clip-path="url(#${cut})"><g class="mole" stroke="#6b3b17" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
        <g fill="url(#${f})"><circle cx="52" cy="40" r="25"/><circle cx="188" cy="40" r="25"/><path d="M40 225V105C22 92 32 16 120 16S218 92 200 105V225Z"/></g>
        <g fill="#ff9fb0" stroke="none"><circle cx="52" cy="40" r="13"/><circle cx="188" cy="40" r="13"/></g>
        <ellipse cx="120" cy="108" rx="43" ry="29" fill="${belly}" stroke="none"/>
        <g fill="#ff6f91" stroke="none" opacity=".55"><ellipse cx="62" cy="105" rx="17" ry="11"/><ellipse cx="178" cy="105" rx="17" ry="11"/></g>
        <g class="eyes">${MOLE_EYES.open}</g>
        <ellipse cx="120" cy="96" rx="10" ry="7" fill="#5a2a14"/>
        <path d="M106 108q14 34 28 0z" fill="#8c2a1e"/>
        <path d="M112 108h16v10h-16zM120 108v10" fill="#fff" stroke-width="2"/>
        ${hat}
        <rect x="42" y="121" width="156" height="94" rx="22" fill="#fff"/>
        <svg x="74" y="122" width="92" height="92" viewBox="0 0 200 200" stroke="none" aria-hidden="true">${ART.item(shapeArt)}</svg>
        <g fill="url(#${f})"><ellipse cx="42" cy="168" rx="16" ry="19"/><ellipse cx="198" cy="168" rx="16" ry="19"/></g>
      </g></g>
      <path d="M4 188Q120 250 236 188Q234 229 120 228Q6 229 4 188Z" fill="#a86a2f" stroke="#6b3b17" stroke-width="4"/>
    </svg>`;
  }

  E.whack = {
    build(level, theme) {
      const pool = level.ids;
      const qs = [];
      let prev = null;
      for (let i = 0; i < level.rounds; i++) {
        let target;
        do { target = pick(pool); } while (pool.length > 1 && target === prev);
        prev = target;
        const item = itemOf(theme.id, target);
        qs.push({
          type: 'whack', target, pool,
          holes: level.holes || 9, cols: level.cols || 3, upMs: level.upMs || 1400,
          hideWords: !!level.hideWords,
          prompt: `Whack the ${item.en.toLowerCase()}!`, word: item.en
        });
      }
      return qs;
    },
    mount(q, root, api) {
      root.innerHTML = '';
      const box = el(`<div class="whack${q.hideWords ? ' whack--nowords' : ''}"></div>`);
      const field = el(`<div class="whack__field" style="--cols:${q.cols}"></div>`);
      box.append(field);
      root.append(box);

      const timers = [];
      const later = (fn, ms) => { const t = setTimeout(fn, ms); timers.push(t); return t; };
      const stopAll = () => { timers.forEach(clearTimeout); timers.length = 0; };
      const alive = () => document.contains(field);

      let holes = [];
      function setField() {
        field.style.setProperty('--rows', Math.ceil(q.holes / q.cols));
        holes = [];
        for (let i = 0; i < q.holes; i++) {
          const b = el(`<button type="button" class="whack-hole" aria-label="mole"></button>`);
          b.onclick = () => hit(b);
          field.append(b);
          holes.push(b);
        }
      }
      function fill() {
        const others = shuffle(q.pool.filter((n) => n !== q.target));
        const list = shuffle([q.target, ...others]);
        holes.forEach((h, i) => {
          const id = list[i % list.length];
          const item = itemOf(api.theme.id, id);
          h.dataset.s = id;
          h.className = 'whack-hole down';
          h.setAttribute('aria-label', 'Mole with ' + item.en);
          h.innerHTML = `<span class="whack__name">${item.en}</span>` + moleSvg(item.art, (Math.random() * MOLE_LOOKS.length) | 0);
        });
        layout();
      }
      function popUp() {
        if (!alive()) return stopAll();
        holes.forEach((h) => h.classList.remove('down'));
        NS.audio.sfx('pop');
        later(popDown, q.upMs);
      }
      function popDown() {
        if (!alive()) return stopAll();
        holes.forEach((h) => h.classList.add('down'));
        later(() => { if (!alive()) return stopAll(); fill(); popUp(); }, 300);
      }
      function layout() {
        const label = field.querySelector('.whack__name');
        if (!label || !field.clientWidth) return;
        const cs = getComputedStyle(field);
        const gap = parseFloat(cs.rowGap) || 0;
        const colGap = parseFloat(cs.columnGap) || 0;
        const rows = Math.ceil(q.holes / q.cols);
        const innerW = field.clientWidth - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0);
        const innerH = field.clientHeight - (parseFloat(cs.paddingTop) || 0) - (parseFloat(cs.paddingBottom) || 0);
        const cw = (innerW - colGap * (q.cols - 1)) / q.cols;
        const ch = (innerH - gap * (rows - 1)) / rows;
        const sw = Math.max(0, Math.min(cw, (ch - label.offsetHeight) * 240 / 260));
        field.style.setProperty('--sw', sw + 'px');
        field.style.setProperty('--sh', (sw * 260) / 240 + 'px');
      }
      let wrongs = 0;
      function showHint() {
        holes.forEach((h) => {
          if (h.dataset.s === q.target) {
            h.classList.remove('is-hint'); void h.offsetWidth;
            h.classList.add('is-hint');
          }
        });
        later(() => holes.forEach((h) => h.classList.remove('is-hint')), 2600);
      }
      function hit(h) {
        const id = h.dataset.s;
        if (!id) return;
        const item = itemOf(api.theme.id, id);
        const face = h.querySelector('.eyes');
        if (id === q.target) {
          stopAll();
          h.classList.remove('hit'); void h.offsetWidth;
          h.classList.add('hit');
          if (face) face.innerHTML = MOLE_EYES.happy;
          api.submit(true, h);
        } else {
          h.classList.remove('wrong'); void h.offsetWidth;
          h.classList.add('wrong');
          if (face) {
            face.innerHTML = MOLE_EYES.dizzy;
            later(() => { face.innerHTML = MOLE_EYES.open; }, 700);
          }
          const first = wrongs === 0;
          wrongs++;
          api.submit(false, h);
          if (first) NS.audio.say(`That's a ${item.en}. Find the ${q.word}!`, { rate: .84 });
          else showHint();
        }
      }

      setField();
      fill();
      const ro = new ResizeObserver(layout);
      ro.observe(field);
      later(popUp, 350);
    },
    hint(q, root) {
      root.querySelectorAll('.whack-hole').forEach((h) => {
        if (h.dataset.s === q.target) {
          h.classList.add('is-hint');
          setTimeout(() => h.classList.remove('is-hint'), 2600);
        }
      });
    }
  };
})(window.LLW = window.LLW || {});
