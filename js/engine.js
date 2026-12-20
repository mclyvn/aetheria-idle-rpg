window.Aetheria = window.Aetheria || {};

(function (ns) {
  'use strict';

  const SAVE_KEY = 'aetheria_idle_rpg_v1';

  function defaultState() {
    return {
      gold: 30,
      dust: 10,
      cores: 0,
      shards: 0,
      gatherRes: { wood: 0, ore: 0, herb: 0, crystal: 0 },
      resources: {
        wood: 0, ore: 0, herb: 0, crystal: 0,
        slimeGel: 0, beastHide: 0, boneShard: 0, emberCore: 0, frostEssence: 0, shadowDust: 0
      },
      resQualities: {},
      gems: {},
      heroLv: 1,
      heroExp: 0,
      skillTree: {},
      unlearnCount: 0,
      buildings: { clanHall: 0, lumberCamp: 0, smeltery: 0, alchemyGarden: 0, crystalShrine: 0 },
      clan: { name: 'Hội Aetheria', emblem: '🛡️', level: 1, exp: 0 },
      world: { mapTier: 1, heroX: 1380, heroY: 1100, targetX: 1380, targetY: 1100, biome: 'forest' },
      party: [
        { unlocked: true, classId: 'warrior' },
        { unlocked: false, classId: 'archer' },
        { unlocked: false, classId: 'wizard' },
        { unlocked: false, classId: 'cleric' }
      ],
      farmMapId: null,
      rebirthCount: 0,
      stage: 1,
      maxStage: 1,
      maxStageRun: 1,
      wave: 1,
      pushMode: true,
      bossFailed: false,
      restingAtCamp: false,
      statLv: { atk: 0, hp: 0, def: 0, crit: 0, goldFind: 0, mp: 0 },
      consumables: { hpPot: 3, mpPot: 2, regenScroll: 1 },
      autoHpPot: false,
      buffs: { regenScroll: 0, healBlessing: 0, manaBlessing: 0, guildValor: 0 },
      allyBuffCds: { healBlessing: 0, manaBlessing: 0, guildValor: 0 },
      slotEnhance: { weapon: 0, armor: 0, helmet: 0, boots: 0, ring: 0, amulet: 0 },
      equipped: { weapon: null, armor: null, helmet: null, boots: null, ring: null, amulet: null },
      inventory: [],
      invCap: 30,
      autoSalvageBelow: 0,
      skills: {
        whirlwind: { lv: 1, auto: true, cdLeft: 0 },
        battlecry: { lv: 1, auto: true, cdLeft: 0 },
        meteor: { lv: 1, auto: true, cdLeft: 0 },
        shield: { lv: 1, auto: true, cdLeft: 0 }
      },
      pet: { unlocked: false, lv: 1 },
      talents: { atk: 0, hp: 0, gold: 0, luck: 0, slotPower: 0, startStage: 0 },
      bestiary: {},
      dungeonKeys: { goldVault: 2, forgeCrypt: 2, bossRush: 2 },
      keyRegenTimer: 120,
      lastSaved: Date.now()
    };
  }

  class GameEngine {
    constructor() {
      this.state = defaultState();
      this.speedMult = 1;
      this.heroX = 165;
      this.groundY = 285;
      this.worldScroll = 0;
      this.heroHp = 120;
      this.heroMp = 100;
      this.heroShield = 0;
      this.heroAtkTimer = 0;
      this.heroSwingTimer = 0;
      this.partyAtkTimers = [0, 0, 0, 0];
      this.partySwingTimers = [0, 0, 0, 0];
      this.heroHitCount = 0;
      this.battleCryTimer = 0;
      this.petTimer = 0;
      this.waveDelayTimer = 0;
      this.bossTimer = 0;
      this.bossMaxTimer = 30;
      this.enemies = [];
      this.drops = [];
      this.particles = [];
      this.floatTexts = [];
      this.projectiles = [];
      this.enemyProjectiles = [];
      this.lightningBolts = [];
      this.meteors = [];
      this.aoeRings = [];
      this.whirlwindFlash = 0;
      this.dungeon = null; // { id, timeLeft, kills }
      this.dpsWindow = []; // { t, dmg }
      this.simTime = 0;
      this.clanProdTimer = 0;
      this.clanProdAccum = { gold: 0, wood: 0, ore: 0, herb: 0, crystal: 0 };
      this.worldSpawns = [];
      this.worldSpawnTimer = 22;
      this.worldScoutCd = 0;
      this.worldBoss = this.createWorldBossState(0);
      this.worldBossTick = 0;
      this.onLog = null;
      this.onUiDirty = null;
      this.pendingOffline = null;
    }

    init() {
      const offline = this.load();
      const st = this.getStats();
      this.heroHp = st.maxHp;
      this.heroMp = st.maxMp;
      this.seedWorldSpawns();
      this.spawnWave();
      if (offline) {
        this.pendingOffline = offline;
      }
    }

    createRandomSpawn() {
      let x = 80;
      let y = 80;
      // Pick random coordinates outside the Clan Base central plaza (radius 175)
      for (let tries = 0; tries < 15; tries++) {
        x = Math.round(70 + Math.random() * (ns.WORLD_WIDTH - 140));
        y = Math.round(70 + Math.random() * (ns.WORLD_HEIGHT - 140));
        if (Math.hypot(x - ns.BASE_X, y - ns.BASE_Y) > 175) break;
      }

      const roll = Math.random();
      if (roll < 0.24) {
        return {
          uid: 'sp_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
          kind: 'treasure',
          name: 'Rương Cổ Hoang',
          icon: '📦',
          x,
          y,
          ttl: 240,
          maxTtl: 240
        };
      }
      if (roll < 0.44) {
        return {
          uid: 'sp_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
          kind: 'ally',
          name: 'Trạm Đồng Minh',
          icon: '⛺',
          x,
          y,
          ttl: 240,
          maxTtl: 240
        };
      }

      const dng = ns.DUNGEONS_DATA[Math.floor(Math.random() * ns.DUNGEONS_DATA.length)];
      const unlockedLevels = ns.DUNGEON_LEVELS.filter((l) => this.state.maxStage >= l.unlockStage);
      const pickPool = unlockedLevels.length > 0 ? unlockedLevels : [ns.DUNGEON_LEVELS[0]];
      const lvCfg = pickPool[Math.floor(Math.random() * pickPool.length)];

      return {
        uid: 'sp_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
        kind: 'dungeon',
        dungeonId: dng.id,
        lv: lvCfg.lv,
        name: dng.name,
        icon: dng.icon,
        x,
        y,
        ttl: 240 + Math.floor(Math.random() * 120),
        maxTtl: 360
      };
    }

    seedWorldSpawns() {
      this.worldSpawns = [];
      for (let i = 0; i < 12; i++) {
        this.worldSpawns.push(this.createRandomSpawn());
      }
    }

    refreshWorldSpawns() {
      if (this.worldScoutCd > 0) return false;
      this.worldScoutCd = 10;
      this.seedWorldSpawns();
      this.log('🔍 Trinh sát đã quét toàn bộ World Map — xuất hiện các Phó bản & Rương mới!', '#66e3ff');
      this.markDirty();
      return true;
    }

    log(msg, color) {
      if (this.onLog) this.onLog(msg, color || '#eef2ff');
    }

    markDirty() {
      if (this.onUiDirty) this.onUiDirty();
    }

    getZone(stage) {
      const idx = Math.floor((stage - 1) / 10) % ns.ZONES.length;
      return ns.ZONES[idx];
    }

    getActiveZone() {
      if (!this.state.pushMode && this.state.farmMapId) {
        const found = ns.MAP_TYPES.find((m) => m.id === this.state.farmMapId);
        if (found) return found;
      }
      return this.getZone(this.state.stage);
    }

    getGatherYieldMult() {
      return 1 + ((this.state.buildings && this.state.buildings.lumberCamp) || 0) * 0.12;
    }

    getClanExpNext() {
      const lv = (this.state.clan && this.state.clan.level) || 1;
      return Math.floor(50 * Math.pow(1.6, lv - 1));
    }

    getMaxBuildingLv() {
      const lv = (this.state.clan && this.state.clan.level) || 1;
      return lv * 3;
    }

    getClanUnlockedMembers() {
      const hallLv = (this.state.buildings && this.state.buildings.clanHall) || 0;
      return Math.min(ns.CLAN_MEMBERS_DATA.length, 1 + hallLv);
    }

    getClanProductionRate() {
      const cLv = (this.state.clan && this.state.clan.level) || 1;
      const hallLv = (this.state.buildings && this.state.buildings.clanHall) || 0;
      const mult = 1 + (cLv - 1) * 0.2 + hallLv * 0.15;
      const count = this.getClanUnlockedMembers();
      const rate = { gold: 0, wood: 0, ore: 0, herb: 0, crystal: 0 };
      for (let i = 0; i < count; i++) {
        const m = ns.CLAN_MEMBERS_DATA[i];
        for (const [k, v] of Object.entries(m.prod)) {
          rate[k] = (rate[k] || 0) + v * mult;
        }
      }
      return rate;
    }

    addClanExp(amount) {
      const cl = this.state.clan;
      cl.exp += amount;
      while (cl.exp >= this.getClanExpNext()) {
        cl.exp -= this.getClanExpNext();
        cl.level++;
        this.log(`🏴 Clan ${cl.name} thăng Cấp ${cl.level}! Giới hạn công trình tăng lên Lv.${this.getMaxBuildingLv()}!`, '#ffd447');
        ns.Audio.rareLoot();
      }
    }

    contributeClan(kind) {
      const lv = this.state.clan.level || 1;
      if (kind === 'gold') {
        const cost = 50 * lv;
        if (this.state.gold < cost) return;
        this.state.gold -= cost;
        this.addClanExp(18);
      } else if (kind === 'wood') {
        const cost = 10 * lv;
        if ((this.state.gatherRes.wood || 0) < cost) return;
        this.state.gatherRes.wood -= cost;
        this.addClanExp(24);
      } else if (kind === 'ore') {
        const cost = 10 * lv;
        if ((this.state.gatherRes.ore || 0) < cost) return;
        this.state.gatherRes.ore -= cost;
        this.addClanExp(24);
      }
      ns.Audio.upgrade();
      this.markDirty();
    }

    setClanIdentity(name, emblem) {
      if (name && name.trim()) {
        this.state.clan.name = name.trim().slice(0, 24);
      }
      if (emblem) {
        this.state.clan.emblem = emblem;
      }
      this.save();
      this.markDirty();
    }

    getBuildingCosts(id) {
      const cfg = ns.BUILDINGS_DATA.find((b) => b.id === id);
      const lv = (this.state.buildings && this.state.buildings[id]) || 0;
      const out = {};
      for (const [resKey, baseAmt] of Object.entries(cfg.costs)) {
        out[resKey] = Math.floor(baseAmt * Math.pow(cfg.costScale, lv));
      }
      return out;
    }

    canUpgradeBuilding(id) {
      const lv = (this.state.buildings && this.state.buildings[id]) || 0;
      if (lv >= this.getMaxBuildingLv()) return false;
      const costs = this.getBuildingCosts(id);
      for (const [k, amt] of Object.entries(costs)) {
        if ((this.state.gatherRes[k] || 0) < amt) return false;
      }
      return true;
    }

    getStatUpgradeCost(key, lv) {
      const base = { atk: 12, hp: 12, def: 15, crit: 30, goldFind: 25, mp: 20 }[key] || 15;
      return Math.floor(base * Math.pow(1.13, lv));
    }

    getSlotEnhanceCost(slotId) {
      const lv = this.state.slotEnhance[slotId] || 0;
      return Math.floor(8 * Math.pow(1.28, lv));
    }

    getSkillUpgradeCost(skillId) {
      const lv = this.state.skills[skillId].lv;
      return Math.floor(3 * Math.pow(1.45, lv - 1));
    }

    getTalentCost(talentId) {
      const t = ns.TALENTS_DATA.find((x) => x.id === talentId);
      const lv = this.state.talents[talentId] || 0;
      return Math.floor(t.baseCost * Math.pow(t.costScale, lv));
    }

    getAllyBuffSpec(buffId) {
      const cfg = ns.ALLY_BUFFS_DATA.find((b) => b.id === buffId);
      if (!cfg) return null;
      const bld = this.state.buildings || {};
      const bldCfg = ns.BUILDINGS_DATA.find((b) => b.id === cfg.buildingId);
      const bldLv = bld[cfg.buildingId] || 0;
      const hallLv = bld.clanHall || 0;
      return {
        ...cfg,
        bldLv,
        bldName: bldCfg ? bldCfg.name : '',
        bldIcon: bldCfg ? bldCfg.icon : '',
        pct: cfg.basePct + bldLv * cfg.perLvPct,
        duration: cfg.baseDur + bldLv * cfg.perLvDur,
        cd: Math.max(45, cfg.baseCd - hallLv * 8)
      };
    }

    getStats() {
      const s = this.state;
      let atk = 12 + s.statLv.atk * 4 * Math.pow(1.045, Math.floor(s.statLv.atk / 10));
      let maxHp = 110 + s.statLv.hp * 26 * Math.pow(1.045, Math.floor(s.statLv.hp / 10));
      let def = 2 + s.statLv.def * 2;
      let critRate = 5 + s.statLv.crit * 0.6;
      let critDmg = 150;
      let aspd = 1.05;
      let lifesteal = 0;
      let goldFind = s.statLv.goldFind * 8;
      let lootLuck = 0;
      let bossDmgPct = 0;
      let atkPct = 0;
      let hpPct = 0;
      const specials = {};

      const slotTalentMult = 1 + (s.talents.slotPower || 0) * 0.2;
      const bld = s.buildings || {};
      const gearBldMult = 1 + (bld.smeltery || 0) * 0.1;

      for (const slotId of ns.SLOT_ORDER) {
        const item = s.equipped[slotId];
        if (!item) continue;
        const slotLv = s.slotEnhance[slotId] || 0;
        const upgLv = item.upgradeLv || 0;
        const upgMult = 1 + upgLv * 0.12;
        const slotMult = (1 + slotLv * 0.16 * slotTalentMult) * gearBldMult * upgMult;

        if (item.mainStat === 'atk') atk += item.mainVal * slotMult;
        else if (item.mainStat === 'hp') maxHp += item.mainVal * slotMult;
        else if (item.mainStat === 'def') def += item.mainVal * slotMult;
        else if (item.mainStat === 'aspd') aspd += (item.mainVal * slotMult) / 100;
        else if (item.mainStat === 'critDmg') critDmg += item.mainVal * slotMult;
        else if (item.mainStat === 'goldFind') goldFind += item.mainVal * slotMult;

        const affixUpgMult = 1 + Math.floor(upgLv / 5) * 0.15;
        for (const af of item.affixes) {
          const val = af.val * affixUpgMult;
          if (af.key === 'atkPct') atkPct += val;
          else if (af.key === 'hpPct') hpPct += val;
          else if (af.key === 'defFlat') def += val;
          else if (af.key === 'critRate') critRate += val;
          else if (af.key === 'critDmg') critDmg += val;
          else if (af.key === 'aspd') aspd += val / 100;
          else if (af.key === 'lifesteal') lifesteal += val;
          else if (af.key === 'goldFind') goldFind += val;
          else if (af.key === 'lootLuck') lootLuck += val;
        }

        // Socketed Gems
        if (Array.isArray(item.sockets) && item.sockets.length > 0) {
          const gemEff = this.getGemEfficiency();
          const maxSock = item.maxSockets || item.sockets.length;
          const allFilled = maxSock > 0 && item.sockets.filter(Boolean).length >= maxSock;
          const polishMult = allFilled ? 1 + this.getSkillNodeRank('gem_polish') * 0.08 : 1;
          for (const sock of item.sockets) {
            if (!sock) continue;
            const gCfg = ns.GEMS_DATA.find((g) => g.id === sock.gemId);
            if (!gCfg) continue;
            const tierMult = ns.GEM_TIER_MULT[(sock.tier || 1) - 1] || 1;
            const gVal = gCfg.baseVal * tierMult * gemEff * polishMult;
            if (gCfg.statKey === 'atk') atk += gVal;
            else if (gCfg.statKey === 'hp') maxHp += gVal;
            else if (gCfg.statKey === 'aspd') aspd += gVal / 100;
            else if (gCfg.statKey === 'critDmg') critDmg += gVal;
            else if (gCfg.statKey === 'def') def += gVal;
          }
        }

        if (item.special) {
          specials[item.special.id] = true;
          if (item.special.id === 'vampiric') {
            lifesteal += 4;
            aspd += 0.15;
          } else if (item.special.id === 'greed') {
            goldFind += 45;
            lootLuck += 20;
          } else if (item.special.id === 'executioner') {
            bossDmgPct += 35;
          }
        }
      }

      // Talents, Buildings & Pet
      const talentAtkMult = 1 + (s.talents.atk || 0) * 0.25;
      const talentHpMult = 1 + (s.talents.hp || 0) * 0.25;
      const talentGoldMult = 1 + (s.talents.gold || 0) * 0.30;
      const bldAtkMult = 1 + (bld.smeltery || 0) * 0.15;
      const bldHpMult = 1 + (bld.lumberCamp || 0) * 0.15;
      const bldSkillMult = 1 + (bld.crystalShrine || 0) * 0.15;
      lifesteal += (bld.alchemyGarden || 0) * 1.5;
      lootLuck += (s.talents.luck || 0) * 15 + (bld.crystalShrine || 0) * 12;

      if (s.pet.unlocked) {
        const petBonus = 10 + (s.pet.lv - 1) * 5;
        atkPct += petBonus;
        goldFind += petBonus * 1.5;
      }

      // Active Battle Cry
      if (this.battleCryTimer > 0) {
        const sk = ns.SKILLS_DATA[1];
        const b = sk.baseBonus + (s.skills.battlecry.lv - 1) * sk.perLvBonus;
        atkPct += b * 100;
        aspd += b * 0.6;
      }

      const clanLv = (s.clan && s.clan.level) || 1;
      const clanHallLv = bld.clanHall || 0;
      const clanStatMult = 1 + (clanLv - 1) * 0.1 + clanHallLv * 0.08;
      const buffs = s.buffs || {};

      const healSpec = this.getAllyBuffSpec('healBlessing');
      const manaSpec = this.getAllyBuffSpec('manaBlessing');
      const valorSpec = this.getAllyBuffSpec('guildValor');

      if (buffs.guildValor > 0 && valorSpec) {
        atkPct += valorSpec.pct;
      }

      const leaderCls = ns.CLASSES_DATA[(s.party && s.party[0] && s.party[0].classId) || 'warrior'] || ns.CLASSES_DATA.warrior;
      const bestiaryMult = 1 + this.getBestiaryMasteryCount() * 0.01;

      // Combat Skill Tree nodes
      const skMight = this.getSkillNodeRank('combat_might');
      const skVit = this.getSkillNodeRank('combat_vitality');
      const skPrec = this.getSkillNodeRank('combat_precision');
      const skSwift = this.getSkillNodeRank('combat_swiftness');
      atkPct += skMight * 6;
      hpPct += skVit * 6;
      critRate += skPrec * 2.5;
      critDmg += skPrec * 12;
      aspd += skSwift * 0.04;

      atk = atk * (1 + atkPct / 100) * talentAtkMult * bldAtkMult * clanStatMult * leaderCls.atkScale * bestiaryMult;
      maxHp = maxHp * (1 + hpPct / 100) * talentHpMult * bldHpMult * clanStatMult * leaderCls.hpScale * bestiaryMult;
      aspd = Math.max(0.4, aspd + (leaderCls.aspdBonus || 0));
      critRate += leaderCls.critBonus || 0;
      const maxMp = Math.round((100 + (s.statLv.mp || 0) * 15 + (bld.crystalShrine || 0) * 15) * (1 + (clanLv - 1) * 0.08));

      // Unbuffed full HP recovery: fast at low levels (20s), slower at high levels, max 5 minutes (300s)
      const fullHpSeconds = Math.min(300, 20 + (Math.max(1, s.maxStage) - 1) * 9.5);
      const baseHpRegen = (maxHp / fullHpSeconds) * (1 + skVit * 0.05);
      const baseMpRegen = 2.4 + (s.statLv.mp || 0) * 0.25 + (bld.alchemyGarden || 0) * 0.4;

      const hpRegenMult =
        1 +
        (buffs.regenScroll > 0 ? 2.0 : 0) +
        (buffs.healBlessing > 0 && healSpec ? healSpec.pct / 100 : 0) +
        (buffs.guildValor > 0 ? 0.6 : 0);
      const mpRegenMult =
        1 +
        (buffs.regenScroll > 0 ? 2.0 : 0) +
        (buffs.manaBlessing > 0 && manaSpec ? manaSpec.pct / 100 : 0) +
        (buffs.guildValor > 0 ? 0.6 : 0);

      const campMult = s.restingAtCamp ? 2 : 1;

      return {
        atk: Math.round(atk),
        maxHp: Math.round(maxHp),
        maxMp,
        def: Math.round(def),
        critRate: Math.min(85, critRate),
        critDmg,
        aspd: Math.min(4.5, aspd),
        lifesteal: Math.min(45, lifesteal),
        goldFind,
        goldMult: (1 + goldFind / 100) * talentGoldMult,
        lootLuck,
        bossDmgPct,
        skillDmgMult: bldSkillMult * (1 + skSwift * 0.06),
        fullHpSeconds,
        campMult,
        hpRegen: baseHpRegen * hpRegenMult * campMult,
        mpRegen: baseMpRegen * mpRegenMult * campMult,
        specials
      };
    }

    getItemPower(item) {
      if (!item) return 0;
      let score = 0;
      const upgMult = 1 + (item.upgradeLv || 0) * 0.12;
      const mainV = item.mainVal * upgMult;
      if (item.mainStat === 'atk') score += mainV * 3;
      else if (item.mainStat === 'hp') score += mainV * 0.6;
      else if (item.mainStat === 'def') score += mainV * 2.5;
      else if (item.mainStat === 'aspd') score += mainV * 6;
      else if (item.mainStat === 'critDmg') score += mainV * 2.5;
      else if (item.mainStat === 'goldFind') score += mainV * 1.8;

      for (const af of item.affixes) {
        score += af.val * 3.5;
      }
      if (Array.isArray(item.sockets)) {
        for (const sock of item.sockets) {
          if (sock) score += 25 * (ns.GEM_TIER_MULT[(sock.tier || 1) - 1] || 1);
        }
      }
      score *= 1 + item.rarity * 0.25;
      if (item.special) score *= 1.25;
      if (item.source === 'forged') score *= 1.1;
      return Math.round(score);
    }

    rollRarity(lootLuck, minRarity = 0) {
      const bonus = 1 + lootLuck / 100;
      const weights = ns.RARITIES.map((r) => {
        if (r.id < minRarity) return 0;
        return r.id === 0 ? r.weight : r.weight * Math.pow(bonus, 0.8 + r.id * 0.2);
      });
      const total = weights.reduce((a, b) => a + b, 0);
      let roll = Math.random() * total;
      for (let i = 0; i < ns.RARITIES.length; i++) {
        roll -= weights[i];
        if (roll <= 0) return i;
      }
      return minRarity;
    }

    // === HERO LEVEL, EXP & SKILL TREE ===
    getHeroExpNeeded(lv = this.state.heroLv || 1) {
      return Math.round(45 * Math.pow(1.22, lv - 1));
    }

    gainHeroExp(amt) {
      const s = this.state;
      s.heroExp = (s.heroExp || 0) + Math.max(1, Math.round(amt));
      let leveled = false;
      while (s.heroExp >= this.getHeroExpNeeded(s.heroLv || 1)) {
        s.heroExp -= this.getHeroExpNeeded(s.heroLv || 1);
        s.heroLv = (s.heroLv || 1) + 1;
        leveled = true;
        const spNow = this.getAvailableSkillPoints();
        this.log(`⬆️ Hero lên Cấp ${s.heroLv}! Điểm kỹ năng khả dụng: ${spNow} SP`, '#facc15');
        this.addFloatText(this.heroX, this.groundY - 108, `LEVEL UP! Lv.${s.heroLv}`, '#facc15', 19);
      }
      if (leveled) this.markDirty();
    }

    getMaxSkillPoints() {
      const lv = this.state.heroLv || 1;
      return Math.min(ns.MAX_SKILL_POINTS, Math.max(0, lv - 1));
    }

    getSpentSkillPoints() {
      const tree = this.state.skillTree || {};
      let sum = 0;
      for (const k of Object.keys(tree)) sum += tree[k] || 0;
      return sum;
    }

    getAvailableSkillPoints() {
      return Math.max(0, this.getMaxSkillPoints() - this.getSpentSkillPoints());
    }

    getSkillNodeRank(nodeId) {
      return (this.state.skillTree && this.state.skillTree[nodeId]) || 0;
    }

    canUpgradeSkillNode(nodeId) {
      const node = ns.SKILL_NODES.find((n) => n.id === nodeId);
      if (!node) return { ok: false, reason: 'Không tồn tại' };
      const cur = this.getSkillNodeRank(nodeId);
      if (cur >= node.maxRank) return { ok: false, reason: 'Đã tối đa' };
      if ((this.state.heroLv || 1) < (node.reqHeroLv || 1)) {
        return { ok: false, reason: `Cần Hero Lv.${node.reqHeroLv}` };
      }
      if (node.reqNode) {
        const reqRank = this.getSkillNodeRank(node.reqNode.id);
        if (reqRank < node.reqNode.rank) {
          const reqCfg = ns.SKILL_NODES.find((n) => n.id === node.reqNode.id);
          return { ok: false, reason: `Cần [${reqCfg ? reqCfg.name : node.reqNode.id}] Lv.${node.reqNode.rank}` };
        }
      }
      if (this.getAvailableSkillPoints() < 1) return { ok: false, reason: 'Thiếu SP' };
      return { ok: true, reason: '' };
    }

    upgradeSkillNode(nodeId) {
      const chk = this.canUpgradeSkillNode(nodeId);
      if (!chk.ok) return false;
      const node = ns.SKILL_NODES.find((n) => n.id === nodeId);
      const cur = this.getSkillNodeRank(nodeId);
      this.state.skillTree[nodeId] = cur + 1;
      ns.Audio.upgrade();
      this.log(`⚡ Nâng [${node.name}] lên Lv.${cur + 1}/${node.maxRank}!`, '#38bdf8');
      this.markDirty();
      return true;
    }

    getUnlearnCost() {
      const cnt = this.state.unlearnCount || 0;
      const spent = this.getSpentSkillPoints();
      const mult = Math.pow(1.65, cnt);
      return {
        gold: Math.round((600 + spent * 150) * mult),
        cores: 2 + Math.floor(cnt * 1.5),
        crystal: 3 + cnt * 2
      };
    }

    canUnlearnSkillNode(nodeId) {
      const cur = this.getSkillNodeRank(nodeId);
      if (cur <= 0) return { ok: false, reason: 'Chưa nâng' };
      // Check if any dependent child node requires cur >= reqNode.rank
      const children = ns.SKILL_NODES.filter((n) => n.reqNode && n.reqNode.id === nodeId);
      for (const ch of children) {
        if (this.getSkillNodeRank(ch.id) > 0 && cur - 1 < ch.reqNode.rank) {
          return { ok: false, reason: `Phải quên [${ch.name}] trước` };
        }
      }
      return { ok: true, reason: '' };
    }

    unlearnSkillNode(nodeId) {
      const chk = this.canUnlearnSkillNode(nodeId);
      if (!chk.ok) {
        this.log(`Không thể quên kỹ năng: ${chk.reason}!`, '#f87171');
        return false;
      }
      const cost = this.getUnlearnCost();
      if (this.state.gold < cost.gold || this.state.cores < cost.cores || this.getResourceCount('crystal') < cost.crystal) {
        this.log(`Cần ${ns.formatNum(cost.gold)}🪙, ${cost.cores}🔮 và ${cost.crystal}💎 để quên 1 điểm kỹ năng!`, '#f87171');
        return false;
      }
      this.state.gold -= cost.gold;
      this.state.cores -= cost.cores;
      this.spendResources({ crystal: cost.crystal });
      const node = ns.SKILL_NODES.find((n) => n.id === nodeId);
      this.state.skillTree[nodeId] = Math.max(0, this.getSkillNodeRank(nodeId) - 1);
      this.state.unlearnCount = (this.state.unlearnCount || 0) + 1;
      ns.Audio.coin();
      this.log(`🧠 Đã quên 1 cấp [${node.name}] (-${ns.formatNum(cost.gold)}🪙, -${cost.cores}🔮, -${cost.crystal}💎)!`, '#fb923c');
      this.markDirty();
      return true;
    }

    getResetSkillTreeCost() {
      const cnt = this.state.unlearnCount || 0;
      const spent = this.getSpentSkillPoints();
      const mult = Math.pow(1.85, cnt);
      return {
        gold: Math.round((2500 + spent * 450) * mult),
        cores: Math.max(4, Math.round((4 + spent * 0.4) * (1 + cnt * 0.5))),
        crystal: Math.max(6, Math.round((6 + spent * 0.6) * (1 + cnt * 0.5)))
      };
    }

    resetSkillTree() {
      const spent = this.getSpentSkillPoints();
      if (spent <= 0) return false;
      const cost = this.getResetSkillTreeCost();
      if (this.state.gold < cost.gold || this.state.cores < cost.cores || this.getResourceCount('crystal') < cost.crystal) {
        this.log(`Cần ${ns.formatNum(cost.gold)}🪙, ${cost.cores}🔮 và ${cost.crystal}💎 để tẩy toàn bộ!`, '#f87171');
        return false;
      }
      this.state.gold -= cost.gold;
      this.state.cores -= cost.cores;
      this.spendResources({ crystal: cost.crystal });
      this.state.skillTree = {};
      this.state.unlearnCount = (this.state.unlearnCount || 0) + 2;
      ns.Audio.coin();
      this.log(`🔄 Đã tẩy toàn bộ ${spent} Điểm Kỹ Năng (Chi phí đổi nghề tăng lên)!`, '#facc15');
      this.markDirty();
      return true;
    }

    // === PROFESSION EFFICIENCY & RATES (FALLBACK IF 0 SP) ===
    getForgeUnlockRarity() {
      // 0 SP: up to 1 (Ít Gặp); Lv.1->2, Lv.2->3, Lv.3->4, Lv.4->5, Lv.5->5
      const r = this.getSkillNodeRank('smith_craft');
      return Math.min(5, 1 + r);
    }

    getForgeEfficiency() {
      // 0 SP: 80% base stat efficiency; +7% per smith_craft rank (up to 115%+)
      const r = this.getSkillNodeRank('smith_craft');
      return r === 0 ? 0.80 : 1.0 + r * 0.07;
    }

    getUpgradeSuccessRate(item) {
      const lv = (item && item.upgradeLv) || 0;
      const r = this.getSkillNodeRank('smith_upgrade');
      // Without smithing: 55% at +0, dropping 4% per level (min 15%)
      // With smith_upgrade: +10% per rank (up to +40%, capped 98%)
      const base = Math.max(15, 55 - lv * 4);
      return Math.min(98, base + r * 10);
    }

    getUpgradeCostMult() {
      const r = this.getSkillNodeRank('smith_upgrade');
      // Without smithing: 1.35x cost; with smith_upgrade: 1.0 - r * 0.10 (down to 0.60x)
      return r === 0 ? 1.35 : Math.max(0.6, 1.0 - r * 0.1);
    }

    getGemCraftMaxTier() {
      const r = this.getSkillNodeRank('gem_unlock');
      return Math.min(5, 1 + r);
    }

    getGemEfficiency() {
      const r = this.getSkillNodeRank('gem_unlock');
      // Without gem_unlock: 70% gem stat efficiency; with gem_unlock: 100% + 10%/rank
      return r === 0 ? 0.70 : 1.0 + r * 0.10;
    }

    getGemSocketSuccessRate() {
      const r = this.getSkillNodeRank('gem_socket');
      // Without gem_socket: 50%; with gem_socket: 55% + 10%/rank (up to 95%)
      return r === 0 ? 50 : Math.min(96, 55 + r * 10);
    }

    // === EXTENSIBLE RESOURCE HELPERS (WITH QUALITY INHERITANCE) ===
    getResourceCount(resId) {
      if (this.state.resources && this.state.resources[resId] !== undefined) {
        return this.state.resources[resId];
      }
      if (this.state.gatherRes && this.state.gatherRes[resId] !== undefined) {
        return this.state.gatherRes[resId];
      }
      return 0;
    }

    getResourceQualityCount(resId, quality = 0) {
      const total = this.getResourceCount(resId);
      if (quality <= 0) return total;
      const qObj = (this.state.resQualities && this.state.resQualities[resId]) || { pure: 0, perfect: 0 };
      if (quality === 1) return Math.min(total, (qObj.pure || 0) + (qObj.perfect || 0));
      return Math.min(total, qObj.perfect || 0);
    }

    grantResource(resId, amt, quality = 0) {
      if (!amt || amt <= 0) return;
      this.state.resources = this.state.resources || {};
      this.state.resources[resId] = (this.state.resources[resId] || 0) + amt;
      if (this.state.gatherRes && this.state.gatherRes[resId] !== undefined) {
        this.state.gatherRes[resId] = this.state.resources[resId];
      }
      if (quality > 0) {
        this.state.resQualities = this.state.resQualities || {};
        this.state.resQualities[resId] = this.state.resQualities[resId] || { pure: 0, perfect: 0 };
        if (quality === 1) this.state.resQualities[resId].pure += amt;
        else if (quality >= 2) this.state.resQualities[resId].perfect += amt;
      }
    }

    canAffordResources(costMap, minQuality = 0) {
      if (!costMap) return true;
      for (const k of Object.keys(costMap)) {
        if (this.getResourceQualityCount(k, minQuality) < costMap[k]) return false;
      }
      return true;
    }

    spendResources(costMap, minQuality = 0) {
      if (!this.canAffordResources(costMap, minQuality)) return false;
      for (const k of Object.keys(costMap)) {
        const need = costMap[k];
        const cur = this.getResourceCount(k);
        const next = Math.max(0, cur - need);
        this.state.resources[k] = next;
        if (this.state.gatherRes && this.state.gatherRes[k] !== undefined) {
          this.state.gatherRes[k] = next;
        }
        // Deduct from quality pools if minQuality > 0 or if total drops below tracked qualities
        this.state.resQualities = this.state.resQualities || {};
        const qObj = this.state.resQualities[k] || { pure: 0, perfect: 0 };
        if (minQuality === 2) {
          qObj.perfect = Math.max(0, (qObj.perfect || 0) - need);
        } else if (minQuality === 1) {
          const fromPure = Math.min(qObj.pure || 0, need);
          qObj.pure = (qObj.pure || 0) - fromPure;
          const rem = need - fromPure;
          if (rem > 0) qObj.perfect = Math.max(0, (qObj.perfect || 0) - rem);
        }
        // Clamp quality counts to remaining total
        qObj.perfect = Math.min(next, qObj.perfect || 0);
        qObj.pure = Math.min(Math.max(0, next - qObj.perfect), qObj.pure || 0);
        this.state.resQualities[k] = qObj;
      }
      return true;
    }

    // === GEAR GENERATION (BASIC MOB DROPS VS FORGED) ===
    generateItem(stage, minRarity = 0, opts = {}) {
      const isBasicDrop = opts.isBasicDrop !== undefined ? opts.isBasicDrop : true;
      const st = this.getStats();
      let rarity = this.rollRarity(st.lootLuck, minRarity);
      if (isBasicDrop) {
        // Quái chỉ rớt trang bị tương đối cơ bản của lv đó
        const maxDropRarity = opts.maxRarity !== undefined ? opts.maxRarity : 1;
        rarity = Math.min(maxDropRarity, rarity);
      }
      const rarObj = ns.RARITIES[rarity];
      const slotId = opts.slotId || ns.SLOT_ORDER[Math.floor(Math.random() * ns.SLOT_ORDER.length)];
      const slotCfg = ns.SLOTS[slotId];
      const tierIdx = Math.min(slotCfg.names.length - 1, Math.floor(rarity * 0.85));
      const effMult = opts.effMult || (isBasicDrop ? 0.85 : 1.0);
      const scale = Math.pow(1.13, stage - 1) * rarObj.mult * effMult * (0.94 + Math.random() * 0.14);

      let mainVal = 1;
      if (slotCfg.mainStat === 'atk') mainVal = Math.max(4, Math.round(8 * scale));
      else if (slotCfg.mainStat === 'hp') mainVal = Math.max(25, Math.round(55 * scale));
      else if (slotCfg.mainStat === 'def') mainVal = Math.max(2, Math.round(3.5 * scale));
      else if (slotCfg.mainStat === 'aspd') mainVal = Math.round((4 + stage * 0.25) * (0.8 + rarity * 0.35) * effMult);
      else if (slotCfg.mainStat === 'critDmg') mainVal = Math.round((12 + stage * 0.6) * (0.8 + rarity * 0.45) * effMult);
      else if (slotCfg.mainStat === 'goldFind') mainVal = Math.round((10 + stage * 0.9) * (0.8 + rarity * 0.5) * effMult);

      const affixes = [];
      const pool = [...ns.AFFIX_POOL];
      const affixCount = isBasicDrop
        ? Math.min(1, rarObj.affixes)
        : Math.max(2, rarObj.affixes + (opts.extraAffix || 0));
      const affixMult = opts.affixMult || 1;

      for (let i = 0; i < affixCount && pool.length > 0; i++) {
        const pickIdx = Math.floor(Math.random() * pool.length);
        const tpl = pool.splice(pickIdx, 1)[0];
        let val = tpl.min + Math.random() * (tpl.max - tpl.min);
        if (tpl.scaleStage) {
          val = Math.round(val * Math.pow(1.08, stage - 1) * affixMult);
        } else {
          val = Math.round(val * (1 + rarity * 0.15) * affixMult * 10) / 10;
        }
        affixes.push({ key: tpl.key, label: tpl.label, val, unit: tpl.unit });
      }

      let special = null;
      if (!isBasicDrop && rarity >= 4) {
        special = ns.LEGENDARY_EFFECTS[Math.floor(Math.random() * ns.LEGENDARY_EFFECTS.length)];
      }

      const maxSockets = opts.maxSockets !== undefined ? opts.maxSockets : isBasicDrop ? (rarity >= 1 ? 1 : 0) : 1;
      const sockets = new Array(maxSockets).fill(null);

      return {
        uid: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
        name: `${slotCfg.names[tierIdx]} Lv.${stage}`,
        baseName: slotCfg.names[tierIdx],
        tierIdx,
        stars: 0,
        upgradeLv: 0,
        source: isBasicDrop ? 'drop' : 'forged',
        slotId,
        rarity,
        stage,
        mainStat: slotCfg.mainStat,
        mainVal,
        affixes,
        maxSockets,
        sockets,
        special
      };
    }

    // === FORGING (RÈN TRANG BỊ TỪ TÀI NGUYÊN) ===
    getForgeCost(slotId, forgeTierIdx) {
      const tCfg = ns.FORGE_TIERS[forgeTierIdx] || ns.FORGE_TIERS[0];
      const baseRes = ns.FORGE_SLOT_COSTS[slotId] || { ore: 4, wood: 2 };
      const resCosts = {};
      for (const k of Object.keys(baseRes)) {
        resCosts[k] = Math.max(1, Math.round(baseRes[k] * tCfg.resMult));
      }
      return { gold: tCfg.gold, resCosts, tCfg };
    }

    forgeItem(slotId, forgeTierIdx, matQuality = 0) {
      if (this.state.inventory.length >= this.state.invCap) {
        this.log('Túi đồ đã đầy! Hãy phân giải bớt trước khi rèn.', '#f87171');
        return null;
      }
      const { gold, resCosts, tCfg } = this.getForgeCost(slotId, forgeTierIdx);
      if ((this.state.heroLv || 1) < tCfg.reqHeroLv) {
        this.log(`Cần Hero Lv.${tCfg.reqHeroLv} để rèn bậc ${tCfg.name}!`, '#f87171');
        return null;
      }
      const qCfg = ns.RESOURCE_QUALITIES[matQuality] || ns.RESOURCE_QUALITIES[0];
      if (this.state.gold < gold || !this.canAffordResources(resCosts, matQuality)) {
        this.log(`Chưa đủ Vàng hoặc Tài nguyên [${qCfg.name}] để rèn!`, '#f87171');
        return null;
      }

      this.state.gold -= gold;
      this.spendResources(resCosts, matQuality);

      const maxUnlockRar = this.getForgeUnlockRarity();
      const maxRar = Math.min(tCfg.maxRarity, maxUnlockRar);
      const minRar = Math.min(tCfg.minRarity, maxRar);
      const smithAffixRank = this.getSkillNodeRank('smith_affix');
      const smithSalvRank = this.getSkillNodeRank('smith_salvage');
      const extraSocketChance = smithSalvRank * 0.1;
      const baseSockets = tCfg.sockets[0] + (Math.random() < 0.45 ? tCfg.sockets[1] - tCfg.sockets[0] : 0);
      const maxSockets = Math.min(3, baseSockets + (Math.random() < extraSocketChance ? 1 : 0));

      const item = this.generateItem(tCfg.stageEquiv, minRar, {
        isBasicDrop: false,
        slotId,
        effMult: this.getForgeEfficiency() * qCfg.mult,
        affixMult: (1 + smithAffixRank * 0.15) * (matQuality > 0 ? 1 + matQuality * 0.1 : 1),
        extraAffix: (Math.random() < smithAffixRank * 0.2 ? 1 : 0) + qCfg.bonusAffix,
        maxSockets
      });
      item.matQuality = matQuality;
      if (item.rarity > maxRar) item.rarity = maxRar;
      const rar = ns.RARITIES[item.rarity];

      this.state.inventory.push(item);
      ns.Audio.rareLoot();
      const qTag = matQuality > 0 ? ` [${qCfg.name}]` : '';
      this.log(`⚒️ Rèn thành công [${rar.name}]${qTag} ${item.name} (${maxSockets} lỗ ngọc)!`, rar.color);
      this.markDirty();
      return item;
    }

    rollResourceQuality() {
      const gemEx = this.getSkillNodeRank('gem_extract');
      const salv = this.getSkillNodeRank('smith_salvage');
      const stageBonus = Math.min(0.15, (this.state.maxStage || 1) * 0.004);
      const perfectChance = 0.03 + gemEx * 0.03 + salv * 0.02 + stageBonus * 0.4;
      const pureChance = 0.14 + gemEx * 0.05 + salv * 0.04 + stageBonus;
      const r = Math.random();
      if (r < perfectChance) return 2;
      if (r < perfectChance + pureChance) return 1;
      return 0;
    }

    // === ITEM UPGRADE (NÂNG CẤP TRANG BỊ +1..+15) ===
    findItemRef(uid, isEquipped) {
      if (isEquipped) {
        for (const slotId of ns.SLOT_ORDER) {
          const it = this.state.equipped[slotId];
          if (it && it.uid === uid) return { item: it, slotId };
        }
      }
      const inv = this.state.inventory.find((x) => x.uid === uid);
      return inv ? { item: inv, slotId: null } : null;
    }

    getItemUpgradeCost(item) {
      const lv = (item && item.upgradeLv) || 0;
      const mult = this.getUpgradeCostMult();
      const stageFactor = 1 + Math.floor((item.stage || 1) / 8);
      const gold = Math.round((30 + lv * 28) * stageFactor * mult);
      const ore = Math.max(1, Math.round((2 + lv * 2) * mult));
      const dust = Math.max(1, Math.round((3 + lv * 3) * mult));
      const shadowDust = lv >= 5 ? Math.max(1, Math.round((lv - 3) * mult)) : 0;
      return { gold, ore, dust, shadowDust };
    }

    upgradeItem(uid, isEquipped) {
      const ref = this.findItemRef(uid, isEquipped);
      if (!ref) return { ok: false, reason: 'missing' };
      const item = ref.item;
      const curLv = item.upgradeLv || 0;
      if (curLv >= 15) return { ok: false, reason: 'max' };

      const cost = this.getItemUpgradeCost(item);
      if (this.state.gold < cost.gold || this.state.dust < cost.dust || this.getResourceCount('ore') < cost.ore || (cost.shadowDust > 0 && this.getResourceCount('shadowDust') < cost.shadowDust)) {
        this.log('Không đủ Vàng, Bụi hoặc Quặng để nâng cấp!', '#f87171');
        return { ok: false, reason: 'cost' };
      }

      this.state.gold -= cost.gold;
      this.state.dust -= cost.dust;
      this.spendResources({ ore: cost.ore, ...(cost.shadowDust > 0 ? { shadowDust: cost.shadowDust } : {}) });

      const rate = this.getUpgradeSuccessRate(item);
      const success = Math.random() * 100 < rate;
      if (success) {
        item.upgradeLv = curLv + 1;
        ns.Audio.upgrade();
        this.log(`🔨 Nâng cấp thành công ${item.name} lên +${item.upgradeLv}! (Tỉ lệ ${rate}%)`, '#4ade80');
      } else {
        this.log(`💥 Nâng cấp ${item.name} thất bại (Tỉ lệ ${rate}%)! Trang bị vẫn giữ nguyên +${curLv}.`, '#fb923c');
      }
      this.markDirty();
      return { ok: success, rate, newLv: item.upgradeLv || 0 };
    }

    // === GEM CRAFTING & SOCKETING (NGỌC & KHẢM NGỌC) ===
    getGemKey(gemId, tier) {
      return `${gemId}_${tier}`;
    }

    getGemCount(gemId, tier) {
      return (this.state.gems && this.state.gems[this.getGemKey(gemId, tier)]) || 0;
    }

    addGem(gemId, tier, amt = 1) {
      this.state.gems = this.state.gems || {};
      const k = this.getGemKey(gemId, tier);
      this.state.gems[k] = Math.max(0, (this.state.gems[k] || 0) + amt);
    }

    craftGem(gemId, tier = 1) {
      const cfg = ns.GEMS_DATA.find((g) => g.id === gemId);
      if (!cfg) return false;
      const maxTier = this.getGemCraftMaxTier();
      if (tier > maxTier) {
        this.log(`Cần nâng [Chế Tác Ngọc] lên Lv.${tier - 1} để chế Ngọc Cấp ${tier}!`, '#f87171');
        return false;
      }
      if (tier === 1) {
        const resCost = { crystal: cfg.craftCrystal, [cfg.craftRes]: 3 };
        const gold = 60;
        if (this.state.gold < gold || !this.canAffordResources(resCost)) {
          this.log('Chưa đủ Pha Lê, Nguyên liệu hoặc Vàng để chế Ngọc!', '#f87171');
          return false;
        }
        this.state.gold -= gold;
        this.spendResources(resCost);
        this.addGem(gemId, 1, 1);
        ns.Audio.rareLoot();
        this.log(`💎 Chế tác thành công ${cfg.icon} ${cfg.name} Cấp 1!`, cfg.color);
        this.markDirty();
        return true;
      }
      // Tier 2+: combine 3 lower-tier gems + crystal
      const prevCount = this.getGemCount(gemId, tier - 1);
      const crystalNeed = tier * 2;
      if (prevCount < 3 || this.getResourceCount('crystal') < crystalNeed) {
        this.log(`Cần 3x ${cfg.name} Cấp ${tier - 1} và ${crystalNeed} Pha Lê để tinh luyện!`, '#f87171');
        return false;
      }
      this.addGem(gemId, tier - 1, -3);
      this.spendResources({ crystal: crystalNeed });
      this.addGem(gemId, tier, 1);
      ns.Audio.rareLoot();
      this.log(`💎 Tinh luyện thành công ${cfg.icon} ${cfg.name} Cấp ${tier}!`, cfg.color);
      this.markDirty();
      return true;
    }

    socketGem(uid, isEquipped, socketIdx, gemId, tier) {
      const ref = this.findItemRef(uid, isEquipped);
      if (!ref) return false;
      const item = ref.item;
      if (!Array.isArray(item.sockets)) item.sockets = new Array(item.maxSockets || 1).fill(null);
      if (socketIdx < 0 || socketIdx >= item.sockets.length) return false;
      if (this.getGemCount(gemId, tier) < 1) return false;

      const cfg = ns.GEMS_DATA.find((g) => g.id === gemId);
      const rate = this.getGemSocketSuccessRate();
      this.addGem(gemId, tier, -1);

      if (Math.random() * 100 < rate) {
        // If socket already had a gem, return it if gem_extract > 0 or overwrite
        const prev = item.sockets[socketIdx];
        if (prev) this.addGem(prev.gemId, prev.tier, 1);
        item.sockets[socketIdx] = { gemId, tier };
        ns.Audio.upgrade();
        this.log(`💎 Khảm thành công ${cfg.icon} ${cfg.name} Cấp ${tier} vào ${item.name}! (Tỉ lệ ${rate}%)`, cfg.color);
        this.markDirty();
        return true;
      }

      // Failed: chance to preserve gem based on gem_extract
      const preserveChance = this.getSkillNodeRank('gem_extract') * 20;
      if (Math.random() * 100 < preserveChance) {
        this.addGem(gemId, tier, 1);
        this.log(`💥 Khảm ngọc thất bại (${rate}%), nhưng [Bảo Toàn Ngọc] đã giữ lại viên ngọc!`, '#facc15');
      } else {
        this.log(`💥 Khảm ngọc thất bại (${rate}%)! Viên ngọc đã vỡ vụn.`, '#f87171');
      }
      this.markDirty();
      return false;
    }

    unsocketGem(uid, isEquipped, socketIdx) {
      const ref = this.findItemRef(uid, isEquipped);
      if (!ref) return false;
      const item = ref.item;
      if (!Array.isArray(item.sockets) || !item.sockets[socketIdx]) return false;
      const g = item.sockets[socketIdx];
      item.sockets[socketIdx] = null;
      this.addGem(g.gemId, g.tier, 1);
      ns.Audio.coin();
      this.markDirty();
      return true;
    }

    getItemTierIdx(item) {
      return item.tierIdx !== undefined ? item.tierIdx : Math.min(4, Math.floor(item.rarity * 0.85));
    }

    getMergeKey(item) {
      if (!item) return '';
      return `${item.slotId}_${item.rarity}_${this.getItemTierIdx(item)}_${item.stars || 0}`;
    }

    canMergePair(a, b) {
      return !!(a && b && a.uid !== b.uid && (a.stars || 0) < 5 && this.getMergeKey(a) === this.getMergeKey(b));
    }

    findMergeDuplicate(item) {
      if (!item || (item.stars || 0) >= 5) return null;
      return this.state.inventory.find((other) => this.canMergePair(item, other)) || null;
    }

    previewMerge(keepItem, fodderItem) {
      const nextStars = (keepItem.stars || 0) + 1;
      const nextStage = Math.max(keepItem.stage, fodderItem.stage);
      const nextMainVal = Math.round(Math.max(keepItem.mainVal, fodderItem.mainVal) * 1.35);
      const nextAffixes = keepItem.affixes.map((af) => {
        const match = fodderItem.affixes.find((x) => x.key === af.key);
        const bestVal = match ? Math.max(af.val, match.val) : af.val;
        return { ...af, val: Math.round(bestVal * 1.2 * 10) / 10 };
      });
      const base = keepItem.baseName || ns.SLOTS[keepItem.slotId].names[this.getItemTierIdx(keepItem)];
      return {
        stars: nextStars,
        stage: nextStage,
        mainVal: nextMainVal,
        affixes: nextAffixes,
        name: `${base} +${nextStage} ★${nextStars}`
      };
    }

    mergeItems(keepUid, fodderUid, keepIsEquipped = false) {
      const keep = keepIsEquipped
        ? Object.values(this.state.equipped).find((x) => x && x.uid === keepUid)
        : this.state.inventory.find((x) => x.uid === keepUid);
      const fodderIdx = this.state.inventory.findIndex((x) => x.uid === fodderUid);
      if (!keep || fodderIdx === -1) return false;
      const fodder = this.state.inventory[fodderIdx];
      if (!this.canMergePair(keep, fodder)) return false;

      const merged = this.previewMerge(keep, fodder);
      keep.stars = merged.stars;
      keep.stage = merged.stage;
      keep.mainVal = merged.mainVal;
      keep.affixes = merged.affixes;
      keep.name = merged.name;
      if (!keep.special && fodder.special) keep.special = fodder.special;

      this.state.inventory.splice(fodderIdx, 1);
      ns.Audio.rareLoot();
      this.log(`🔀 Gộp thành công ${keep.name}!`, ns.RARITIES[keep.rarity].color);
      this.markDirty();
      return true;
    }

    mergeAllPossible() {
      let merges = 0;
      // 1. Merge inventory duplicates into equipped gear first
      let progress = true;
      while (progress) {
        progress = false;
        for (const slotId of ns.SLOT_ORDER) {
          const eq = this.state.equipped[slotId];
          if (!eq || (eq.stars || 0) >= 5) continue;
          const dup = this.findMergeDuplicate(eq);
          if (dup && this.mergeItems(eq.uid, dup.uid, true)) {
            merges++;
            progress = true;
          }
        }
      }

      // 2. Merge matching pairs inside inventory (lowest stars first)
      progress = true;
      while (progress) {
        progress = false;
        this.state.inventory.sort((a, b) => (a.stars || 0) - (b.stars || 0) || this.getItemPower(b) - this.getItemPower(a));
        for (let i = 0; i < this.state.inventory.length; i++) {
          const a = this.state.inventory[i];
          if ((a.stars || 0) >= 5) continue;
          const dupIdx = this.state.inventory.findIndex((b, idx) => idx > i && this.canMergePair(a, b));
          if (dupIdx !== -1) {
            const b = this.state.inventory[dupIdx];
            if (this.mergeItems(a.uid, b.uid, false)) {
              merges++;
              progress = true;
              break;
            }
          }
        }
      }

      if (merges > 0) {
        this.log(`🔀 Đã gộp thành công ${merges} cặp trang bị giống nhau!`, '#4ade80');
      } else {
        this.log('Chưa có trang bị giống nhau nào để gộp.', '#9aa5c4');
      }
      return merges;
    }

    createWorldBossState(idx) {
      const cfg = ns.WORLD_BOSSES[idx % ns.WORLD_BOSSES.length];
      const scale = Math.max(1, Math.pow(1.12, Math.max(0, this.state.maxStage - 1)));
      const maxHp = Math.round(cfg.maxHpBase * scale);
      return {
        bossIdx: idx % ns.WORLD_BOSSES.length,
        id: cfg.id,
        tplId: cfg.tplId,
        name: cfg.name,
        hp: maxHp,
        maxHp,
        yourDmg: 0,
        serverDmg: 0,
        respawnTimer: 0,
        raiders: [
          { name: 'RồngLửa99', dmg: Math.round(maxHp * 0.08) },
          { name: 'KiếmThánhVN', dmg: Math.round(maxHp * 0.05) },
          { name: 'PhápSưAether', dmg: Math.round(maxHp * 0.03) }
        ]
      };
    }

    getBestiaryMasteryCount() {
      const b = this.state.bestiary || {};
      let cnt = 0;
      for (const k of Object.keys(b)) {
        if (b[k] >= 200) cnt++;
      }
      return cnt;
    }

    getBestiaryDmgMult(tplId) {
      const kills = (this.state.bestiary && this.state.bestiary[tplId]) || 0;
      if (kills >= 50) return 1.05;
      if (kills >= 10) return 1.02;
      return 1.0;
    }

    getBestiaryLootMult(tplId) {
      const kills = (this.state.bestiary && this.state.bestiary[tplId]) || 0;
      return kills >= 50 ? 1.05 : 1.0;
    }

    getActiveWorldConfig() {
      const tier = (this.state.world && this.state.world.mapTier) || 1;
      return ns.WORLD_MAPS.find((w) => w.tier === tier) || ns.WORLD_MAPS[0];
    }

    getEffectiveStage() {
      const s = this.state;
      if (!s.pushMode && s.farmMapId && s.world) {
        return ns.getWorldLevelAt(s.world.heroX, s.world.heroY, s.world.mapTier || 1);
      }
      return s.stage;
    }

    spawnWave() {
      this.enemies = [];
      this.enemyProjectiles = [];
      this.bossTimer = 0;
      const s = this.state;
      if (s.restingAtCamp && !this.dungeon) return;

      if (this.dungeon) {
        this.spawnDungeonWave();
        return;
      }

      const zone = this.getActiveZone();
      const effStage = this.getEffectiveStage();
      const isBossWave = s.wave === 10 && s.pushMode;
      const tier = (s.world && s.world.mapTier) || 1;
      const tierPool = !s.pushMode && ns.WORLD_MONSTER_POOLS[tier] && ns.WORLD_MONSTER_POOLS[tier][zone.id];
      const mobPool = tierPool || zone.mobs;

      if (isBossWave) {
        const bossTpl = ns.ENEMIES[zone.boss];
        this.spawnEnemy(bossTpl, effStage, true, false);
        this.bossMaxTimer = 40;
        this.bossTimer = 40;
        ns.Audio.boss();
        this.log(`⚠️ Boss Ải ${effStage}: ${bossTpl.name} xuất hiện!`, '#ff6b6b');
      } else {
        const count = 2 + Math.floor(Math.random() * 2) + (s.wave >= 7 ? 1 : 0);
        for (let i = 0; i < count; i++) {
          const mobKey = mobPool[Math.floor(Math.random() * mobPool.length)];
          const isElite = i === 0 && Math.random() < 0.16;
          this.spawnEnemy(ns.ENEMIES[mobKey] || ns.ENEMIES.slime, effStage, false, isElite, i * 56);
        }
      }
      this.markDirty();
    }

    spawnDungeonWave() {
      if (this.dungeon.isWorldBoss) {
        const wb = this.worldBoss;
        const tpl = ns.ENEMIES[wb.tplId] || ns.ENEMIES.dragonBoss;
        const stageRef = Math.max(10, this.state.maxStage + 5);
        const baseAtk = 6 * Math.pow(1.15, stageRef - 1);
        this.enemies.push({
          id: 'world_boss',
          tplId: tpl.id,
          name: `🌍 ${wb.name}`,
          isBoss: true,
          isWorldBoss: true,
          fly: true,
          x: 640,
          y: this.groundY - 26,
          hp: wb.hp,
          maxHp: wb.maxHp,
          atk: Math.round(baseAtk * tpl.atkMult * 1.15),
          speed: tpl.speed,
          atkTimer: 0.8,
          bossSkillTimer: 7.5,
          bossSkill: tpl.bossSkill || 'blast',
          armor: tpl.armor || 0,
          hitFlash: 0,
          scale: 5.0
        });
        return;
      }
      const lvCfg = ns.DUNGEON_LEVELS.find((l) => l.lv === (this.dungeon.lv || 1)) || ns.DUNGEON_LEVELS[0];
      const stageRef = Math.max(1, this.state.maxStage + lvCfg.stageBonus);
      if (this.dungeon.id === 'goldVault') {
        for (let i = 0; i < 4; i++) {
          const key = i % 2 === 0 ? 'mimic' : 'goblin';
          this.spawnEnemy(ns.ENEMIES[key], stageRef, false, false, i * 55);
        }
      } else if (this.dungeon.id === 'forgeCrypt') {
        for (let i = 0; i < 4; i++) {
          const key = i % 2 === 0 ? 'skeleton' : 'darkKnight';
          this.spawnEnemy(ns.ENEMIES[key], stageRef, false, i === 0, i * 55);
        }
      } else if (this.dungeon.id === 'bossRush') {
        const bosses = ['orcBoss', 'lichBoss', 'spiderQueen', 'dragonBoss', 'iceKing', 'aetherLord'];
        const pick = bosses[this.dungeon.kills % bosses.length];
        this.spawnEnemy(ns.ENEMIES[pick], Math.max(1, stageRef - 2 + this.dungeon.kills), true, false);
      }
    }

    rollEliteTier() {
      const total = ns.ELITE_TIERS.reduce((a, b) => a + b.weight, 0);
      let r = Math.random() * total;
      for (const t of ns.ELITE_TIERS) {
        r -= t.weight;
        if (r <= 0) return t;
      }
      return ns.ELITE_TIERS[0];
    }

    spawnEnemy(tpl, stage, isBoss, isElite, offsetX = 0) {
      const baseHp = 48 * Math.pow(1.18, stage - 1);
      const baseAtk = 6 * Math.pow(1.15, stage - 1);
      const eliteTier = isElite ? this.rollEliteTier() : null;
      const eliteMult = eliteTier ? eliteTier.hpMult : 1;
      const affix = isElite ? ns.ELITE_AFFIXES[Math.floor(Math.random() * ns.ELITE_AFFIXES.length)] : null;
      const maxHp = Math.round(baseHp * tpl.hpMult * eliteMult);
      const atk = Math.round(baseAtk * tpl.atkMult * (eliteTier ? eliteTier.atkMult : 1) * (affix && affix.atkMult ? affix.atkMult : 1));
      const spd = Math.round(tpl.speed * (affix && affix.speedMult ? affix.speedMult : 1));

      this.enemies.push({
        id: Math.random().toString(36).slice(2),
        tplId: tpl.id,
        name: (eliteTier ? `[${eliteTier.name}] ` : '') + (affix ? `${affix.icon} ` : '') + tpl.name,
        isBoss: !!isBoss,
        isElite: !!isElite,
        eliteTier,
        eliteSkillTimer: isElite ? 5.0 : 0,
        isMimic: !!tpl.isMimic,
        fly: !!tpl.fly,
        ranged: !!tpl.ranged,
        range: tpl.range || 240,
        projColor: tpl.projColor || '#ef4444',
        armor: Math.min(0.65, (tpl.armor || 0) + (eliteTier ? eliteTier.armorBonus || 0 : 0)),
        affix,
        aoeSkill: tpl.aoeSkill || null,
        comboHits: tpl.comboHits || (isBoss ? 2 : 0),
        atkCount: 0,
        bossSkill: tpl.bossSkill || null,
        bossSkillTimer: isBoss ? 7.5 : 0,
        x: 680 + offsetX + Math.random() * 40,
        y: this.groundY - (tpl.fly ? 26 : 0),
        hp: maxHp,
        maxHp,
        atk,
        speed: spd,
        atkTimer: 0.4 + Math.random() * 0.4,
        hitFlash: 0,
        scale: isBoss ? 4.4 : eliteTier ? 3.1 + eliteTier.tier * 0.25 : 2.8
      });
    }

    update(rawDt) {
      const dt = Math.min(0.1, rawDt) * this.speedMult;
      this.simTime += dt;

      // Real-time recovery buff timers & Ally Buff cooldowns
      const buffs = this.state.buffs;
      const allyCds = this.state.allyBuffCds;
      for (const k of Object.keys(buffs)) {
        if (buffs[k] > 0) buffs[k] = Math.max(0, buffs[k] - rawDt);
      }
      for (const k of Object.keys(allyCds)) {
        if (allyCds[k] > 0) allyCds[k] = Math.max(0, allyCds[k] - rawDt);
      }

      // Open World Hero Marching & Random Spawns
      if (this.worldScoutCd > 0) this.worldScoutCd = Math.max(0, this.worldScoutCd - rawDt);
      const wState = this.state.world;
      if (wState) {
        const dx = wState.targetX - wState.heroX;
        const dy = wState.targetY - wState.heroY;
        const dist = Math.hypot(dx, dy);
        if (dist > 3) {
          const marchSpd = 95 * rawDt;
          const step = Math.min(dist, marchSpd);
          wState.heroX += (dx / dist) * step;
          wState.heroY += (dy / dist) * step;
          const newBiome = ns.getWorldBiome(wState.heroX, wState.heroY, wState.mapTier || 1);
          if (newBiome !== wState.biome) {
            wState.biome = newBiome;
            if (!this.state.pushMode) {
              this.state.farmMapId = newBiome;
              const zCfg = ns.MAP_TYPES.find((m) => m.id === newBiome);
              if (zCfg) {
                const rCfg = ns.GATHER_RESOURCES[zCfg.resource];
                this.log(`🧭 Hero bước vào ${zCfg.name} — khai thác ${rCfg.name} ${rCfg.icon}!`, rCfg.color);
              }
              this.markDirty();
            }
          }
        }

        // Auto-open random treasure chests & ally camps on arrival
        for (let i = this.worldSpawns.length - 1; i >= 0; i--) {
          const sp = this.worldSpawns[i];
          sp.ttl -= rawDt;
          if (sp.kind === 'treasure' && Math.hypot(sp.x - wState.heroX, sp.y - wState.heroY) <= 34) {
            this.worldSpawns.splice(i, 1);
            this.claimTreasureSpawn(sp);
            continue;
          }
          if (sp.kind === 'ally' && Math.hypot(sp.x - wState.heroX, sp.y - wState.heroY) <= 34) {
            this.worldSpawns.splice(i, 1);
            this.claimAllyCampSpawn(sp);
            continue;
          }
          if (sp.ttl <= 0) {
            this.worldSpawns.splice(i, 1);
          }
        }
      }

      this.worldSpawnTimer -= rawDt;
      if (this.worldSpawnTimer <= 0) {
        this.worldSpawnTimer = 18;
        if (this.worldSpawns.length < 14) {
          this.worldSpawns.push(this.createRandomSpawn());
          this.markDirty();
        }
      }

      // Clan members passive production (real-time 1s tick)
      this.clanProdTimer += rawDt;
      if (this.clanProdTimer >= 1) {
        const ticks = Math.floor(this.clanProdTimer);
        this.clanProdTimer -= ticks;
        const rate = this.getClanProductionRate();
        let gainedAny = false;
        for (const [k, v] of Object.entries(rate)) {
          if (v <= 0) continue;
          this.clanProdAccum[k] = (this.clanProdAccum[k] || 0) + v * ticks;
          const whole = Math.floor(this.clanProdAccum[k]);
          if (whole > 0) {
            this.clanProdAccum[k] -= whole;
            if (k === 'gold') this.state.gold += whole;
            else this.state.gatherRes[k] = (this.state.gatherRes[k] || 0) + whole;
            gainedAny = true;
          }
        }
        if (gainedAny) this.markDirty();
      }

      const st = this.getStats();
      if (this.heroHp > st.maxHp) this.heroHp = st.maxHp;
      if (this.heroMp > st.maxMp) this.heroMp = st.maxMp;

      // Real-time HP & MP regeneration (scaled by Potions/Scrolls & Ally Buffs)
      this.heroHp = Math.min(st.maxHp, this.heroHp + st.hpRegen * rawDt);
      this.heroMp = Math.min(st.maxMp, this.heroMp + st.mpRegen * rawDt);

      // Auto-use HP potion when low
      if (this.state.autoHpPot && this.heroHp < st.maxHp * 0.35 && (this.state.consumables.hpPot || 0) > 0) {
        this.useConsumable('hpPot');
      }

      // Cooldowns & buffs
      if (this.battleCryTimer > 0) this.battleCryTimer = Math.max(0, this.battleCryTimer - dt);
      if (this.heroSwingTimer > 0) this.heroSwingTimer = Math.max(0, this.heroSwingTimer - dt);
      if (this.whirlwindFlash > 0) this.whirlwindFlash = Math.max(0, this.whirlwindFlash - dt);

      for (const sk of ns.SKILLS_DATA) {
        const sObj = this.state.skills[sk.id];
        if (sObj.cdLeft > 0) sObj.cdLeft = Math.max(0, sObj.cdLeft - dt);
      }

      // World Boss shared server simulation tick
      const wb = this.worldBoss;
      if (wb.respawnTimer > 0) {
        wb.respawnTimer = Math.max(0, wb.respawnTimer - rawDt);
        if (wb.respawnTimer === 0) {
          this.worldBoss = this.createWorldBossState(wb.bossIdx + 1);
          this.log(`🌍 Boss Thế Giới mới đã xuất hiện: ${this.worldBoss.name}!`, '#fb7185');
          this.markDirty();
        }
      } else {
        this.worldBossTick += rawDt;
        if (this.worldBossTick >= 1.5) {
          this.worldBossTick = 0;
          const rIdx = Math.floor(Math.random() * wb.raiders.length);
          const chip = Math.max(150, Math.round(wb.maxHp * 0.0025));
          wb.raiders[rIdx].dmg += chip;
          wb.serverDmg += chip;
          wb.hp = Math.max(0, wb.hp - chip);
          if (this.dungeon && this.dungeon.isWorldBoss && this.enemies[0]) {
            this.enemies[0].hp = wb.hp;
          }
          if (wb.hp <= 0) {
            this.onWorldBossSlain();
          }
        }
      }

      // Dungeon timer
      if (this.dungeon) {
        this.dungeon.timeLeft -= dt;
        if (this.dungeon.timeLeft <= 0) {
          this.exitDungeon(true);
          return;
        }
      }

      // Boss timer
      if (this.bossTimer > 0 && !this.dungeon) {
        this.bossTimer -= dt;
        if (this.bossTimer <= 0) {
          this.handleDefeat('Hết giờ hạ Boss! Chuyển sang Farm để tích lũy sức mạnh.');
          return;
        }
      }

      // Determine combat engagement
      const meleeRange = 88;
      let frontEnemy = null;
      let minDist = Infinity;
      for (const e of this.enemies) {
        const d = e.x - this.heroX;
        if (d < minDist) {
          minDist = d;
          frontEnemy = e;
        }
      }

      const engaged = this.state.restingAtCamp || (frontEnemy && minDist <= meleeRange + (frontEnemy.isBoss ? 22 : 0));

      // Scroll world & march when not engaged (and not resting at camp)
      if (!engaged && !this.state.restingAtCamp) {
        const marchSpeed = 95;
        this.worldScroll += marchSpeed * dt;
        for (const e of this.enemies) {
          e.x -= (e.speed + marchSpeed * 0.7) * dt;
        }
      } else {
        for (const e of this.enemies) {
          const stopDist = this.heroX + meleeRange + (e.isBoss ? 18 : 0);
          if (e.x > stopDist) {
            e.x -= e.speed * dt;
          }
        }
      }

      // Auto-cast skills when enemies are near and Mana suffices
      if (this.enemies.length > 0 && minDist < 220) {
        for (const sk of ns.SKILLS_DATA) {
          const sObj = this.state.skills[sk.id];
          if (sObj.auto && sObj.cdLeft <= 0 && this.heroMp >= sk.mpCost) {
            this.castSkill(sk.id);
          }
        }
      }

      // Hero & Party attacks
      for (let i = 0; i < 4; i++) {
        if (this.partySwingTimers[i] > 0) this.partySwingTimers[i] = Math.max(0, this.partySwingTimers[i] - dt);
      }

      const leaderCls = ns.CLASSES_DATA[(this.state.party[0] && this.state.party[0].classId) || 'warrior'] || ns.CLASSES_DATA.warrior;
      const leaderInRange = frontEnemy && (leaderCls.ranged ? minDist <= leaderCls.range : engaged);

      this.heroAtkTimer -= dt;
      if (leaderInRange && this.heroAtkTimer <= 0) {
        this.heroAtkTimer = 1 / st.aspd;
        this.heroSwingTimer = 0.16;
        this.partySwingTimers[0] = 0.16;
        this.heroHitCount++;

        if (leaderCls.ranged) {
          this.projectiles.push({
            x: this.heroX + 12,
            y: this.groundY - 26,
            targetId: frontEnemy.id,
            speed: 440,
            dmgMult: 1.0,
            color: leaderCls.projColor || '#fde047',
            aoe: !!leaderCls.aoe,
            healer: !!leaderCls.healer
          });
        } else {
          this.hitEnemy(frontEnemy, 1.0, st);
        }

        // Legendary Lightning passive
        if (st.specials.lightning && this.heroHitCount % 4 === 0) {
          const target = this.enemies[Math.floor(Math.random() * this.enemies.length)];
          if (target) {
            this.lightningBolts.push({ x: target.x, timer: 0.25 });
            this.hitEnemy(target, 1.8, st, true);
          }
        }
      }

      // Party companions (slots 1..3)
      for (let idx = 1; idx < 4; idx++) {
        const mem = this.state.party[idx];
        if (!mem || !mem.unlocked) continue;
        const mCls = ns.CLASSES_DATA[mem.classId] || ns.CLASSES_DATA.archer;
        this.partyAtkTimers[idx] -= dt;
        const mAspd = Math.max(0.45, st.aspd * 0.8 + (mCls.aspdBonus || 0));
        const inRange = frontEnemy && minDist <= (mCls.ranged ? mCls.range : 125);
        if (inRange && this.partyAtkTimers[idx] <= 0) {
          this.partyAtkTimers[idx] = 1 / mAspd;
          this.partySwingTimers[idx] = 0.16;
          const allyX = this.heroX - idx * 32;
          if (mCls.ranged) {
            this.projectiles.push({
              x: allyX + 10,
              y: this.groundY - 24,
              targetId: frontEnemy.id,
              speed: 420,
              dmgMult: 0.65 * mCls.atkScale,
              color: mCls.projColor || '#fde047',
              aoe: !!mCls.aoe,
              healer: !!mCls.healer
            });
          } else {
            this.hitEnemy(frontEnemy, 0.68 * mCls.atkScale, st, true);
          }
        }
      }

      // Pet attack & loot magnet
      if (this.state.pet.unlocked) {
        this.petTimer -= dt;
        if (this.petTimer <= 0 && this.enemies.length > 0 && minDist < 420) {
          this.petTimer = 1.35;
          const target = this.enemies[0];
          this.projectiles.push({
            x: this.heroX - 38,
            y: this.groundY - 46,
            targetId: target.id,
            speed: 360,
            dmgMult: 0.45 + this.state.pet.lv * 0.08
          });
        }
      }

      // Update projectiles
      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        const p = this.projectiles[i];
        const tgt = this.enemies.find((e) => e.id === p.targetId) || this.enemies[0];
        if (!tgt) {
          this.projectiles.splice(i, 1);
          continue;
        }
        const dx = tgt.x - p.x;
        const dy = tgt.y - 20 - p.y;
        const dist = Math.hypot(dx, dy) || 1;
        p.x += (dx / dist) * p.speed * dt;
        p.y += (dy / dist) * p.speed * dt;
        if (dist < 18) {
          this.hitEnemy(tgt, p.dmgMult, st, true);
          if (p.aoe) {
            this.spawnSparks(tgt.x, tgt.y - 20, p.color || '#f97316', 6);
            for (const other of [...this.enemies]) {
              if (other !== tgt && Math.abs(other.x - tgt.x) <= 75) {
                this.hitEnemy(other, p.dmgMult * 0.55, st, true);
              }
            }
          }
          if (p.healer) {
            const healAmt = Math.max(1, Math.round(st.maxHp * 0.025));
            this.heroHp = Math.min(st.maxHp, this.heroHp + healAmt);
          }
          this.projectiles.splice(i, 1);
        }
      }

      // Enemy attacks, ranged AI & Boss special skills
      for (const e of [...this.enemies]) {
        if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);
        const d = e.x - this.heroX;
        const stopDist = e.ranged ? e.range : meleeRange + (e.isBoss ? 25 : 5);
        if (e.ranged && d > stopDist) {
          e.x -= e.speed * dt;
        }

        if (e.isBoss && e.bossSkill) {
          e.bossSkillTimer -= dt;
          if (e.bossSkillTimer <= 0) {
            e.bossSkillTimer = 8.5;
            if (e.bossSkill === 'summon' && this.enemies.length < 5) {
              this.spawnEnemy(ns.ENEMIES.skeleton, Math.max(1, this.getEffectiveStage() - 2), false, false, 40);
              this.spawnEnemy(ns.ENEMIES.skeleton, Math.max(1, this.getEffectiveStage() - 2), false, false, 80);
              this.addFloatText(e.x, e.y - 60, 'TRIỆU HỒI!', '#c084fc', 18);
            } else if (e.bossSkill === 'roar') {
              const heal = Math.round(e.maxHp * 0.08);
              e.hp = Math.min(e.maxHp, e.hp + heal);
              this.addFloatText(e.x, e.y - 60, `GẦM VANG +${ns.formatNum(heal)}`, '#fb923c', 18);
            } else if (e.bossSkill === 'blast') {
              this.enemyProjectiles.push({ x: e.x - 20, y: e.y - 26, speed: 320, dmg: Math.round(e.atk * 1.45), color: '#f97316', big: true });
              this.addFloatText(e.x, e.y - 60, 'CẦU NGUYÊN TỐ!', '#f97316', 18);
            }
          }
        }

        if (e.isElite && e.affix && d <= stopDist + 80) {
          e.eliteSkillTimer -= dt;
          if (e.eliteSkillTimer <= 0) {
            e.eliteSkillTimer = 5.5;
            if (e.affix.id === 'berserk') {
              this.spawnSparks(this.heroX, this.groundY - 24, '#ef4444', 8);
              this.applyDamageToHero(Math.round(e.atk * 1.55), st);
              this.addFloatText(e.x, e.y - 50, '🔥 BÙNG NỔ LỬA!', '#ef4444', 17);
            } else if (e.affix.id === 'stone') {
              const heal = Math.round(e.maxHp * 0.1);
              e.hp = Math.min(e.maxHp, e.hp + heal);
              this.addFloatText(e.x, e.y - 50, `🛡️ ĐỊA CHẤN +${ns.formatNum(heal)}`, '#94a3b8', 16);
            } else if (e.affix.id === 'swift') {
              this.spawnSparks(this.heroX, this.groundY - 24, '#facc15', 6);
              this.applyDamageToHero(Math.round(e.atk * 0.85), st);
              this.applyDamageToHero(Math.round(e.atk * 0.85), st);
              this.addFloatText(e.x, e.y - 50, '⚡ LIÊN KÍCH SẤM!', '#facc15', 17);
            } else if (e.affix.id === 'vamp') {
              const vDmg = this.applyDamageToHero(Math.round(e.atk * 1.3), st);
              e.hp = Math.min(e.maxHp, e.hp + Math.round(vDmg * 0.5));
              this.addFloatText(e.x, e.y - 50, '🩸 HUYẾT TIỄN!', '#c084fc', 17);
            }
            if (this.heroHp <= 0) {
              this.handleDefeat('Hero đã gục ngã trước kỹ năng Tinh Anh!');
              return;
            }
          }
        }

        if (d <= stopDist + 8) {
          e.atkTimer -= dt;
          if (e.atkTimer <= 0) {
            e.atkTimer = e.isBoss ? 1.15 : 1.45;
            e.atkCount = (e.atkCount || 0) + 1;

            const isComboTurn = e.atkCount % 3 === 0 && (e.aoeSkill || e.comboHits >= 2 || e.isElite || e.isBoss);
            if (isComboTurn) {
              // Combo xen lẫn đánh thường: AoE (tùy con) + đòn nối hoặc Liên Hoàn Kích
              if (e.aoeSkill) {
                this.triggerEnemyAoe(e, st);
                if (this.heroHp <= 0) {
                  this.handleDefeat(`Hero đã gục ngã trước ${e.aoeSkill.name}!`);
                  return;
                }
              }
              if (e.comboHits >= 2 || !e.aoeSkill) {
                const hits = e.comboHits >= 2 ? e.comboHits : 2;
                this.addFloatText(e.x, e.y - 44, `⚡ COMBO x${hits}!`, '#facc15', 16);
                for (let h = 0; h < hits; h++) {
                  if (e.ranged) {
                    this.enemyProjectiles.push({
                      x: e.x - 16 - h * 18,
                      y: e.y - 20 - h * 4,
                      speed: 310,
                      dmg: Math.max(1, Math.round(e.atk * 0.72)),
                      color: e.projColor || '#a855f7'
                    });
                  } else {
                    const cDmg = this.applyDamageToHero(Math.max(1, Math.round(e.atk * 0.75)), st);
                    if (e.affix && e.affix.lifesteal && cDmg > 0) {
                      e.hp = Math.min(e.maxHp, e.hp + Math.round(cDmg * e.affix.lifesteal));
                    }
                    if (this.heroHp <= 0) {
                      this.handleDefeat('Hero đã gục ngã trước chuỗi Combo!');
                      return;
                    }
                  }
                }
              }
            } else if (e.ranged) {
              this.enemyProjectiles.push({ x: e.x - 16, y: e.y - 20, speed: 290, dmg: e.atk, color: e.projColor || '#a855f7' });
            } else {
              const dmgDealt = this.applyDamageToHero(e.atk, st);
              if (e.affix && e.affix.lifesteal && dmgDealt > 0) {
                e.hp = Math.min(e.maxHp, e.hp + Math.round(dmgDealt * e.affix.lifesteal));
              }
              if (this.heroHp <= 0) {
                this.handleDefeat('Hero đã gục ngã! Tự động lùi về Farm để phục hồi.');
                return;
              }
            }
          }
        }
      }

      // Enemy projectiles
      for (let i = this.enemyProjectiles.length - 1; i >= 0; i--) {
        const ep = this.enemyProjectiles[i];
        ep.x -= ep.speed * dt;
        if (ep.x <= this.heroX + 16) {
          this.applyDamageToHero(ep.dmg, st);
          this.enemyProjectiles.splice(i, 1);
          if (this.heroHp <= 0) {
            this.handleDefeat('Hero đã gục ngã trước đòn tầm xa!');
            return;
          }
        }
      }

      // Update loot drops (physics + auto-collect magnet)
      for (let i = this.drops.length - 1; i >= 0; i--) {
        const d = this.drops[i];
        d.age += dt;
        if (d.y < this.groundY - 6 || d.vy < 0) {
          d.x += d.vx * dt;
          d.y += d.vy * dt;
          d.vy += 480 * dt;
          if (d.y >= this.groundY - 6) {
            d.y = this.groundY - 6;
            d.vy = -d.vy * 0.35;
            d.vx *= 0.5;
            if (Math.abs(d.vy) < 25) d.vy = 0;
          }
        } else if (!engaged) {
          d.x -= 95 * dt;
        }

        // Magnet pull after 0.35s (faster if Pet unlocked)
        const magnetDelay = this.state.pet.unlocked ? 0.25 : 0.7;
        if (d.age > magnetDelay) {
          const dx = this.heroX - d.x;
          const dy = this.groundY - 26 - d.y;
          const dist = Math.hypot(dx, dy) || 1;
          const pullSpd = this.state.pet.unlocked ? 420 : 280;
          d.x += (dx / dist) * pullSpd * dt;
          d.y += (dy / dist) * pullSpd * dt;
          if (dist < 24) {
            this.collectDrop(d);
            this.drops.splice(i, 1);
          }
        }
      }

      // Update visual FX
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const pt = this.particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vy += 240 * dt;
        pt.life -= dt;
        if (pt.life <= 0) this.particles.splice(i, 1);
      }

      for (let i = this.floatTexts.length - 1; i >= 0; i--) {
        const ft = this.floatTexts[i];
        ft.y += ft.vy * dt;
        ft.life -= dt;
        if (ft.life <= 0) this.floatTexts.splice(i, 1);
      }

      for (let i = this.lightningBolts.length - 1; i >= 0; i--) {
        this.lightningBolts[i].timer -= dt;
        if (this.lightningBolts[i].timer <= 0) this.lightningBolts.splice(i, 1);
      }

      for (let i = this.aoeRings.length - 1; i >= 0; i--) {
        const ar = this.aoeRings[i];
        ar.life -= dt;
        if (ar.life <= 0) this.aoeRings.splice(i, 1);
      }

      for (let i = this.meteors.length - 1; i >= 0; i--) {
        const m = this.meteors[i];
        m.y += 420 * dt;
        m.x += 120 * dt;
        if (m.y >= this.groundY - 10) {
          this.explodeMeteor(m);
          this.meteors.splice(i, 1);
        }
      }

      // Wave progression check (paused while resting at Camp)
      if (this.enemies.length === 0 && !this.state.restingAtCamp) {
        this.waveDelayTimer += dt;
        if (this.waveDelayTimer >= 0.45) {
          this.waveDelayTimer = 0;
          this.advanceWave();
        }
      }

      // Prune DPS window (last 4 seconds)
      const cutoff = this.simTime - 4;
      while (this.dpsWindow.length > 0 && this.dpsWindow[0].t < cutoff) {
        this.dpsWindow.shift();
      }
    }

    getCurrentDps() {
      if (this.dpsWindow.length === 0) return 0;
      const sum = this.dpsWindow.reduce((a, b) => a + b.dmg, 0);
      return Math.round(sum / 4);
    }

    triggerEnemyAoe(enemy, st) {
      if (!enemy || !enemy.aoeSkill) return 0;
      const aoe = enemy.aoeSkill;
      const targetX = this.heroX - 18;
      const targetY = this.groundY - 18;
      this.aoeRings.push({
        x: targetX,
        y: targetY,
        maxRadius: aoe.radius || 95,
        color: aoe.color || '#f97316',
        life: 0.45,
        maxLife: 0.45
      });
      this.spawnSparks(targetX, targetY, aoe.color || '#f97316', 10);
      this.addFloatText(enemy.x, enemy.y - 54, `💥 ${aoe.name}!`, aoe.color || '#f97316', 17);
      const dmg = Math.max(1, Math.round(enemy.atk * (aoe.mult || 1.35)));
      return this.applyDamageToHero(dmg, st);
    }

    applyDamageToHero(rawDmg, st) {
      const mitigation = 100 / (100 + st.def * 1.4);
      let dmg = Math.max(1, Math.round(rawDmg * mitigation));
      if (this.heroShield > 0) {
        const absorbed = Math.min(this.heroShield, dmg);
        this.heroShield -= absorbed;
        dmg -= absorbed;
      }
      if (dmg > 0) {
        this.heroHp -= dmg;
        this.addFloatText(this.heroX, this.groundY - 60, `-${ns.formatNum(dmg)}`, '#ff4d5e', 17);
      }
      return dmg;
    }

    hitEnemy(enemy, mult, st, silent = false) {
      if (!enemy || enemy.hp <= 0) return;
      const isCrit = Math.random() * 100 < st.critRate;
      let dmg = st.atk * mult * (0.92 + Math.random() * 0.16) * this.getBestiaryDmgMult(enemy.tplId);
      if (isCrit) dmg *= st.critDmg / 100;
      if (enemy.isBoss && st.bossDmgPct > 0) dmg *= 1 + st.bossDmgPct / 100;
      if (enemy.armor) dmg *= 1 - enemy.armor;
      if (enemy.affix && enemy.affix.dmgTakenMult) dmg *= enemy.affix.dmgTakenMult;
      dmg = Math.max(1, Math.round(dmg));

      enemy.hp -= dmg;
      enemy.hitFlash = 0.09;
      this.dpsWindow.push({ t: this.simTime, dmg });

      if (enemy.isWorldBoss) {
        this.worldBoss.hp = Math.max(0, this.worldBoss.hp - dmg);
        this.worldBoss.yourDmg += dmg;
        enemy.hp = this.worldBoss.hp;
      }

      if (st.lifesteal > 0) {
        this.heroHp = Math.min(st.maxHp, this.heroHp + dmg * (st.lifesteal / 100));
      }

      if (!silent) {
        if (isCrit) ns.Audio.crit();
        else ns.Audio.hit();
      }

      this.addFloatText(
        enemy.x + (Math.random() - 0.5) * 20,
        enemy.y - enemy.scale * 10,
        (isCrit ? '💥' : '') + ns.formatNum(dmg),
        isCrit ? '#ffd447' : '#ffffff',
        isCrit ? 22 : 17
      );

      this.spawnSparks(enemy.x, enemy.y - 22, isCrit ? '#ffd447' : '#cbd5e1', isCrit ? 6 : 3);

      if (enemy.hp <= 0) {
        this.onEnemyKilled(enemy, st);
      }
    }

    onEnemyKilled(enemy, st) {
      const idx = this.enemies.indexOf(enemy);
      if (idx !== -1) this.enemies.splice(idx, 1);

      if (enemy.isWorldBoss) {
        this.onWorldBossSlain();
        return;
      }

      if (enemy.tplId && !enemy.isMimic) {
        this.state.bestiary = this.state.bestiary || {};
        this.state.bestiary[enemy.tplId] = (this.state.bestiary[enemy.tplId] || 0) + 1;
      }

      const lvCfg = this.dungeon
        ? ns.DUNGEON_LEVELS.find((l) => l.lv === (this.dungeon.lv || 1)) || ns.DUNGEON_LEVELS[0]
        : null;
      const worldCfg = !this.dungeon && !this.state.pushMode ? this.getActiveWorldConfig() : null;
      const stageRef = this.dungeon
        ? Math.max(1, this.state.maxStage + lvCfg.stageBonus)
        : this.getEffectiveStage();
      const goldBase = 9 * Math.pow(1.14, stageRef - 1) * st.goldMult * (lvCfg ? lvCfg.rewardMult : 1);
      const goldMult = enemy.isMimic ? 6 : enemy.isBoss ? 5 : enemy.isElite ? 2.5 : 1;
      const goldDrop = Math.max(1, Math.round(goldBase * goldMult * (0.85 + Math.random() * 0.3)));

      this.spawnDrop(enemy.x, enemy.y - 16, 'gold', goldDrop);

      // Grant Hero EXP on every kill
      const expBase = 10 + stageRef * 4;
      const expMult = enemy.isBoss ? 5 : enemy.isElite ? 2.6 : 1;
      this.gainHeroExp(Math.round(expBase * expMult * (lvCfg ? lvCfg.rewardMult : 1)));

      if (this.dungeon) {
        this.dungeon.kills++;
        if (this.dungeon.id === 'forgeCrypt') {
          const dustAmt = Math.round((6 + Math.floor(stageRef * 0.6)) * lvCfg.rewardMult);
          this.spawnDrop(enemy.x, enemy.y - 16, 'dust', dustAmt);
          this.spawnDrop(enemy.x, enemy.y - 16, 'ore', Math.max(1, Math.round(2 * lvCfg.rewardMult)));
          if (Math.random() < 0.55) {
            const item = this.generateItem(stageRef, Math.max(1, lvCfg.minRarity), { isBasicDrop: true, maxRarity: 2 });
            this.spawnDrop(enemy.x, enemy.y - 16, 'item', item);
          }
        } else if (this.dungeon.id === 'bossRush') {
          const coreAmt = Math.round((2 + Math.floor(this.dungeon.kills * 0.5)) * lvCfg.rewardMult);
          this.spawnDrop(enemy.x, enemy.y - 16, 'core', coreAmt);
          this.spawnDrop(enemy.x, enemy.y - 16, 'shadowDust', Math.max(1, Math.round(lvCfg.rewardMult)));
          const item = this.generateItem(stageRef, Math.max(1, lvCfg.minRarity), { isBasicDrop: true, maxRarity: 2 });
          this.spawnDrop(enemy.x, enemy.y - 16, 'item', item);
        } else if (this.dungeon.id === 'goldVault' && Math.random() < 0.25) {
          const item = this.generateItem(stageRef, lvCfg.minRarity, { isBasicDrop: true, maxRarity: 1 });
          this.spawnDrop(enemy.x, enemy.y - 16, 'item', item);
        }
        return;
      }

      // Normal drops
      if (enemy.isElite || enemy.isBoss || Math.random() < 0.25) {
        const dustAmt = Math.max(1, Math.round((enemy.isBoss ? 12 : enemy.isElite ? 5 : 2) * (1 + (this.state.talents.gold || 0) * 0.3)));
        this.spawnDrop(enemy.x, enemy.y - 16, 'dust', dustAmt);
      }

      if (enemy.isBoss || (enemy.isElite && Math.random() < 0.5)) {
        this.spawnDrop(enemy.x, enemy.y - 16, 'core', enemy.isBoss ? 3 : 1);
      }

      // Quái rớt trang bị cơ bản tương ứng level đó
      const dropChance = enemy.isBoss ? 0.9 : enemy.isElite ? 0.55 : 0.22;
      if (Math.random() < dropChance) {
        const eliteMinRar = enemy.eliteTier ? Math.min(2, enemy.eliteTier.minRarity) : 0;
        const minRar = Math.min(2, Math.max(enemy.isBoss ? 1 : 0, eliteMinRar, worldCfg ? Math.min(1, worldCfg.minRarity) : 0));
        const maxRar = enemy.isBoss || enemy.isElite ? 2 : 1;
        const item = this.generateItem(stageRef, minRar, { isBasicDrop: true, maxRarity: maxRar });
        this.spawnDrop(enemy.x, enemy.y - 16, 'item', item);
      }

      // Consumable potion/scroll drops from Elites & Bosses
      if ((enemy.isBoss && Math.random() < 0.65) || (enemy.isElite && Math.random() < 0.25)) {
        const potKeys = ['hpPot', 'mpPot', 'regenScroll'];
        const pick = potKeys[Math.floor(Math.random() * potKeys.length)];
        this.spawnDrop(enemy.x, enemy.y - 16, pick, 1);
      }

      // Map gathering resource drop (wood, ore, herb, crystal)
      const activeZone = this.getActiveZone();
      if (activeZone && activeZone.resource) {
        const gatherChance = enemy.isBoss ? 1.0 : enemy.isElite ? 0.95 : 0.7;
        if (Math.random() < gatherChance) {
          const baseAmt = enemy.isBoss ? 5 : enemy.isElite ? 3 : 1;
          const bonus = Math.floor(stageRef / 15);
          const worldYield = worldCfg ? worldCfg.yieldMult : 1;
          const amt = Math.max(1, Math.round((baseAmt + bonus) * this.getGatherYieldMult() * worldYield));
          this.spawnDrop(enemy.x, enemy.y - 16, activeZone.resource, amt);
        }
      }

      // Extensible monster & biome crafting resource drops
      const biomeId = (this.state.world && this.state.world.biome) || 'forest';
      const biomePool = ns.BIOME_MOB_DROPS[biomeId] || ['beastHide', 'slimeGel'];
      const mobResChance = enemy.isBoss ? 1.0 : enemy.isElite ? 0.85 : 0.45;
      if (Math.random() < mobResChance) {
        const pickedRes = biomePool[Math.floor(Math.random() * biomePool.length)];
        const mobAmt = enemy.isBoss ? 4 : enemy.isElite ? 2 : 1;
        this.spawnDrop(enemy.x, enemy.y - 16, pickedRes, mobAmt);
      }

      // Special enemy-type resource drops (fire, frost, shadow, crystal)
      if (enemy.tplId === 'pyroImp' || enemy.tplId === 'dragon') {
        if (Math.random() < 0.65) this.spawnDrop(enemy.x, enemy.y - 16, 'emberCore', 1);
      } else if (enemy.tplId === 'frostSpirit') {
        if (Math.random() < 0.65) this.spawnDrop(enemy.x, enemy.y - 16, 'frostEssence', 1);
      } else if (enemy.tplId === 'elfMage' || enemy.isElite || enemy.isBoss) {
        if (Math.random() < (enemy.isBoss ? 0.9 : 0.4)) this.spawnDrop(enemy.x, enemy.y - 16, 'shadowDust', enemy.isBoss ? 2 : 1);
      }

      // Extra Crystal drop boosted by Jewelcrafting [Khai Khoáng Pha Lê]
      const gemExtractRank = this.getSkillNodeRank('gem_extract');
      if (Math.random() < 0.08 + gemExtractRank * 0.06 + (enemy.isElite ? 0.15 : 0)) {
        this.spawnDrop(enemy.x, enemy.y - 16, 'crystal', 1 + (enemy.isBoss ? 2 : 0));
      }
    }

    spawnDrop(x, y, kind, payload) {
      this.drops.push({
        x,
        y,
        vx: (Math.random() - 0.3) * 90,
        vy: -150 - Math.random() * 90,
        kind,
        payload,
        age: 0
      });
    }

    collectDrop(drop) {
      if (drop.kind === 'gold') {
        this.state.gold += drop.payload;
        ns.Audio.coin();
        this.addFloatText(this.heroX, this.groundY - 72, `+${ns.formatNum(drop.payload)} 🪙`, '#ffd447', 16);
      } else if (drop.kind === 'dust') {
        this.state.dust += drop.payload;
        this.addFloatText(this.heroX, this.groundY - 82, `+${ns.formatNum(drop.payload)} ✨`, '#66e3ff', 16);
      } else if (drop.kind === 'core') {
        this.state.cores += drop.payload;
        this.addFloatText(this.heroX, this.groundY - 92, `+${drop.payload} 🔮`, '#d480ff', 17);
      } else if (ns.RESOURCES[drop.kind] || ns.GATHER_RESOURCES[drop.kind]) {
        const resCfg = ns.RESOURCES[drop.kind] || ns.GATHER_RESOURCES[drop.kind];
        const q = this.rollResourceQuality();
        const qCfg = ns.RESOURCE_QUALITIES[q] || ns.RESOURCE_QUALITIES[0];
        this.grantResource(drop.kind, drop.payload, q);
        const qSuffix = q > 0 ? ` [${qCfg.short}]` : '';
        this.addFloatText(this.heroX, this.groundY - 96, `+${drop.payload} ${resCfg.icon}${qSuffix}`, q > 0 ? qCfg.color : resCfg.color, 16);
      } else if (['hpPot', 'mpPot', 'regenScroll'].includes(drop.kind)) {
        const cCfg = ns.CONSUMABLES_DATA.find((c) => c.id === drop.kind);
        this.state.consumables[drop.kind] = (this.state.consumables[drop.kind] || 0) + drop.payload;
        this.addFloatText(this.heroX, this.groundY - 98, `+${drop.payload} ${cCfg.icon}`, '#4ade80', 17);
      } else if (drop.kind === 'item') {
        this.receiveItem(drop.payload);
      }
      this.markDirty();
    }

    receiveItem(item) {
      const s = this.state;
      const rar = ns.RARITIES[item.rarity];
      if (item.rarity < s.autoSalvageBelow || s.inventory.length >= s.invCap) {
        const dustGain = Math.round(rar.dust * (1 + (s.talents.gold || 0) * 0.3));
        const goldGain = Math.round(8 * Math.pow(1.12, item.stage - 1) * rar.mult);
        s.dust += dustGain;
        s.gold += goldGain;
        this.addFloatText(this.heroX, this.groundY - 85, `Rã: +${dustGain}✨`, '#66e3ff', 15);
        return;
      }

      s.inventory.push(item);
      if (item.rarity >= 2) {
        ns.Audio.rareLoot();
        this.log(`Nhặt được [${rar.name}] ${item.name}!`, rar.color);
      }
      this.addFloatText(this.heroX, this.groundY - 90, `+${item.name}`, rar.color, 17);
    }

    advanceWave() {
      const s = this.state;
      if (this.dungeon) {
        this.spawnWave();
        return;
      }

      if (s.pushMode) {
        if (s.wave < 10) {
          s.wave++;
        } else {
          // Stage Cleared!
          s.stage++;
          if (s.stage > s.maxStage) s.maxStage = s.stage;
          if (s.stage > s.maxStageRun) s.maxStageRun = s.stage;
          s.wave = 1;
          s.bossFailed = false;
          this.log(`🎉 Vượt qua Ải ${s.stage - 1}! Tiến vào Ải ${s.stage}.`, '#4ade80');
        }
      } else {
        // Farm mode loops waves 1..9
        s.wave = s.wave >= 9 ? 1 : s.wave + 1;
      }
      this.spawnWave();
    }

    handleDefeat(reason) {
      if (this.dungeon) {
        this.exitDungeon(false);
        return;
      }
      const st = this.getStats();
      this.heroHp = Math.max(1, Math.round(st.maxHp * 0.1));
      this.heroShield = 0;
      this.state.pushMode = false;
      this.state.bossFailed = true;
      this.state.restingAtCamp = true;
      this.state.wave = 1;
      this.enemies = [];
      this.enemyProjectiles = [];
      this.projectiles = [];
      this.bossTimer = 0;
      this.log(`⛺ ${reason} Đã rút về Trại Nghỉ (Hồi HP & MP x2, không đánh quái).`, '#4ade80');
      this.markDirty();
    }

    enterCamp() {
      if (this.dungeon) return;
      this.state.restingAtCamp = true;
      this.enemies = [];
      this.enemyProjectiles = [];
      this.projectiles = [];
      this.bossTimer = 0;
      this.log('⛺ Đã về Trại Nghỉ! Tốc độ hồi HP & MP tăng x2 và tạm ngừng đánh quái.', '#4ade80');
      this.markDirty();
    }

    leaveCamp() {
      if (!this.state.restingAtCamp) return;
      this.state.restingAtCamp = false;
      this.log('⚔️ Rời Trại Nghỉ, tiếp tục hành quân chiến đấu!', '#66e3ff');
      this.spawnWave();
      this.markDirty();
    }

    toggleCamp() {
      if (this.state.restingAtCamp) this.leaveCamp();
      else this.enterCamp();
    }

    castSkill(skillId) {
      const sObj = this.state.skills[skillId];
      const cfg = ns.SKILLS_DATA.find((x) => x.id === skillId);
      if (!sObj || !cfg || sObj.cdLeft > 0 || this.heroMp < cfg.mpCost) return;

      const st = this.getStats();
      this.heroMp -= cfg.mpCost;
      sObj.cdLeft = cfg.cd;
      ns.Audio.skill();

      if (skillId === 'whirlwind') {
        const mult = (cfg.baseMult + (sObj.lv - 1) * cfg.perLvMult) * st.skillDmgMult;
        this.whirlwindFlash = 0.3;
        for (const e of [...this.enemies]) {
          if (e.x - this.heroX <= 220) {
            this.hitEnemy(e, mult, st, true);
          }
        }
      } else if (skillId === 'battlecry') {
        this.battleCryTimer = cfg.duration;
        this.addFloatText(this.heroX, this.groundY - 75, 'CHIẾN HỐNG!', '#fb923c', 20);
      } else if (skillId === 'meteor') {
        const tgt = this.enemies[0];
        const tx = tgt ? tgt.x : this.heroX + 140;
        this.meteors.push({ x: tx - 90, y: 20, targetX: tx, lv: sObj.lv });
      } else if (skillId === 'shield') {
        const pct = cfg.basePct + (sObj.lv - 1) * cfg.perLvPct;
        this.heroShield = Math.round(st.maxHp * pct);
        this.addFloatText(this.heroX, this.groundY - 75, `+${ns.formatNum(this.heroShield)} GIÁP`, '#4da6ff', 18);
      }
      this.markDirty();
    }

    explodeMeteor(m) {
      const cfg = ns.SKILLS_DATA[2];
      const st = this.getStats();
      const mult = (cfg.baseMult + (m.lv - 1) * cfg.perLvMult) * st.skillDmgMult;
      this.spawnSparks(m.targetX, this.groundY - 10, '#f97316', 18);
      for (const e of [...this.enemies]) {
        if (Math.abs(e.x - m.targetX) <= 130) {
          this.hitEnemy(e, mult, st, true);
        }
      }
    }

    // Actions
    buyStatUpgrade(key, bulkMode) {
      let bought = 0;
      const maxLoops = bulkMode === 'max' ? 500 : Number(bulkMode);
      while (bought < maxLoops) {
        const cost = this.getStatUpgradeCost(key, this.state.statLv[key]);
        if (this.state.gold < cost) break;
        this.state.gold -= cost;
        this.state.statLv[key]++;
        bought++;
      }
      if (bought > 0) {
        ns.Audio.upgrade();
        if (key === 'hp') {
          this.heroHp = Math.min(this.getStats().maxHp, this.heroHp + bought * 26);
        }
        this.markDirty();
      }
    }

    enhanceSlot(slotId) {
      const cost = this.getSlotEnhanceCost(slotId);
      if (this.state.dust < cost) return;
      this.state.dust -= cost;
      this.state.slotEnhance[slotId]++;
      ns.Audio.upgrade();
      this.markDirty();
    }

    equipItem(uid) {
      const idx = this.state.inventory.findIndex((i) => i.uid === uid);
      if (idx === -1) return;
      const item = this.state.inventory[idx];
      const prev = this.state.equipped[item.slotId];
      this.state.inventory.splice(idx, 1);
      if (prev) this.state.inventory.push(prev);
      this.state.equipped[item.slotId] = item;
      ns.Audio.upgrade();
      this.markDirty();
    }

    salvageItem(uid) {
      const idx = this.state.inventory.findIndex((i) => i.uid === uid);
      if (idx === -1) return;
      const item = this.state.inventory[idx];
      const rar = ns.RARITIES[item.rarity];
      const salvMult = 1 + this.getSkillNodeRank('smith_salvage') * 0.2;
      const dustGain = Math.round(rar.dust * (1 + (this.state.talents.gold || 0) * 0.3) * salvMult);
      const goldGain = Math.round(8 * Math.pow(1.12, item.stage - 1) * rar.mult);
      const oreGain = Math.max(1, Math.round((1 + item.rarity) * salvMult));
      this.state.dust += dustGain;
      this.state.gold += goldGain;
      this.grantResource('ore', oreGain);
      // Return any socketed gems on salvage
      if (Array.isArray(item.sockets)) {
        for (const sock of item.sockets) {
          if (sock) this.addGem(sock.gemId, sock.tier, 1);
        }
      }
      this.state.inventory.splice(idx, 1);
      ns.Audio.coin();
      this.markDirty();
    }

    equipBestAll() {
      let changed = false;
      for (const slotId of ns.SLOT_ORDER) {
        const cur = this.state.equipped[slotId];
        let best = cur;
        let bestPow = this.getItemPower(cur);
        for (const item of this.state.inventory) {
          if (item.slotId === slotId) {
            const p = this.getItemPower(item);
            if (p > bestPow) {
              bestPow = p;
              best = item;
            }
          }
        }
        if (best && best !== cur) {
          this.equipItem(best.uid);
          changed = true;
        }
      }
      if (changed) this.log('Đã trang bị toàn bộ đồ mạnh nhất!', '#4ade80');
    }

    salvageNonBest() {
      let count = 0;
      for (let i = this.state.inventory.length - 1; i >= 0; i--) {
        const item = this.state.inventory[i];
        if (item.rarity <= 1) {
          this.salvageItem(item.uid);
          count++;
        }
      }
      if (count > 0) this.log(`Đã phân giải ${count} món đồ Thường/Ít Gặp.`, '#66e3ff');
    }

    unlockPartySlot(idx) {
      if (idx < 1 || idx > 3) return false;
      const slot = this.state.party[idx];
      if (!slot || slot.unlocked) return false;
      const cost = ns.PARTY_SLOT_COSTS[idx] || 500;
      if (this.state.gold < cost) return false;
      this.state.gold -= cost;
      slot.unlocked = true;
      const cls = ns.CLASSES_DATA[slot.classId];
      ns.Audio.rareLoot();
      this.log(`🎉 Chiêu mộ ${cls.icon} ${cls.name} vào Đội Hình (Ô ${idx + 1}/4)!`, '#4ade80');
      this.markDirty();
      return true;
    }

    setPartyClass(idx, classId) {
      if (idx < 0 || idx > 3) return false;
      const slot = this.state.party[idx];
      const cls = ns.CLASSES_DATA[classId];
      if (!slot || !slot.unlocked || !cls) return false;
      slot.classId = classId;
      ns.Audio.upgrade();
      this.log(`🔄 Đổi thành viên ${idx + 1} sang ${cls.icon} ${cls.name}!`, '#66e3ff');
      this.markDirty();
      return true;
    }

    upgradeSkill(skillId) {
      const cost = this.getSkillUpgradeCost(skillId);
      if (this.state.cores < cost) return;
      this.state.cores -= cost;
      this.state.skills[skillId].lv++;
      ns.Audio.upgrade();
      this.markDirty();
    }

    unlockOrUpgradePet() {
      const p = this.state.pet;
      if (!p.unlocked) {
        if (this.state.gold < 200) return;
        this.state.gold -= 200;
        p.unlocked = true;
        this.log('🧚 Tinh Linh Đồng Hành đã gia nhập! Tự động hút đồ & bắn phụ trợ.', '#67e8f9');
      } else {
        const cost = Math.floor(2 * Math.pow(1.4, p.lv - 1));
        if (this.state.cores < cost) return;
        this.state.cores -= cost;
        p.lv++;
      }
      ns.Audio.upgrade();
      this.markDirty();
    }

    selectWorldTier(tier) {
      const cfg = ns.WORLD_MAPS.find((w) => w.tier === tier);
      if (!cfg || this.state.maxStage < cfg.unlockStage) return false;
      const w = this.state.world;
      w.mapTier = tier;
      w.heroX = 1380;
      w.heroY = 1100;
      w.targetX = 1380;
      w.targetY = 1100;
      w.biome = ns.getWorldBiome(1380, 1100, tier);
      this.state.pushMode = false;
      this.state.bossFailed = false;
      this.state.farmMapId = w.biome;
      this.state.wave = 1;
      this.seedWorldSpawns();
      this.log(`${cfg.icon} Tiến vào ${cfg.name} (Lv.${cfg.minLv}–${cfg.maxLv})!`, '#ffd447');
      this.spawnWave();
      this.markDirty();
      return true;
    }

    marchToWorldPos(x, y) {
      const cx = Math.max(40, Math.min(ns.WORLD_WIDTH - 40, Math.round(x)));
      const cy = Math.max(40, Math.min(ns.WORLD_HEIGHT - 40, Math.round(y)));
      const tier = (this.state.world && this.state.world.mapTier) || 1;
      this.state.world.targetX = cx;
      this.state.world.targetY = cy;
      const targetBiome = ns.getWorldBiome(cx, cy, tier);
      const targetLv = ns.getWorldLevelAt(cx, cy, tier);
      const wasPush = this.state.pushMode;
      this.state.pushMode = false;
      this.state.bossFailed = false;
      this.state.farmMapId = ns.getWorldBiome(this.state.world.heroX, this.state.world.heroY, tier);
      const zCfg = ns.MAP_TYPES.find((m) => m.id === targetBiome);
      this.log(`🧭 Hành quân tới (${cx}, ${cy}) — ${zCfg ? zCfg.name : 'vùng mới'} (Quái Lv.${targetLv})!`, '#38bdf8');
      if (wasPush) {
        this.state.wave = 1;
        this.spawnWave();
      }
      this.markDirty();
    }

    claimTreasureSpawn(sp) {
      const stageRef = Math.max(1, this.state.maxStage);
      const goldAmt = Math.round(45 * Math.pow(1.14, stageRef - 1) * this.getStats().goldMult);
      const woodAmt = Math.round((6 + Math.random() * 6) * this.getGatherYieldMult());
      const oreAmt = Math.round((6 + Math.random() * 6) * this.getGatherYieldMult());
      this.state.gold += goldAmt;
      this.state.gatherRes.wood += woodAmt;
      this.state.gatherRes.ore += oreAmt;
      this.state.dust += 10 + stageRef;
      const item = this.generateItem(stageRef, 1);
      this.receiveItem(item);
      ns.Audio.rareLoot();
      this.log(`📦 Mở Rương Cổ Hoang: +${ns.formatNum(goldAmt)}🪙 +${woodAmt}🪵 +${oreAmt}🪨 +${item.name}!`, '#ffd447');
      this.markDirty();
    }

    claimAllyCampSpawn() {
      const st = this.getStats();
      const healSpec = this.getAllyBuffSpec('healBlessing');
      const manaSpec = this.getAllyBuffSpec('manaBlessing');
      this.state.buffs.healBlessing = healSpec ? healSpec.duration : 60;
      this.state.buffs.manaBlessing = manaSpec ? manaSpec.duration : 60;
      this.heroHp = Math.min(st.maxHp, this.heroHp + st.maxHp * 0.25);
      this.heroMp = Math.min(st.maxMp, this.heroMp + st.maxMp * 0.25);
      ns.Audio.rareLoot();
      this.log(`⛺ Gặp Đồng Minh trên World Map! Nhận Buff hồi HP (+${healSpec.pct}%) & MP (+${manaSpec.pct}%)!`, '#4ade80');
      this.markDirty();
    }

    useConsumable(id) {
      if ((this.state.consumables[id] || 0) <= 0) return false;
      const st = this.getStats();
      this.state.consumables[id]--;
      if (id === 'hpPot') {
        const heal = Math.round(st.maxHp * 0.55);
        this.heroHp = Math.min(st.maxHp, this.heroHp + heal);
        this.addFloatText(this.heroX, this.groundY - 75, `+${ns.formatNum(heal)} HP 🧪`, '#4ade80', 19);
      } else if (id === 'mpPot') {
        const gain = Math.round(st.maxMp * 0.55);
        this.heroMp = Math.min(st.maxMp, this.heroMp + gain);
        this.addFloatText(this.heroX, this.groundY - 75, `+${ns.formatNum(gain)} MP 💧`, '#38bdf8', 19);
      } else if (id === 'regenScroll') {
        this.state.buffs.regenScroll = 60;
        this.addFloatText(this.heroX, this.groundY - 80, '+200% HỒI PHỤC ⚡', '#facc15', 19);
      }
      ns.Audio.upgrade();
      this.markDirty();
      return true;
    }

    buyConsumable(id) {
      const cfg = ns.CONSUMABLES_DATA.find((c) => c.id === id);
      if (!cfg || this.state.gold < cfg.goldCost) return false;
      this.state.gold -= cfg.goldCost;
      this.state.consumables[id] = (this.state.consumables[id] || 0) + 1;
      ns.Audio.coin();
      this.markDirty();
      return true;
    }

    craftConsumable(id) {
      const cfg = ns.CONSUMABLES_DATA.find((c) => c.id === id);
      if (!cfg) return false;
      for (const [k, amt] of Object.entries(cfg.craftCosts)) {
        if ((this.state.gatherRes[k] || 0) < amt) return false;
      }
      for (const [k, amt] of Object.entries(cfg.craftCosts)) {
        this.state.gatherRes[k] -= amt;
      }
      this.state.consumables[id] = (this.state.consumables[id] || 0) + 1;
      ns.Audio.upgrade();
      this.markDirty();
      return true;
    }

    requestAllyBuff(buffId) {
      const spec = this.getAllyBuffSpec(buffId);
      if (!spec || (this.state.allyBuffCds[buffId] || 0) > 0) return false;
      this.state.buffs[buffId] = spec.duration;
      this.state.allyBuffCds[buffId] = spec.cd;
      ns.Audio.rareLoot();
      this.log(`${spec.icon} ${spec.giver} ban tặng ${spec.name} (+${spec.pct}% trong ${spec.duration}s)!`, '#67e8f9');
      this.markDirty();
      return true;
    }

    enterWorldDungeon(spawnUid) {
      if (this.dungeon) return false;
      const idx = this.worldSpawns.findIndex((sp) => sp.uid === spawnUid && sp.kind === 'dungeon');
      if (idx === -1) return false;
      const sp = this.worldSpawns[idx];
      this.enterDungeon(sp.dungeonId, sp.lv);
      if (this.dungeon) {
        this.worldSpawns.splice(idx, 1);
        this.markDirty();
        return true;
      }
      return false;
    }

    enterDungeon(dungeonId, lv = 1) {
      if (this.dungeon) return;
      const cfg = ns.DUNGEONS_DATA.find((d) => d.id === dungeonId);
      const lvCfg = ns.DUNGEON_LEVELS.find((l) => l.lv === lv) || ns.DUNGEON_LEVELS[0];
      if (!cfg || this.state.maxStage < lvCfg.unlockStage) return;
      this.dungeon = { id: dungeonId, lv: lvCfg.lv, timeLeft: cfg.duration, kills: 0 };
      this.bossTimer = 0;
      this.log(`🏰 Tiến vào ${cfg.name} (${lvCfg.name} — ${cfg.duration}s)!`, '#ffd447');
      this.spawnWave();
    }

    enterWorldBoss() {
      if (this.dungeon || this.worldBoss.respawnTimer > 0) return false;
      this.dungeon = { id: 'worldBoss', lv: 4, timeLeft: 30, kills: 0, isWorldBoss: true };
      this.bossTimer = 0;
      this.log(`🌍 Tham chiến Boss Thế Giới: ${this.worldBoss.name} (30s)!`, '#fb7185');
      this.spawnWave();
      this.markDirty();
      return true;
    }

    onWorldBossSlain() {
      const wb = this.worldBoss;
      if (wb.respawnTimer > 0) return;
      wb.hp = 0;
      wb.respawnTimer = 45;
      if (wb.yourDmg > 0) {
        const shardsGain = 2 + Math.floor(wb.yourDmg / Math.max(1, wb.maxHp * 0.05));
        this.state.shards += shardsGain;
        this.state.cores += 6;
        const item = this.generateItem(Math.max(5, this.state.maxStage), 3);
        this.receiveItem(item);
        ns.Audio.rareLoot();
        this.log(`🏆 Server đã hạ gục ${wb.name}! Bạn nhận +${shardsGain}🌟 +6🔮 +${item.name}!`, '#ffd447');
      } else {
        this.log(`🌍 Server đã hạ gục ${wb.name}! Boss mới xuất hiện sau 45s.`, '#9aa5c4');
      }
      if (this.dungeon && this.dungeon.isWorldBoss) {
        this.dungeon = null;
        this.spawnWave();
      }
      this.markDirty();
    }

    exitDungeon(completed) {
      if (!this.dungeon) return;
      if (this.dungeon.isWorldBoss) {
        const dmg = this.worldBoss.yourDmg;
        if (dmg > 0) {
          const goldGain = Math.max(100, Math.round(dmg * 0.05));
          this.state.gold += goldGain;
          this.state.dust += 15;
          this.log(`🌍 Kết thúc lượt đánh Boss Thế Giới! Gây ${ns.formatNum(dmg)} ST (+${ns.formatNum(goldGain)}🪙 +15✨)`, '#ffd447');
        }
        this.dungeon = null;
        if (this.heroHp <= 0) this.heroHp = Math.max(1, Math.round(this.getStats().maxHp * 0.1));
        this.spawnWave();
        return;
      }
      const cfg = ns.DUNGEONS_DATA.find((d) => d.id === this.dungeon.id);
      this.log(
        `${completed ? '✅ Hoàn thành' : '🚪 Rời'} ${cfg.name}! Hạ được ${this.dungeon.kills} mục tiêu.`,
        '#66e3ff'
      );
      this.dungeon = null;
      if (this.heroHp <= 0) this.heroHp = Math.max(1, Math.round(this.getStats().maxHp * 0.1));
      this.spawnWave();
    }

    getRebirthGain() {
      if (this.state.maxStageRun < 20) return 0;
      return Math.max(1, Math.floor(Math.pow((this.state.maxStageRun - 15) / 5, 1.45)));
    }

    doRebirth() {
      const gain = this.getRebirthGain();
      if (gain <= 0) return;
      const s = this.state;
      s.shards += gain;
      s.rebirthCount++;
      const startSt = 1 + (s.talents.startStage || 0) * 3;
      s.stage = startSt;
      s.maxStageRun = startSt;
      s.wave = 1;
      s.pushMode = true;
      s.bossFailed = false;
      s.gold = 50 + s.rebirthCount * 40;
      s.statLv = { atk: 0, hp: 0, def: 0, crit: 0, goldFind: 0 };
      this.heroHp = this.getStats().maxHp;
      this.heroShield = 0;
      this.drops = [];
      this.log(`🌌 Chuyển sinh lần ${s.rebirthCount}! Nhận +${gain} Mảnh Tinh Tú 🌟`, '#ff85c0');
      ns.Audio.rareLoot();
      this.spawnWave();
      this.save();
    }

    buyTalent(talentId) {
      const cfg = ns.TALENTS_DATA.find((t) => t.id === talentId);
      const curLv = this.state.talents[talentId] || 0;
      if (cfg.maxLv && curLv >= cfg.maxLv) return;
      const cost = this.getTalentCost(talentId);
      if (this.state.shards < cost) return;
      this.state.shards -= cost;
      this.state.talents[talentId] = curLv + 1;
      ns.Audio.upgrade();
      this.markDirty();
    }

    selectFarmMap(mapId) {
      const cfg = ns.MAP_TYPES.find((m) => m.id === mapId);
      if (!cfg || this.state.maxStage < cfg.unlockStage) return;
      this.state.pushMode = false;
      this.state.bossFailed = false;
      this.state.farmMapId = mapId;
      this.state.wave = 1;
      const resCfg = ns.GATHER_RESOURCES[cfg.resource];
      this.log(`${cfg.icon} Chuyển sang treo máy tại ${cfg.name} để khai thác ${resCfg.name} ${resCfg.icon}!`, resCfg.color);
      this.spawnWave();
    }

    upgradeBuilding(id) {
      const cfg = ns.BUILDINGS_DATA.find((b) => b.id === id);
      if (!cfg || !this.canUpgradeBuilding(id)) return;
      const costs = this.getBuildingCosts(id);
      for (const [k, amt] of Object.entries(costs)) {
        this.state.gatherRes[k] -= amt;
      }
      this.state.buildings[id] = (this.state.buildings[id] || 0) + 1;
      this.addClanExp(12);
      ns.Audio.upgrade();
      this.log(`🏗️ Nâng cấp ${cfg.name} lên Lv.${this.state.buildings[id]} (+12 EXP Clan)!`, '#4ade80');
      this.markDirty();
    }

    craftRecipe(recipeId) {
      const rec = ns.CRAFT_RECIPES.find((r) => r.id === recipeId);
      if (!rec) return;
      if (this.state.inventory.length >= this.state.invCap) {
        this.log('Túi đồ đầy! Hãy gộp hoặc rã bớt đồ trước khi chế tạo.', '#ff6b6b');
        return;
      }
      for (const [k, amt] of Object.entries(rec.costs)) {
        if ((this.state.gatherRes[k] || 0) < amt) return;
      }
      for (const [k, amt] of Object.entries(rec.costs)) {
        this.state.gatherRes[k] -= amt;
      }
      const item = this.generateItem(Math.max(1, this.state.maxStage), rec.minRarity);
      this.state.inventory.push(item);
      ns.Audio.rareLoot();
      const rar = ns.RARITIES[item.rarity];
      this.log(`${rec.icon} Chế tạo thành công [${rar.name}] ${item.name}!`, rar.color);
      this.markDirty();
    }

    toggleMode() {
      this.state.restingAtCamp = false;
      this.state.pushMode = !this.state.pushMode;
      this.state.bossFailed = false;
      if (this.state.pushMode) {
        this.state.farmMapId = null;
      } else if (this.state.wave >= 10) {
        this.state.wave = 1;
      }
      this.spawnWave();
    }

    retryBoss() {
      this.state.restingAtCamp = false;
      this.state.pushMode = true;
      this.state.farmMapId = null;
      this.state.bossFailed = false;
      this.state.wave = 10;
      this.heroHp = this.getStats().maxHp;
      this.spawnWave();
    }

    addFloatText(x, y, text, color, size = 17) {
      if (this.floatTexts.length > 35) this.floatTexts.shift();
      this.floatTexts.push({ x, y, vy: -38, text, color, size, life: 0.85, maxLife: 0.85 });
    }

    spawnSparks(x, y, color, count) {
      for (let i = 0; i < count; i++) {
        this.particles.push({
          x,
          y,
          vx: (Math.random() - 0.5) * 160,
          vy: -60 - Math.random() * 110,
          size: 3 + Math.floor(Math.random() * 3),
          color,
          life: 0.35 + Math.random() * 0.25
        });
      }
    }

    save() {
      this.state.lastSaved = Date.now();
      try {
        localStorage.setItem(SAVE_KEY, JSON.stringify(this.state));
      } catch (e) {
        // Ignore storage quota errors
      }
    }

    load() {
      try {
        const raw = localStorage.getItem(SAVE_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        this.applyLoadedState(parsed);
        const now = Date.now();
        const elapsedSec = Math.min(12 * 3600, Math.floor((now - (parsed.lastSaved || now)) / 1000));
        if (elapsedSec >= 45) {
          return this.grantOfflineRewards(elapsedSec);
        }
      } catch (e) {
        // Corrupt save fallback
      }
      return null;
    }

    applyLoadedState(parsed) {
      const base = defaultState();
      this.state = {
        ...base,
        ...parsed,
        statLv: { ...base.statLv, ...(parsed.statLv || {}) },
        slotEnhance: { ...base.slotEnhance, ...(parsed.slotEnhance || {}) },
        equipped: { ...base.equipped, ...(parsed.equipped || {}) },
        skills: { ...base.skills, ...(parsed.skills || {}) },
        pet: { ...base.pet, ...(parsed.pet || {}) },
        talents: { ...base.talents, ...(parsed.talents || {}) },
        gatherRes: { ...base.gatherRes, ...(parsed.gatherRes || {}) },
        resources: { ...base.resources, ...(parsed.gatherRes || {}), ...(parsed.resources || {}) },
        resQualities: { ...base.resQualities, ...(parsed.resQualities || {}) },
        gems: { ...base.gems, ...(parsed.gems || {}) },
        skillTree: { ...base.skillTree, ...(parsed.skillTree || {}) },
        buildings: { ...base.buildings, ...(parsed.buildings || {}) },
        clan: { ...base.clan, ...(parsed.clan || {}) },
        world: { ...base.world, ...(parsed.world || {}) },
        party: Array.isArray(parsed.party) && parsed.party.length === 4 ? parsed.party : base.party,
        consumables: { ...base.consumables, ...(parsed.consumables || {}) },
        buffs: { ...base.buffs, ...(parsed.buffs || {}) },
        allyBuffCds: { ...base.allyBuffCds, ...(parsed.allyBuffCds || {}) },
        bestiary: { ...base.bestiary, ...(parsed.bestiary || {}) }
      };
    }

    grantOfflineRewards(elapsedSec) {
      const st = this.getStats();
      const stageRef = Math.max(1, this.state.stage);
      const mobHp = 48 * Math.pow(1.18, stageRef - 1);
      const estDps = st.atk * st.aspd * (1 + (st.critRate / 100) * (st.critDmg / 100 - 1));
      const killsPerSec = Math.min(2.2, Math.max(0.15, (estDps / mobHp) * 0.75));
      const totalKills = Math.floor(elapsedSec * killsPerSec);

      const goldGain = Math.round(totalKills * 9 * Math.pow(1.14, stageRef - 1) * st.goldMult);
      const dustGain = Math.round(totalKills * 0.55 * (1 + (this.state.talents.gold || 0) * 0.3));
      const itemRolls = Math.min(20, Math.floor(totalKills * 0.12));

      const activeZone = this.getActiveZone();
      const gatherKey = activeZone && activeZone.resource ? activeZone.resource : 'wood';
      const gatherGain = Math.round(totalKills * 0.85 * this.getGatherYieldMult());
      this.state.gatherRes[gatherKey] = (this.state.gatherRes[gatherKey] || 0) + gatherGain;

      this.state.gold += goldGain;
      this.state.dust += dustGain;
      let keptItems = 0;
      let salvagedItems = 0;
      for (let i = 0; i < itemRolls; i++) {
        const item = this.generateItem(stageRef, 0);
        if (item.rarity >= this.state.autoSalvageBelow && this.state.inventory.length < this.state.invCap) {
          this.state.inventory.push(item);
          keptItems++;
        } else {
          const rar = ns.RARITIES[item.rarity];
          this.state.dust += rar.dust;
          salvagedItems++;
        }
      }

      return { elapsedSec, totalKills, goldGain, dustGain, gatherKey, gatherGain, keptItems, salvagedItems };
    }

    exportSave() {
      this.save();
      return btoa(unescape(encodeURIComponent(JSON.stringify(this.state))));
    }

    importSave(str) {
      const json = decodeURIComponent(escape(atob(str.trim())));
      const parsed = JSON.parse(json);
      this.applyLoadedState(parsed);
      this.heroHp = this.getStats().maxHp;
      this.spawnWave();
      this.save();
    }

    resetSave() {
      localStorage.removeItem(SAVE_KEY);
      this.state = defaultState();
      this.dungeon = null;
      this.drops = [];
      this.seedWorldSpawns();
      this.heroHp = this.getStats().maxHp;
      this.heroMp = this.getStats().maxMp;
      this.spawnWave();
    }
  }

  ns.GameEngine = GameEngine;
})(window.Aetheria);
