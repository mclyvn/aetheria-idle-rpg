window.Aetheria = window.Aetheria || {};

(function (ns) {
  'use strict';

  ns.formatNum = function (n) {
    if (!Number.isFinite(n)) return '0';
    if (n < 1000) return Math.floor(n).toString();
    const suffixes = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc'];
    let tier = Math.floor(Math.log10(Math.abs(n)) / 3);
    if (tier >= suffixes.length) tier = suffixes.length - 1;
    const scaled = n / Math.pow(1000, tier);
    return (scaled >= 100 ? scaled.toFixed(0) : scaled >= 10 ? scaled.toFixed(1) : scaled.toFixed(2)) + suffixes[tier];
  };

  ns.RARITIES = [
    { id: 0, name: 'Thường', color: '#d1d5db', mult: 1.0, affixes: 0, dust: 3, weight: 52 },
    { id: 1, name: 'Ít Gặp', color: '#4ade80', mult: 1.45, affixes: 1, dust: 8, weight: 28 },
    { id: 2, name: 'Hiếm', color: '#60a5fa', mult: 2.1, affixes: 2, dust: 20, weight: 13 },
    { id: 3, name: 'Sử Thi', color: '#c084fc', mult: 3.1, affixes: 3, dust: 50, weight: 5 },
    { id: 4, name: 'Huyền Thoại', color: '#fb923c', mult: 4.8, affixes: 4, dust: 140, weight: 1.7 },
    { id: 5, name: 'Thần Thoại', color: '#f87171', mult: 7.5, affixes: 5, dust: 400, weight: 0.3 }
  ];

  ns.SLOTS = {
    weapon: {
      id: 'weapon',
      label: 'Vũ Khí',
      icon: '⚔️',
      mainStat: 'atk',
      names: ['Kiếm Sắt', 'Đại Đao', 'Kiếm Cổ Ngữ', 'Thanh Long Đao', 'Thần Kiếm Aether']
    },
    armor: {
      id: 'armor',
      label: 'Áo Giáp',
      icon: '🛡️',
      mainStat: 'hp',
      names: ['Áo Vải Bền', 'Giáp Xích', 'Giáp Thép Rèn', 'Giáp Long Lân', 'Thánh Giáp Tinh Tú']
    },
    helmet: {
      id: 'helmet',
      label: 'Mũ Giáp',
      icon: '🪖',
      mainStat: 'def',
      names: ['Mũ Da', 'Mũ Sắt', 'Mũ Kỵ Sĩ', 'Vương Miện Tro Tàn', 'Mũ Thần Hộ Mệnh']
    },
    boots: {
      id: 'boots',
      label: 'Giày',
      icon: '👢',
      mainStat: 'aspd',
      names: ['Giày Da', 'Ủng Hành Quân', 'Giày Lướt Gió', 'Ủng Sấm Sét', 'Giày Bước Hư Không']
    },
    ring: {
      id: 'ring',
      label: 'Nhẫn',
      icon: '💍',
      mainStat: 'critDmg',
      names: ['Nhẫn Đồng', 'Nhẫn Bạc', 'Nhẫn Huyết Ngọc', 'Nhẫn Ma Thuật', 'Nhẫn Vĩnh Hằng']
    },
    amulet: {
      id: 'amulet',
      label: 'Dây Chuyền',
      icon: '📿',
      mainStat: 'goldFind',
      names: ['Bùa Gỗ', 'Mặt Bạc', 'Ngọc Tham Lam', 'Trái Tim Hư Không', 'Ấn Ký Aether']
    }
  };

  ns.SLOT_ORDER = ['weapon', 'armor', 'helmet', 'boots', 'ring', 'amulet'];

  ns.AFFIX_POOL = [
    { key: 'atkPct', label: 'Công %', min: 4, max: 14, unit: '%' },
    { key: 'hpPct', label: 'Máu %', min: 5, max: 16, unit: '%' },
    { key: 'defFlat', label: 'Giáp', min: 2, max: 10, scaleStage: true, unit: '' },
    { key: 'critRate', label: 'Tỷ lệ Bạo', min: 1.5, max: 6, unit: '%' },
    { key: 'critDmg', label: 'ST Bạo', min: 8, max: 28, unit: '%' },
    { key: 'aspd', label: 'Tốc Đánh', min: 3, max: 12, unit: '%' },
    { key: 'lifesteal', label: 'Hút Máu', min: 1, max: 4, unit: '%' },
    { key: 'goldFind', label: 'Rớt Vàng', min: 8, max: 25, unit: '%' },
    { key: 'lootLuck', label: 'May Mắn Đồ', min: 6, max: 20, unit: '%' }
  ];

  ns.LEGENDARY_EFFECTS = [
    { id: 'lightning', name: 'Sét Phán Quyết', desc: 'Mỗi đòn thứ 4 giáng sét gây 180% ATK' },
    { id: 'vampiric', name: 'Khát Máu', desc: 'Tăng thêm +4% Hút máu & +15% Tốc đánh' },
    { id: 'greed', name: 'Bàn Tay Midas', desc: 'Tăng thêm +45% Rớt Vàng & +20% May mắn đồ' },
    { id: 'executioner', name: 'Đao Phủ', desc: 'Gây thêm +35% sát thương lên Boss' }
  ];

  ns.GATHER_RESOURCES = {
    wood: { id: 'wood', name: 'Gỗ', icon: '🪵', color: '#c08457' },
    ore: { id: 'ore', name: 'Khoáng Sản', icon: '🪨', color: '#94a3b8' },
    herb: { id: 'herb', name: 'Thảo Dược', icon: '🌿', color: '#4ade80' },
    crystal: { id: 'crystal', name: 'Pha Lê', icon: '💎', color: '#38bdf8' }
  };

  // Hệ thống tài nguyên mở rộng (dễ dàng thêm loại mới sau này)
  ns.RESOURCES = {
    wood: { id: 'wood', name: 'Gỗ Nguyên Sinh', icon: '🪵', color: '#c08457', category: 'gather', tier: 1, desc: 'Khai thác từ Rừng & quái thảo nguyên' },
    ore: { id: 'ore', name: 'Quặng Sắt', icon: '🪨', color: '#94a3b8', category: 'gather', tier: 1, desc: 'Khai thác từ Hầm Mỏ & dùng để rèn/cường hóa' },
    herb: { id: 'herb', name: 'Thảo Dược', icon: '🌿', color: '#4ade80', category: 'gather', tier: 1, desc: 'Thu thập từ Đồng Cỏ & chế thuốc' },
    crystal: { id: 'crystal', name: 'Pha Lê Thô', icon: '💎', color: '#38bdf8', category: 'gather', tier: 2, desc: 'Thu thập từ Tàn Tích & dùng để chế Ngọc' },
    slimeGel: { id: 'slimeGel', name: 'Nhựa Quái', icon: '🟢', color: '#84cc16', category: 'mob', tier: 1, desc: 'Rớt từ Slime & quái Đầm Lầy' },
    beastHide: { id: 'beastHide', name: 'Da Thú', icon: '🐾', color: '#d97706', category: 'mob', tier: 1, desc: 'Rớt từ Sói, Goblin, Orc ở Rừng & Đồng Cỏ' },
    boneShard: { id: 'boneShard', name: 'Mảnh Xương', icon: '🦴', color: '#e2e8f0', category: 'mob', tier: 2, desc: 'Rớt từ Bộ Xương, Xác Ướp ở Hầm Mỏ' },
    emberCore: { id: 'emberCore', name: 'Than Hỏa', icon: '🔥', color: '#fb923c', category: 'mob', tier: 3, desc: 'Rớt từ Tiểu Quỷ Lửa, Rồng & Vùng Dung Nham' },
    frostEssence: { id: 'frostEssence', name: 'Tinh Chất Băng', icon: '❄️', color: '#67e8f9', category: 'mob', tier: 3, desc: 'Rớt từ Tinh Linh Băng & Vùng Tuyết' },
    shadowDust: { id: 'shadowDust', name: 'Bụi Hắc Ám', icon: '🌑', color: '#c084fc', category: 'mob', tier: 4, desc: 'Rớt từ Pháp Sư, Quái Tinh Anh & Boss' }
  };

  ns.RESOURCE_ORDER = Object.keys(ns.RESOURCES);

  ns.BIOME_MOB_DROPS = {
    forest: ['beastHide', 'slimeGel'],
    mine: ['boneShard', 'ore'],
    swamp: ['slimeGel', 'herb'],
    ruins: ['shadowDust', 'crystal'],
    lava: ['emberCore', 'boneShard'],
    tundra: ['frostEssence', 'crystal'],
    void: ['shadowDust', 'emberCore']
  };

  ns.GEMS_DATA = [
    { id: 'ruby', name: 'Hồng Ngọc', icon: '🔴', color: '#f87171', statKey: 'atk', statLabel: 'ATK', baseVal: 14, unit: '', craftRes: 'emberCore', craftCrystal: 4, desc: 'Tăng Sát Thương Tấn Công' },
    { id: 'sapphire', name: 'Lam Ngọc', icon: '🔵', color: '#60a5fa', statKey: 'hp', statLabel: 'Max HP', baseVal: 90, unit: '', craftRes: 'frostEssence', craftCrystal: 4, desc: 'Tăng Máu Tối Đa' },
    { id: 'emerald', name: 'Lục Ngọc', icon: '🟢', color: '#4ade80', statKey: 'aspd', statLabel: 'Tốc Đánh', baseVal: 5, unit: '%', craftRes: 'slimeGel', craftCrystal: 3, desc: 'Tăng Tốc Độ Đánh' },
    { id: 'topaz', name: 'Hoàng Ngọc', icon: '🟡', color: '#facc15', statKey: 'critDmg', statLabel: 'ST Bạo', baseVal: 16, unit: '%', craftRes: 'beastHide', craftCrystal: 3, desc: 'Tăng Sát Thương Bạo Kích' },
    { id: 'onyx', name: 'Huyền Ngọc', icon: '🟣', color: '#c084fc', statKey: 'def', statLabel: 'Giáp', baseVal: 7, unit: '', craftRes: 'boneShard', craftCrystal: 3, desc: 'Tăng Phòng Thủ' }
  ];

  ns.GEM_TIER_MULT = [1, 1.8, 3.2, 5.5, 9.5];

  ns.FORGE_TIERS = [
    { tier: 0, name: 'Sơ Cấp', stageEquiv: 3, reqHeroLv: 1, minRarity: 1, maxRarity: 2, sockets: [1, 1], gold: 40, resMult: 1 },
    { tier: 1, name: 'Tinh Luyện', stageEquiv: 10, reqHeroLv: 6, minRarity: 1, maxRarity: 3, sockets: [1, 2], gold: 140, resMult: 2 },
    { tier: 2, name: 'Kiệt Tác', stageEquiv: 20, reqHeroLv: 14, minRarity: 2, maxRarity: 4, sockets: [2, 2], gold: 420, resMult: 3.5 },
    { tier: 3, name: 'Thánh Vật', stageEquiv: 32, reqHeroLv: 24, minRarity: 3, maxRarity: 5, sockets: [2, 3], gold: 1100, resMult: 5.5 },
    { tier: 4, name: 'Thần Khí', stageEquiv: 45, reqHeroLv: 34, minRarity: 3, maxRarity: 5, sockets: [3, 3], gold: 2600, resMult: 8 }
  ];

  ns.FORGE_SLOT_COSTS = {
    weapon: { ore: 5, wood: 3, beastHide: 2 },
    armor: { ore: 6, beastHide: 3, boneShard: 2 },
    helmet: { ore: 4, boneShard: 3, slimeGel: 2 },
    boots: { wood: 4, beastHide: 4, slimeGel: 2 },
    ring: { crystal: 3, emberCore: 2, shadowDust: 1 },
    amulet: { crystal: 3, frostEssence: 2, shadowDust: 1 }
  };

  ns.MAX_SKILL_POINTS = 35;

  ns.SKILL_BRANCHES = [
    { id: 'combat', name: 'Chiến Đấu', icon: '⚔️', color: '#f87171', desc: 'Tăng sức mạnh trực chiến (ATK, HP, Bạo, Tốc đánh)' },
    { id: 'smith', name: 'Nghề Rèn', icon: '⚒️', color: '#fb923c', desc: 'Mở khóa rèn đồ phẩm chất cao, tăng tỉ lệ & giảm phí nâng cấp' },
    { id: 'gem', name: 'Nghề Ngọc', icon: '💎', color: '#38bdf8', desc: 'Mở khóa chế ngọc cấp cao, tăng tỉ lệ khảm & hiệu suất ngọc' }
  ];

  ns.SKILL_NODES = [
    // Combat (18 SP max)
    { id: 'combat_might', branch: 'combat', name: 'Cường Lực', icon: '💪', maxRank: 5, reqHeroLv: 1, reqNode: null, desc: '+6% ATK tổng mỗi cấp' },
    { id: 'combat_vitality', branch: 'combat', name: 'Sinh Lực', icon: '❤️', maxRank: 5, reqHeroLv: 4, reqNode: { id: 'combat_might', rank: 2 }, desc: '+6% Max HP & +5% Hồi máu mỗi cấp' },
    { id: 'combat_precision', branch: 'combat', name: 'Chuẩn Xác', icon: '🎯', maxRank: 4, reqHeroLv: 10, reqNode: { id: 'combat_vitality', rank: 2 }, desc: '+2.5% Tỷ lệ Bạo & +12% ST Bạo mỗi cấp' },
    { id: 'combat_swiftness', branch: 'combat', name: 'Thần Tốc', icon: '⚡', maxRank: 4, reqHeroLv: 18, reqNode: { id: 'combat_precision', rank: 2 }, desc: '+4% Tốc Đánh & +6% ST Kỹ năng mỗi cấp' },
    // Blacksmithing (17 SP max)
    { id: 'smith_craft', branch: 'smith', name: 'Khai Mở Lò Rèn', icon: '🔨', maxRank: 5, reqHeroLv: 1, reqNode: null, desc: 'Mở khóa rèn đồ phẩm chất cao (Lv.1-5) & +7% chỉ số cố định đồ rèn/cấp' },
    { id: 'smith_affix', branch: 'smith', name: 'Tôi Luyện Dòng Ẩn', icon: '✨', maxRank: 4, reqHeroLv: 4, reqNode: { id: 'smith_craft', rank: 2 }, desc: '+15% giá trị dòng ngẫu nhiên & tăng cơ hội thêm dòng khi rèn' },
    { id: 'smith_upgrade', branch: 'smith', name: 'Bậc Thầy Cường Hóa', icon: '🛡️', maxRank: 4, reqHeroLv: 10, reqNode: { id: 'smith_affix', rank: 2 }, desc: '+10% tỉ lệ thành công nâng cấp & -10% tài nguyên tiêu hao/cấp' },
    { id: 'smith_salvage', branch: 'smith', name: 'Tái Chế Tinh Hoa', icon: '♻️', maxRank: 4, reqHeroLv: 18, reqNode: { id: 'smith_upgrade', rank: 2 }, desc: '+20% tài nguyên khi rã đồ & +10% cơ hội rèn ra thêm lỗ ngọc' },
    // Jewelcrafting (17 SP max)
    { id: 'gem_unlock', branch: 'gem', name: 'Chế Tác Ngọc', icon: '💠', maxRank: 5, reqHeroLv: 1, reqNode: null, desc: 'Mở khóa tinh luyện Ngọc Cấp 1→5 & +10% hiệu suất chỉ số Ngọc/cấp' },
    { id: 'gem_socket', branch: 'gem', name: 'Thuật Khảm Ngọc', icon: '🔮', maxRank: 4, reqHeroLv: 4, reqNode: { id: 'gem_unlock', rank: 2 }, desc: '+10% tỉ lệ thành công khi khảm ngọc & giảm rủi ro vỡ ngọc/cấp' },
    { id: 'gem_polish', branch: 'gem', name: 'Cộng Hưởng Pha Lê', icon: '🌟', maxRank: 4, reqHeroLv: 10, reqNode: { id: 'gem_socket', rank: 2 }, desc: '+8% chỉ số cộng hưởng trên trang bị đã khảm đủ ngọc mỗi cấp' },
    { id: 'gem_extract', branch: 'gem', name: 'Khai Khoáng Pha Lê', icon: '⛏️', maxRank: 4, reqHeroLv: 18, reqNode: { id: 'gem_polish', rank: 2 }, desc: '+15% tỉ lệ rớt Pha Lê & nguyên liệu Tinh Khiết/Hoàn Mỹ mỗi cấp' }
  ];

  ns.RESOURCE_QUALITIES = [
    { id: 0, name: 'Thường', short: 'Thường', color: '#d1d5db', mult: 1.0, bonusAffix: 0 },
    { id: 1, name: 'Tinh Khiết', short: 'Tinh Khiết', color: '#4ade80', mult: 1.18, bonusAffix: 1 },
    { id: 2, name: 'Hoàn Mỹ', short: 'Hoàn Mỹ', color: '#38bdf8', mult: 1.38, bonusAffix: 2 }
  ];

  ns.MAP_TYPES = [
    {
      id: 'forest',
      name: 'Rừng Nguyên Sinh',
      icon: '🌲',
      resource: 'wood',
      unlockStage: 1,
      mapX: 88,
      mapY: 66,
      desc: 'Treo máy để chặt Gỗ 🪵 từ quái rừng và cổ thụ.',
      skyTop: '#16243b',
      skyBot: '#29485e',
      groundTop: '#2d5a3c',
      groundBot: '#1d3326',
      hillColor: '#1c3a35',
      mobs: ['slime', 'treant', 'goblin'],
      boss: 'orcBoss'
    },
    {
      id: 'mine',
      name: 'Hầm Mỏ Hắc Ám',
      icon: '⛏️',
      resource: 'ore',
      unlockStage: 1,
      mapX: 432,
      mapY: 66,
      desc: 'Khai thác Khoáng Sản 🪨 từ Người Đá và mạch quặng.',
      skyTop: '#14131f',
      skyBot: '#272338',
      groundTop: '#4c465e',
      groundBot: '#221e2e',
      hillColor: '#1e1a2b',
      mobs: ['bat', 'golem', 'skeleton'],
      boss: 'lichBoss'
    },
    {
      id: 'swamp',
      name: 'Đầm Thảo Dược',
      icon: '🌿',
      resource: 'herb',
      unlockStage: 5,
      mapX: 88,
      mapY: 204,
      desc: 'Thu thập Thảo Dược 🌿 quý hiếm giúp hồi phục & hút máu.',
      skyTop: '#112622',
      skyBot: '#224a40',
      groundTop: '#31634b',
      groundBot: '#193327',
      hillColor: '#18382d',
      mobs: ['slime', 'treant', 'orc'],
      boss: 'orcBoss'
    },
    {
      id: 'crystal',
      name: 'Khe Nứt Pha Lê',
      icon: '💎',
      resource: 'crystal',
      unlockStage: 10,
      mapX: 432,
      mapY: 204,
      desc: 'Khai thác Pha Lê 💎 tăng mạnh May mắn đồ & Kỹ năng.',
      skyTop: '#140c29',
      skyBot: '#381d5c',
      groundTop: '#4c2c7a',
      groundBot: '#211338',
      hillColor: '#2b1647',
      mobs: ['darkKnight', 'lich', 'golem'],
      boss: 'dragonBoss'
    },
    {
      id: 'volcano',
      name: 'Núi Lửa Tro Tàn',
      icon: '🌋',
      resource: 'ore',
      unlockStage: 12,
      desc: 'Vùng nham thạch nóng bỏng, rơi nhiều Khoáng Sản 🪨 & Bụi Rèn.',
      skyTop: '#2b1012',
      skyBot: '#591e1a',
      groundTop: '#6e2e26',
      groundBot: '#2e1110',
      hillColor: '#421614',
      mobs: ['orc', 'darkKnight', 'golem'],
      boss: 'dragonBoss'
    },
    {
      id: 'glacier',
      name: 'Đỉnh Băng Giá',
      icon: '❄️',
      resource: 'crystal',
      unlockStage: 15,
      desc: 'Vùng băng vĩnh cửu, rơi nhiều Pha Lê 💎 & Tinh Hạch.',
      skyTop: '#0f2338',
      skyBot: '#274f78',
      groundTop: '#7ea8cc',
      groundBot: '#334f6e',
      hillColor: '#223e5e',
      mobs: ['skeleton', 'lich', 'darkKnight'],
      boss: 'lichBoss'
    }
  ];

  ns.ZONES = ns.MAP_TYPES;

  ns.WORLD_WIDTH = 3200;
  ns.WORLD_HEIGHT = 2400;
  ns.BASE_X = 1600;
  ns.BASE_Y = 1200;

  ns.WORLD_MAPS = [
    {
      tier: 1,
      name: 'Lục Địa Khởi Nguyên',
      icon: '🌍',
      minLv: 1,
      maxLv: 20,
      unlockStage: 1,
      yieldMult: 1.0,
      minRarity: 0,
      tint: null,
      desc: 'Bản đồ tân thủ (Lv.1–20), cân bằng Gỗ, Khoáng Sản & Thảo Dược.'
    },
    {
      tier: 2,
      name: 'Vùng Đất Bóng Đêm',
      icon: '🌑',
      minLv: 21,
      maxLv: 40,
      unlockStage: 21,
      yieldMult: 2.2,
      minRarity: 1,
      tint: 'rgba(20, 8, 40, 0.22)',
      desc: 'Bản đồ trung cấp (Lv.21–40), x2.2 sản lượng & rơi đồ Ít Gặp+.'
    },
    {
      tier: 3,
      name: 'Đỉnh Cao Tinh Tú',
      icon: '🌌',
      minLv: 41,
      maxLv: 70,
      unlockStage: 41,
      yieldMult: 4.5,
      minRarity: 2,
      tint: 'rgba(10, 28, 56, 0.24)',
      desc: 'Bản đồ cao cấp (Lv.41–70), x4.5 sản lượng & rơi đồ Hiếm+.'
    },
    {
      tier: 4,
      name: 'Cõi Thần Thoại',
      icon: '👑',
      minLv: 71,
      maxLv: 110,
      unlockStage: 71,
      yieldMult: 9.0,
      minRarity: 3,
      tint: 'rgba(58, 12, 16, 0.25)',
      desc: 'Bản đồ tối thượng (Lv.71+), x9.0 sản lượng & rơi đồ Sử Thi+.'
    }
  ];

  ns.getWorldBiome = function (x, y, mapTier = 1) {
    // 6 organic biome regions across the 3200x2400 Open World, shifted per World Tier
    const nx = x + Math.sin(y * 0.0045 + mapTier) * 180;
    const ny = y + Math.cos(x * 0.004 + mapTier * 1.7) * 150;
    if (mapTier === 2) {
      if (ny < 1200) {
        if (nx < 1080) return 'mine';
        if (nx < 2120) return 'volcano';
        return 'swamp';
      }
      if (nx < 1080) return 'crystal';
      if (nx < 2120) return 'glacier';
      return 'forest';
    }
    if (mapTier >= 3) {
      if (ny < 1200) {
        if (nx < 1080) return 'volcano';
        if (nx < 2120) return 'crystal';
        return 'glacier';
      }
      if (nx < 1080) return 'mine';
      if (nx < 2120) return 'swamp';
      return 'crystal';
    }
    if (ny < 1200) {
      if (nx < 1080) return 'forest';
      if (nx < 2120) return 'mine';
      return 'volcano';
    }
    if (nx < 1080) return 'swamp';
    if (nx < 2120) return 'crystal';
    return 'glacier';
  };

  ns.getWorldLevelAt = function (x, y, mapTier = 1) {
    const cfg = ns.WORLD_MAPS.find((w) => w.tier === mapTier) || ns.WORLD_MAPS[0];
    const maxDist = 1850;
    const dist = Math.min(maxDist, Math.hypot(x - ns.BASE_X, y - ns.BASE_Y));
    const ratio = dist / maxDist;
    return Math.round(cfg.minLv + ratio * (cfg.maxLv - cfg.minLv));
  };

  ns.CLASSES_DATA = {
    warrior: {
      id: 'warrior',
      name: 'Chiến Binh',
      icon: '🛡️',
      sprite: 'hero',
      atkScale: 1.0,
      hpScale: 1.25,
      aspdBonus: 0,
      critBonus: 0,
      range: 88,
      ranged: false,
      desc: 'Cận chiến bền bỉ, HP cao (+25% HP), đứng tuyến đầu.'
    },
    archer: {
      id: 'archer',
      name: 'Cung Thủ',
      icon: '🏹',
      sprite: 'archer',
      atkScale: 1.05,
      hpScale: 0.85,
      aspdBonus: 0.4,
      critBonus: 12,
      range: 340,
      ranged: true,
      projColor: '#fde047',
      desc: 'Bắn tên tầm xa tốc độ cao (+0.4 ASPD, +12% Bạo).'
    },
    wizard: {
      id: 'wizard',
      name: 'Pháp Sư',
      icon: '🔮',
      sprite: 'wizard',
      atkScale: 1.28,
      hpScale: 0.78,
      aspdBonus: -0.05,
      critBonus: 5,
      range: 360,
      ranged: true,
      aoe: true,
      projColor: '#f97316',
      desc: 'Phóng cầu lửa tầm xa gây sát thương phép diện rộng.'
    },
    cleric: {
      id: 'cleric',
      name: 'Tu Sĩ',
      icon: '✨',
      sprite: 'cleric',
      atkScale: 0.85,
      hpScale: 1.05,
      aspdBonus: 0.05,
      critBonus: 0,
      range: 260,
      ranged: true,
      healer: true,
      projColor: '#4ade80',
      desc: 'Tấn công tầm trung và hồi 2.5% Max HP cho Team mỗi đòn.'
    }
  };

  ns.CLASS_ORDER = ['warrior', 'archer', 'wizard', 'cleric'];
  ns.PARTY_SLOT_COSTS = [0, 150, 600, 1500];

  ns.BUILDINGS_DATA = [
    {
      id: 'clanHall',
      name: 'Đại Sảnh Clan',
      icon: '🏰',
      mapX: 1600,
      mapY: 1200,
      costs: { wood: 15, ore: 15 },
      costScale: 1.5,
      desc: 'Trung tâm Thành Trì Clan: +1 Thành viên, +10% ATK/HP & +15% Sản lượng / cấp'
    },
    {
      id: 'lumberCamp',
      name: 'Trại Thợ Mộc',
      icon: '🏠',
      mapX: 1500,
      mapY: 1135,
      costs: { wood: 10, ore: 4 },
      costScale: 1.45,
      desc: '+15% Tổng HP & +12% Sản lượng khai thác / cấp'
    },
    {
      id: 'smeltery',
      name: 'Lò Luyện Kim',
      icon: '⚒️',
      mapX: 1700,
      mapY: 1135,
      costs: { ore: 10, wood: 4 },
      costScale: 1.45,
      desc: '+15% Tổng ATK & +10% Chỉ số Trang bị / cấp'
    },
    {
      id: 'alchemyGarden',
      name: 'Vườn Giả Kim',
      icon: '🧪',
      mapX: 1500,
      mapY: 1265,
      costs: { herb: 8, wood: 6 },
      costScale: 1.5,
      desc: '+1.5% Hút máu & +0.8% Hồi HP/s / cấp'
    },
    {
      id: 'crystalShrine',
      name: 'Đài Pha Lê',
      icon: '🔮',
      mapX: 1700,
      mapY: 1265,
      costs: { crystal: 8, ore: 6 },
      costScale: 1.5,
      desc: '+12% May mắn đồ & +15% ST Kỹ năng / cấp'
    }
  ];

  ns.CRAFT_RECIPES = [
    {
      id: 'craftRare',
      name: 'Rèn Rương Đồ Hiếm+',
      icon: '📦',
      minRarity: 2,
      costs: { wood: 15, ore: 15 },
      desc: 'Đúc ngay 1 trang bị từ Hiếm (Lam) trở lên theo ải cao nhất.'
    },
    {
      id: 'craftEpic',
      name: 'Rèn Rương Sử Thi+',
      icon: '🎁',
      minRarity: 3,
      costs: { wood: 35, ore: 40, crystal: 15 },
      desc: 'Đúc ngay 1 trang bị từ Sử Thi (Tím) trở lên để gộp sao!'
    }
  ];

  ns.ELITE_TIERS = [
    { tier: 1, name: 'Tinh Anh', color: '#4ade80', hpMult: 2.8, atkMult: 1.25, armorBonus: 0.10, minRarity: 1, weight: 60 },
    { tier: 2, name: 'Thủ Lĩnh', color: '#c084fc', hpMult: 4.2, atkMult: 1.5, armorBonus: 0.18, minRarity: 2, weight: 30 },
    { tier: 3, name: 'Ác Bá', color: '#fb923c', hpMult: 6.0, atkMult: 1.8, armorBonus: 0.25, minRarity: 3, weight: 10 }
  ];

  ns.ELITE_AFFIXES = [
    { id: 'berserk', name: 'Cuồng Bạo', icon: '🔥', color: '#ef4444', atkMult: 1.35, skillName: 'Bùng Nổ Lửa', desc: '+35% ATK & Skill Bùng Nổ Lửa' },
    { id: 'stone', name: 'Giáp Đá', icon: '🛡️', color: '#94a3b8', dmgTakenMult: 0.75, skillName: 'Khiên Địa Chấn', desc: 'Giảm 25% ST & Hồi giáp' },
    { id: 'swift', name: 'Nhanh Nhẹn', icon: '⚡', color: '#facc15', speedMult: 1.4, aspdMult: 1.35, skillName: 'Liên Kích Sấm', desc: '+40% Tốc độ & Liên Kích 2 lần' },
    { id: 'vamp', name: 'Hút Máu', icon: '🩸', color: '#c084fc', lifesteal: 0.25, skillName: 'Huyết Tiễn', desc: 'Hút 25% ST & Bắn Huyết Tiễn' }
  ];

  ns.ENEMIES = {
    slime: { id: 'slime', name: 'Slime Xanh', family: 'forest', role: 'Cận chiến', hpMult: 0.85, atkMult: 0.8, speed: 42 },
    treant: { id: 'treant', name: 'Mộc Tinh', family: 'forest', role: 'Chống chịu', hpMult: 1.15, atkMult: 0.95, speed: 38, armor: 0.12 },
    golem: { id: 'golem', name: 'Người Đá Quặng', family: 'stone', role: 'Chống chịu', hpMult: 1.35, atkMult: 1.1, speed: 34, armor: 0.22, aoeSkill: { name: 'Địa Chấn AoE', color: '#94a3b8', mult: 1.25, radius: 95 } },
    bat: { id: 'bat', name: 'Dơi Bóng Đêm', family: 'magic', role: 'Bay nhanh', hpMult: 0.75, atkMult: 1.0, speed: 65, fly: true },
    goblin: { id: 'goblin', name: 'Goblin Đạo Tặc', family: 'forest', role: 'Cận chiến', hpMult: 1.0, atkMult: 1.05, speed: 55 },
    goblinArcher: { id: 'goblinArcher', name: 'Goblin Cung Thủ', family: 'forest', role: 'Đánh xa', hpMult: 0.9, atkMult: 1.2, speed: 46, ranged: true, range: 245, projColor: '#fde047', comboHits: 2 },
    pyroImp: { id: 'pyroImp', name: 'Tiểu Quỷ Lửa', family: 'stone', role: 'Đánh xa', hpMult: 1.05, atkMult: 1.3, speed: 48, fly: true, ranged: true, range: 255, projColor: '#f97316', aoeSkill: { name: 'Bão Lửa AoE', color: '#f97316', mult: 1.35, radius: 90 } },
    elfMage: { id: 'elfMage', name: 'Hắc Pháp Sư', family: 'magic', role: 'Đánh xa', hpMult: 1.15, atkMult: 1.45, speed: 40, ranged: true, range: 270, projColor: '#c084fc', aoeSkill: { name: 'Mưa Hắc Ám AoE', color: '#c084fc', mult: 1.4, radius: 100 } },
    frostSpirit: { id: 'frostSpirit', name: 'Tinh Linh Băng', family: 'magic', role: 'Đánh xa', hpMult: 1.2, atkMult: 1.4, speed: 44, fly: true, ranged: true, range: 265, projColor: '#38bdf8', aoeSkill: { name: 'Sóng Băng AoE', color: '#38bdf8', mult: 1.35, radius: 95 } },
    skeleton: { id: 'skeleton', name: 'Bộ Xương Chiến', family: 'stone', role: 'Cận chiến', hpMult: 1.15, atkMult: 1.15, speed: 46 },
    orc: { id: 'orc', name: 'Orc Cuồng Nộ', family: 'stone', role: 'Cận chiến', hpMult: 1.4, atkMult: 1.25, speed: 40, comboHits: 2 },
    darkKnight: { id: 'darkKnight', name: 'Hiệp Sĩ Đen', family: 'stone', role: 'Chống chịu', hpMult: 1.6, atkMult: 1.35, speed: 44, armor: 0.18, comboHits: 2 },
    lich: { id: 'lich', name: 'Pháp Sư Xương', family: 'magic', role: 'Đánh xa', hpMult: 1.25, atkMult: 1.4, speed: 38, fly: true, ranged: true, range: 250, projColor: '#a855f7', aoeSkill: { name: 'Vòng Tử Khí AoE', color: '#a855f7', mult: 1.35, radius: 95 } },

    // World 2+ Monsters
    wolf: { id: 'wolf', name: 'Sói Bóng Tối', family: 'forest', role: 'Tốc độ', hpMult: 1.1, atkMult: 1.3, speed: 68, comboHits: 2 },
    spider: { id: 'spider', name: 'Nhện Độc Hang Sâu', family: 'forest', role: 'Đánh xa', hpMult: 1.15, atkMult: 1.35, speed: 46, ranged: true, range: 230, projColor: '#4ade80' },
    demon: { id: 'demon', name: 'Ác Ma Tro Tàn', family: 'stone', role: 'Cận chiến', hpMult: 1.5, atkMult: 1.45, speed: 48, aoeSkill: { name: 'Nổ Tro Tàn AoE', color: '#ef4444', mult: 1.35, radius: 95 } },

    // World 3+ Monsters
    crystalGuard: { id: 'crystalGuard', name: 'Vệ Binh Pha Lê', family: 'magic', role: 'Chống chịu', hpMult: 1.75, atkMult: 1.3, speed: 34, armor: 0.28 },
    voidGhost: { id: 'voidGhost', name: 'Bóng Ma Hư Không', family: 'magic', role: 'Đánh xa', hpMult: 1.3, atkMult: 1.55, speed: 42, fly: true, ranged: true, range: 270, projColor: '#38bdf8', aoeSkill: { name: 'Xé Không Gian AoE', color: '#38bdf8', mult: 1.4, radius: 100 } },
    yeti: { id: 'yeti', name: 'Người Tuyết Băng Giá', family: 'stone', role: 'Chống chịu', hpMult: 1.65, atkMult: 1.4, speed: 36, armor: 0.2, comboHits: 2 },
    iceKnight: { id: 'iceKnight', name: 'Kỵ Sĩ Băng', family: 'magic', role: 'Cận chiến', hpMult: 1.55, atkMult: 1.5, speed: 46, comboHits: 2 },

    // World 4+ Monsters
    fallenAngel: { id: 'fallenAngel', name: 'Thiên Thần Sa Ngã', family: 'magic', role: 'Đánh xa', hpMult: 1.65, atkMult: 1.7, speed: 44, fly: true, ranged: true, range: 280, projColor: '#f43f5e', aoeSkill: { name: 'Thánh Quang AoE', color: '#f43f5e', mult: 1.45, radius: 105 } },
    titan: { id: 'titan', name: 'Titan Hủy Diệt', family: 'stone', role: 'Chống chịu', hpMult: 2.1, atkMult: 1.6, speed: 30, armor: 0.3, aoeSkill: { name: 'Chấn Động Titan AoE', color: '#fb923c', mult: 1.5, radius: 115 } },
    aetherReaper: { id: 'aetherReaper', name: 'Tử Thần Aether', family: 'magic', role: 'Sát thủ', hpMult: 1.55, atkMult: 1.85, speed: 56, fly: true, comboHits: 3 },

    // Special & Bosses (Trâu hơn + AoE + Combo)
    mimic: { id: 'mimic', name: 'Rương Vàng', family: 'stone', role: 'Kho báu', hpMult: 1.2, atkMult: 0.4, speed: 35, isMimic: true },
    orcBoss: { id: 'orcBoss', name: 'Đại Tướng Orc', family: 'stone', role: 'Boss', hpMult: 9.0, atkMult: 1.65, speed: 34, armor: 0.16, isBoss: true, bossSkill: 'roar', comboHits: 2, aoeSkill: { name: 'Địa Chấn Chiến Tướng AoE', color: '#fb923c', mult: 1.5, radius: 115 } },
    lichBoss: { id: 'lichBoss', name: 'Chúa Tể Xương', family: 'magic', role: 'Boss Triệu hồi', hpMult: 10.0, atkMult: 1.75, speed: 32, armor: 0.18, isBoss: true, fly: true, bossSkill: 'summon', aoeSkill: { name: 'Bão Tử Khí AoE', color: '#c084fc', mult: 1.5, radius: 115 } },
    spiderQueen: { id: 'spiderQueen', name: 'Vua Nhện Độc', family: 'forest', role: 'Boss Độc', hpMult: 10.5, atkMult: 1.8, speed: 36, armor: 0.18, isBoss: true, bossSkill: 'blast', comboHits: 2, aoeSkill: { name: 'Phun Độc AoE', color: '#4ade80', mult: 1.45, radius: 110 } },
    dragonBoss: { id: 'dragonBoss', name: 'Hỏa Long Cổ Đại', family: 'stone', role: 'Boss Hỏa', hpMult: 11.5, atkMult: 1.95, speed: 30, armor: 0.22, isBoss: true, fly: true, bossSkill: 'blast', comboHits: 2, aoeSkill: { name: 'Hơi Thở Rồng AoE', color: '#ef4444', mult: 1.6, radius: 120 } },
    iceKing: { id: 'iceKing', name: 'Băng Vương Cổ Đại', family: 'magic', role: 'Boss Băng', hpMult: 12.0, atkMult: 2.0, speed: 30, armor: 0.24, isBoss: true, bossSkill: 'blast', aoeSkill: { name: 'Bão Tuyết Vĩnh Cửu AoE', color: '#38bdf8', mult: 1.6, radius: 120 } },
    aetherLord: { id: 'aetherLord', name: 'Ma Vương Aether', family: 'magic', role: 'Boss Tối Thượng', hpMult: 13.5, atkMult: 2.15, speed: 32, armor: 0.28, isBoss: true, fly: true, bossSkill: 'summon', comboHits: 3, aoeSkill: { name: 'Hủy Diệt Hư Không AoE', color: '#f43f5e', mult: 1.7, radius: 130 } }
  };

  ns.WORLD_MONSTER_POOLS = {
    1: {
      forest: ['slime', 'treant', 'goblin', 'goblinArcher'],
      mine: ['bat', 'golem', 'skeleton', 'pyroImp'],
      swamp: ['slime', 'treant', 'goblinArcher'],
      crystal: ['darkKnight', 'lich', 'golem', 'elfMage'],
      volcano: ['orc', 'demon', 'pyroImp', 'golem'],
      glacier: ['skeleton', 'lich', 'frostSpirit', 'yeti']
    },
    2: {
      forest: ['wolf', 'spider', 'goblinArcher', 'elfMage'],
      mine: ['orc', 'darkKnight', 'pyroImp', 'golem'],
      swamp: ['spider', 'wolf', 'goblinArcher'],
      crystal: ['lich', 'elfMage', 'voidGhost'],
      volcano: ['demon', 'orc', 'pyroImp'],
      glacier: ['yeti', 'iceKnight', 'frostSpirit', 'lich']
    },
    3: {
      forest: ['wolf', 'spider', 'elfMage', 'voidGhost'],
      mine: ['crystalGuard', 'demon', 'pyroImp', 'darkKnight'],
      swamp: ['spider', 'voidGhost', 'elfMage'],
      crystal: ['crystalGuard', 'voidGhost', 'elfMage'],
      volcano: ['demon', 'titan', 'pyroImp'],
      glacier: ['yeti', 'iceKnight', 'frostSpirit', 'voidGhost']
    },
    4: {
      forest: ['fallenAngel', 'aetherReaper', 'elfMage'],
      mine: ['titan', 'crystalGuard', 'pyroImp'],
      swamp: ['aetherReaper', 'spider', 'voidGhost'],
      crystal: ['fallenAngel', 'crystalGuard', 'elfMage'],
      volcano: ['titan', 'demon', 'pyroImp'],
      glacier: ['iceKnight', 'frostSpirit', 'fallenAngel']
    }
  };

  ns.WORLD_BOSSES = [
    { id: 'worldDragon', tplId: 'dragonBoss', name: 'Long Thần Vĩnh Hằng', maxHpBase: 250000 },
    { id: 'worldAether', tplId: 'aetherLord', name: 'Ma Vương Aether', maxHpBase: 400000 }
  ];

  ns.SKILLS_DATA = [
    {
      id: 'whirlwind',
      name: 'Xoáy Kiếm',
      icon: '🌀',
      cd: 5,
      mpCost: 6,
      desc: 'Chém toàn bộ quái trước mặt gây sát thương AoE.',
      baseMult: 2.2,
      perLvMult: 0.35
    },
    {
      id: 'battlecry',
      name: 'Chiến Hống',
      icon: '📣',
      cd: 12,
      mpCost: 8,
      duration: 6,
      desc: 'Tăng ATK và Tốc đánh trong 6 giây.',
      baseBonus: 0.35,
      perLvBonus: 0.08
    },
    {
      id: 'meteor',
      name: 'Thiên Thạch',
      icon: '☄️',
      cd: 9,
      mpCost: 10,
      desc: 'Gọi thiên thạch nổ tung gây sát thương cực lớn.',
      baseMult: 4.5,
      perLvMult: 0.75
    },
    {
      id: 'shield',
      name: 'Khiên Thánh',
      icon: '🛡️',
      cd: 14,
      mpCost: 8,
      duration: 6,
      desc: 'Tạo lớp giáp ảo hấp thụ sát thương theo Max HP.',
      basePct: 0.35,
      perLvPct: 0.06
    }
  ];

  ns.TALENTS_DATA = [
    { id: 'atk', name: 'Sức Mạnh Tinh Tú', desc: '+25% Tổng ATK mỗi cấp', baseCost: 1, costScale: 1.5 },
    { id: 'hp', name: 'Thể Chất Bất Hoại', desc: '+25% Tổng HP mỗi cấp', baseCost: 1, costScale: 1.5 },
    { id: 'gold', name: 'Kho Báu Vô Tận', desc: '+30% Vàng & Bụi Rèn mỗi cấp', baseCost: 1, costScale: 1.6 },
    { id: 'luck', name: 'Mắt Săn Kho Báu', desc: '+15% May mắn rơi đồ hiếm mỗi cấp', baseCost: 2, costScale: 1.7 },
    { id: 'slotPower', name: 'Bậc Thầy Rèn Đúc', desc: '+20% Hiệu quả Cường hóa Ô đồ mỗi cấp', baseCost: 2, costScale: 1.8 },
    { id: 'startStage', name: 'Khởi Hành Thần Tốc', desc: 'Bắt đầu ở Ải cao hơn (+3 Ải/cấp) sau Chuyển sinh', baseCost: 3, costScale: 2.0, maxLv: 10 }
  ];

  ns.DUNGEONS_DATA = [
    {
      id: 'goldVault',
      name: 'Hầm Vàng Goblin',
      icon: '💰',
      mapX: 260,
      mapY: 42,
      duration: 30,
      desc: 'Đập Rương Vàng & Goblin trong 30 giây để gom Vàng khổng lồ.'
    },
    {
      id: 'forgeCrypt',
      name: 'Lò Rèn Cổ Đại',
      icon: '⚒️',
      mapX: 260,
      mapY: 224,
      duration: 30,
      desc: 'Tiêu diệt quái rèn để nhận hàng loạt Bụi Rèn và Trang bị.'
    },
    {
      id: 'bossRush',
      name: 'Đấu Trường Boss',
      icon: '🐉',
      mapX: 465,
      mapY: 132,
      duration: 40,
      desc: 'Hạ gục các Boss liên tiếp để săn Tinh Hạch & Đồ Hiếm.'
    }
  ];

  ns.DUNGEON_LEVELS = [
    { lv: 1, name: 'Lv.1 Tân Thủ', unlockStage: 1, stageBonus: 0, rewardMult: 1.0, minRarity: 0 },
    { lv: 2, name: 'Lv.2 Tinh Anh', unlockStage: 8, stageBonus: 6, rewardMult: 2.2, minRarity: 1 },
    { lv: 3, name: 'Lv.3 Ác Mộng', unlockStage: 16, stageBonus: 14, rewardMult: 4.5, minRarity: 2 },
    { lv: 4, name: 'Lv.4 Thần Thoại', unlockStage: 25, stageBonus: 24, rewardMult: 9.0, minRarity: 3 }
  ];

  ns.CONSUMABLES_DATA = [
    {
      id: 'hpPot',
      name: 'Bình Máu',
      icon: '🧪',
      desc: 'Hồi ngay +55% HP tối đa.',
      goldCost: 60,
      craftCosts: { herb: 3, wood: 2 }
    },
    {
      id: 'mpPot',
      name: 'Bình Mana',
      icon: '💧',
      desc: 'Hồi ngay +55% Mana (MP) tối đa để tung kỹ năng liên tục.',
      goldCost: 80,
      craftCosts: { herb: 2, crystal: 2 }
    },
    {
      id: 'regenScroll',
      name: 'Cuộn Hồi Phục',
      icon: '⚡',
      desc: 'Tăng +200% tốc độ hồi HP & MP theo thời gian thực trong 60 giây.',
      goldCost: 140,
      craftCosts: { wood: 5, ore: 4, herb: 3 }
    }
  ];

  ns.ALLY_BUFFS_DATA = [
    {
      id: 'healBlessing',
      name: 'Chúc Phúc Sinh Lực',
      giver: 'Sera (Vườn Giả Kim)',
      buildingId: 'alchemyGarden',
      icon: '💚',
      basePct: 50,
      perLvPct: 40,
      baseDur: 60,
      perLvDur: 10,
      baseCd: 120,
      desc: 'Buff hồi HP theo cấp 🧪 Vườn Giả Kim.'
    },
    {
      id: 'manaBlessing',
      name: 'Suối Nguồn Mana',
      giver: 'Vex (Đài Pha Lê)',
      buildingId: 'crystalShrine',
      icon: '💙',
      basePct: 50,
      perLvPct: 40,
      baseDur: 60,
      perLvDur: 10,
      baseCd: 120,
      desc: 'Buff hồi Mana theo cấp 🔮 Đài Pha Lê.'
    },
    {
      id: 'guildValor',
      name: 'Hào Khí Bang Hội',
      giver: 'Kael (Đại Sảnh Clan)',
      buildingId: 'clanHall',
      icon: '🔥',
      basePct: 25,
      perLvPct: 12,
      baseDur: 50,
      perLvDur: 10,
      baseCd: 130,
      desc: 'Buff +ATK & +Hồi phục theo cấp 🏰 Đại Sảnh Clan.'
    }
  ];

  ns.CLAN_EMBLEMS = ['🛡️', '⚔️', '🐉', '🔥', '🌟', '👑'];

  ns.CLAN_MEMBERS_DATA = [
    { id: 'm1', name: 'Kael (Bang Chủ)', role: 'Chiến Binh', icon: '🛡️', bonus: '+Vàng & EXP Clan', prod: { gold: 2, wood: 0.25 } },
    { id: 'm2', name: 'Lyra (Tiều Phu)', role: 'Khai Thác Rừng', icon: '🪓', bonus: '+Gỗ 🪵 tự động', prod: { wood: 0.5 } },
    { id: 'm3', name: 'Bram (Thợ Mỏ)', role: 'Khai Quặng', icon: '⛏️', bonus: '+Khoáng Sản 🪨 tự động', prod: { ore: 0.5 } },
    { id: 'm4', name: 'Sera (Giả Kim)', role: 'Thu Hoạch Dược', icon: '🌿', bonus: '+Thảo Dược 🌿 tự động', prod: { herb: 0.4 } },
    { id: 'm5', name: 'Vex (Học Giả)', role: 'Tìm Pha Lê', icon: '💎', bonus: '+Pha Lê 💎 tự động', prod: { crystal: 0.35 } },
    { id: 'm6', name: 'Drago (Hộ Vệ)', role: 'Tinh Nhuệ Clan', icon: '🐉', bonus: '+Sản lượng tổng hợp', prod: { gold: 5, wood: 0.5, ore: 0.5 } }
  ];
})(window.Aetheria);
