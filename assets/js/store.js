/* ==========================================================================
   store.js — 本地存档（无账号、无后端，进度只留在这台设备）
   ========================================================================== */
(function (NS) {
  const KEY = 'llw.save.v1';
  const D = NS.data;

  const blank = () => ({
    v: 1,
    stars: 0,
    best: {},          // "theme:index" -> 1..3
    stats: { plays: 0, perfect: 0, bestCombo: 0, themes: {}, words: {} },
    stickers: [],
    badges: [],
    settings: { sfx: true, motion: true, limitMin: 15 },
    daily: { date: '', played: 0, claimed: false },
    last: null
  });

  let save = blank();

  function read() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return blank();
      const s = JSON.parse(raw);
      const base = blank();
      return {
        ...base, ...s,
        stats: { ...base.stats, ...(s.stats || {}), words: { ...(s.stats && s.stats.words) } },
        settings: { ...base.settings, ...(s.settings || {}) },
        daily: { ...base.daily, ...(s.daily || {}) },
        best: s.best || {}, stickers: s.stickers || [], badges: s.badges || []
      };
    } catch (e) {
      return blank();
    }
  }

  function write() {
    try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {}
  }

  const S = (NS.store = {});
  S.get = () => save;
  S.load = () => { save = read(); return save; };
  S.save = write;

  S.totalStars = () => save.stars;
  S.levelInfo = () => D.levelOf(save.stars);
  S.starOf = (themeId, index) => save.best[themeId + ':' + index] || 0;
  S.themeStars = (themeId) => {
    const t = D.theme(themeId);
    return t.levels.reduce((sum, l) => sum + S.starOf(themeId, l.index), 0);
  };
  S.themeCleared = (themeId) => {
    const t = D.theme(themeId);
    return t.levels.every((l) => S.starOf(themeId, l.index) > 0);
  };
  S.themePerfect = (themeId) => {
    const t = D.theme(themeId);
    return t.levels.every((l) => S.starOf(themeId, l.index) === 3);
  };
  S.themesPlayed = () => Object.keys(save.stats.themes || {}).length;
  S.isUnlocked = (themeId, index) => index === 0 || S.starOf(themeId, index - 1) > 0;
  S.nextLevel = (themeId) => {
    const t = D.theme(themeId);
    const l = t.levels.find((x) => S.starOf(themeId, x.index) === 0 && S.isUnlocked(themeId, x.index));
    return l || t.levels[0];
  };
  S.completedLevels = () => Object.keys(save.best).filter((k) => save.best[k] > 0).length;

  S.ratingFor = (correctFirst, total) => {
    const acc = total ? correctFirst / total : 0;
    if (acc >= 0.9) return 3;
    if (acc >= 0.6) return 2;
    return 1;
  };

  /* 记录一关的结果，返回 {stars, rating, first, levelUp} */
  S.record = function (o) {
    const key = o.themeId + ':' + o.index;
    const first = !save.best[key];
    const rating = S.ratingFor(o.correctFirst, o.total);
    const prev = save.best[key] || 0;
    let gained = 0;
    if (first) gained = 3 + (rating === 3 ? 2 : 0);
    else if (rating > prev) gained = 1;
    if (rating > prev) save.best[key] = rating;

    const before = S.levelInfo().cur.n;
    save.stars += gained;
    save.stats.plays = (save.stats.plays || 0) + 1;
    if (rating === 3) save.stats.perfect = (save.stats.perfect || 0) + 1;
    save.stats.bestCombo = Math.max(save.stats.bestCombo || 0, o.bestCombo || 0);
    save.stats.themes[o.themeId] = (save.stats.themes[o.themeId] || 0) + 1;
    save.last = { themeId: o.themeId, index: o.index, at: Date.now() };

    // 每日进度
    const today = new Date().toISOString().slice(0, 10);
    if (save.daily.date !== today) save.daily = { date: today, played: 0, claimed: false };
    save.daily.played += 1;

    // 单词统计（易错词）
    (o.words || []).forEach((w) => {
      const rec = save.stats.words[w.id] || { seen: 0, wrong: 0 };
      rec.seen += 1;
      if (w.wrong) rec.wrong += 1;
      save.stats.words[w.id] = rec;
    });

    const unlocked = checkBadges();
    write();
    return { stars: gained, rating, first, prev, levelUp: S.levelInfo().cur.n > before, unlocked };
  };

  function checkBadges() {
    const ctx = {
      get totalStars() { return save.stars; },
      bestCombo: save.stats.bestCombo || 0,
      perfectLevels: save.stats.perfect || 0,
      themesPlayed: S.themesPlayed(),
      totalPlays: save.stats.plays || 0,
      level: S.levelInfo().cur.n,
      themeClear: (id) => S.themeCleared(id),
      anyThemeFull: () => D.themes.some((t) => S.themePerfect(t.id))
    };
    const got = [];
    D.achievements.forEach((a) => {
      if (save.badges.indexOf(a.id) < 0 && a.test(ctx)) {
        save.badges.push(a.id);
        save.stars += 5;
        got.push(a);
      }
    });
    return got;
  }
  S.checkBadges = checkBadges;

  S.daily = () => save.daily || { date: '', played: 0, claimed: false };
  S.claimDaily = function () {
    const d = S.daily();
    const today = new Date().toISOString().slice(0, 10);
    if (d.date !== today) { save.daily = { date: today, played: 0, claimed: false }; }
    if (save.daily.claimed || save.daily.played < 3) return 0;
    save.daily.claimed = true;
    save.stars += 10;
    write();
    return 10;
  };

  S.buySticker = function (id) {
    const st = D.stickers.find((s) => s.id === id);
    if (!st || save.stickers.indexOf(id) >= 0 || save.stars < st.cost) return false;
    save.stars -= st.cost;
    save.stickers.push(id);
    write();
    return true;
  };

  S.hasBadge = (id) => save.badges.indexOf(id) >= 0;

  S.setSetting = function (k, v) { save.settings[k] = v; write(); };
  S.settings = () => save.settings;

  S.weakWords = function (n) {
    const arr = Object.keys(save.stats.words || {}).map((id) => ({ id, ...save.stats.words[id] }));
    arr.sort((a, b) => b.wrong / Math.max(1, b.seen) - a.wrong / Math.max(1, a.seen));
    return arr.filter((w) => w.wrong > 0).slice(0, n || 8);
  };

  S.reset = function () { save = blank(); write(); };
  S.exportCode = function () {
    return btoa(unescape(encodeURIComponent(JSON.stringify(save))));
  };
  S.importCode = function (code) {
    try {
      const s = JSON.parse(decodeURIComponent(escape(atob(String(code).trim()))));
      if (!s || typeof s !== 'object') return false;
      save = { ...blank(), ...s };
      write();
      return true;
    } catch (e) { return false; }
  };
})(window.LLW = window.LLW || {});
