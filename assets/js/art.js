/* ==========================================================================
   art.js — 全站统一的 SVG 插画库
   写实渲染感：统一左上主光源、材质径向渐变、镜面高光、接触阴影、环境反射。
   所有插画共用 200×200 的画布（物体居中，底部带落地阴影），便于在卡片中复用。
   ========================================================================== */
(function (NS) {
  const A = (NS.art = {});
  let UID = 0;
  const uid = () => 'llw' + (++UID);

  /* ---------- 颜色工具 ---------- */
  const hx = (h) => {
    h = h.replace('#', '');
    if (h.length === 3) h = h.split('').map((c) => c + c).join('');
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  };
  const toHex = (a) => '#' + a.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  A.dark = (c, t = 0.35) => toHex(hx(c).map((v) => v * (1 - t)));
  A.light = (c, t = 0.35) => toHex(hx(c).map((v) => v + (255 - v) * t));
  A.mix = (a, b, t = 0.5) => toHex(hx(a).map((v, i) => v + (hx(b)[i] - v) * t));

  /* ---------- 渐变构造 ---------- */
  function rad(id, light, dark, o) {
    o = o || {};
    const cx = o.cx == null ? 0.33 : o.cx, cy = o.cy == null ? 0.24 : o.cy, r = o.r || 0.85;
    return `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}" fx="${o.fx == null ? cx : o.fx}" fy="${o.fy == null ? cy : o.fy}">
      <stop offset="0" stop-color="${light}"/><stop offset=".55" stop-color="${A.mix(light, dark, .55)}"/><stop offset="1" stop-color="${dark}"/></radialGradient>`;
  }
  function lgr(id, a, b, vertical) {
    return `<linearGradient id="${id}" x1="0" y1="0" x2="${vertical ? 0 : 1}" y2="${vertical ? 1 : 0}">
      <stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
  }
  const shadow = (cx = 100, cy = 178, rx = 54, ry = 12) =>
    shadowOn ? `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#3d2a12" opacity=".26"/>` : '';
  let shadowOn = true;
  const drop = (id, dy, blur, op) =>
    `<filter id="${id}" x="-40%" y="-40%" width="180%" height="200%"><feDropShadow dx="0" dy="${dy}" stdDeviation="${blur}" flood-color="#5a3a14" flood-opacity="${op}"/></filter>`;

  /* ---------- 眼睛 / 腮红 ---------- */
  function eyes(y = 86, dx = 15, r = 7.2, look = 0) {
    return [-1, 1]
      .map(
        (s) => `<g>
      <ellipse cx="${100 + s * dx}" cy="${y}" rx="${r}" ry="${r * 1.12}" fill="#2a1a10"/>
      <circle cx="${100 + s * dx + r * .34}" cy="${y - r * .38}" r="${r * .36}" fill="#fff" opacity=".95"/>
      <circle cx="${100 + s * dx - r * .32}" cy="${y + r * .42}" r="${r * .17}" fill="#fff" opacity=".6"/>
    </g>`
      )
      .join('');
  }
  const blush = (y = 102, dx = 27) =>
    [-1, 1].map((s) => `<ellipse cx="${100 + s * dx}" cy="${y}" rx="9" ry="5.5" fill="#ff7a95" opacity=".32"/>`).join('');
  const smile = (y = 104, w = 9) => `<path d="M${100 - w} ${y}q${w} ${w * .95} ${w * 2} 0" fill="none" stroke="#7a3a1e" stroke-width="2.6" stroke-linecap="round"/>`;

  /* ---------- 卡通积木（字母 / 数字通用） ---------- */
  function block(glyph, color, lower) {
    const id = uid(), sid = uid(), hid = uid(), fid = uid();
    const d = A.dark(color, 0.34), l = A.light(color, 0.5);
    return `<defs>${lgr(id, l, color, true)}${lgr(sid, A.dark(color, .18), A.dark(color, .5), true)}${drop(fid, 8, 6, .3)}</defs>
    ${shadow(100, 180, 52, 11)}
    <g>
      <g filter="url(#${fid})" transform="translate(0 2)">
        <rect x="34" y="26" width="128" height="118" rx="20" fill="url(#${sid})"/>
        <rect x="34" y="24" width="128" height="106" rx="20" fill="url(#${id})"/>
        <rect x="34" y="24" width="128" height="118" rx="20" fill="none" stroke="${A.dark(color, .45)}" stroke-width="3" opacity=".7"/>
      </g>
      <path d="M44 44q0-10 10-10h88q10 0 10 10v18q-54 12-108 0z" fill="#fff" opacity=".3" transform="translate(0 2)"/>
      <text x="98" y="86" text-anchor="middle" dominant-baseline="central"
        font-family="Baloo 2, Nunito, sans-serif" font-weight="800"
        font-size="${lower ? 74 : 78}" fill="#fff" stroke="${A.dark(color, .42)}" stroke-width="5"
        paint-order="stroke fill" style="letter-spacing:-2px">${glyph}</text>
      <ellipse cx="72" cy="42" rx="16" ry="7" fill="#fff" opacity=".5" transform="rotate(-14 72 42)"/>
    </g>`;
  }
  A.letter = (ch, lower) => block(lower ? ch.toLowerCase() : ch.toUpperCase(), GLYPH_COLORS[ch.toUpperCase().charCodeAt(0) % GLYPH_COLORS.length], lower);
  A.number = (n) => block(String(n), GLYPH_COLORS[(Number(n) + 2) % GLYPH_COLORS.length]);
  const GLYPH_COLORS = ['#ef5b86', '#3b9bf0', '#4cb84e', '#f5a91a', '#8f66e3', '#ff8b3d', '#22b7a4', '#e8483f', '#0ea5e9', '#d946ef'];

  /* ---------- 形状（真实材质与厚度） ---------- */
  const SHAPE_D = {
    circle: null,
    square: 'M46 46h108v108H46z',
    triangle: 'M100 34l66 122H34z',
    rectangle: 'M28 62h144v76H28z',
    star: 'M100 26l21.6 46.4 50.4 6.4-37.2 33.6 9.6 49.2L100 136l-44.4 25.6 9.6-49.2L28 78.8l50.4-6.4z',
    heart: 'M100 168C36 122 22 84 44 60c20-22 48-12 56 6 8-18 36-28 56-6 22 24 8 62-56 108z',
    oval: null,
    diamond: 'M100 24l56 76-56 76-56-76z',
    pentagon: 'M100 26l66 48-25 82H59L34 74z',
    hexagon: 'M62 34h76l34 66-34 66H62L28 100z',
    octagon: 'M62 28h76l34 34v76l-34 34H62L28 138V62z',
    trapezoid: 'M62 44h76l40 108H22z',
    semicircle: 'M22 140a78 78 0 0 1 156 0z',
    cross: 'M78 30h44v48h48v44h-48v48H78v-48H30V78h48z',
    crescent: 'M132 26c-56 12-96 38-96 74s40 62 96 74c-34-18-56-40-56-74s22-56 56-74z',
    parallelogram: 'M28 52h108l36 96H64z'
  };
  const SHAPE_COLOR = {
    circle: '#3b9bf0', square: '#4cb84e', triangle: '#e8483f', rectangle: '#8f66e3', star: '#f5b60f',
    heart: '#ef5b86', oval: '#ff8b3d', diamond: '#18b6d6', pentagon: '#d946ef', hexagon: '#14b8a6',
    octagon: '#f2545b', trapezoid: '#0ea5e9', semicircle: '#f59e0b', cross: '#e11d48', crescent: '#f7c325', parallelogram: '#22c55e'
  };
  A.shape = (name) => {
    const c = SHAPE_COLOR[name] || '#3b9bf0';
    const g1 = uid(), g2 = uid(), fid = uid();
    const defs = `<defs>${rad(g1, A.light(c, .55), A.dark(c, .3))}${rad(g2, A.light(c, .85), A.mix(c, '#000', .12), { cx: .5, cy: .45, r: .5 })}${drop(fid, 7, 7, .3)}</defs>`;
    const body =
      name === 'circle'
        ? `<ellipse cx="100" cy="100" rx="72" ry="72" fill="url(#${g2})"/><ellipse cx="74" cy="66" rx="26" ry="18" fill="#fff" opacity=".45" transform="rotate(-28 74 66)"/>`
        : name === 'oval'
        ? `<ellipse cx="100" cy="100" rx="78" ry="50" fill="url(#${g2})"/><ellipse cx="70" cy="82" rx="30" ry="14" fill="#fff" opacity=".42" transform="rotate(-16 70 82)"/>`
        : `<g filter="url(#${fid})">
             <path d="${SHAPE_D[name]}" fill="url(#${g2})"/>
             <path d="${SHAPE_D[name]}" fill="none" stroke="${A.dark(c, .35)}" stroke-width="3" opacity=".55"/>
           </g>`;
    return `${defs}${shadow(100, 182, 56, 10)}<g>${body}</g>`;
  };

  /* ---------- 颜色（釉面颜料滴） ---------- */
  A.color = (hex) => {
    const id = uid();
    return `<defs>${rad(id, A.light(hex, .62), A.dark(hex, .28))}</defs>
    ${shadow(100, 176, 48, 10)}
    <g>
      <path d="M100 26c26 34 44 56 44 82a44 44 0 0 1-88 0c0-26 18-48 44-82z" fill="url(#${id})" stroke="${A.dark(hex, .3)}" stroke-width="3" opacity=".98"/>
      <ellipse cx="82" cy="86" rx="12" ry="20" fill="#fff" opacity=".55" transform="rotate(-18 82 86)"/>
      <ellipse cx="118" cy="132" rx="16" ry="8" fill="#fff" opacity=".18"/>
      <ellipse cx="100" cy="50" rx="6" ry="9" fill="#fff" opacity=".5"/>
    </g>`;
  };

  /* ---------- 水果 ---------- */
  const FRUIT = {
    apple: () => {
      const g = uid(), g2 = uid();
      return `<defs>${rad(g, '#ff7a6b', '#b01512')}${lgr(g2, '#8ad34f', '#3f8f24')}</defs>${shadow(100, 176, 50, 11)}
      <path d="M100 82C88 72 68 70 54 80 38 92 32 114 38 136 46 160 70 174 100 178 130 174 154 160 162 136 168 114 162 92 146 80 132 70 112 72 100 82z" fill="url(#${g})" stroke="#8d120f" stroke-width="2.5"/>
      <path d="M100 68c-4 10-4 22 0 34" fill="none" stroke="#a3180f" stroke-width="3" opacity=".35"/>
      <path d="M78 96c-6 14-4 30 4 42" fill="none" stroke="#fff" stroke-width="9" opacity=".24" stroke-linecap="round"/>
      <path d="M101 66c2-16 8-24 18-28" fill="none" stroke="#6d4a22" stroke-width="6" stroke-linecap="round"/>
      <path d="M108 40c14-14 34-12 38 2-16 10-30 8-38-2z" fill="url(#${g2})" stroke="#3f8f24" stroke-width="2"/>
      <ellipse cx="84" cy="84" rx="11" ry="14" fill="#fff" opacity=".3" transform="rotate(-24 84 84)"/>`;
    },
    banana: () => {
      const g = uid();
      return `<defs>${rad(g, '#ffe98a', '#e0a316', { cy: .3 })}</defs>${shadow(100, 172, 56, 10)}
      <path d="M40 62c8 52 44 84 96 82 18-1 26-10 24-22-2-10-12-14-26-13-36 3-60-20-64-50-2-12-10-18-18-16-8 2-14 10-12 19z" fill="url(#${g})" stroke="#b8820c" stroke-width="3" stroke-linejoin="round"/>
      <path d="M52 56c6 44 38 72 84 70" fill="none" stroke="#fff" stroke-width="7" opacity=".4" stroke-linecap="round"/>
      <path d="M36 54c-4-10 2-18 12-18" fill="none" stroke="#8a6314" stroke-width="6" stroke-linecap="round"/>
      <path d="M160 120c6 2 8 8 4 12" fill="none" stroke="#8a6314" stroke-width="5" stroke-linecap="round"/>`;
    },
    orange: () => {
      const g = uid(), g2 = uid();
      return `<defs>${rad(g, '#ffc35e', '#dd6d08')}${lgr(g2, '#8ad34f', '#3f8f24')}</defs>${shadow(100, 176, 52, 11)}
      <circle cx="100" cy="108" r="64" fill="url(#${g})" stroke="#c05f06" stroke-width="2.5"/>
      <g fill="#b85f06" opacity=".3"><circle cx="78" cy="94" r="2.4"/><circle cx="96" cy="82" r="2.4"/><circle cx="118" cy="96" r="2.4"/><circle cx="88" cy="126" r="2.4"/><circle cx="118" cy="130" r="2.4"/><circle cx="130" cy="112" r="2.4"/></g>
      <ellipse cx="76" cy="82" rx="16" ry="11" fill="#fff" opacity=".38" transform="rotate(-24 76 82)"/>
      <path d="M100 44c0-10 4-16 10-20" fill="none" stroke="#6d4a22" stroke-width="5" stroke-linecap="round"/>
      <path d="M106 30c12-12 30-10 34 2-14 9-27 8-34-2z" fill="url(#${g2})" stroke="#3f8f24" stroke-width="2"/>`;
    },
    strawberry: () => {
      const g = uid();
      return `<defs>${rad(g, '#ff7d84', '#bf1226')}</defs>${shadow(100, 174, 46, 10)}
      <path d="M100 174c-30-14-52-44-52-70 0-22 20-36 52-36s52 14 52 36c0 26-22 56-52 70z" fill="url(#${g})" stroke="#9c0f1e" stroke-width="2.5"/>
      <g fill="#ffe9a8" opacity=".95">${[[76, 92], [98, 84], [120, 92], [86, 114], [108, 112], [128, 112], [96, 138], [116, 136], [76, 132]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="3.2" ry="4.4" transform="rotate(-12 ${x} ${y})"/>`).join('')}</g>
      <path d="M100 68c-16 0-30-4-38-12 8-4 18-4 26 0-4-8-2-16 4-22 6 8 8 16 6 24 8-6 18-6 26-2-8 8-22 12-36 12z" fill="#4c9e34" stroke="#2f7a1f" stroke-width="2"/>
      <ellipse cx="80" cy="98" rx="8" ry="14" fill="#fff" opacity=".3" transform="rotate(-18 80 98)"/>`;
    },
    grape: () => {
      const g = uid();
      const pts = [[100, 62], [80, 84], [120, 84], [60, 106], [100, 106], [140, 106], [80, 128], [120, 128], [100, 150]];
      return `<defs>${rad(g, '#c79bf2', '#5b2b96')}</defs>${shadow(100, 176, 44, 10)}
      <path d="M100 58c0-14 4-22 12-28" fill="none" stroke="#6d4a22" stroke-width="5" stroke-linecap="round"/>
      <path d="M108 34c12-12 28-10 32 2-14 9-26 8-32-2z" fill="#4c9e34" stroke="#2f7a1f" stroke-width="2"/>
      ${pts.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="19" fill="url(#${g})" stroke="#4a2180" stroke-width="2.4"/><ellipse cx="${x - 6}" cy="${y - 7}" rx="5" ry="4" fill="#fff" opacity=".4"/>`).join('')}`;
    },
    watermelon: () => {
      const g = uid();
      return `<defs>${rad(g, '#ff7d84', '#d91f36')}</defs>${shadow(100, 178, 58, 10)}
      <path d="M28 132a72 72 0 0 1 144 0z" fill="#3f8f24" stroke="#2b6d18" stroke-width="3"/>
      <path d="M38 132a62 62 0 0 1 124 0z" fill="#eafbe0" stroke="#c9e8b4" stroke-width="2"/>
      <path d="M46 132a54 54 0 0 1 108 0z" fill="url(#${g})"/>
      <g fill="#3a1a12"><ellipse cx="76" cy="112" rx="3" ry="4.6"/><ellipse cx="100" cy="102" rx="3" ry="4.6"/><ellipse cx="124" cy="112" rx="3" ry="4.6"/><ellipse cx="88" cy="126" rx="3" ry="4.6"/><ellipse cx="112" cy="126" rx="3" ry="4.6"/></g>
      <path d="M60 108a48 48 0 0 1 34-24" fill="none" stroke="#fff" stroke-width="7" opacity=".3" stroke-linecap="round"/>`;
    },
    pineapple: () => {
      const g = uid();
      return `<defs>${rad(g, '#ffd45e', '#c47a07')}</defs>${shadow(100, 178, 44, 10)}
      <g fill="#4c9e34" stroke="#2f7a1f" stroke-width="2">
        <path d="M100 74c-8-16-10-30-6-44 10 10 14 24 12 40z"/>
        <path d="M100 74c-14-10-24-22-28-36 14 4 24 14 30 30z"/>
        <path d="M100 74c14-10 24-22 28-36-14 4-26 14-32 30z"/>
        <path d="M100 76c-18 0-32-4-42-12 14-4 28-2 40 6z"/>
        <path d="M100 76c18 0 32-4 42-12-14-4-28-2-40 6z"/>
      </g>
      <rect x="62" y="76" width="76" height="96" rx="34" fill="url(#${g})" stroke="#a9660a" stroke-width="2.5"/>
      <g stroke="#b8760c" stroke-width="1.6" opacity=".55">${[0, 1, 2, 3, 4, 5].map((i) => `<path d="M${66 + i * 11} 80L${78 + i * 11} 168"/>`).join('')}${[0, 1, 2, 3, 4, 5].map((i) => `<path d="M${134 - i * 11} 80L${122 - i * 11} 168"/>`).join('')}</g>
      <ellipse cx="82" cy="100" rx="8" ry="22" fill="#fff" opacity=".28"/>`;
    },
    pear: () => {
      const g = uid();
      return `<defs>${rad(g, '#d8ec7a', '#6f9c17')}</defs>${shadow(100, 178, 44, 10)}
      <path d="M100 46c-14 0-22 14-22 28 0 12-4 18-12 28-10 12-16 26-16 38 0 20 22 34 50 34s50-14 50-34c0-12-6-26-16-38-8-10-12-16-12-28 0-14-8-28-22-28z" fill="url(#${g})" stroke="#5c8412" stroke-width="2.5"/>
      <path d="M100 46c2-14 8-22 16-26" fill="none" stroke="#6d4a22" stroke-width="5.5" stroke-linecap="round"/>
      <path d="M108 26c12-12 28-10 32 2-14 9-26 8-32-2z" fill="#4c9e34" stroke="#2f7a1f" stroke-width="2"/>
      <ellipse cx="82" cy="104" rx="9" ry="22" fill="#fff" opacity=".3" transform="rotate(-12 82 104)"/>`;
    },
    lemon: () => {
      const g = uid();
      return `<defs>${rad(g, '#fff39a', '#e0b005')}</defs>${shadow(100, 172, 54, 10)}
      <path d="M100 62c30 0 56 18 56 42s-26 42-56 42-56-18-56-42 26-42 56-42z" fill="url(#${g})" stroke="#c99a04" stroke-width="2.5"/>
      <path d="M44 104c-6-2-10-6-8-10 4-2 8 0 10 4M156 104c6-2 10-6 8-10-4-2-8 0-10 4" fill="#e0b005"/>
      <ellipse cx="76" cy="90" rx="16" ry="9" fill="#fff" opacity=".4" transform="rotate(-16 76 90)"/>
      <g fill="#e8c00a" opacity=".45"><circle cx="92" cy="112" r="2"/><circle cx="112" cy="104" r="2"/><circle cx="106" cy="126" r="2"/></g>`;
    },
    cherry: () => {
      const g = uid();
      return `<defs>${rad(g, '#ff6b74', '#a80f1c')}</defs>${shadow(100, 176, 50, 10)}
      <path d="M100 36c-12 20-30 34-46 46M100 36c14 18 30 32 44 44" fill="none" stroke="#5da22e" stroke-width="6" stroke-linecap="round"/>
      <path d="M100 36c8-10 20-14 30-12-6 10-16 14-30 12z" fill="#4c9e34" stroke="#2f7a1f" stroke-width="2"/>
      <circle cx="60" cy="112" r="34" fill="url(#${g})" stroke="#8d0c17" stroke-width="2.5"/>
      <circle cx="140" cy="120" r="30" fill="url(#${g})" stroke="#8d0c17" stroke-width="2.5"/>
      <ellipse cx="50" cy="100" rx="10" ry="7" fill="#fff" opacity=".4" transform="rotate(-24 50 100)"/>
      <ellipse cx="131" cy="110" rx="8" ry="6" fill="#fff" opacity=".4" transform="rotate(-24 131 110)"/>`;
    }
  };

  /* ---------- 植物 ---------- */
  const PLANT = {
    flower: () => {
      const g = uid(), c = uid();
      return `<defs>${rad(g, '#ffb3d4', '#e0417f')}${rad(c, '#fff0a8', '#e8a008')}</defs>${shadow(100, 182, 40, 9)}
      <path d="M100 96v84" stroke="#4c9e34" stroke-width="8" stroke-linecap="round"/>
      <path d="M100 138c-18-4-30-14-34-28 18 0 30 10 34 28z" fill="#5cb83c" stroke="#2f7a1f" stroke-width="2"/>
      <path d="M100 158c18-4 30-14 34-28-18 0-30 10-34 28z" fill="#5cb83c" stroke="#2f7a1f" stroke-width="2"/>
      ${[0, 60, 120, 180, 240, 300].map((a) => `<ellipse cx="100" cy="56" rx="17" ry="26" fill="url(#${g})" stroke="#c2356d" stroke-width="2" transform="rotate(${a} 100 74)"/>`).join('')}
      <circle cx="100" cy="74" r="16" fill="url(#${c})" stroke="#c98a06" stroke-width="2"/>`;
    },
    tree: () => {
      const g = uid(), t = uid();
      return `<defs>${rad(g, '#8fdc5e', '#2f7a22')}${lgr(t, '#b07a3f', '#7a4c1d', true)}</defs>${shadow(100, 184, 44, 10)}
      <rect x="90" y="112" width="20" height="72" rx="8" fill="url(#${t})"/>
      <path d="M100 130l-18-12M100 148l18-12" stroke="#7a4c1d" stroke-width="6" stroke-linecap="round"/>
      <circle cx="100" cy="82" r="48" fill="url(#${g})" stroke="#2b6d18" stroke-width="2.5"/>
      <circle cx="66" cy="104" r="28" fill="url(#${g})"/><circle cx="134" cy="104" r="28" fill="url(#${g})"/>
      <ellipse cx="82" cy="62" rx="18" ry="12" fill="#fff" opacity=".28" transform="rotate(-24 82 62)"/>`;
    },
    leaf: () => {
      const g = uid();
      return `<defs>${rad(g, '#9ce46a', '#3a8a24')}</defs>${shadow(100, 178, 40, 9)}
      <path d="M100 26c46 22 62 66 44 100-18 34-56 44-88 30 0-46 20-92 44-130z" fill="url(#${g})" stroke="#2f7a1f" stroke-width="2.5"/>
      <path d="M100 30c-6 44-14 92-26 128" fill="none" stroke="#2f7a1f" stroke-width="3" opacity=".65"/>
      <g stroke="#2f7a1f" stroke-width="2" opacity=".45" fill="none"><path d="M96 62l-22 4M92 86l-26 6M88 112l-24 8M96 56l22-8M92 80l24-6"/></g>`;
    },
    seed: () => {
      const g = uid();
      return `<defs>${rad(g, '#c99a63', '#6b4318')}</defs>${shadow(100, 172, 42, 9)}
      <ellipse cx="100" cy="122" rx="40" ry="50" fill="url(#${g})" stroke="#59340f" stroke-width="2.5" transform="rotate(-12 100 122)"/>
      <path d="M100 74c0-18 2-30 8-40" fill="none" stroke="#4c9e34" stroke-width="6" stroke-linecap="round"/>
      <path d="M108 40c14-16 34-14 40 0-18 12-32 10-40 0z" fill="#5cb83c" stroke="#2f7a1f" stroke-width="2"/>
      <path d="M108 46c-14-14-32-12-38 2 16 10 30 8 38-2z" fill="#5cb83c" stroke="#2f7a1f" stroke-width="2"/>
      <ellipse cx="86" cy="108" rx="10" ry="16" fill="#fff" opacity=".25" transform="rotate(-20 86 108)"/>`;
    },
    grass: () => {
      const g = uid();
      return `<defs>${lgr(g, '#8fdc5e', '#3a8a24', true)}</defs>${shadow(100, 178, 52, 10)}
      <g fill="url(#${g})" stroke="#2f7a1f" stroke-width="2" stroke-linejoin="round">
        <path d="M100 178c-6-38-18-64-34-78 22 4 34 34 34 78z"/>
        <path d="M100 178c6-38 18-64 34-78-22 4-34 34-34 78z"/>
        <path d="M100 178c-2-46 2-82 10-102 8 26 6 62-10 102z"/>
        <path d="M92 178c-10-32-26-50-44-58 18-2 36 20 44 58z"/>
        <path d="M108 178c10-32 26-50 44-58-18-2-36 20-44 58z"/>
      </g>`;
    },
    sunflower: () => {
      const g = uid(), c = uid();
      return `<defs>${rad(g, '#ffe066', '#d99a06')}${rad(c, '#8a5a24', '#4a2a0c')}</defs>${shadow(100, 184, 40, 9)}
      <path d="M100 96v86" stroke="#4c9e34" stroke-width="9" stroke-linecap="round"/>
      <path d="M100 136c-18-4-30-16-32-30 18 2 30 12 32 30z" fill="#5cb83c" stroke="#2f7a1f" stroke-width="2"/>
      ${[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((a) => `<ellipse cx="100" cy="44" rx="11" ry="24" fill="url(#${g})" stroke="#c98a06" stroke-width="1.8" transform="rotate(${a} 100 74)"/>`).join('')}
      <circle cx="100" cy="74" r="24" fill="url(#${c})" stroke="#3a2008" stroke-width="2"/>
      <g fill="#c98a06" opacity=".6"><circle cx="92" cy="66" r="2.4"/><circle cx="106" cy="70" r="2.4"/><circle cx="98" cy="82" r="2.4"/><circle cx="110" cy="82" r="2.4"/><circle cx="88" cy="78" r="2.4"/></g>`;
    },
    rose: () => {
      const g = uid();
      return `<defs>${rad(g, '#ff8fab', '#b01943')}</defs>${shadow(100, 184, 38, 9)}
      <path d="M100 108v72" stroke="#4c9e34" stroke-width="8" stroke-linecap="round"/>
      <path d="M100 150c18-4 30-16 32-30-18 2-30 12-32 30z" fill="#5cb83c" stroke="#2f7a1f" stroke-width="2"/>
      <circle cx="100" cy="80" r="42" fill="url(#${g})" stroke="#9c1035" stroke-width="2.5"/>
      <path d="M100 46c22 0 34 14 34 30 0 18-14 30-34 30s-34-12-34-30c0-16 12-30 34-30z" fill="none" stroke="#8e0e2f" stroke-width="3" opacity=".5" transform="rotate(-10 100 76)"/>
      <path d="M100 60c12 0 20 8 20 18s-8 18-20 18-20-8-20-18 8-18 20-18z" fill="none" stroke="#8e0e2f" stroke-width="3" opacity=".45" transform="rotate(14 100 78)"/>
      <ellipse cx="82" cy="62" rx="12" ry="8" fill="#fff" opacity=".3" transform="rotate(-26 82 62)"/>`;
    },
    tulip: () => {
      const g = uid();
      return `<defs>${rad(g, '#ff9cc0', '#c31e5e')}</defs>${shadow(100, 182, 36, 9)}
      <path d="M100 108v72" stroke="#4c9e34" stroke-width="8" stroke-linecap="round"/>
      <path d="M100 132c-20-6-32-18-34-32 20 2 32 12 34 32z" fill="#5cb83c" stroke="#2f7a1f" stroke-width="2"/>
      <path d="M100 132c20-6 32-18 34-32-20 2-32 12-34 32z" fill="#5cb83c" stroke="#2f7a1f" stroke-width="2"/>
      <path d="M64 52c0-10 8-18 20-18 8 0 12 4 16 4s8-4 16-4c12 0 20 8 20 18 0 30-16 58-36 58S64 82 64 52z" fill="url(#${g})" stroke="#a5164e" stroke-width="2.5"/>
      <path d="M84 60c2 22 8 34 16 34s14-12 16-34" fill="none" stroke="#a5164e" stroke-width="2.4" opacity=".45"/>
      <ellipse cx="82" cy="54" rx="7" ry="12" fill="#fff" opacity=".32" transform="rotate(-14 82 54)"/>`;
    },
    cactus: () => {
      const g = uid(), p = uid();
      return `<defs>${rad(g, '#7ed36b', '#2c7a3a')}${lgr(p, '#e0a06a', '#a35f30', true)}</defs>${shadow(100, 184, 46, 9)}
      <path d="M64 160h72l-8 24H72z" fill="url(#${p})" stroke="#8a4a20" stroke-width="2"/>
      <rect x="82" y="60" width="36" height="106" rx="18" fill="url(#${g})" stroke="#256b32" stroke-width="2.5"/>
      <path d="M82 120c-16 0-22-8-22-22V86" fill="none" stroke="url(#${g})" stroke-width="18" stroke-linecap="round"/>
      <path d="M118 132c16 0 22-8 22-22v-14" fill="none" stroke="url(#${g})" stroke-width="18" stroke-linecap="round"/>
      <g stroke="#e9ffe0" stroke-width="2" opacity=".7"><path d="M94 78v16M106 92v18M94 118v14M106 140v12"/></g>
      <ellipse cx="92" cy="76" rx="6" ry="12" fill="#fff" opacity=".28"/>`;
    },
    sun: () => {
      const g = uid();
      return `<defs>${rad(g, '#fff6a8', '#f0a808')}</defs>
      ${[[0, 0, 1]].map(() => '').join('')}
      <g stroke="#f9c31c" stroke-width="9" stroke-linecap="round" opacity=".9">
        ${[0, 45, 90, 135, 180, 225, 270, 315].map((a) => `<path d="M100 20v-0" transform="rotate(${a} 100 100)"/><line x1="100" y1="32" x2="100" y2="12" transform="rotate(${a} 100 100)"/>`).join('')}
      </g>
      <circle cx="100" cy="100" r="46" fill="url(#${g})" stroke="#d98e06" stroke-width="3"/>
      <ellipse cx="84" cy="84" rx="14" ry="10" fill="#fff" opacity=".45" transform="rotate(-20 84 84)"/>`;
    }
  };

  /* ---------- 交通工具 ---------- */
  const wheel = (cx, cy, r) => {
    const g = uid();
    return `<defs>${rad(g, '#7d8b99', '#2c3540')}</defs>
      <circle cx="${cx}" cy="${cy}" r="${r}" fill="#242b33" stroke="#141a20" stroke-width="2"/>
      <circle cx="${cx}" cy="${cy}" r="${r * .58}" fill="url(#${g})" stroke="#98a6b4" stroke-width="2.5"/>
      <circle cx="${cx}" cy="${cy}" r="${r * .2}" fill="#c9d6e2"/>`;
  };
  const VEH = {
    car: () => {
      const g = uid();
      return `<defs>${rad(g, '#ff9a8f', '#c01f1a')}</defs>${shadow(100, 158, 74, 11)}
      <path d="M32 118q0-24 20-26h12l14-26q4-8 14-8h58q10 0 16 8l16 26h8q14 2 14 26v14q0 10-10 10H42q-10 0-10-10z" fill="url(#${g})" stroke="#8f1410" stroke-width="3"/>
      <path d="M82 66h44v26H68z" fill="#bfe6ff" stroke="#8f1410" stroke-width="2.5" opacity=".95"/>
      <path d="M132 66h20l16 26h-36z" fill="#bfe6ff" stroke="#8f1410" stroke-width="2.5" opacity=".95"/>
      <rect x="34" y="106" width="132" height="10" fill="#7d0f0c" opacity=".35"/>
      ${wheel(66, 148, 22)}${wheel(138, 148, 22)}
      <ellipse cx="60" cy="98" rx="16" ry="6" fill="#fff" opacity=".4" transform="rotate(-8 60 98)"/>`;
    },
    bus: () => {
      const g = uid();
      return `<defs>${rad(g, '#ffd45e', '#e08c05')}</defs>${shadow(100, 160, 78, 11)}
      <rect x="22" y="46" width="156" height="106" rx="16" fill="url(#${g})" stroke="#a96504" stroke-width="3"/>
      <rect x="34" y="60" width="50" height="34" rx="6" fill="#cdeaff" stroke="#a96504" stroke-width="2.5"/>
      <rect x="94" y="60" width="50" height="34" rx="6" fill="#cdeaff" stroke="#a96504" stroke-width="2.5"/>
      <rect x="154" y="60" width="18" height="34" rx="5" fill="#cdeaff" stroke="#a96504" stroke-width="2.5"/>
      <rect x="22" y="108" width="156" height="12" fill="#c97804"/>
      ${wheel(62, 154, 23)}${wheel(142, 154, 23)}
      <ellipse cx="46" cy="58" rx="16" ry="5" fill="#fff" opacity=".5"/>`;
    },
    truck: () => {
      const g = uid(), c = uid();
      return `<defs>${rad(g, '#7fb6ec', '#1f5fa8')}${lgr(c, '#eef4fb', '#c3d3e3', true)}</defs>${shadow(100, 160, 78, 11)}
      <path d="M18 66h86v76H18z" fill="url(#${c})" stroke="#8fa3b8" stroke-width="3"/>
      <path d="M108 88h44l22 28v26h-66z" fill="url(#${g})" stroke="#174b86" stroke-width="3"/>
      <rect x="118" y="94" width="34" height="22" rx="4" fill="#cdeaff" stroke="#174b86" stroke-width="2.5"/>
      ${wheel(52, 150, 21)}${wheel(96, 150, 21)}${wheel(146, 150, 21)}
      <rect x="18" y="66" width="86" height="8" fill="#fff" opacity=".5"/>`;
    },
    train: () => {
      const g = uid();
      return `<defs>${rad(g, '#69b8f0', '#155e9e')}</defs>${shadow(100, 164, 78, 10)}
      <rect x="20" y="86" width="118" height="58" rx="10" fill="url(#${g})" stroke="#0f4c83" stroke-width="3"/>
      <path d="M138 96h30l14 48h-44z" fill="url(#${g})" stroke="#0f4c83" stroke-width="3"/>
      <rect x="32" y="96" width="26" height="20" rx="4" fill="#cdeaff" stroke="#0f4c83" stroke-width="2"/>
      <rect x="68" y="96" width="26" height="20" rx="4" fill="#cdeaff" stroke="#0f4c83" stroke-width="2"/>
      <rect x="104" y="96" width="26" height="20" rx="4" fill="#cdeaff" stroke="#0f4c83" stroke-width="2"/>
      <rect x="146" y="106" width="18" height="16" rx="3" fill="#cdeaff" stroke="#0f4c83" stroke-width="2"/>
      <rect x="20" y="128" width="166" height="10" fill="#0f4c83" opacity=".35"/>
      ${wheel(56, 152, 20)}${wheel(128, 152, 20)}
      <rect x="46" y="62" width="16" height="24" rx="4" fill="#55636f"/><rect x="42" y="56" width="24" height="10" rx="5" fill="#7d8b99"/>
      <path d="M56 56c0-10 8-16 20-16" fill="none" stroke="#e2e9f1" stroke-width="6" opacity=".8"/>`;
    },
    airplane: () => {
      const g = uid();
      return `<defs>${rad(g, '#f4f8fc', '#b9c8d8')}</defs>${shadow(100, 176, 70, 9)}
      <g transform="rotate(-12 100 100)">
        <path d="M24 100h152q14 0 14 8t-14 8H24q-10 0-10-8t10-8z" fill="url(#${g})" stroke="#93a4b5" stroke-width="2.5"/>
        <path d="M92 100l-26-42h20l34 42z" fill="#dfe8f2" stroke="#93a4b5" stroke-width="2.5"/>
        <path d="M110 108l-14 40h16l22-40z" fill="#dfe8f2" stroke="#93a4b5" stroke-width="2.5"/>
        <path d="M28 86l-10-22h14l16 22z" fill="#dfe8f2" stroke="#93a4b5" stroke-width="2.5"/>
        <circle cx="132" cy="104" r="5" fill="#7fc4ef" stroke="#93a4b5" stroke-width="2"/>
        <circle cx="152" cy="104" r="5" fill="#7fc4ef" stroke="#93a4b5" stroke-width="2"/>
        <circle cx="52" cy="104" r="5" fill="#7fc4ef" stroke="#93a4b5" stroke-width="2"/>
      </g>`;
    },
    boat: () => {
      const g = uid(), w = uid();
      return `<defs>${rad(g, '#ff9a6b', '#c2470f')}${lgr(w, '#6fc6f0', '#2f7fbf', true)}</defs>
      <path d="M10 150q22 12 44 0t44 0 44 0 44 0v22H10z" fill="url(#${w})" opacity=".75"/>
      <path d="M28 116h144l-20 34H48z" fill="url(#${g})" stroke="#98350a" stroke-width="3"/>
      <rect x="86" y="44" width="8" height="74" fill="#8a5c33"/>
      <path d="M94 50l50 44H94z" fill="#fff6e8" stroke="#c9a877" stroke-width="2.5"/>
      <path d="M86 66l-34 30h34z" fill="#ffe9c9" stroke="#c9a877" stroke-width="2.5"/>
      <path d="M28 116h144" stroke="#fff" stroke-width="4" opacity=".5"/>`;
    },
    bicycle: () => {
      const g = uid();
      return `<defs>${lgr(g, '#ff6b6b', '#b81818')}</defs>
      <g fill="none" stroke="#2a3038" stroke-width="7" stroke-linecap="round">
        <circle cx="56" cy="132" r="34"/><circle cx="148" cy="132" r="34"/>
        <path d="M56 132l38-50h34l-20 50M94 82h26M118 132l-24-50M56 132h62"/>
      </g>
      <path d="M94 82h26" stroke="url(#${g})" stroke-width="9" stroke-linecap="round"/>
      <path d="M56 132l38-50" stroke="url(#${g})" stroke-width="8" stroke-linecap="round"/>
      <circle cx="56" cy="132" r="8" fill="#9fb2c4"/><circle cx="148" cy="132" r="8" fill="#9fb2c4"/>
      <path d="M120 72h18" stroke="#2a3038" stroke-width="6" stroke-linecap="round"/>`;
    },
    helicopter: () => {
      const g = uid();
      return `<defs>${rad(g, '#8fd6a8', '#1f7a44')}</defs>${shadow(100, 172, 66, 9)}
      <path d="M64 108c0-26 20-44 48-44s48 18 48 44c0 16-14 26-34 26H88c-18 0-24-10-24-26z" fill="url(#${g})" stroke="#146137" stroke-width="3"/>
      <path d="M156 96h34v14h-34z" fill="#b9e6c9" stroke="#146137" stroke-width="2.5"/>
      <circle cx="112" cy="94" r="22" fill="#cdeaff" stroke="#146137" stroke-width="3"/>
      <path d="M112 70c-10 0-16 8-16 16" fill="none" stroke="#fff" stroke-width="5" opacity=".6"/>
      <rect x="104" y="60" width="12" height="12" fill="#55636f"/>
      <path d="M18 54h176" stroke="#55636f" stroke-width="7" stroke-linecap="round"/>
      <path d="M104 60V42" stroke="#55636f" stroke-width="7"/>
      <path d="M62 150h34M120 150h20" stroke="#55636f" stroke-width="6" stroke-linecap="round"/>`;
    },
    firetruck: () => {
      const g = uid();
      return `<defs>${rad(g, '#ff8f7a', '#b81a10')}</defs>${shadow(100, 162, 80, 11)}
      <rect x="16" y="72" width="106" height="70" rx="8" fill="url(#${g})" stroke="#8f120c" stroke-width="3"/>
      <path d="M122 88h36l20 26v28h-56z" fill="url(#${g})" stroke="#8f120c" stroke-width="3"/>
      <rect x="130" y="94" width="30" height="20" rx="4" fill="#cdeaff" stroke="#8f120c" stroke-width="2.5"/>
      <rect x="16" y="86" width="106" height="8" fill="#fff" opacity=".45"/>
      <rect x="24" y="126" width="90" height="5" fill="#fff" opacity=".35"/>
      <rect x="118" y="70" width="34" height="10" rx="5" fill="#d94a3d"/>
      ${wheel(52, 152, 20)}${wheel(96, 152, 20)}${wheel(150, 152, 20)}
      <path d="M60 100h34v30H60z" fill="#fff" opacity=".25"/>`;
    },
    ambulance: () => {
      const g = uid();
      return `<defs>${rad(g, '#fffdf6', '#cfd8e0')}</defs>${shadow(100, 162, 78, 11)}
      <rect x="16" y="72" width="106" height="70" rx="8" fill="url(#${g})" stroke="#9aa8b6" stroke-width="3"/>
      <path d="M122 88h40l18 26v28h-58z" fill="url(#${g})" stroke="#9aa8b6" stroke-width="3"/>
      <rect x="130" y="94" width="30" height="20" rx="4" fill="#cdeaff" stroke="#9aa8b6" stroke-width="2.5"/>
      <rect x="56" y="86" width="10" height="34" fill="#e8483f"/><rect x="44" y="98" width="34" height="10" fill="#e8483f"/>
      <rect x="18" y="126" width="102" height="6" fill="#e8483f" opacity=".8"/>
      ${wheel(52, 152, 20)}${wheel(96, 152, 20)}${wheel(150, 152, 20)}
      <rect x="118" y="68" width="26" height="8" rx="4" fill="#e8483f" opacity=".9"/>`;
    }
  };

  /* ---------- 动物 ---------- */
  function beast(o) {
    const g = uid(), b = uid(), m = uid();
    const fur = o.fur, furD = o.fur2 || A.dark(o.fur, .3), belly = o.belly || A.light(o.fur, .55);
    return `${shadow(100, 184, 46, 10)}
    <defs>${rad(g, A.light(fur, .5), furD)}${rad(b, A.light(belly, .5), A.dark(belly, .18))}${rad(m, '#fff6ea', '#e6c9a8')}</defs>
    <g>
      ${o.body === false ? '' : `<ellipse cx="100" cy="146" rx="48" ry="40" fill="url(#${g})" stroke="${A.dark(furD, .3)}" stroke-width="2.5"/>
        <ellipse cx="100" cy="152" rx="30" ry="26" fill="url(#${b})" opacity=".95"/>`}
      ${o.ears || ''}
      <circle cx="100" cy="86" r="45" fill="url(#${g})" stroke="${A.dark(furD, .3)}" stroke-width="2.5"/>
      ${o.head || ''}
      ${o.muzzle === false ? '' : `<ellipse cx="100" cy="106" rx="24" ry="17" fill="url(#${m})" opacity=".95"/>`}
      ${o.face || ''}
      ${eyes(o.eyeY || 82, o.eyeDx || 16, o.eyeR || 7.4)}
      ${blush(o.blushY || 100, o.blushDx || 28)}
      ${o.muzzle === false ? '' : `<ellipse cx="100" cy="99" rx="5.4" ry="4" fill="#4a2516"/><path d="M100 103v4M94 110q6 6 12 0" fill="none" stroke="#8a5230" stroke-width="2.4" stroke-linecap="round"/>`}
    </g>`;
  }

  const ANIMAL = {
    cat: () =>
      beast({
        fur: '#f2b06a', fur2: '#b87333', belly: '#fff3dd',
        ears: `<path d="M64 54L54 16l34 16zM136 54l10-38-34 16z" fill="#f2b06a" stroke="#a86a2f" stroke-width="2.5"/>
               <path d="M70 48l-6-20 18 9zM130 48l6-20-18 9z" fill="#ffb7c9" opacity=".9"/>`,
        head: `<g stroke="#a05f22" stroke-width="5" stroke-linecap="round" opacity=".6"><path d="M62 70h18M120 70h18M64 82h12M124 82h12"/></g>`,
        face: `<path d="M52 96h28M148 96h-28" stroke="#fff" stroke-width="3" opacity=".5" stroke-linecap="round"/>`
      }),
    dog: () =>
      beast({
        fur: '#d69a5e', fur2: '#8f5524', belly: '#f7e2c6',
        ears: `<ellipse cx="58" cy="72" rx="18" ry="32" fill="#8f5524" stroke="#6d3f18" stroke-width="2.5" transform="rotate(14 58 72)"/>
               <ellipse cx="142" cy="72" rx="18" ry="32" fill="#8f5524" stroke="#6d3f18" stroke-width="2.5" transform="rotate(-14 142 72)"/>`,
        face: `<ellipse cx="100" cy="92" rx="12" ry="8" fill="#3a2010" opacity=".9"/><path d="M100 100v6" stroke="#8a5230" stroke-width="2.4"/>`
      }),
    lion: () =>
      beast({
        fur: '#f7c26a', fur2: '#c2761c', belly: '#fff0d4',
        ears: `<circle cx="60" cy="58" r="13" fill="#e8a06a"/><circle cx="140" cy="58" r="13" fill="#e8a06a"/>`,
        head: `<path d="M100 26c40 0 62 26 62 56s-24 58-62 58-62-28-62-58 22-56 62-56z" fill="none" stroke="#b5651a" stroke-width="9" opacity=".35"/>`,
        face: `<path d="M46 74q-8 20 4 34M154 74q8 20-4 34" fill="none" stroke="#b5651a" stroke-width="6" opacity=".45"/>`
      }),
    tiger: () =>
      beast({
        fur: '#f7a93c', fur2: '#c46a06', belly: '#fff3dc',
        ears: `<circle cx="60" cy="56" r="14" fill="#f0a04a" stroke="#b5651a" stroke-width="2"/><circle cx="140" cy="56" r="14" fill="#f0a04a" stroke="#b5651a" stroke-width="2"/>`,
        head: `<g stroke="#3a2110" stroke-width="7" stroke-linecap="round" opacity=".85">
          <path d="M100 44v14M78 48l-4 12M122 48l4 12M62 84h16M138 84h-16"/></g>`,
        face: `<ellipse cx="100" cy="96" rx="13" ry="9" fill="#c96a2a" opacity=".55"/>`
      }),
    elephant: () =>
      beast({
        fur: '#a9bdd4', fur2: '#6b8199', belly: '#dbe8f5',
        ears: `<ellipse cx="48" cy="86" rx="28" ry="34" fill="#9db2ca" stroke="#5f748c" stroke-width="2.5"/>
               <ellipse cx="152" cy="86" rx="28" ry="34" fill="#9db2ca" stroke="#5f748c" stroke-width="2.5"/>`,
        muzzle: false,
        head: `<path d="M100 116c-2 20 4 32 14 38 8 5 18 2 18-6 0-6-6-6-9-10" fill="none" stroke="#8ba0b8" stroke-width="20" stroke-linecap="round"/>
               <ellipse cx="118" cy="142" rx="14" ry="10" fill="#93a9c1" stroke="#5f748c" stroke-width="2.5"/>`,
        face: `<ellipse cx="100" cy="96" rx="16" ry="11" fill="#c3d6ea" opacity=".9"/>`
      }),
    monkey: () =>
      beast({
        fur: '#b07b4a', fur2: '#7a4a20', belly: '#f0cf9e',
        ears: `<circle cx="54" cy="88" r="18" fill="#d9a06a" stroke="#8a5524" stroke-width="2.5"/><circle cx="146" cy="88" r="18" fill="#d9a06a" stroke="#8a5524" stroke-width="2.5"/>`,
        face: `<ellipse cx="100" cy="94" rx="32" ry="28" fill="#f2d3ac" stroke="#c99a62" stroke-width="2"/>`,
        muzzle: false,
        head: `<ellipse cx="100" cy="94" rx="32" ry="28" fill="#f2d3ac"/>`
      }),
    giraffe: () =>
      beast({
        fur: '#f6d06a', fur2: '#c9931f', belly: '#fdf2cf', body: false,
        ears: `<ellipse cx="58" cy="50" rx="12" ry="18" fill="#e8b84a" stroke="#b28418" stroke-width="2" transform="rotate(24 58 50)"/>
               <ellipse cx="142" cy="50" rx="12" ry="18" fill="#e8b84a" stroke="#b28418" stroke-width="2" transform="rotate(-24 142 50)"/>
               <path d="M88 32l-4-16M112 32l4-16" stroke="#b28418" stroke-width="5" stroke-linecap="round"/>
               <circle cx="82" cy="14" r="6" fill="#8a5a12"/><circle cx="118" cy="14" r="6" fill="#8a5a12"/>`,
        head: `<g fill="#c9931f" opacity=".6"><ellipse cx="74" cy="76" rx="8" ry="10"/><ellipse cx="126" cy="76" rx="8" ry="10"/><ellipse cx="100" cy="58" rx="7" ry="9"/></g>`,
        face: ''
      }),
    zebra: () =>
      beast({
        fur: '#f7f8fb', fur2: '#cdd3de', belly: '#ffffff', body: false,
        ears: `<path d="M64 52l-10-34 30 18zM136 52l10-34-30 18z" fill="#f2f4f9" stroke="#8d94a5" stroke-width="2.5"/>
               <path d="M70 46l-6-20 18 10zM130 46l6-20-18 10z" fill="#ffc2d0" opacity=".8"/>`,
        head: `<path d="M100 40c-14 0-24 4-30 12 10 2 20 4 30 4s20-2 30-4c-6-8-16-12-30-12z" fill="#3a3f4a"/>
               <g stroke="#33383f" stroke-width="7" stroke-linecap="round" opacity=".85">
                 <path d="M58 74l14 6M62 92l12 4M142 74l-14 6M138 92l-12 4"/></g>`,
        muzzle: false,
        face: `<ellipse cx="100" cy="104" rx="26" ry="18" fill="#e6e9f0" stroke="#b9bfcb" stroke-width="2"/>
               <ellipse cx="89" cy="102" rx="3.6" ry="4.6" fill="#5a606b"/><ellipse cx="111" cy="102" rx="3.6" ry="4.6" fill="#5a606b"/>`
      }),
    rabbit: () =>
      beast({
        fur: '#f4eef0', fur2: '#c9bcc4', belly: '#fff',
        ears: `<ellipse cx="76" cy="34" rx="14" ry="34" fill="#f4eef0" stroke="#c0b2bb" stroke-width="2.5" transform="rotate(-10 76 34)"/>
               <ellipse cx="124" cy="34" rx="14" ry="34" fill="#f4eef0" stroke="#c0b2bb" stroke-width="2.5" transform="rotate(10 124 34)"/>
               <ellipse cx="76" cy="34" rx="7" ry="24" fill="#ffb7c9" transform="rotate(-10 76 34)"/>
               <ellipse cx="124" cy="34" rx="7" ry="24" fill="#ffb7c9" transform="rotate(10 124 34)"/>`,
        face: `<ellipse cx="100" cy="99" rx="4.6" ry="3.6" fill="#e2708f"/>`
      }),
    cow: () =>
      beast({
        fur: '#fdfaf3', fur2: '#d9d2c4', belly: '#fff',
        ears: `<ellipse cx="52" cy="70" rx="14" ry="9" fill="#f2b0b0" stroke="#c98a8a" stroke-width="2"/>
               <ellipse cx="148" cy="70" rx="14" ry="9" fill="#f2b0b0" stroke="#c98a8a" stroke-width="2"/>
               <path d="M74 46q-10-14 2-22M126 46q10-14-2-22" fill="none" stroke="#c9b48a" stroke-width="6" stroke-linecap="round"/>`,
        head: `<ellipse cx="72" cy="66" rx="14" ry="10" fill="#3a3a3a" opacity=".8"/><ellipse cx="128" cy="80" rx="10" ry="8" fill="#3a3a3a" opacity=".6"/>`,
        face: `<ellipse cx="100" cy="104" rx="26" ry="18" fill="#f7c9c9"/>`
      }),
    pig: () =>
      beast({
        fur: '#ffb3c1', fur2: '#e07a90', belly: '#ffe0e6',
        ears: `<path d="M62 52l-2-30 26 14zM138 52l2-30-26 14z" fill="#ffa3b4" stroke="#d9708a" stroke-width="2.5"/>`,
        muzzle: false,
        face: `<ellipse cx="100" cy="106" rx="24" ry="17" fill="#ff9fb2" stroke="#e07a90" stroke-width="2.5"/>
               <ellipse cx="92" cy="106" rx="3.4" ry="4.6" fill="#c9546f"/><ellipse cx="108" cy="106" rx="3.4" ry="4.6" fill="#c9546f"/>`
      }),
    duck: () =>
      beast({
        fur: '#ffd84d', fur2: '#e0a80a', belly: '#fff2b8', body: false,
        ears: `<path d="M100 44c-6-10-2-18 6-18s12 8 6 18z" fill="#ffc21a" stroke="#c98a06" stroke-width="2"/>`,
        muzzle: false,
        face: `<path d="M84 104q16 18 32 0z" fill="#f59a0a" stroke="#c47404" stroke-width="2.5" stroke-linejoin="round"/>
               <ellipse cx="100" cy="106" rx="13" ry="8" fill="#ffb020"/>`
      })
  };

  /* ---------- 写实照片素材（水果 / 交通工具 / 动物 / 植物） ---------- */
  const RASTER = {};
  ['apple', 'banana', 'orange', 'strawberry', 'grape', 'watermelon', 'pineapple', 'pear', 'lemon', 'cherry']
    .forEach((k) => (RASTER['fruit:' + k] = 'assets/img/' + k + '.webp'));
  ['car', 'bus', 'truck', 'train', 'airplane', 'boat', 'bicycle', 'helicopter', 'firetruck', 'ambulance']
    .forEach((k) => (RASTER['veh:' + k] = 'assets/img/' + k + '.webp'));
  ['cat', 'cow', 'dog', 'duck', 'elephant', 'giraffe', 'lion', 'monkey', 'pig', 'rabbit', 'tiger', 'zebra']
    .forEach((k) => (RASTER['animal:' + k] = 'assets/img/' + k + '.webp'));
  ['flower', 'tree', 'leaf', 'seed', 'grass', 'sunflower', 'rose', 'tulip', 'cactus', 'sun']
    .forEach((k) => (RASTER['plant:' + k] = 'assets/img/' + k + '.webp'));

  /* ---------- 物品分发 ---------- */
  A.item = function (key) {
    if (RASTER[key]) {
      // 写实照片：统一等比放进 200×200 画布
      return `<image href="${RASTER[key]}" x="5" y="5" width="190" height="190" preserveAspectRatio="xMidYMid meet"/>`;
    }
    const [type, a] = String(key).split(':');
    if (type === 'letter') return A.letter(a, false);
    if (type === 'letterLower') return A.letter(a, true);
    if (type === 'num') return A.number(a);
    if (type === 'shape') return A.shape(a);
    if (type === 'color') return A.color(a);
    if (type === 'fruit' && FRUIT[a]) return FRUIT[a]();
    if (type === 'plant' && PLANT[a]) return PLANT[a]();
    if (type === 'veh' && VEH[a]) return VEH[a]();
    if (type === 'animal' && ANIMAL[a]) return ANIMAL[a]();
    return A.shape('circle');
  };
  A.svgItem = function (key, cls) {
    return `<svg viewBox="0 0 200 200" class="${cls || ''}" preserveAspectRatio="xMidYMid meet" aria-hidden="true">${A.item(key)}</svg>`;
  };

  /* ---------- 吉祥物：小熊 Momo ---------- */
  A.mascot = function (pose) {
    pose = pose || 'wave';
    const g = uid(), b = uid(), ov = uid(), gl = uid();
    const armL =
      pose === 'cheer'
        ? `<path d="M58 128c-18-10-28-30-24-46" fill="none" stroke="#8a5426" stroke-width="20" stroke-linecap="round"/><circle cx="34" cy="78" r="14" fill="#a9682f"/>`
        : pose === 'point'
        ? `<path d="M62 132c-14 2-26-6-30-20" fill="none" stroke="#8a5426" stroke-width="20" stroke-linecap="round"/><circle cx="32" cy="108" r="13" fill="#a9682f"/>`
        : `<path d="M62 136c-12 6-24 2-30-8" fill="none" stroke="#8a5426" stroke-width="20" stroke-linecap="round"/><circle cx="32" cy="124" r="13" fill="#a9682f"/>`;
    const armR =
      pose === 'cheer'
        ? `<path d="M142 128c18-10 28-30 24-46" fill="none" stroke="#8a5426" stroke-width="20" stroke-linecap="round"/><circle cx="166" cy="78" r="14" fill="#a9682f"/>`
        : pose === 'wave'
        ? `<path d="M142 128c18-6 26-24 22-42" fill="none" stroke="#8a5426" stroke-width="20" stroke-linecap="round"/><circle cx="164" cy="82" r="14" fill="#a9682f"/>`
        : `<path d="M138 136c12 6 24 2 30-8" fill="none" stroke="#8a5426" stroke-width="20" stroke-linecap="round"/><circle cx="168" cy="124" r="13" fill="#a9682f"/>`;
    return `<defs>
      ${rad(g, '#c98a4f', '#7a4519')}
      ${rad(b, '#f5d9b0', '#d9ab74')}
      ${lgr(ov, '#4f8fdc', '#2c5fa8', true)}
      ${rad(gl, '#fff', '#fff', { r: .6 })}
    </defs>
    <g stroke="#5c3512" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
      <ellipse cx="100" cy="196" rx="56" ry="12" fill="#3d2a12" opacity=".26" stroke="none"/>
      ${armL}${armR}
      <ellipse cx="100" cy="150" rx="52" ry="46" fill="url(#${g})"/>
      <path d="M62 132q38 16 76 0l8 55q-46 12-92 0z" fill="url(#${ov})"/>
      <path d="M76 130l6 34M124 130l-6 34" stroke="#2c5fa8" stroke-width="10"/>
      <circle cx="82" cy="136" r="6" fill="#ffd23f"/>
      <circle cx="118" cy="136" r="6" fill="#ffd23f"/>
      <ellipse cx="100" cy="160" rx="26" ry="22" fill="url(#${b})" stroke="none" opacity=".9"/>
      <circle cx="100" cy="88" r="44" fill="url(#${g})"/>
      <circle cx="62" cy="52" r="18" fill="url(#${g})"/><circle cx="138" cy="52" r="18" fill="url(#${g})"/>
      <circle cx="62" cy="52" r="9" fill="#ff9fb0" stroke="none"/><circle cx="138" cy="52" r="9" fill="#ff9fb0" stroke="none"/>
      <ellipse cx="100" cy="99" rx="24" ry="18" fill="url(#${b})" stroke="none"/>
      <g stroke="none">
        <ellipse cx="84" cy="82" rx="7.5" ry="8.6" fill="#2a1a10"/><circle cx="86.5" cy="79" r="3" fill="#fff"/>
        <ellipse cx="116" cy="82" rx="7.5" ry="8.6" fill="#2a1a10"/><circle cx="118.5" cy="79" r="3" fill="#fff"/>
        <ellipse cx="70" cy="98" rx="9" ry="5.5" fill="#ff7a95" opacity=".38"/><ellipse cx="130" cy="98" rx="9" ry="5.5" fill="#ff7a95" opacity=".38"/>
      </g>
      <ellipse cx="100" cy="93" rx="6.4" ry="4.6" fill="#4a2516"/>
      <path d="M100 98v4M92 106q8 8 16 0" fill="none" stroke="#8a5230" stroke-width="2.6"/>
    </g>`;
  };
  A.mascotSvg = (cls, pose) => `<svg viewBox="0 0 200 210" class="${cls || 'mascot'}" aria-hidden="true">${A.mascot(pose)}</svg>`;

  /* ---------- 主题主视觉（卡片插画） ---------- */
  const place = (key, x, y, s, rot) => {
    shadowOn = false;
    const g = A.item(key);
    shadowOn = true;
    return `<g transform="translate(${x} ${y}) scale(${s})${rot ? ` rotate(${rot} 100 100)` : ''}">${g}</g>`;
  };
  A.themeArt = function (id) {
    switch (id) {
      case 'letters':
        return `<g>${place('letter:A', -4, 8, .62, -12)}${place('letter:B', 52, -2, .7)}${place('letter:C', 108, 12, .62, 12)}</g>`;
      case 'numbers':
        return `<g>${place('num:1', -2, 10, .6, -10)}${place('num:2', 54, -4, .68)}${place('num:3', 110, 10, .6, 10)}</g>`;
      case 'shapes':
        return `<g>${place('shape:circle', -6, 4, .52)}${place('shape:triangle', 52, 0, .56)}${place('shape:square', 112, 8, .5, 8)}</g>`;
      case 'colors':
        return `<g>${place('color:#ef5b86', -4, 6, .5)}${place('color:#3b9bf0', 50, 0, .5)}${place('color:#ffc933', 104, 8, .5)}${place('color:#4cb84e', 66, 44, .42)}</g>`;
      case 'vehicles':
        return `<g>${place('veh:car', -14, 6, .56)}${place('veh:bus', 74, 10, .5)}</g>`;
      case 'fruits':
        return `<g>${place('fruit:apple', -6, 4, .58)}${place('fruit:banana', 54, 2, .56, -10)}${place('fruit:strawberry', 106, 16, .46)}</g>`;
      case 'plants':
        return `<g>${place('plant:sunflower', 4, 2, .58)}${place('plant:leaf', 74, 12, .52, -8)}${place('plant:rose', 132, 20, .44)}</g>`;
      case 'animals':
        return `<g>${place('animal:lion', -10, 4, .58)}${place('animal:rabbit', 58, 14, .46)}${place('animal:elephant', 108, 10, .5)}</g>`;
      default:
        return '';
    }
  };
  A.themeArtSvg = (id) => `<svg viewBox="0 0 200 140" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${A.themeArt(id)}</svg>`;

  /* ---------- 图标 ---------- */
  const ICON = {
    star: '<path d="M12 2.5l2.9 6.2 6.8.9-5 4.7 1.3 6.7L12 17.8 6 21l1.3-6.7-5-4.7 6.8-.9z"/>',
    home: '<path d="M12 3l9 7.6V21h-6v-6H9v6H3V10.6z"/>',
    gift: '<path d="M4 10h16v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM3 7h18v3H3zM12 7V4.6A2.3 2.3 0 1 0 9.7 7zM12 7h2.3A2.3 2.3 0 1 1 12 4.6z"/>',
    gear: '<path d="M12 8.4a3.6 3.6 0 1 0 0 7.2 3.6 3.6 0 0 0 0-7.2zM21 13.6l-2.2.5a7 7 0 0 1-.9 2.1l1.3 1.9-2.1 2.1-1.9-1.3a7 7 0 0 1-2.1.9L12.6 22h-1.2l-.5-2.2a7 7 0 0 1-2.1-.9l-1.9 1.3-2.1-2.1 1.3-1.9a7 7 0 0 1-.9-2.1L3 13.6v-1.2l2.2-.5a7 7 0 0 1 .9-2.1L4.8 7.9l2.1-2.1 1.9 1.3a7 7 0 0 1 2.1-.9L11.4 4h1.2l.5 2.2a7 7 0 0 1 2.1.9l1.9-1.3 2.1 2.1-1.3 1.9a7 7 0 0 1 .9 2.1l2.2.5z"/>',
    back: '<path d="M14.5 4.5L7 12l7.5 7.5 2-2L11 12l5.5-5.5z"/>',
    speaker: '<path d="M4 9h3.5L13 4.5v15L7.5 15H4zM16 8.4a5 5 0 0 1 0 7.2l1.5 1.5a7 7 0 0 0 0-10.2z"/>',
    play: '<path d="M8 4.5l11 7.5-11 7.5z"/>',
    sound: '<path d="M4 9h3.5L13 4.5v15L7.5 15H4zM17 8a6 6 0 0 1 0 8l-1.4-1.4a4 4 0 0 0 0-5.2z"/>',
    chart: '<path d="M4 20V10h4v10zM10 20V4h4v16zM16 20v-7h4v7z"/>',
    info: '<path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 5.2a1.4 1.4 0 1 1 0 2.8 1.4 1.4 0 0 1 0-2.8zM10.8 11h2.4v7h-2.4z"/>',
    lock: '<path d="M6 10V8a6 6 0 0 1 12 0v2h1.5v10h-15V10zm2.5 0h7V8a3.5 3.5 0 0 0-7 0z"/>',
    check: '<path d="M9.6 17.2l-5-5 1.9-1.9 3.1 3.1 7.9-7.9 1.9 1.9z"/>',
    trophy: '<path d="M7 3h10v3h3v2a4 4 0 0 1-4 4h-.3A6 6 0 0 1 13 16v2h3v3H8v-3h3v-2a6 6 0 0 1-2.7-4H8a4 4 0 0 1-4-4V6h3zm0 4H6a2 2 0 0 0 2 2zm10 0V7a2 2 0 0 1-2 2z"/>',
    medal: '<path d="M7 2l5 7-2.5 2L4 3.5zM17 2l-5 7 2.5 2L20 3.5zM12 10a6 6 0 1 0 0 12 6 6 0 0 0 0-12zm0 3l1 2h2l-1.6 1.4.6 2.2L12 17.4 9.9 18.6l.6-2.2L9 15h2z"/>',
    refresh: '<path d="M12 5V2L7 6l5 4V7a5 5 0 1 1-5 5H5a7 7 0 1 0 7-7z"/>'
  };
  A.icon = function (name, cls) {
    return `<svg viewBox="0 0 24 24" class="${cls || ''}" fill="currentColor" aria-hidden="true">${ICON[name] || ''}</svg>`;
  };
  A.starSvg = function (on) {
    const g = uid();
    return `<svg viewBox="0 0 100 100" aria-hidden="true"><defs>${rad(g, on === false ? '#e6dbc6' : '#fff3a8', on === false ? '#b9ab92' : '#e8a008', { cx: .4, cy: .28, r: .8 })}</defs>
      <path d="M50 6l12.5 26.5 29 3.6-21.4 19.8 5.4 28.7L50 70.7 24.5 84.6l5.4-28.7L8.5 36.1l29-3.6z"
        fill="url(#${g})" stroke="${on === false ? '#a8997e' : '#c47f04'}" stroke-width="4" stroke-linejoin="round"/>
      <path d="M34 30l10-14 6 14z" fill="#fff" opacity=".6"/></svg>`;
  };
  A.badgeSvg = function (kind) {
    const g = uid();
    const c = { first: '#ffd23f', abc: '#ef5b86', rainbow: '#8f66e3', animal: '#4cb84e', speed: '#3b9bf0', perfect: '#22b7a4', explorer: '#ff8b3d', collector: '#e8483f', nature: '#7cc63f', champion: '#f5a91a' }[kind] || '#ffc933';
    return `<svg viewBox="0 0 100 100" aria-hidden="true"><defs>${rad(g, A.light(c, .55), A.dark(c, .3))}</defs>
      <circle cx="50" cy="54" r="34" fill="url(#${g})" stroke="${A.dark(c, .45)}" stroke-width="3"/>
      <circle cx="50" cy="54" r="25" fill="#fff" opacity=".28"/>
      <path d="M36 12l14 18-9 9L28 21zM64 12L50 30l9 9 13-18z" fill="${A.dark(c, .35)}"/>
      <path d="M50 36l5.4 11.4 12.6 1.6-9.2 8.6 2.4 12.4L50 64.2 38.8 70l2.4-12.4-9.2-8.6 12.6-1.6z" fill="#fff" opacity=".92"/></svg>`;
  };
  A.stickerSvg = function (key) {
    const [t, v] = String(key).split(':');
    if (t === 'animal') return A.svgItem('animal:' + v);
    if (t === 'fruit') return A.svgItem('fruit:' + v);
    if (t === 'shape') return A.svgItem('shape:' + v);
    if (t === 'veh') return A.svgItem('veh:' + v);
    if (t === 'plant') return A.svgItem('plant:' + v);
    return A.svgItem('shape:star');
  };
})(window.LLW = window.LLW || {});
