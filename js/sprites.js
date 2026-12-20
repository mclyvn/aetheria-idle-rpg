window.Aetheria = window.Aetheria || {};

(function (ns) {
  'use strict';

  const cache = {};

  function createPixelCanvas(grid, palette, outlineColor = '#090b12') {
    const h = grid.length;
    const w = grid[0].length;
    // Pad by 1px on all sides for crisp 1px pixel-art outline
    const cw = w + 2;
    const ch = h + 2;
    const c = document.createElement('canvas');
    c.width = cw;
    c.height = ch;
    const g = c.getContext('2d');

    const filled = (x, y) => {
      if (x < 0 || y < 0 || x >= w || y >= h) return false;
      const chKey = grid[y][x];
      return chKey !== '.' && !!palette[chKey];
    };

    // Pass 1: 1px dark silhouette outline (4-directional)
    if (outlineColor) {
      g.fillStyle = outlineColor;
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          if (filled(x, y)) continue;
          if (filled(x - 1, y) || filled(x + 1, y) || filled(x, y - 1) || filled(x, y + 1)) {
            g.fillRect(x + 1, y + 1, 1, 1);
          }
        }
      }
      // Top/bottom/left/right edge pixels if sprite touches grid border
      for (let y = 0; y < h; y++) {
        if (filled(0, y)) g.fillRect(0, y + 1, 1, 1);
        if (filled(w - 1, y)) g.fillRect(w + 1, y + 1, 1, 1);
      }
      for (let x = 0; x < w; x++) {
        if (filled(x, 0)) g.fillRect(x + 1, 0, 1, 1);
        if (filled(x, h - 1)) g.fillRect(x + 1, h + 1, 1, 1);
      }
    }

    // Pass 2: Shaded sprite pixels
    for (let y = 0; y < h; y++) {
      const row = grid[y];
      for (let x = 0; x < w; x++) {
        const chKey = row[x];
        if (chKey !== '.' && palette[chKey]) {
          g.fillStyle = palette[chKey];
          g.fillRect(x + 1, y + 1, 1, 1);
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

  // === HERO & PARTY CLASSES (16x16) ===
  const HERO_PAL = {
    R: '#ef4444', // crimson plume & cape
    r: '#991b1b', // cape shadow
    S: '#94a3b8', // steel armor
    L: '#e2e8f0', // steel highlight
    D: '#334155', // dark armor
    V: '#0f172a', // visor slit
    E: '#38bdf8', // glowing eyes
    W: '#f8fafc', // sword edge
    w: '#cbd5e1', // sword flat
    H: '#f59e0b', // gold trim/hilt
    B: '#78350f'  // leather boots
  };

  const HERO_IDLE = [
    '.....RRRR.......',
    '....RLLLLR......',
    '....SSSSSS......',
    '....SVEEVS......',
    '....SSLLSS......',
    '..rrDDDDDDrr....',
    '.rRRLLLLLLRR..W.',
    '.rR.SSHHSS.r.Ww.',
    '.r..SSHHSS..Ww..',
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
    '....SSLLSS......',
    '..rrDDDDDDrr....',
    '.rRRLLLLLLRR..W.',
    '.rR.SSHHSS.r.Ww.',
    '....SSHHSS..Ww..',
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
    '....SSLLSS......',
    '..rrDDDDDDrr....',
    '.rRRLLLLLLRR....',
    '.rR.SSHHSS.rrrr.',
    '....SSHHSSHHHHWW',
    '....DDDDDD....ww',
    '....SSSSSS......',
    '....DD..DD......',
    '...SS....SS.....',
    '..BBB....BBB....',
    '................',
    '................'
  ];

  const ARCHER_GRID = [
    '....GGGG........',
    '...GLLLLG.......',
    '...GFFFFG.......',
    '...GFEEFG....B..',
    '...GGGGGG...B.B.',
    '..TGGGGGG..B..B.',
    '.TT.GHHG..B...B.',
    '.T..GGGG.BBWWWBB',
    '....GGGG..B...B.',
    '....TTTT...B..B.',
    '....GG.GG...B.B.',
    '....TT.TT....B..',
    '....BB.BB.......',
    '...BBB.BBB......',
    '................'
  ];

  const WIZARD_GRID = [
    '.....PP.........',
    '....PPPP........',
    '...PPPPPP.......',
    '..PPPPPPPP...C..',
    '...PFFFFP...CCC.',
    '...PFEEFP....C..',
    '...PPPPPP....T..',
    '..PPCCCCPP...T..',
    '.PPPCCCCPPP..T..',
    '.PP.PPPP.PP..T..',
    '....PPPP.....T..',
    '....PPPP........',
    '...PP..PP.......',
    '...BB..BB.......',
    '................'
  ];

  const CLERIC_GRID = [
    '....YYYY........',
    '...YWWWWY.......',
    '...WWWWWW....Y..',
    '...WFEEFW...YCY.',
    '...WWWWWW....Y..',
    '..WWYYYYWW...T..',
    '.WWWYYYYWWW..T..',
    '.WW.WWWW.WW..T..',
    '....WWWW.....T..',
    '....YYYY.....T..',
    '....WWWW........',
    '...WW..WW.......',
    '...YY..YY.......',
    '...BB..BB.......',
    '................'
  ];

  const PET_GRID = [
    '..CC....CC..',
    '.CWWC..CWWC.',
    '.CWWGGGGWWC.',
    '..GGWWWWGG..',
    '..GWWEWWEG..',
    '...GWWWWG...',
    '...GCCCCG...',
    '....C..C....'
  ];

  // === NORMAL & RANGED MONSTERS (12x12 - 16x16) ===
  const SLIME_GRID = [
    '............',
    '....GGGG....',
    '..GGLLLLGG..',
    '.GLLLLLLLLG.',
    '.GLLWLLWLLG.',
    'GLLLBLLBLLLG',
    'GLLLLLLLLLLG',
    'GDDDDDDDDDDG',
    '.DDDDDDDDDD.',
    '............'
  ];

  const BAT_GRID = [
    'P..........P',
    'PP..PPPP..PP',
    'PPPPEEEEPPPP',
    'PPPPPPPPPPPP',
    '.PPPRRRRPPP.',
    '..PPPPPPPP..',
    '...PP..PP...',
    '............'
  ];

  const TREANT_GRID = [
    '...GGGGGG...',
    '..GLLLLLLG..',
    '.GGLLLLLLGG.',
    '.GGGGGGGGGG.',
    '...TTTTTT...',
    '..TTYYYYTT..',
    '..TTTTTTTT..',
    '.TTTT..TTTT.',
    'TTTT....TTTT',
    'DDDD....DDDD'
  ];

  const GOLEM_GRID = [
    '....SSSS....',
    '..SSSSSSSS..',
    '.SSYYSSYYSS.',
    '.SSSSSSSSSS.',
    'SSDDCCCCDDSS',
    'SSDCCCCCCDSS',
    'SSDDDDDDDDSS',
    '.SS.SSSS.SS.',
    '....SS.SS...',
    '...DDD.DDD..'
  ];

  const GOBLIN_GRID = [
    '...GGGG.....',
    '..GLLLLG....',
    '.GGRRRRGG...',
    '..GFFFFG....',
    '..GBBBBG..S.',
    '.GGTTTTGG.S.',
    '.G.TTTT.GS..',
    '...TTTT.H...',
    '..GG..GG....',
    '..BB..BB....'
  ];

  const GOBLIN_ARCHER_GRID = [
    '...GGGG.....',
    '..GRRRRG....',
    '.GGFFFFGG.B.',
    '..GFEEFG.B.B',
    '..GGGGGG.B.B',
    '.TGTTTTGBWWB',
    '.T.TTTT..B.B',
    '...TTTT..B..',
    '..GG..GG....',
    '..BB..BB....'
  ];

  const PYRO_IMP_GRID = [
    '..R......R..',
    '.RR.OOOO.RR.',
    '.RROYYYYORR.',
    '..OOEEEEOO..',
    '.RRROOOORRR.',
    'RR.OYYYYO.RR',
    'R..OOOOOO..R',
    '...OO..OO...',
    '..RR....RR..',
    '............'
  ];

  const ELF_MAGE_GRID = [
    '....PPPP....',
    '...PPLPPP...',
    '..PPFFFFPP..',
    '..PPFEEFPP.C',
    '...PPPPPP.CC',
    '..PPCCCCPP.T',
    '.PPPCCCCPP.T',
    '.PP.PPPP...T',
    '....PPPP...T',
    '...PP..PP...',
    '...DD..DD...'
  ];

  const FROST_SPIRIT_GRID = [
    '....CCCC....',
    '..CCWWWWCC..',
    '.CCWWWWWWCC.',
    '.CCWEEEEWCC.',
    '..CCWWWWCC..',
    '.GGCCCCCCGG.',
    'GG.CCCCCC.GG',
    '...CC..CC...',
    '..C......C..'
  ];

  const SKELETON_GRID = [
    '...WWWW.....',
    '..WWWWWW....',
    '..WKWWKW....',
    '..WWWWWW....',
    '...WKKW.....',
    '..WWWWWW.SS.',
    '.WW.WW.WWS..',
    '....WW..H...',
    '...WW.WW....',
    '...SS.SS....'
  ];

  const ORC_GRID = [
    '...GGGGGG...',
    '..GGRRRRGG..',
    '..GWWWWWWG..',
    '..GGBBBBGG..',
    '.GGDDDDDDGG.',
    'SSGDDDDDDGSS',
    'SS.DDDDDD.SS',
    '....DD.DD...',
    '...GG..GG...',
    '...BB..BB...'
  ];

  const KNIGHT_GRID = [
    '....PPPP....',
    '...DDDDDD...',
    '...DRRRRD...',
    '...DDDDDD...',
    '..PDDDDDDP..',
    '.PPDDDDDDPP.',
    '.PP.DDDD.PP.',
    '....DDDD....',
    '...DD..DD...',
    '...SS..SS...'
  ];

  const LICH_GRID = [
    '....CCCC....',
    '...PPPPPP...',
    '..PPEEEEPP..',
    '...PPPPPP...',
    '..PPYYYYPP..',
    '.PPPYYYYPPP.',
    '.PP.PPPP.PP.',
    '...PPPPPP...',
    '..PP....PP..',
    '............'
  ];

  const MIMIC_GRID = [
    '..YYYYYYYY..',
    '.YBBBBBBBBY.',
    'YBBBBYYBBBBY',
    'YBRRBBBBBRRY',
    'YBBBBBBBBBBY',
    '.YYYYYYYYYY.',
    '.YBBBBBBBBY.',
    '..YYYYYYYY..'
  ];

  const WOLF_GRID = [
    '............',
    '.KK......KK.',
    'KKKK....KKKK',
    'KKKKKKKKKKKK',
    '.KKRRKKRRKK.',
    '.KKKKKKKKKK.',
    '..GGGGGGGG..',
    '.KK..KK..KK.',
    '.WW......WW.'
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

  // === IMPOSING BOSS SPRITES (20x18 - 22x18) ===
  const ORC_BOSS_GRID = [
    '.....YYYY..YYYY.....',
    '....YGGGGGGGGGGY....',
    '...GGGRRRRRRRRGGG...',
    '...GGWGGGGGGGGWGG...',
    '..SSSSDDDDDDDDSSSS..',
    '.SSSSDDDDYYDDDDSSSS.',
    '.SS.GDDDDDDDDDDG.SS.',
    '....GDDDDDDDDDDG.WW.',
    '....DDDDDDDDDDDD.WW.',
    '....DDDD....DDDD.WW.',
    '...GGGG......GGGGHH.',
    '...BBBB......BBBB...',
    '..BBBBB......BBBBB..'
  ];

  const LICH_BOSS_GRID = [
    '......YY..YY........',
    '.....YYYYYYYY.......',
    '....PPPPPPPPPP......',
    '...PPPEEEEEEPPP...CC',
    '....PPPPPPPPPP...CCC',
    '...PPPYYYYYYPPP...CC',
    '..PPPPYYYYYYPPPP..TT',
    '.PPP.PPPPPPPP.PPP.TT',
    '.PP..PPPPPPPP..PP.TT',
    '.....PPPPPPPP.....TT',
    '....PPPP..PPPP......',
    '...PP........PP.....'
  ];

  const SPIDER_QUEEN_GRID = [
    '......PPPPPPPP......',
    '....PPPPPPPPPPPP....',
    '...PPPRRPPPPRRPPP...',
    '..PPPPPPPPPPPPPPPP..',
    '.PP.PPRRRRRRRRPP.PP.',
    'PP..PPPPPPPPPPPP..PP',
    'P..PP..PP..PP..PP..P',
    'P.PP...PP..PP...PP.P',
    'P.P..............P.P'
  ];

  const DRAGON_BOSS_GRID = [
    'RR................RR',
    'RRR....YYYYYY....RRR',
    'RRRR..RRRRRRRR..RRRR',
    '.RRRRRROOOOOORRRRRR.',
    '..RRRRROYYYYORRRRR..',
    '...RRRRRRRRRRRRRR...',
    '....RRRRYYYYRRRR....',
    '....RRRRRRRRRRRR....',
    '...RRR..RRRR..RRR...',
    '..YYY...RRRR...YYY..',
    '........RRRR........',
    '.......RR..RR.......'
  ];

  const ICE_KING_GRID = [
    '....CC..CC..CC......',
    '...CCCCCCCCCCCC.....',
    '...DDDDDDDDDDDD.....',
    '...DDDRRRRRRDDD...S.',
    '..PDDDDDDDDDDDDP..S.',
    '.PPDDDDSSSSDDDDPP.S.',
    '.PP.DDDDDDDDDD.PPSS.',
    '....DDDDDDDDDD...H..',
    '...DDDD....DDDD.....',
    '...SSSS....SSSS.....'
  ];

  const AETHER_LORD_GRID = [
    'CC....YY....YY....CC',
    'CCC..YYYYYYYYYY..CCC',
    'CCCCPPPPPPPPPPPPCCCC',
    '.CCCPPEEEEEEPPPPCCC.',
    '..CCPPPPYYYYPPPPCC..',
    '...PPPPYYYYYYPPPP...',
    '..PPPP.PPPPPP.PPPP..',
    '.PPP...PPPPPP...PPP.',
    '.PP....PP..PP....PP.',
    '......PP....PP......'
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
    register('archer', ARCHER_GRID, { G: '#15803d', L: '#22c55e', H: '#facc15', F: '#fed7aa', E: '#0f172a', T: '#78350f', B: '#a16207', W: '#e2e8f0' });
    register('wizard', WIZARD_GRID, { P: '#4f46e5', F: '#fed7aa', E: '#38bdf8', C: '#67e8f9', T: '#78350f' });
    register('cleric', CLERIC_GRID, { W: '#f8fafc', Y: '#facc15', F: '#fed7aa', E: '#0284c7', C: '#4ade80', T: '#a16207' });

    register('pet', PET_GRID, { G: '#67e8f9', W: '#ecfeff', E: '#0284c7', C: '#22d3ee' });
    register('slime', SLIME_GRID, { G: '#22c55e', L: '#86efac', D: '#15803d', W: '#ffffff', B: '#090b12' });
    register('treant', TREANT_GRID, { G: '#16a34a', L: '#4ade80', T: '#78350f', D: '#451a03', Y: '#facc15' });
    register('golem', GOLEM_GRID, { S: '#64748b', D: '#334155', C: '#38bdf8', Y: '#fde047' });
    register('bat', BAT_GRID, { P: '#7e22ce', E: '#f43f5e', R: '#fb7185' });
    register('goblin', GOBLIN_GRID, { G: '#65a30d', L: '#a3e635', R: '#ef4444', F: '#84cc16', B: '#78350f', T: '#a16207', S: '#cbd5e1', H: '#f59e0b' });
    register('goblinArcher', GOBLIN_ARCHER_GRID, { G: '#65a30d', R: '#ef4444', F: '#84cc16', E: '#facc15', T: '#78350f', B: '#a16207', W: '#e2e8f0' });
    register('pyroImp', PYRO_IMP_GRID, { R: '#dc2626', O: '#f97316', Y: '#fde047', E: '#ffffff' });
    register('elfMage', ELF_MAGE_GRID, { P: '#6b21a8', L: '#a855f7', F: '#cbd5e1', E: '#f43f5e', C: '#c084fc', T: '#334155', D: '#1e1b4b' });
    register('frostSpirit', FROST_SPIRIT_GRID, { C: '#38bdf8', W: '#e0f2fe', E: '#0284c7', G: '#7dd3fc' });
    register('skeleton', SKELETON_GRID, { W: '#e2e8f0', K: '#0f172a', S: '#94a3b8', H: '#f59e0b' });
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

    register('orcBoss', ORC_BOSS_GRID, { G: '#dc2626', R: '#fde047', W: '#e2e8f0', B: '#450a0a', D: '#1f2937', S: '#94a3b8', Y: '#f59e0b', H: '#f59e0b' });
    register('lichBoss', LICH_BOSS_GRID, { C: '#f43f5e', P: '#1e1b4b', E: '#38bdf8', Y: '#fde047', T: '#334155' });
    register('spiderQueen', SPIDER_QUEEN_GRID, { P: '#581c87', R: '#f43f5e' });
    register('dragonBoss', DRAGON_BOSS_GRID, { R: '#dc2626', Y: '#facc15', O: '#f97316' });
    register('iceKing', ICE_KING_GRID, { C: '#7dd3fc', P: '#38bdf8', D: '#0c4a6e', R: '#facc15', S: '#e0f2fe', H: '#f59e0b' });
    register('aetherLord', AETHER_LORD_GRID, { C: '#ec4899', P: '#581c87', E: '#38bdf8', Y: '#fde047' });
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
