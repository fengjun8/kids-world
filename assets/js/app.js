/* ==========================================================================
   app.js — 路由与页面：首页、主题关卡地图、奖励中心、家长区
   ========================================================================== */
(function (NS) {
  const D = NS.data, S = NS.store, A = NS.audio, F = NS.fx, ART = NS.art;
  const APP = (NS.app = {});
  const root = () => document.getElementById('app');

  /* ---------------- 路由 ---------------- */
  APP.go = function (hash) {
    if (location.hash === hash) route();
    else location.hash = hash;
  };

  function route() {
    root().classList.remove('app--game');
    const h = location.hash.replace(/^#\/?/, '');
    const [page, a, b] = h.split('/');
    if (page === 'theme' && a) return viewMap(a);
    if (page === 'play' && a) { NS.game.open(a, Number(b || 0)); return; }
    if (page === 'rewards') return viewRewards();
    if (page === 'parent') return viewParent();
    return viewHome();
  }
  window.addEventListener('hashchange', route);

  APP.boot = function () {
    S.load();
    applySettings();
    if (!location.hash) location.hash = '#/home';
    route();
    watchRest();
    registerSW();
    // 首次点击解锁音频
    const un = () => { A.unlock(); window.removeEventListener('pointerdown', un); };
    window.addEventListener('pointerdown', un);
  };

  /* ---------------- PWA / 离线缓存 ---------------- */
  let swHadController = false;
  function registerSW() {
    if (!('serviceWorker' in navigator) || location.protocol === 'file:') return;
    swHadController = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.register('./sw.js').catch(() => {});
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (swHadController) location.reload();
      swHadController = true;
    });
  }
  APP.offlineReady = function () {
    return !!(navigator.serviceWorker && navigator.serviceWorker.controller);
  };

  function applySettings() {
    const s = S.settings();
    document.documentElement.setAttribute('data-motion', s.motion === false ? 'off' : 'on');
  }

  /* ---------------- 通用片段 ---------------- */
  function starPill() {
    return `<div class="pill pill--wood" style="padding:.5em 1.1em"><span style="font-size:1.2em">⭐</span><b>${S.totalStars()}</b></div>`;
  }
  function levelPill() {
    const i = S.levelInfo();
    return `<div class="pill" style="padding:.35em .9em .35em .4em">
      <span style="width:1.9em;height:1.9em;border-radius:50%;display:grid;place-items:center;background:linear-gradient(#8fd0f5,#4f9fe0);color:#fff;font-size:.8em">${i.cur.n}</span>
      <span style="display:flex;flex-direction:column;line-height:1.05;text-align:left">
        <b style="font-size:.95em">Level ${i.cur.n}</b>
        <small style="font-size:.62em;color:#6d4f32">${i.cur.title}</small>
      </span></div>`;
  }

  /* ---------------- 首页 ---------------- */
  function viewHome() {
    const today = S.daily();
    const played = today.played || 0;
    const last = S.get().last;
    const dailyMsg = today.claimed
      ? 'See you tomorrow!'
      : played >= 3
        ? 'Reward ready! Tap to claim 10 stars'
        : `Play ${3 - played} more level${3 - played === 1 ? '' : 's'} to earn 10 stars`;

    const cards = D.themes.map((t) => {
      const done = t.levels.filter((l) => S.starOf(t.id, l.index) > 0).length;
      const pct = Math.round((done / t.levels.length) * 100);
      return `<button class="theme-card" data-theme="${t.id}" style="--c1:${t.c1};--c2:${t.c2};--t1:${t.t1};--t2:${t.t2}">
        <div class="theme-card__art">${ART.themeArtSvg(t.id)}</div>
        <div class="theme-card__ribbon">${t.title}</div>
        <div class="theme-card__foot">
          <div class="theme-card__bar"><i style="width:${pct}%"></i></div>
          <span class="theme-card__levels">${done}/${t.levels.length}</span>
          <span class="theme-card__go">${ART.icon('play')}</span>
        </div>
      </button>`;
    }).join('');

    root().innerHTML = `
      <div class="view home">
        <div class="home__top">
          <div class="brand">
            <div class="brand__mark"><i>Little</i><br><i>Learning</i><br><i>World</i></div>
            <div class="brand__sub">Listen · Play · Learn</div>
          </div>
          <div class="home__sign">
            <div style="width:clamp(58px,9vmin,96px);flex:none">${ART.mascotSvg('', 'wave')}</div>
            <div class="signboard">
              <h1>What do you want<br>to play today?</h1>
              <p>Listen, play and learn English!</p>
            </div>
          </div>
          <div class="home__stats">
            ${starPill()}${levelPill()}
          </div>
          <div class="nav">
            <button class="nav__btn" data-nav="#/home"><i>${ART.icon('home')}</i><span>Home</span></button>
            <button class="nav__btn" data-nav="#/rewards"><i>${ART.icon('gift')}</i><span>Rewards</span></button>
            <button class="nav__btn" data-nav="#/parent"><i>${ART.icon('gear')}</i><span>Parent</span></button>
          </div>
        </div>
        <div class="themes">${cards}</div>
        <div class="home__bottom">
          <div class="daily">
            <span style="font-size:clamp(18px,2.6vmin,26px)">⭐</span>
            <div class="daily__txt"><b>Daily Star Reward</b><small>${dailyMsg}</small></div>
            <div class="daily__stars">${[0, 1, 2, 3, 4].map((i) => `<span class="${i < Math.min(5, played + (today.claimed ? 2 : 0)) ? '' : 'is-off'}">★</span>`).join('')}</div>
            ${today.claimed
              ? `<span class="pill" style="background:linear-gradient(#c9f0b8,#8ad46a);border-color:#fff">Claimed ✓</span>`
              : played >= 3
                ? `<button class="btn btn--green btn--sm" id="claim">Claim +10</button>`
                : ''}
          </div>
          <button class="btn btn--purple btn--lg" data-continue>${ART.icon('play')} Continue Playing</button>
        </div>
      </div>`;

    root().querySelectorAll('[data-theme]').forEach((b) => (b.onclick = () => { A.sfx('tap'); APP.go('#/theme/' + b.dataset.theme); }));
    root().querySelectorAll('[data-nav]').forEach((b) => (b.onclick = () => { A.sfx('tap'); APP.go(b.dataset.nav); }));
    const cont = root().querySelector('[data-continue]');
    cont.onclick = () => {
      A.sfx('tap');
      const l = last && D.theme(last.themeId) ? last : null;
      if (l) { const lv = D.theme(l.themeId).levels[l.index]; APP.go('#/theme/' + l.themeId); }
      else APP.go('#/theme/' + D.themes[0].id);
    };
    const claim = root().querySelector('#claim');
    if (claim) claim.onclick = () => {
      const got = S.claimDaily();
      if (got) { A.sfx('star'); F.confetti(40, { y: innerHeight * .8 }); F.text(innerWidth / 2, innerHeight * .7, `+${got} ⭐`, { size: 40 }); }
      route();
    };
  }

  /* ---------------- 主题关卡地图 ---------------- */
  function viewMap(themeId) {
    const t = D.theme(themeId);
    if (!t) return APP.go('#/home');
    const n = t.levels.length;
    const rows = Math.ceil(n / 3);
    const nodes = t.levels.map((l, i) => {
      const row = Math.floor(i / 3);
      const inRow = i % 3;
      let col = row % 2 === 0 ? inRow : 2 - inRow;
      if (row === rows - 1 && n % 3 === 1) col = 1;
      const star = S.starOf(t.id, l.index);
      const unlocked = S.isUnlocked(t.id, l.index);
      const cls = star > 0 ? 'node--done' : unlocked ? 'node--current' : 'node--locked';
      const stars = star
        ? `<span class="node__stars">${[1, 2, 3].map((s) => `<b class="${s <= star ? 'on' : ''}">★</b>`).join('')}</span>`
        : '';
      const art = t.items[i % t.items.length].art;
      return `<button class="node ${cls}" data-i="${i}" style="left:${16 + col * 34}%;top:${((row + .5) / rows) * 100}%">
        <span class="node__art">${unlocked ? ART.svgItem(art) : ART.icon('lock')}</span>
        <span class="node__no">${l.no}</span>
        ${unlocked && !star ? '<span class="node__go">GO!</span>' : ''}${stars}
      </button>`;
    }).join('');

    root().innerHTML = `
      <div class="view map-view" style="--c1:${t.c1};--c2:${t.c2}">
        <div class="map-view__head">
          <button class="btn btn--icon btn--cream" data-back aria-label="Back">${ART.icon('back')}</button>
          <div class="theme-badge">
            <span class="ico">${ART.themeArtSvg(t.id)}</span>${t.title}
          </div>
          <div style="flex:1"></div>
          <div class="pill" style="background:linear-gradient(#ffe58a,#ffbf2e);border-color:#fff;color:#6b4402">${ART.icon('star')}<b>${S.themeStars(t.id)}</b>/${n * 3}</div>
        </div>
        <div class="map" id="map">
          <svg class="map__path" id="mapPath" aria-hidden="true"></svg>
          ${nodes}
        </div>
        <div class="map__foot">
          ${F.mascotSay(S.themeCleared(t.id) ? 'All levels done! You are a star!' : 'Complete all levels to get a special badge!')}
        </div>
      </div>`;

    root().querySelector('[data-back]').onclick = () => APP.go('#/home');
    root().querySelectorAll('.node').forEach((b) => {
      b.onclick = () => {
        const i = Number(b.dataset.i);
        if (!S.isUnlocked(t.id, i)) {
          A.sfx('wrong');
          F.dialog(`<h3>🔒 Locked</h3><p>Finish Level ${i} first, then this one opens.</p><button class="btn btn--green" data-close>OK</button>`);
          return;
        }
        A.sfx('tap');
        APP.go('#/play/' + t.id + '/' + i);
      };
    });
    requestAnimationFrame(() => drawPath(t));
    window.onresize = () => drawPath(t);
  }

  function drawPath(t) {
    const map = document.getElementById('map');
    const svg = document.getElementById('mapPath');
    if (!map || !svg) return;
    const w = map.clientWidth, h = map.clientHeight;
    const nodes = [...map.querySelectorAll('.node')].map((n) => ({
      x: (parseFloat(n.style.left) / 100) * w,
      y: (parseFloat(n.style.top) / 100) * h
    }));
    if (nodes.length < 2) { svg.innerHTML = ''; return; }
    let d = `M${nodes[0].x} ${nodes[0].y}`;
    for (let i = 1; i < nodes.length; i++) {
      const p = nodes[i - 1], c = nodes[i];
      const my = (p.y + c.y) / 2;
      d += ` C${p.x} ${my} ${c.x} ${my} ${c.x} ${c.y}`;
    }
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    svg.setAttribute('width', w);
    svg.setAttribute('height', h);
    svg.innerHTML = `
      <path d="${d}" fill="none" stroke="#ffffff" stroke-width="22" stroke-linecap="round" opacity=".5"/>
      <path d="${d}" fill="none" stroke="#ffffff" stroke-width="16" stroke-linecap="round"/>
      <path d="${d}" fill="none" stroke="var(--c1,#2f8fe0)" stroke-width="16" stroke-linecap="round" stroke-dasharray="1.5 24" opacity=".45"/>`;
  }

  /* ---------------- 奖励中心 ---------------- */
  function viewRewards() {
    const st = S.get();
    const info = S.levelInfo();
    const badges = D.achievements.map((a) => {
      const on = S.hasBadge(a.id);
      return `<div class="badge ${on ? 'is-on' : ''}">${ART.badgeSvg(a.kind)}<b style="font-size:1.05em;color:#43301f">${a.name}</b><span>${a.zh}</span></div>`;
    }).join('');
    const stickers = D.stickers.map((s) => {
      const own = st.stickers.indexOf(s.id) >= 0;
      const can = S.totalStars() >= s.cost;
      return `<button class="sticker ${own ? '' : 'is-locked'}" data-sticker="${s.id}" data-own="${own ? 1 : 0}" aria-label="${s.zh}">
        ${ART.stickerSvg(s.art)}
        ${own ? '' : `<span class="sticker__cost">⭐ ${s.cost}${can ? '' : ' 🔒'}</span>`}
      </button>`;
    }).join('');

    root().innerHTML = `
      <div class="view panel">
        <div class="panel__head">
          <button class="btn btn--icon btn--cream" data-back>${ART.icon('back')}</button>
          <h2 class="panel__title">My Rewards</h2>
          <div style="flex:1"></div>
          ${starPill()}
        </div>
        <div class="stats">
          <div class="stat">${ART.icon('star')}<b>${S.totalStars()}</b><small>Total Stars</small></div>
          <div class="stat">${ART.icon('trophy')}<b>${info.cur.n}</b><small>${info.cur.title}</small></div>
          <div class="stat">${ART.icon('play')}<b>${st.stats.plays || 0}</b><small>Games Played</small></div>
          <div class="stat">${ART.icon('check')}<b>${st.stats.perfect || 0}</b><small>Perfect Levels</small></div>
        </div>
        <div class="card" style="padding:clamp(12px,2vmin,20px)">
          <h3 style="font-size:clamp(15px,2.2vmin,20px);margin-bottom:10px">Badges</h3>
          <div class="badges">${badges}</div>
        </div>
        <div class="card" style="padding:clamp(12px,2vmin,20px)">
          <h3 style="font-size:clamp(15px,2.2vmin,20px);margin-bottom:10px">Sticker Shop</h3>
          <p style="font-size:clamp(11px,1.4vmin,14px);color:#6d4f32;margin-bottom:10px">Use your stars to collect stickers. Tap a sticker to hear its name.</p>
          <div class="stickers">${stickers}</div>
        </div>
      </div>`;

    root().querySelector('[data-back]').onclick = () => APP.go('#/home');
    root().querySelectorAll('[data-sticker]').forEach((b) => {
      b.onclick = () => {
        const id = b.dataset.sticker;
        const s = D.stickers.find((x) => x.id === id);
        const item = NS.data.theme('animals').items.concat(NS.data.theme('fruits').items, NS.data.theme('plants').items, NS.data.theme('vehicles').items, NS.data.theme('shapes').items).find((i) => s.art.endsWith(':' + i.id));
        if (b.dataset.own === '1') {
          A.say((item && item.en) || s.zh);
          F.text(innerWidth / 2, innerHeight * .5, '✨', { size: 60 });
          return;
        }
        if (S.totalStars() < s.cost) {
          A.sfx('wrong');
          F.dialog(`<h3>⭐ ${s.cost} Stars</h3><p>You need ${s.cost - S.totalStars()} more stars. Play a level to earn more!</p><button class="btn btn--green" data-close>OK</button>`);
          return;
        }
        if (S.buySticker(id)) {
          A.sfx('star'); F.confetti(40, { y: innerHeight * .6 });
          F.text(innerWidth / 2, innerHeight * .5, `+1 ${s.zh}`, { size: 38 });
          setTimeout(() => viewRewards(), 700);
        }
      };
    });
  }

  /* ---------------- 家长区 ---------------- */
  function viewParent() {
    const st = S.get();
    const info = S.levelInfo();
    root().innerHTML = `
      <div class="view panel">
        <div class="panel__head">
          <button class="btn btn--icon btn--cream" data-back>${ART.icon('back')}</button>
          <h2 class="panel__title">Parent Zone</h2>
          <div style="flex:1"></div>
          <div class="pill">👨‍👩‍👧 家长设置</div>
        </div>
        <div class="gate" id="gate">
          <div class="gate__hold" id="hold"><i></i>${ART.icon('lock')}</div>
          <div class="gate__hint">长按 3 秒解锁家长区</div>
        </div>
      </div>`;
    root().querySelector('[data-back]').onclick = () => APP.go('#/home');

    const hold = document.getElementById('hold');
    let t0 = 0, raf = 0, done = false;
    const stop = () => { cancelAnimationFrame(raf); hold.style.setProperty('--p', '0%'); };
    hold.onpointerdown = (e) => {
      if (done) return;
      e.preventDefault();
      hold.setPointerCapture(e.pointerId);
      t0 = performance.now();
      const tick = () => {
        const p = Math.min(1, (performance.now() - t0) / 3000);
        hold.querySelector('i').style.setProperty('--p', Math.round(p * 100) + '%');
        if (p >= 1) { done = true; stop(); askMath(); return; }
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    };
    hold.onpointerup = hold.onpointercancel = hold.onpointerleave = () => { if (!done) stop(); };
  }

  function askMath() {
    const a = 3 + ((Math.random() * 7) | 0), b = 4 + ((Math.random() * 6) | 0);
    const ans = a * b;
    const opts = [ans, ans + 3, ans - 4, ans + 7].sort(() => Math.random() - .5);
    F.dialog(`<h3>家长验证</h3><p>请回答：${a} × ${b} = ?</p>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
        ${opts.map((o) => `<button class="btn btn--cream" data-opt="${o}">${o}</button>`).join('')}
      </div>`, () => {});
    const r = document.getElementById('dialog');
    r.querySelectorAll('[data-opt]').forEach((b) => {
      b.onclick = () => {
        if (Number(b.dataset.opt) === ans) { r.hidden = true; r.innerHTML = ''; parentPanel(); }
        else { b.style.filter = 'saturate(.4)'; b.disabled = true; }
      };
    });
  }

  function parentPanel() {
    const s = S.settings();
    const st = S.get();
    const offlineReady = APP.offlineReady();
    const weak = S.weakWords(8);
    const weakTxt = weak.length
      ? weak.map((w) => {
          const all = D.allItems()[w.id] || {};
          return `<span class="pill" style="font-size:11px">${all.en || w.id} · ${w.wrong}/${w.seen}</span>`;
        }).join(' ')
      : '<span style="font-size:12px;color:#6d4f32">还没有易错词，继续加油！</span>';
    const rows = D.themes.map((t) => {
      const done = t.levels.filter((l) => S.starOf(t.id, l.index) > 0).length;
      return `<div class="row"><div class="row__label"><b>${t.title} · ${t.zh}</b><small>${done}/${t.levels.length} 关完成 · ${S.themeStars(t.id)} 颗星</small></div>
        <div style="width:120px;height:8px;border-radius:99px;background:#e6cfab;overflow:hidden"><i style="display:block;height:100%;width:${(done / t.levels.length) * 100}%;background:linear-gradient(90deg,#7ee07a,#3fae42)"></i></div></div>`;
    }).join('');

    root().innerHTML = `
      <div class="view panel">
        <div class="panel__head">
          <button class="btn btn--icon btn--cream" data-back>${ART.icon('back')}</button>
          <h2 class="panel__title">Parent Zone</h2>
          <div style="flex:1"></div>
          <div class="pill">👨‍👩‍👧 家长设置</div>
        </div>
        <div class="stats">
          <div class="stat">${ART.icon('star')}<b>${S.totalStars()}</b><small>总星星</small></div>
          <div class="stat">${ART.icon('trophy')}<b>Lv.${S.levelInfo().cur.n}</b><small>${S.levelInfo().cur.title}</small></div>
          <div class="stat">${ART.icon('check')}<b>${S.completedLevels()}</b><small>已完成关卡</small></div>
          <div class="stat">${ART.icon('play')}<b>${st.stats.plays || 0}</b><small>累计游玩</small></div>
        </div>
        <div class="card" style="padding:clamp(12px,2vmin,20px);display:flex;flex-direction:column;gap:8px">
          <h3 style="font-size:clamp(14px,2vmin,18px)">学习进度</h3>
          ${rows}
        </div>
        <div class="card" style="padding:clamp(12px,2vmin,20px);display:flex;flex-direction:column;gap:8px">
          <h3 style="font-size:clamp(14px,2vmin,18px)">易错词（正确率最低）</h3>
          <div style="display:flex;flex-wrap:wrap;gap:6px">${weakTxt}</div>
        </div>
        <div class="card" style="padding:clamp(12px,2vmin,20px);display:flex;flex-direction:column;gap:8px">
          <h3 style="font-size:clamp(14px,2vmin,18px)">设置</h3>
          <div class="row"><div class="row__label"><b>音效与语音</b><small>关闭后完全静音</small></div><button class="switch ${s.sfx !== false ? 'is-on' : ''}" data-set="sfx"></button></div>
          <div class="row"><div class="row__label"><b>动画效果</b><small>关闭可减少礼花与跳动</small></div><button class="switch ${s.motion !== false ? 'is-on' : ''}" data-set="motion"></button></div>
          <div class="row"><div class="row__label"><b>休息提醒</b><small>连续游玩多少分钟后提醒休息</small></div>
            <select id="limit" class="btn btn--cream" style="padding:.5em 1em">
              ${[10, 15, 20, 30].map((m) => `<option value="${m}" ${s.limitMin === m ? 'selected' : ''}>${m} 分钟</option>`).join('')}
            </select></div>
          <div class="row"><div class="row__label"><b>离线游玩</b><small>${offlineReady ? '已缓存到本机，断网也能继续玩' : '首次联网打开后会自动缓存全部内容'}</small></div>
            <span class="pill" style="font-size:12px;color:${offlineReady ? '#1d7a2a' : '#8a6a48'}">${offlineReady ? '已就绪 ✓' : '缓存中…'}</span></div>
          <div class="row"><div class="row__label"><b>安装到桌面</b><small>浏览器菜单选择「添加到主屏幕 / 安装应用」即可全屏启动</small></div>
            <span class="pill" style="font-size:12px">📱</span></div>
          <div class="row"><div class="row__label"><b>存档</b><small>换设备时可导出/导入存档码</small></div>
            <div style="display:flex;gap:6px"><button class="btn btn--cream btn--sm" id="exp">导出</button><button class="btn btn--cream btn--sm" id="imp">导入</button></div></div>
          <div class="row"><div class="row__label"><b>清除进度</b><small>会删除本机全部星星与贴纸</small></div><button class="btn btn--pink btn--sm" id="reset">清除</button></div>
        </div>
        <p style="text-align:center;font-size:11px;color:#4f6b80">Little Learning World · 第一版不收集任何个人信息，进度只保存在本设备。</p>
      </div>`;

    root().querySelector('[data-back]').onclick = () => APP.go('#/home');
    root().querySelectorAll('[data-set]').forEach((b) => {
      b.onclick = () => {
        const k = b.dataset.set;
        const cur = S.settings()[k] !== false;
        S.setSetting(k, !cur);
        b.classList.toggle('is-on', !cur);
        applySettings();
      };
    });
    document.getElementById('limit').onchange = (e) => S.setSetting('limitMin', Number(e.target.value));
    document.getElementById('exp').onclick = () => {
      const code = S.exportCode();
      F.dialog(`<h3>存档码</h3><p>复制下面的内容保存好：</p>
        <textarea style="width:100%;height:110px;border-radius:12px;border:2px solid #c9a877;padding:8px;font-size:11px" readonly>${code}</textarea>
        <button class="btn btn--green" data-close>关闭</button>`);
    };
    document.getElementById('imp').onclick = () => {
      F.dialog(`<h3>导入存档码</h3><p>粘贴后导入，会覆盖当前进度。</p>
        <textarea id="impTxt" style="width:100%;height:110px;border-radius:12px;border:2px solid #c9a877;padding:8px;font-size:11px"></textarea>
        <div style="display:flex;gap:8px;justify-content:center"><button class="btn btn--green" id="doImp">导入</button><button class="btn btn--cream" data-close>取消</button></div>`);
      document.getElementById('doImp').onclick = () => {
        const ok = S.importCode(document.getElementById('impTxt').value);
        F.dialog(`<h3>${ok ? '导入成功' : '导入失败'}</h3><p>${ok ? '进度已恢复。' : '存档码格式不正确。'}</p><button class="btn btn--green" data-close>OK</button>`, () => { if (ok) location.reload(); });
      };
    };
    document.getElementById('reset').onclick = () => {
      F.dialog(`<h3>清除全部进度？</h3><p>星星、贴纸和关卡记录都会被删除，无法恢复。</p>
        <div style="display:flex;gap:8px;justify-content:center"><button class="btn btn--pink" id="doReset">确认清除</button><button class="btn btn--cream" data-close>取消</button></div>`);
      document.getElementById('doReset').onclick = () => { S.reset(); location.hash = '#/home'; location.reload(); };
    };
  }

  /* ---------------- 休息提醒 ---------------- */
  function watchRest() {
    const started = Date.now();
    let reminded = false;
    setInterval(() => {
      const limit = (S.settings().limitMin || 15) * 60000;
      if (!reminded && Date.now() - started > limit) {
        reminded = true;
        F.dialog(`<h3>🌿 Time for a break!</h3>
          <p>You have played for ${Math.round(limit / 60000)} minutes. Rest your eyes and stretch!</p>
          <div style="display:flex;justify-content:center">${ART.mascotSvg('', 'cheer')}</div>
          <button class="btn btn--green" data-close>OK</button>`);
        A.say('Time for a break! Rest your eyes.', { rate: .86 });
      }
    }, 15000);
  }

  document.addEventListener('DOMContentLoaded', APP.boot);
})(window.LLW = window.LLW || {});
