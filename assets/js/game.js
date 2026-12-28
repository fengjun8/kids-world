/* ==========================================================================
   game.js — 游戏外壳：题目循环、判题、连击、结算
   ========================================================================== */
(function (NS) {
  const D = NS.data, S = NS.store, A = NS.audio, F = NS.fx, ART = NS.art;
  const G = (NS.game = {});
  let st = null;
  const pickTxt = (a) => a[(Math.random() * a.length) | 0];
  const appRoot = () => document.getElementById('app');

  G.open = function (themeId, index) {
    const theme = D.theme(themeId);
    const dg = document.getElementById('dialog');
    if (dg) { dg.hidden = true; dg.innerHTML = ''; }
    const ro = document.querySelector('.result');
    if (ro) ro.remove();
    if (!theme) return NS.app.go('#/home');
    const level = theme.levels[index] || theme.levels[0];
    if (!S.isUnlocked(themeId, level.index)) {
      F.dialog(`<h3>🔒 Locked</h3><p>Finish the level before this one first.</p><button class="btn btn--green" data-close>OK</button>`);
      return;
    }
    const engine = NS.engines[level.engine] || NS.engines.tap;
    let questions = [];
    try { questions = engine.build(level, theme); } catch (e) { console.error(e); questions = []; }
    if (!questions.length) return NS.app.go('#/theme/' + themeId);

    st = {
      theme, level, engine, questions, qi: 0,
      correctFirst: 0, wrong: 0, combo: 0, bestCombo: 0, sessionStars: 0,
      locked: false, attempt: 0, words: [], finished: false
    };
    renderShell();
    nextQuestion();
  };

  function renderShell() {
    const t = st.theme, l = st.level;
    appRoot().classList.add('app--game');
    appRoot().innerHTML = `
      <div class="view game">
        <div class="hud">
          <button class="btn btn--icon btn--cream" id="gBack" aria-label="Back to map">${ART.icon('back')}</button>
          <div class="hud__title">${t.title}</div>
          <div class="hud__progress"><i id="gBar"></i></div>
          <div class="hud__count"><span id="gQNo">1</span> / ${st.questions.length}</div>
          <div class="pill" id="gScore">${ART.icon('star', 'ico-star')}<b>0</b></div>
          <button class="btn btn--icon btn--yellow" id="gSpk" aria-label="Listen again">${ART.icon('speaker')}</button>
        </div>
        <div class="game__arena">
          <div class="prompt"><span class="spk">${ART.icon('speaker')}</span><span id="gPrompt">Get ready!</span></div>
          <div class="game__stage" id="gStage"></div>
        </div>
        <div style="display:flex;justify-content:center;gap:10px;flex:none">
          <button class="btn btn--yellow btn--sm" id="gHint">💡 Hint</button>
        </div>
      </div>`;
    document.getElementById('gBack').onclick = () => { A.stop(); NS.app.go('#/theme/' + t.id); };
    document.getElementById('gSpk').onclick = () => speakPrompt();
    document.getElementById('gHint').onclick = hint;
    document.querySelector('#gScore b').style.fontSize = '1.15em';
  }

  function speakPrompt() {
    const q = st.questions[st.qi];
    if (!q) return;
    A.sfx('tap');
    A.say(q.prompt, { rate: .84 });
  }

  function setPrompt(txt) {
    const p = document.getElementById('gPrompt');
    if (p) p.textContent = txt;
  }

  function updateHud() {
    const bar = document.getElementById('gBar');
    const no = document.getElementById('gQNo');
    if (bar) bar.style.width = Math.round((st.qi / st.questions.length) * 100) + '%';
    if (no) no.textContent = Math.min(st.qi + 1, st.questions.length);
    const sc = document.querySelector('#gScore b');
    if (sc) sc.textContent = st.sessionStars;
  }

  function nextQuestion() {
    if (st.qi >= st.questions.length) return finish();
    const q = st.questions[st.qi];
    st.locked = false; st.attempt = 0;
    updateHud();
    setPrompt(q.prompt);
    const stage = document.getElementById('gStage');
    if (!stage) return;
    stage.innerHTML = '';
    st.engine.mount(q, stage, api(q));
    A.say(q.prompt, { rate: .84 });
  }

  function api(q) {
    return {
      theme: st.theme, level: st.level,
      speak: (t) => A.say(t),
      submit: (ok, el) => judge(ok, el, q)
    };
  }

  function judge(ok, el, q) {
    if (st.locked || st.finished) return;
    if (ok) {
      st.locked = true;
      if (st.attempt === 0) st.correctFirst++;
      st.combo++;
      st.bestCombo = Math.max(st.bestCombo, st.combo);
      st.sessionStars += st.combo >= 3 ? 2 : 1;
      A.sfx('correct');
      if (el && el.classList) el.classList.add('is-correct');
      const r = el && el.getBoundingClientRect ? el.getBoundingClientRect() : null;
      const x = r ? r.left + r.width / 2 : innerWidth / 2;
      const y = r ? r.top + r.height / 2 : innerHeight / 2;
      const praise = pickTxt(D.praise);
      F.text(x, y - (r ? r.height * .2 : 0), praise, { size: Math.min(38, innerWidth / 14 + 14) });
      if (st.combo >= 3) F.text(innerWidth / 2, innerHeight * .42, `🔥 ${st.combo} in a row!`, { size: 30, color: '#fff2b0', rise: 60 });
      updateHud();
      const word = q.word ? (q.kind === 'letter' ? 'The letter ' + q.word : q.word) : null;
      A.say(praise + (word ? ' ' + word + '!' : ''), { rate: .88 });
      setTimeout(() => {
        st.qi++;
        nextQuestion();
      }, st.engine === NS.engines.memory ? 700 : 1250);
    } else {
      st.attempt++;
      st.wrong++;
      st.combo = 0;
      A.sfx('wrong');
      if (el && el.classList && st.engine !== NS.engines.memory) {
        el.classList.add('is-wrong');
        setTimeout(() => el.classList.remove('is-wrong'), 460);
      }
      if (st.attempt >= 2) {
        hint();
        A.say("Here it is! " + String(q.prompt).replace('Find the', 'This is the'), { rate: .84 });
      } else {
        A.say(pickTxt(D.encourage), { rate: .9 });
      }
    }
  }

  function hint() {
    const q = st.questions[st.qi];
    if (!q) return;
    try { st.engine.hint(q, document.getElementById('gStage')); } catch (e) {}
  }

  /* ---------------- 结算 ---------------- */
  function finish() {
    st.finished = true;
    A.stop();
    const total = st.questions.length;
    const res = S.record({
      themeId: st.theme.id, index: st.level.index,
      correctFirst: st.correctFirst, total,
      bestCombo: st.bestCombo,
      words: []
    });
    const rating = res.rating;
    const isLast = st.level.index >= st.theme.levels.length - 1;
    const title = rating === 3 ? 'Amazing Job!' : rating === 2 ? 'Well Done!' : 'You Did It!';
    const stars = [1, 2, 3].map((i) => `<span class="st ${i <= rating ? 'on' : ''}" style="transition-delay:${i * .12}s">${ART.starSvg(i <= rating)}</span>`).join('');

    const overlay = document.createElement('div');
    overlay.className = 'result';
    overlay.innerHTML = `
      <div class="result__card card">
        ${ART.mascotSvg('result__mascot', rating === 3 ? 'cheer' : 'wave')}
        <div class="result__title">${title}</div>
        <div class="result__stars">${stars}</div>
        <div class="result__sub">You completed Level ${st.level.no}!</div>
        <div class="result__reward">${res.stars ? `${ART.icon('star')} +${res.stars} Stars` : `🎈 Practice Complete`}</div>
        <div class="result__actions">
          <button class="btn btn--purple btn--lg" id="rAgain">${ART.icon('refresh')} Play Again</button>
          ${isLast
            ? `<button class="btn btn--green btn--lg" id="rMap">Back to Map</button>`
            : `<button class="btn btn--green btn--lg" id="rNext">Next Level</button>`}
        </div>
      </div>`;
    document.body.appendChild(overlay);
    A.sfx('win');
    F.confetti(70, { y: innerHeight * .22 });
    setTimeout(() => F.rain(40), 350);
    setTimeout(() => A.say(rating === 3 ? 'Amazing job! You did it!' : 'Great job! Level complete!', { rate: .88 }), 500);

    overlay.querySelector('#rAgain').onclick = () => { overlay.remove(); G.open(st.theme.id, st.level.index); };
    const nx = overlay.querySelector('#rNext');
    if (nx) nx.onclick = () => { overlay.remove(); G.open(st.theme.id, st.level.index + 1); };
    const mp = overlay.querySelector('#rMap');
    if (mp) mp.onclick = () => { overlay.remove(); NS.app.go('#/theme/' + st.theme.id); };

    if (res.levelUp) {
      setTimeout(() => {
        const info = S.levelInfo();
        F.dialog(`<h3>🎉 Level Up!</h3><p>You are now <b>Level ${info.cur.n} · ${info.cur.title}</b></p><button class="btn btn--green" data-close>Yay!</button>`);
        A.sfx('badge');
      }, 2400);
    }
    if (res.unlocked && res.unlocked.length) {
      setTimeout(() => {
        const b = res.unlocked[0];
        F.dialog(`<h3>🏅 New Badge!</h3><p style="display:flex;flex-direction:column;align-items:center;gap:6px">
          <span style="width:90px;display:block">${ART.badgeSvg(b.kind)}</span>
          <b>${b.name}</b> · ${b.zh}</p><button class="btn btn--yellow" data-close>Collect +5 ⭐</button>`);
        A.sfx('badge');
      }, 1400);
    }
  }
})(window.LLW = window.LLW || {});
