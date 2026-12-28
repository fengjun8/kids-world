/* ==========================================================================
   data.js — 内容与关卡配置（数据驱动，新增单词不需要改引擎）
   ========================================================================== */
(function (NS) {
  const D = (NS.data = {});
  const it = (id, en, zh, art) => ({ id, en, zh, art });

  const range = (a, b) => {
    const r = [];
    for (let i = a; i <= b; i++) r.push(i);
    return r;
  };

  /* ---------------- 八个主题 ---------------- */
  const THEMES = [
    {
      id: 'letters', title: 'ABC Letters', zh: '字母王国', icon: '🔤',
      c1: '#f2608a', c2: '#bf2d59', t1: '#ffe6f0', t2: '#ffb6d2',
      tip: 'Tap a letter to hear it!',
      items: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map((ch) => ({
        id: ch, en: ch, zh: '', art: 'letter:' + ch
      })),
      examples: {
        A: ['Apple', 'fruit:apple'], B: ['Ball', 'shape:circle'], C: ['Cat', 'animal:cat'], D: ['Dog', 'animal:dog'],
        E: ['Elephant', 'animal:elephant'], F: ['Flower', 'plant:flower'], G: ['Grapes', 'fruit:grape'], L: ['Leaf', 'plant:leaf'],
        M: ['Monkey', 'animal:monkey'], O: ['Orange', 'fruit:orange'], P: ['Pear', 'fruit:pear'], R: ['Rabbit', 'animal:rabbit'],
        S: ['Sun', 'plant:sun'], T: ['Tree', 'plant:tree'], W: ['Watermelon', 'fruit:watermelon'], Z: ['Zebra', 'animal:zebra']
      }
    },
    {
      id: 'numbers', title: 'Numbers', zh: '数字乐园', icon: '🔢',
      c1: '#43b34a', c2: '#1f7a2a', t1: '#e8ffd8', t2: '#b6ea9a',
      tip: 'Count the things you see!',
      items: range(1, 20).map((n) => ({ id: String(n), en: String(n), zh: '', art: 'num:' + n }))
    },
    {
      id: 'shapes', title: 'Shapes', zh: '形状世界', icon: '🔺',
      c1: '#8f66e3', c2: '#613cb1', t1: '#efe6ff', t2: '#c9b2ff',
      tip: 'Look at the shape and listen!',
      items: [
        it('circle', 'Circle', '圆形', 'shape:circle'), it('square', 'Square', '正方形', 'shape:square'),
        it('triangle', 'Triangle', '三角形', 'shape:triangle'), it('rectangle', 'Rectangle', '长方形', 'shape:rectangle'),
        it('star', 'Star', '星形', 'shape:star'), it('heart', 'Heart', '心形', 'shape:heart'),
        it('oval', 'Oval', '椭圆形', 'shape:oval'), it('diamond', 'Diamond', '菱形', 'shape:diamond'),
        it('pentagon', 'Pentagon', '五边形', 'shape:pentagon'), it('hexagon', 'Hexagon', '六边形', 'shape:hexagon'),
        it('octagon', 'Octagon', '八边形', 'shape:octagon'), it('trapezoid', 'Trapezoid', '梯形', 'shape:trapezoid')
      ]
    },
    {
      id: 'colors', title: 'Colors', zh: '彩虹世界', icon: '🎨',
      c1: '#f5a91a', c2: '#c07a05', t1: '#fff3cf', t2: '#ffd27a',
      tip: 'Look at the colors!',
      items: [
        it('red', 'Red', '红色', 'color:#e8483f'), it('blue', 'Blue', '蓝色', 'color:#3b9bf0'),
        it('yellow', 'Yellow', '黄色', 'color:#ffc933'), it('green', 'Green', '绿色', 'color:#4cb84e'),
        it('orange', 'Orange', '橙色', 'color:#ff8b3d'), it('purple', 'Purple', '紫色', 'color:#8f66e3'),
        it('pink', 'Pink', '粉色', 'color:#ef5b86'), it('brown', 'Brown', '棕色', 'color:#a9683a'),
        it('black', 'Black', '黑色', 'color:#33383f'), it('white', 'White', '白色', 'color:#f7f5ee'),
        it('gray', 'Gray', '灰色', 'color:#9aa5b1')
      ],
      paintItems: [
        { id: 'apple', en: 'apple', zh: '苹果', art: 'fruit:apple' },
        { id: 'flower', en: 'flower', zh: '花', art: 'plant:flower' },
        { id: 'car', en: 'car', zh: '汽车', art: 'veh:car' },
        { id: 'star', en: 'star', zh: '星星', art: 'shape:star' },
        { id: 'leaf', en: 'leaf', zh: '叶子', art: 'plant:leaf' }
      ]
    },
    {
      id: 'vehicles', title: 'Vehicles', zh: '交通世界', icon: '🚗',
      c1: '#3b9bf0', c2: '#1b66ab', t1: '#e2f2ff', t2: '#a8d8ff',
      tip: 'Listen and find the vehicle!',
      items: [
        it('car', 'Car', '汽车', 'veh:car'), it('bus', 'Bus', '公交车', 'veh:bus'),
        it('truck', 'Truck', '卡车', 'veh:truck'), it('train', 'Train', '火车', 'veh:train'),
        it('airplane', 'Airplane', '飞机', 'veh:airplane'), it('boat', 'Boat', '小船', 'veh:boat'),
        it('bicycle', 'Bicycle', '自行车', 'veh:bicycle'), it('helicopter', 'Helicopter', '直升机', 'veh:helicopter'),
        it('firetruck', 'Fire Truck', '消防车', 'veh:firetruck'), it('ambulance', 'Ambulance', '救护车', 'veh:ambulance')
      ]
    },
    {
      id: 'fruits', title: 'Fruits', zh: '水果乐园', icon: '🍎',
      c1: '#ef5b86', c2: '#b82a52', t1: '#ffe6ee', t2: '#ffb4c9',
      tip: 'Listen and find the fruit!',
      items: [
        it('apple', 'Apple', '苹果', 'fruit:apple'), it('banana', 'Banana', '香蕉', 'fruit:banana'),
        it('orange', 'Orange', '橙子', 'fruit:orange'), it('strawberry', 'Strawberry', '草莓', 'fruit:strawberry'),
        it('grape', 'Grapes', '葡萄', 'fruit:grape'), it('watermelon', 'Watermelon', '西瓜', 'fruit:watermelon'),
        it('pineapple', 'Pineapple', '菠萝', 'fruit:pineapple'), it('pear', 'Pear', '梨', 'fruit:pear'),
        it('lemon', 'Lemon', '柠檬', 'fruit:lemon'), it('cherry', 'Cherry', '樱桃', 'fruit:cherry')
      ]
    },
    {
      id: 'plants', title: 'Plants', zh: '植物王国', icon: '🌻',
      c1: '#4cb84e', c2: '#25782a', t1: '#e9ffdc', t2: '#b9ea9d',
      tip: 'Listen and find the plant!',
      items: [
        it('flower', 'Flower', '花', 'plant:flower'), it('tree', 'Tree', '树', 'plant:tree'),
        it('leaf', 'Leaf', '叶子', 'plant:leaf'), it('seed', 'Seed', '种子', 'plant:seed'),
        it('grass', 'Grass', '草', 'plant:grass'), it('sunflower', 'Sunflower', '向日葵', 'plant:sunflower'),
        it('rose', 'Rose', '玫瑰', 'plant:rose'), it('tulip', 'Tulip', '郁金香', 'plant:tulip'),
        it('cactus', 'Cactus', '仙人掌', 'plant:cactus'), it('sun', 'Sun', '太阳', 'plant:sun')
      ]
    },
    {
      id: 'animals', title: 'Animals', zh: '动物森林', icon: '🦁',
      c1: '#f5a91a', c2: '#b87400', t1: '#fff4d4', t2: '#ffd583',
      tip: 'Listen and find the animal!',
      items: [
        it('cat', 'Cat', '猫', 'animal:cat'), it('dog', 'Dog', '狗', 'animal:dog'),
        it('lion', 'Lion', '狮子', 'animal:lion'), it('tiger', 'Tiger', '老虎', 'animal:tiger'),
        it('elephant', 'Elephant', '大象', 'animal:elephant'), it('monkey', 'Monkey', '猴子', 'animal:monkey'),
        it('giraffe', 'Giraffe', '长颈鹿', 'animal:giraffe'), it('zebra', 'Zebra', '斑马', 'animal:zebra'),
        it('rabbit', 'Rabbit', '兔子', 'animal:rabbit'), it('cow', 'Cow', '奶牛', 'animal:cow'),
        it('pig', 'Pig', '猪', 'animal:pig'), it('duck', 'Duck', '鸭子', 'animal:duck')
      ]
    }
  ];

  /* ---------------- 关卡配置 ---------------- */
  const lv = (engine, ids, rounds, choices, extra) => Object.assign({ engine, ids, rounds, choices: choices || 3 }, extra || {});
  const TAP = 'tap', MEM = 'memory', CNT = 'count', TRACE = 'trace', SPLASH = 'splash', WHACK = 'whack';

  function levelsFor(theme) {
    const id = theme.id;
    const ids = theme.items.map((i) => i.id);
    const N = theme.items.length;
    if (id === 'letters') {
      return [
        lv(TAP, 'ABCD'.split(''), 4, 0, { explore: true, tip: 'Tap each letter to hear it' }),
        lv(TAP, 'ABCDEF'.split(''), 6, 2),
        lv(TAP, 'EFGHIJ'.split(''), 6, 3),
        lv(TAP, 'KLMNOP'.split(''), 6, 3),
        lv(TAP, 'KLMNOPQ'.split(''), 6, 4),
        lv(TAP, 'QRSTUVWX'.split(''), 6, 4),
        lv(TRACE, 'ACEF'.split(''), 4, 0, { tip: 'Trace the letters' }),
        lv(TRACE, 'HKLMT'.split(''), 4, 0, { tip: 'Trace more letters' }),
        lv(MEM, 'ABCDEF'.split(''), 6, 0, { pairs: 3, upperLower: true, tip: 'Match BIG and little' }),
        lv(TAP, ids, 8, 4, { hard: true })
      ];
    }
    if (id === 'numbers') {
      const counter = (a) => ({ art: a[0], en: a[1] });
      return [
        lv(CNT, ['1', '2', '3'], 4, 3, { counter: counter(['animal:duck', 'ducks']), max: 3 }),
        lv(CNT, ['1', '2', '3', '4'], 5, 3, { counter: counter(['fruit:apple', 'apples']), max: 3 }),
        lv(CNT, ['1', '2', '3', '4', '5'], 6, 3, { counter: counter(['animal:pig', 'pigs']), max: 5 }),
        lv(CNT, ['3', '4', '5', '6', '7'], 6, 4, { counter: counter(['fruit:banana', 'bananas']), max: 6 }),
        lv(CNT, ['5', '6', '7', '8', '9', '10'], 6, 4, { counter: counter(['fruit:strawberry', 'strawberries']), max: 8 }),
        lv(CNT, ['6', '7', '8', '9', '10', '11', '12'], 6, 4, { counter: counter(['animal:rabbit', 'rabbits']), max: 10 }),
        lv(MEM, ['1', '2', '3', '4', '5', '6'], 6, 0, { pairs: 3, tip: 'Match the numbers' }),
        lv(MEM, ['1', '2', '3', '4', '5', '6', '7', '8'], 8, 0, { pairs: 4, tip: 'Match the numbers' }),
        lv(TAP, ids.slice(0, 12), 8, 4, { tip: 'Find the number' }),
        lv(CNT, ['10', '11', '12', '13', '14', '15', '16', '17', '18', '19', '20'], 6, 4, { counter: counter(['plant:flower', 'flowers']), max: 12 })
      ];
    }
    if (id === 'shapes') {
      // 打地鼠：holes 洞数 / cols 列数 / k 形状池 / rounds 目标数 / upMs 地鼠停留 ms
      const w = (holes, cols, k, rounds, extra) => lv(WHACK, ids.slice(0, k), rounds, 0, Object.assign({ holes, cols }, extra || {}));
      return [
        w(4, 2, 4, 5, { upMs: 1700, tip: 'Warm up' }),
        w(6, 3, 6, 6, { upMs: 1500 }),
        w(9, 3, 7, 6, { upMs: 1400 }),
        w(9, 3, 9, 6, { upMs: 1300 }),
        w(12, 4, 10, 7, { upMs: 1200 }),
        w(12, 4, 12, 7, { upMs: 1150 }),
        w(16, 4, 12, 8, { upMs: 1100 }),
        w(16, 4, 12, 8, { upMs: 1000 }),
        w(16, 4, 12, 8, { upMs: 950, hideWords: true }),
        w(16, 4, 12, 10, { upMs: 850, hideWords: true, hard: true })
      ];
    }
    if (id === 'colors') {
      const paint = theme.paintItems;
      return [
        lv(TAP, ['red', 'blue', 'yellow', 'green'], 4, 0, { explore: true }),
        lv(TAP, ['red', 'blue', 'yellow', 'green', 'orange', 'purple'], 6, 2),
        lv(TAP, ['red', 'blue', 'yellow', 'green', 'orange', 'purple', 'pink'], 6, 3),
        lv(SPLASH, ['red', 'blue', 'yellow', 'green'], 5, 4, { paint: paint.slice(0, 3) }),
        lv(SPLASH, ['orange', 'purple', 'pink', 'brown'], 5, 4, { paint: paint.slice(0, 4) }),
        lv(SPLASH, ['red', 'blue', 'yellow', 'green', 'orange', 'purple', 'pink'], 6, 5, { paint: paint }),
        lv(MEM, ['red', 'blue', 'yellow', 'green', 'orange', 'purple'], 6, 0, { pairs: 3 }),
        lv(MEM, ['pink', 'brown', 'black', 'white', 'gray', 'red', 'blue', 'yellow'], 8, 0, { pairs: 4 }),
        lv(TAP, ids, 8, 4),
        lv(SPLASH, ['red', 'blue', 'yellow', 'green', 'orange', 'purple', 'pink', 'brown'], 6, 6, { paint: paint, hard: true })
      ];
    }
    // vehicles / fruits / plants / animals 通用曲线
    return [
      lv(TAP, ids.slice(0, 4), 4, 0, { explore: true }),
      lv(TAP, ids.slice(0, 5), 6, 2),
      lv(TAP, ids.slice(0, 7), 6, 3),
      lv(TAP, ids.slice(0, 8), 6, 3),
      lv(TAP, ids.slice(0, N), 6, 4),
      lv(TAP, ids, 6, 4),
      lv(MEM, ids.slice(0, 6), 6, 0, { pairs: 3 }),
      lv(MEM, ids.slice(2, 10), 8, 0, { pairs: 4 }),
      lv(TAP, ids, 8, 4),
      lv(TAP, ids, 8, 4, { hard: true })
    ];
  }

  THEMES.forEach((t) => {
    t.levels = levelsFor(t).map((l, i) => Object.assign({ index: i, themeId: t.id, key: t.id + ':' + i, no: i + 1 }, l));
  });
  D.themes = THEMES;
  D.theme = (id) => THEMES.find((t) => t.id === id);
  D.item = (themeId, id) => {
    const t = D.theme(themeId);
    return t ? t.items.find((i) => i.id === id) : null;
  };
  D.allItems = () => {
    const map = {};
    THEMES.forEach((t) => t.items.forEach((i) => (map[t.id + ':' + i.id] = i)));
    return map;
  };

  /* ---------------- 语音文案 ---------------- */
  D.praise = ['Great job!', 'Excellent!', "You're amazing!", "That's correct!", 'Well done!', 'Super!'];
  D.encourage = ['Nice try!', 'Almost! Try again!', 'You can do it!', "Let's try again!"];
  D.correctSuffix = '';

  /* ---------------- 成就 ---------------- */
  D.achievements = [
    { id: 'first-star', name: 'First Star', zh: '第一颗星', kind: 'first', test: (s) => s.totalStars >= 1 },
    { id: 'abc-master', name: 'ABC Master', zh: '字母通关', kind: 'abc', test: (s) => s.themeClear('letters') },
    { id: 'rainbow', name: 'Rainbow Star', zh: '颜色通关', kind: 'rainbow', test: (s) => s.themeClear('colors') },
    { id: 'animal-friend', name: 'Animal Friend', zh: '动物之友', kind: 'animal', test: (s) => s.themeClear('animals') },
    { id: 'speed', name: 'Speed Star', zh: '连续答对 5 题', kind: 'speed', test: (s) => s.bestCombo >= 5 },
    { id: 'perfect', name: 'Perfect Player', zh: '一关全对', kind: 'perfect', test: (s) => s.perfectLevels >= 1 },
    { id: 'explorer', name: 'Explorer', zh: '玩过 5 个主题', kind: 'explorer', test: (s) => s.themesPlayed >= 5 },
    { id: 'collector', name: 'Super Collector', zh: '收集 50 颗星', kind: 'collector', test: (s) => s.totalStars >= 50 },
    { id: 'nature', name: 'Nature Lover', zh: '植物与动物通关', kind: 'nature', test: (s) => s.themeClear('plants') && s.themeClear('animals') },
    { id: 'champion', name: 'Little Champion', zh: '达到 4 级', kind: 'champion', test: (s) => s.level >= 4 },
    { id: 'allstars', name: 'Star Master', zh: '任意主题满星', kind: 'perfect', test: (s) => s.anyThemeFull() },
    { id: 'marathon', name: 'Marathon', zh: '累计玩 30 关', kind: 'speed', test: (s) => s.totalPlays >= 30 }
  ];

  /* ---------------- 贴纸屋 ---------------- */
  D.stickers = [
    { id: 's-cat', art: 'animal:cat', zh: '小猫', cost: 30 },
    { id: 's-duck', art: 'animal:duck', zh: '小鸭', cost: 30 },
    { id: 's-rabbit', art: 'animal:rabbit', zh: '兔子', cost: 40 },
    { id: 's-lion', art: 'animal:lion', zh: '狮子', cost: 60 },
    { id: 's-elephant', art: 'animal:elephant', zh: '大象', cost: 60 },
    { id: 's-apple', art: 'fruit:apple', zh: '苹果', cost: 30 },
    { id: 's-banana', art: 'fruit:banana', zh: '香蕉', cost: 30 },
    { id: 's-strawberry', art: 'fruit:strawberry', zh: '草莓', cost: 40 },
    { id: 's-watermelon', art: 'fruit:watermelon', zh: '西瓜', cost: 40 },
    { id: 's-car', art: 'veh:car', zh: '小汽车', cost: 50 },
    { id: 's-bus', art: 'veh:bus', zh: '公交车', cost: 50 },
    { id: 's-firetruck', art: 'veh:firetruck', zh: '消防车', cost: 70 },
    { id: 's-sunflower', art: 'plant:sunflower', zh: '向日葵', cost: 50 },
    { id: 's-tree', art: 'plant:tree', zh: '大树', cost: 60 },
    { id: 's-star', art: 'shape:star', zh: '星星', cost: 80 },
    { id: 's-heart', art: 'shape:heart', zh: '爱心', cost: 80 }
  ];

  /* ---------------- 等级 ---------------- */
  D.levels = [
    { n: 1, title: 'Little Explorer', stars: 0 },
    { n: 2, title: 'Curious Learner', stars: 30 },
    { n: 3, title: 'Smart Player', stars: 70 },
    { n: 4, title: 'Super Learner', stars: 120 },
    { n: 5, title: 'Learning Star', stars: 200 },
    { n: 6, title: 'Little Genius', stars: 300 },
    { n: 7, title: 'Master Explorer', stars: 450 },
    { n: 8, title: 'Super Champion', stars: 650 },
    { n: 9, title: 'Learning Hero', stars: 900 },
    { n: 10, title: 'World Champion', stars: 1200 }
  ];
  D.levelOf = function (stars) {
    let cur = D.levels[0];
    D.levels.forEach((l) => { if (stars >= l.stars) cur = l; });
    const next = D.levels.find((l) => l.stars > stars);
    return { cur, next };
  };
})(window.LLW = window.LLW || {});
