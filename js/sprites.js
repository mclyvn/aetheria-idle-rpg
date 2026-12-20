window.Aetheria = window.Aetheria || {};

(function (ns) {
  'use strict';

  const cache = {};

  function createPixelCanvas(grid, palette) {
    const h = grid.length;
    const w = grid[0].length;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d');
    for (let y = 0; y < h; y++) {
      const row = grid[y];
      for (let x = 0; x < w; x++) {
        const ch = row[x];
        if (ch !== '.' && palette[ch]) {
          g.fillStyle = palette[ch];
          g.fillRect(x, y, 1, 1);
        }
      }
    }
    return c;
  }

  function makeWhiteMask(src) {
    const c = document.createElement('canvas');
    c.width = src.width;
    c.height = src.height;
    const g = c.getContext('2d');
    g.drawImage(src, 0, 0);
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, c.width, c.height);
    return c;
  }

  // 16x16 Hero Idle/Walk & Swing
  const HERO_PAL = {
    R: '#e63946', // cape & plume
    S: '#94a3b8', // steel armor
    L: '#cbd5e1', // highlight steel
    D: '#334155', // dark armor
    V: '#1e293b', // visor
    E: '#38bdf8', // eye glow
    W: '#e2e8f0', // sword blade
    H: '#f59e0b', // gold hilt
    B: '#78350f'  // boots
  };

  const HERO_IDLE = [
    '.....RRRR.......',
    '....RLLLLR......',
    '....SSSSSS......',
    '....SVEEVS......',
    '....SSSSSS......',
    '..RRDDDDDDRR....',
    '.RRRLLLLLLRR..W.',
    '.RR.SSSSSS.R.WW.',
    '.R..SSHHSS..WW..',
    '....DDDDDD.HW...',
    '....SSSSSS.H....',
    '....DD..DD......',
    '....SS..SS......',
    '....BB..BB......',
    '...BBB..BBB.....',
    '................'
  ];

  const HERO_WALK = [
    '.....RRRR.......',
    '....RLLLLR......',
    '....SSSSSS......',
    '....SVEEVS......',
    '....SSSSSS......',
    '..RRDDDDDDRR....',
    '.RRRLLLLLLRR..W.',
    '.RR.SSSSSS.R.WW.',
    '....SSHHSS..WW..',
    '....DDDDDD.HW...',
    '....SSSSSS.H....',
    '....DD..DD......',
    '...SS....SS.....',
    '..BBB....BBB....',
    '................',
    '................'
  ];

  const HERO_ATK = [
    '.....RRRR.......',
    '....RLLLLR......',
    '....SSSSSS......',
    '....SVEEVS......',
    '....SSSSSS......',
    '..RRDDDDDDRR....',
    '.RRRLLLLLLRR....',
    '.RR.SSSSSS.RRRR.',
    '....SSHHSSHHHHWW',
    '....DDDDDD....WW',
    '....SSSSSS......',
    '....DD..DD......',
    '...SS....SS.....',
    '..BBB....BBB....',
    '................',
    '................'
  ];

  const PET_GRID = [
    '..GGGG..',
    '.GWWWWG.',
    'GWWEWWEB',
    'GWWWWWWG',
    '.GCCCCG.',
    '..C..C..'
  ];

  const SLIME_GRID = [
    '............',
    '....GGGG....',
    '..GGLLLLGG..',
    '.GLLLLLLLLG.',
    '.GLLWLLWLLG.',
    'GLLLBLLBLLLG',
    'GLLLLLLLLLLG',
    'GGGGGGGGGGGG',
    '.DDDDDDDDDD.',
    '............'
  ];

  const BAT_GRID = [
    'P..........P',
    'PP..PPPP..PP',
    'PPPPEEEEPPPP',
    '.PPPPPPPPPP.',
    '..PPPRRPPP..',
    '...PPPPPP...',
    '....P..P....',
    '............'
  ];

  const GOBLIN_GRID = [
    '....GGGG....',
    '..GGGGGGGG..',
    '.GGRRGGGRRG.',
    '..GGGGGGGG..',
    '...BBBBBB...',
    '..BTTTTTTB..',
    '..GGGGGGGG.S',
    '...BBBBBB.SS',
    '...GG..GG...',
    '...BB..BB...',
    '..BBB..BBB..',
    '............'
  ];

  const SKELETON_GRID = [
    '....WWWW....',
    '...WWWWWW...',
    '...WKWKWK...',
    '...WWWWWW...',
    '....WKKW....',
    '..WWWWWWWW..',
    '.W.WWWWWW.W.',
    '.W..W..W..WS',
    '....WWWW..SS',
    '....W..W....',
    '...WW..WW...',
    '..WWW..WWW..'
  ];

  const ORC_GRID = [
    '....GGGG....',
    '...GGRRGG...',
    '..GGGGGGGG..',
    '..GWWGGWWG..',
    '..BBBBBBBB..',
    '.BBBBBBBBBB.',
    'GBBBBBBBBBBG',
    'G.BBBBBBBB.S',
    '...DDDDDD.SS',
    '...GG..GG.SS',
    '..BBB..BBB..',
    '............'
  ];

  const KNIGHT_GRID = [
    '....PPPP....',
    '...DDDDDD...',
    '...DRRRRD...',
    '...DDDDDD...',
    '.PPDDDDDDPP.',
    'PPDDDDDDDDPP',
    '.P.DDDDDD.SS',
    '...DDDDDDSSS',
    '...DDDDDD.S.',
    '...DD..DD...',
    '..DDD..DDD..',
    '............'
  ];

  const LICH_GRID = [
    '....CCCC....',
    '...CPPPPC...',
    '...CEEEEC...',
    '...CPPPPC...',
    '..PPPPPPPP..',
    '.PPPPCCPPPP.',
    '.P.PPPPPP.PY',
    '....PPPP..YY',
    '....PPPP..Y.',
    '...PP..PP.Y.',
    '..PPP..PPP..',
    '............'
  ];

  const MIMIC_GRID = [
    '..YYYYYYYY..',
    '.YBBBBBBBBY.',
    'YBBBBBBBBBBY',
    'YYYYYYYYYYYY',
    'YBRRBBBBBRRY',
    'YBBBBYYBBBBY',
    'YBBBBYYBBBBY',
    '.YYYYYYYYYY.',
    '............'
  ];

  const DRAGON_GRID = [
    '......RR........',
    '....RRRRRR......',
    '..RRRRYYRRRR....',
    '.RRROOOOOORRR...',
    'RRR.RRRRRR.RRR..',
    'RR..RRRRRR..RRR.',
    '....ROOOOR...RRR',
    '...RRRRRRRR.....',
    '..RRRROOORRR....',
    '..RR..RR..RR....',
    '.RRR..RR..RRR...',
    '................'
  ];

  const TREANT_GRID = [
    '...GGGGGG...',
    '..GGLLLLGG..',
    '.GGGGGGGGGG.',
    '..GGTTTTGG..',
    '...TTYYTT...',
    '..TTTTTTTT..',
    '.TT.TTTT.TT.',
    '....TTTT....',
    '...TT..TT...',
    '..TTT..TTT..',
    '..DD....DD..',
    '............'
  ];

  const GOLEM_GRID = [
    '...SSSSSS...',
    '..SSCCCCSS..',
    '..SSYYYYSS..',
    '.SSSSSSSSSS.',
    'SSSDDDDDDSSS',
    'SS.DDDDDD.SS',
    'SS.SSSSSS.SS',
    '...SS..SS...',
    '..SSS..SSS..',
    '..DDD..DDD..',
    '............'
  ];

  const ARCHER_GRID = [
    '....GGGG....',
    '...GGGGGG...',
    '...GFFFFG...',
    '...GFEEFG...',
    '....GGGG....',
    '..TTGGGGTT..',
    '.T..GGGG.BB.',
    '....GGGG..B.',
    '....BBBB..B.',
    '...GG..GG.B.',
    '...BB..BB...',
    '............'
  ];

  const WIZARD_GRID = [
    '.....PP.....',
    '....PPPP....',
    '...PPPPPP...',
    '..PPPPPPPP..',
    '...PFFFFP...',
    '...PFEEFP...',
    '..PPPPPPPP..',
    '.PP.PPPP.PC.',
    '....PPPP.CC.',
    '....PPPP.T..',
    '....P..P.T..',
    '............'
  ];

  const CLERIC_GRID = [
    '....YYYY....',
    '...WWWWWW...',
    '...WFFFFW...',
    '...WFEEFW...',
    '..WWWWWWWW..',
    '.WWYYYYYYWW.',
    '.W..WWWW.YC.',
    '....WWWW.YY.',
    '....WWWW.T..',
    '...WW..WW.T.',
    '...YY..YY...',
    '............'
  ];

  const WOLF_GRID = [
    '..K......K..',
    '.KKK....KKK.',
    '.GGGGGGGGGG.',
    'GGRRGGGGRRGG',
    'GGGGGGGGGGGG',
    '.GGGGGGGGGG.',
    '..GGWWWWGG..',
    '..GG....GG..',
    '.GG......GG.',
    '............'
  ];

  const SPIDER_GRID = [
    '....PPPP....',
    '..PPPPPPPP..',
    '.PPRRPPRRPP.',
    'PPPPPPPPPPPP',
    'P.PPPPPPPP.P',
    'P..PP..PP..P',
    'P.P......P.P',
    '............'
  ];

  function register(key, grid, pal) {
    const img = createPixelCanvas(grid, pal);
    cache[key] = { img, flash: makeWhiteMask(img) };
  }

  ns.getSpriteDataUrl = function (key) {
    const entry = cache[key] || cache.slime;
    return entry.img.toDataURL();
  };

  ns.initSprites = function () {
    register('hero_idle', HERO_IDLE, HERO_PAL);
    register('hero_walk', HERO_WALK, HERO_PAL);
    register('hero_atk', HERO_ATK, HERO_PAL);
    register('archer', ARCHER_GRID, { G: '#15803d', F: '#fed7aa', E: '#0f172a', T: '#78350f', B: '#a16207' });
    register('wizard', WIZARD_GRID, { P: '#4f46e5', F: '#fed7aa', E: '#38bdf8', C: '#38bdf8', T: '#78350f' });
    register('cleric', CLERIC_GRID, { W: '#f8fafc', Y: '#facc15', F: '#fed7aa', E: '#0284c7', C: '#4ade80', T: '#a16207' });

    register('pet', PET_GRID, { G: '#67e8f9', W: '#ecfeff', E: '#0284c7', B: '#0284c7', C: '#22d3ee' });
    register('slime', SLIME_GRID, { G: '#22c55e', L: '#86efac', D: '#15803d', W: '#ffffff', B: '#090b12' });
    register('treant', TREANT_GRID, { G: '#16a34a', L: '#4ade80', T: '#78350f', D: '#451a03', Y: '#facc15' });
    register('golem', GOLEM_GRID, { S: '#64748b', D: '#334155', C: '#38bdf8', Y: '#fde047' });
    register('bat', BAT_GRID, { P: '#7e22ce', E: '#f43f5e', R: '#fb7185' });
    register('goblin', GOBLIN_GRID, { G: '#65a30d', R: '#ef4444', B: '#78350f', T: '#a16207', S: '#cbd5e1' });
    register('goblinArcher', ARCHER_GRID, { G: '#65a30d', F: '#84cc16', E: '#ef4444', T: '#78350f', B: '#fde047' });
    register('pyroImp', BAT_GRID, { P: '#dc2626', E: '#fde047', R: '#f97316' });
    register('elfMage', WIZARD_GRID, { P: '#6b21a8', F: '#cbd5e1', E: '#f43f5e', C: '#c084fc', T: '#334155' });
    register('frostSpirit', PET_GRID, { G: '#38bdf8', W: '#e0f2fe', E: '#0284c7', B: '#0369a1', C: '#7dd3fc' });
    register('skeleton', SKELETON_GRID, { W: '#e2e8f0', K: '#0f172a', S: '#94a3b8' });
    register('orc', ORC_GRID, { G: '#4d7c0f', R: '#ef4444', W: '#fef08a', B: '#7f1d1d', D: '#451a03', S: '#cbd5e1' });
    register('darkKnight', KNIGHT_GRID, { P: '#6b21a8', D: '#1e293b', R: '#f43f5e', S: '#e2e8f0' });
    register('lich', LICH_GRID, { C: '#38bdf8', P: '#4c1d95', E: '#fde047', Y: '#facc15' });
    register('mimic', MIMIC_GRID, { Y: '#facc15', B: '#92400e', R: '#ef4444' });

    register('wolf', WOLF_GRID, { K: '#1e293b', G: '#475569', R: '#ef4444', W: '#cbd5e1' });
    register('spider', SPIDER_GRID, { P: '#3b0764', R: '#4ade80' });
    register('demon', ORC_GRID, { G: '#991b1b', R: '#facc15', W: '#fde047', B: '#450a0a', D: '#1c1917', S: '#f97316' });
    register('crystalGuard', GOLEM_GRID, { S: '#38bdf8', D: '#1e3a8a', C: '#e0f2fe', Y: '#facc15' });
    register('voidGhost', LICH_GRID, { C: '#c084fc', P: '#1e1b4b', E: '#f43f5e', Y: '#38bdf8' });
    register('yeti', GOLEM_GRID, { S: '#e2e8f0', D: '#94a3b8', C: '#38bdf8', Y: '#0284c7' });
    register('iceKnight', KNIGHT_GRID, { P: '#38bdf8', D: '#1e3a8a', R: '#e0f2fe', S: '#bae6fd' });
    register('fallenAngel', BAT_GRID, { P: '#1e1b4b', E: '#facc15', R: '#f43f5e' });
    register('titan', GOLEM_GRID, { S: '#b45309', D: '#451a03', C: '#f97316', Y: '#fde047' });
    register('aetherReaper', LICH_GRID, { C: '#f43f5e', P: '#090b12', E: '#facc15', Y: '#e879f9' });

    register('orcBoss', ORC_GRID, { G: '#dc2626', R: '#fde047', W: '#ffffff', B: '#450a0a', D: '#1f2937', S: '#f59e0b' });
    register('lichBoss', LICH_GRID, { C: '#f43f5e', P: '#1e1b4b', E: '#38bdf8', Y: '#fde047' });
    register('spiderQueen', SPIDER_GRID, { P: '#581c87', R: '#f43f5e' });
    register('dragonBoss', DRAGON_GRID, { R: '#dc2626', Y: '#facc15', O: '#f97316' });
    register('iceKing', KNIGHT_GRID, { P: '#7dd3fc', D: '#0c4a6e', R: '#facc15', S: '#e0f2fe' });
    register('aetherLord', DRAGON_GRID, { R: '#7e22ce', Y: '#38bdf8', O: '#ec4899' });
  };

  ns.drawSprite = function (ctx, key, x, y, scale, flipX, hitFlash) {
    const entry = cache[key] || cache.slime;
    const src = hitFlash ? entry.flash : entry.img;
    const w = src.width * scale;
    const h = src.height * scale;

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.translate(Math.round(x), Math.round(y));
    if (flipX) {
      ctx.scale(-1, 1);
    }
    ctx.drawImage(src, -w / 2, -h, w, h);
    ctx.restore();
  };
})(window.Aetheria);
