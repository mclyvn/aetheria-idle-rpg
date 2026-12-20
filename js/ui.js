window.Aetheria = window.Aetheria || {};

(function (ns) {
  'use strict';

  const MAIN_STAT_LABELS = {
    atk: 'ATK',
    hp: 'HP',
    def: 'Giáp',
    aspd: 'Tốc Đánh %',
    critDmg: 'ST Bạo %',
    goldFind: 'Rớt Vàng %'
  };

  class GameUI {
    constructor(engine) {
      this.eng = engine;
      this.bulkMode = '1';
      this.activeTab = 'hero';
      this.selectedMapNode = { type: 'building', id: 'clanHall' };
      this.dirty = true;

      this.cacheDom();
      this.worldMap = new ns.WorldMapRenderer(this.el.worldMapCanvas, engine);
      this.bindEvents();
      this.eng.onUiDirty = () => {
        this.dirty = true;
      };
      this.eng.onLog = (msg, color) => {
        this.el.miniFeed.innerHTML = `<span style="color:${color}">${msg}</span>`;
      };

      if (this.eng.pendingOffline) {
        this.showOfflineModal(this.eng.pendingOffline);
        this.eng.pendingOffline = null;
      }
      this.refreshAll();
    }

    cacheDom() {
      const $ = (id) => document.getElementById(id);
      this.el = {
        zoneName: $('zone-name'),
        stageLabel: $('stage-label'),
        waveBar: $('wave-progress-bar'),
        bossTimerText: $('boss-timer-text'),
        curGold: $('cur-gold'),
        curDust: $('cur-dust'),
        curCore: $('cur-core'),
        curShards: $('cur-shards'),
        curWood: $('cur-wood'),
        curOre: $('cur-ore'),
        curHerb: $('cur-herb'),
        curCrystal: $('cur-crystal'),
        statDps: $('stat-dps'),
        btnMode: $('btn-mode-toggle'),
        btnCamp: $('btn-camp-toggle'),
        btnRetryBoss: $('btn-retry-boss'),
        btnSpeed: $('btn-speed'),
        btnSound: $('btn-sound'),
        dungeonBanner: $('dungeon-banner'),
        dungeonBannerText: $('dungeon-banner-text'),
        btnExitDungeon: $('btn-exit-dungeon'),
        heroHpFill: $('hero-hp-fill'),
        heroHpText: $('hero-hp-text'),
        heroMpFill: $('hero-mp-fill'),
        heroMpText: $('hero-mp-text'),
        heroShieldWrap: $('hero-shield-wrap'),
        heroShieldFill: $('hero-shield-fill'),
        activeBuffsRow: $('active-buffs-row'),
        skillsBar: $('skills-bar'),
        consumablesBar: $('consumables-bar'),
        miniFeed: $('mini-loot-feed'),
        invBadge: $('inv-badge'),
        spBadge: $('sp-badge'),
        forgePanel: $('forge-panel'),
        forgeSkillBadge: $('forge-skill-badge'),
        gemPanel: $('gem-panel'),
        gemSkillBadge: $('gem-skill-badge'),
        resourcesBag: $('resources-bag'),
        heroLvSummary: $('hero-lv-summary'),
        skillTreePanel: $('skill-tree-panel'),
        partyList: $('party-list'),
        upgradeList: $('upgrade-list'),
        statsGrid: $('hero-stats-grid'),
        potionsShopList: $('potions-shop-list'),
        equippedSlots: $('equipped-slots'),
        autoSalvageSelect: $('auto-salvage-select'),
        invCount: $('inv-count'),
        invCap: $('inv-cap'),
        inventoryGrid: $('inventory-grid'),
        worldMapCanvas: $('world-map-canvas'),
        worldTierBar: $('world-tier-bar'),
        worldNodeDetail: $('world-node-detail'),
        worldBossCard: $('world-boss-card'),
        worldRadarList: $('world-radar-list'),
        craftList: $('craft-list'),
        btnReturnPush: $('btn-return-push'),
        hudClanPill: $('hud-clan-pill'),
        clanOverviewBox: $('clan-overview-box'),
        allyBuffsList: $('ally-buffs-list'),
        clanContributeList: $('clan-contribute-list'),
        clanMembersList: $('clan-members-list'),
        bestiaryModal: $('bestiary-modal'),
        bestiarySummary: $('bestiary-summary'),
        bestiaryGrid: $('bestiary-grid'),
        saveModal: $('save-modal'),
        skillsUpgradeList: $('skills-upgrade-list'),
        petPanel: $('pet-panel'),
        rebirthMaxStage: $('rebirth-max-stage'),
        rebirthGain: $('rebirth-gain'),
        btnRebirth: $('btn-rebirth'),
        talentsList: $('talents-list'),
        itemModal: $('item-modal'),
        modalItemName: $('modal-item-name'),
        modalItemBody: $('modal-item-body'),
        modalItemActions: $('modal-item-actions'),
        offlineModal: $('offline-modal'),
        offlineBody: $('offline-body')
      };
    }

    bindEvents() {
      this.el.hudClanPill.addEventListener('click', () => {
        this.switchTab('clan');
      });
      if (this.el.btnCamp) {
        this.el.btnCamp.addEventListener('click', () => {
          this.eng.toggleCamp();
          this.dirty = true;
        });
      }

      document.getElementById('btn-open-bestiary').addEventListener('click', () => {
        this.openBestiaryModal();
      });
      document.getElementById('bestiary-close').addEventListener('click', () => {
        this.el.bestiaryModal.classList.add('hidden');
      });

      document.getElementById('btn-open-save').addEventListener('click', () => {
        this.el.saveModal.classList.remove('hidden');
      });
      document.getElementById('save-close').addEventListener('click', () => {
        this.el.saveModal.classList.add('hidden');
      });

      // World Map drag-to-pan & click (Mouse + Touch for PC & iOS)
      let dragState = null;
      const startDrag = (cx, cy) => {
        dragState = { startX: cx, startY: cy, lastX: cx, lastY: cy, moved: false };
      };
      const moveDrag = (cx, cy) => {
        if (!dragState) return;
        const rect = this.el.worldMapCanvas.getBoundingClientRect();
        const scaleX = rect.width ? this.el.worldMapCanvas.width / rect.width : 1;
        const scaleY = rect.height ? this.el.worldMapCanvas.height / rect.height : 1;
        const dx = cx - dragState.lastX;
        const dy = cy - dragState.lastY;
        dragState.lastX = cx;
        dragState.lastY = cy;
        if (Math.hypot(cx - dragState.startX, cy - dragState.startY) > 6) {
          dragState.moved = true;
          this.worldMap.panBy(-dx * scaleX, -dy * scaleY);
          this.worldMap.render(this.selectedMapNode);
        }
      };
      const endDrag = (cx, cy, isCanvas) => {
        if (!dragState) return;
        const wasMoved = dragState.moved;
        dragState = null;
        if (!wasMoved && isCanvas) {
          const hit = this.worldMap.hitTest(cx, cy);
          if (hit) {
            if (hit.type === 'ground') {
              this.eng.marchToWorldPos(hit.x, hit.y);
            }
            this.selectedMapNode = hit;
            this.lastMapSig = '';
            this.renderMapsTab();
          }
        }
      };

      this.el.worldMapCanvas.addEventListener('mousedown', (e) => startDrag(e.clientX, e.clientY));
      window.addEventListener('mousemove', (e) => moveDrag(e.clientX, e.clientY));
      window.addEventListener('mouseup', (e) => endDrag(e.clientX, e.clientY, e.target === this.el.worldMapCanvas));

      this.el.worldMapCanvas.addEventListener('touchstart', (e) => {
        if (e.touches.length === 1) {
          const t = e.touches[0];
          startDrag(t.clientX, t.clientY);
        }
      }, { passive: true });
      this.el.worldMapCanvas.addEventListener('touchmove', (e) => {
        if (dragState && e.touches.length === 1) {
          e.preventDefault();
          const t = e.touches[0];
          moveDrag(t.clientX, t.clientY);
        }
      }, { passive: false });
      this.el.worldMapCanvas.addEventListener('touchend', (e) => {
        if (e.changedTouches.length === 1) {
          const t = e.changedTouches[0];
          endDrag(t.clientX, t.clientY, true);
        }
      });

      document.getElementById('btn-wm-home').addEventListener('click', () => {
        this.worldMap.centerOn(ns.BASE_X, ns.BASE_Y);
        this.selectedMapNode = { type: 'building', id: 'clanHall' };
        this.lastMapSig = '';
        this.renderMapsTab();
      });
      document.getElementById('btn-wm-hero').addEventListener('click', () => {
        const ws = this.eng.state.world || { heroX: ns.BASE_X, heroY: ns.BASE_Y };
        this.worldMap.centerOn(ws.heroX, ws.heroY);
        this.worldMap.render(this.selectedMapNode);
      });
      document.getElementById('btn-wm-scout').addEventListener('click', () => {
        this.eng.refreshWorldSpawns();
        this.lastMapSig = '';
        this.renderMapsTab();
      });

      // Tabs
      document.querySelectorAll('.tab-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.switchTab(btn.dataset.tab);
        });
      });

      // Bulk buttons
      document.querySelectorAll('.bulk-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.bulkMode = btn.dataset.bulk;
          document.querySelectorAll('.bulk-btn').forEach((b) => b.classList.remove('active'));
          btn.classList.add('active');
          this.dirty = true;
        });
      });

      this.el.btnMode.addEventListener('click', () => {
        this.eng.toggleMode();
        this.dirty = true;
      });

      this.el.btnRetryBoss.addEventListener('click', () => {
        this.eng.retryBoss();
        this.dirty = true;
      });

      this.el.btnSpeed.addEventListener('click', () => {
        const next = this.eng.speedMult === 1 ? 2 : this.eng.speedMult === 2 ? 3 : 1;
        this.eng.speedMult = next;
        this.el.btnSpeed.textContent = `${next}x`;
      });

      this.el.btnSound.addEventListener('click', () => {
        const m = !ns.Audio.isMuted();
        ns.Audio.setMuted(m);
        this.el.btnSound.textContent = m ? '🔇' : '🔊';
      });

      this.el.btnExitDungeon.addEventListener('click', () => {
        this.eng.exitDungeon(false);
        this.dirty = true;
      });

      document.getElementById('btn-merge-all').addEventListener('click', () => {
        this.eng.mergeAllPossible();
        this.dirty = true;
      });

      this.el.btnReturnPush.addEventListener('click', () => {
        if (!this.eng.state.pushMode) {
          this.eng.toggleMode();
          this.dirty = true;
        }
      });

      document.getElementById('btn-equip-best').addEventListener('click', () => {
        this.eng.equipBestAll();
        this.dirty = true;
      });

      document.getElementById('btn-salvage-all').addEventListener('click', () => {
        this.eng.salvageNonBest();
        this.dirty = true;
      });

      this.el.autoSalvageSelect.addEventListener('change', (e) => {
        this.eng.state.autoSalvageBelow = Number(e.target.value);
        this.eng.save();
      });

      this.el.btnRebirth.addEventListener('click', () => {
        const gain = this.eng.getRebirthGain();
        if (gain <= 0) return;
        if (confirm(`Chuyển sinh ngay để nhận +${gain} Mảnh Tinh Tú 🌟?\n(Ải & Vàng sẽ đặt lại, Trang bị & Kỹ năng được giữ nguyên)`)) {
          this.eng.doRebirth();
          this.dirty = true;
        }
      });

      document.getElementById('btn-export-save').addEventListener('click', () => {
        const code = this.eng.exportSave();
        prompt('Sao chép mã Save của bạn bên dưới:', code);
      });

      document.getElementById('btn-import-save').addEventListener('click', () => {
        const code = prompt('Dán mã Save để khôi phục:');
        if (!code) return;
        try {
          this.eng.importSave(code);
          this.dirty = true;
          this.eng.log('Đã nhập dữ liệu Save thành công!', '#4ade80');
        } catch (err) {
          alert('Mã Save không hợp lệ!');
        }
      });

      document.getElementById('btn-reset-save').addEventListener('click', () => {
        if (confirm('Bạn có chắc muốn XÓA toàn bộ dữ liệu và chơi lại từ đầu?')) {
          this.eng.resetSave();
          this.dirty = true;
        }
      });

      document.getElementById('modal-close').addEventListener('click', () => {
        this.el.itemModal.classList.add('hidden');
      });

      document.getElementById('offline-close').addEventListener('click', () => {
        this.el.offlineModal.classList.add('hidden');
      });
      document.getElementById('offline-claim').addEventListener('click', () => {
        this.el.offlineModal.classList.add('hidden');
      });
    }

    refreshFast() {
      const s = this.eng.state;
      const st = this.eng.getStats();

      // HP, MP & Shield
      const hpPct = Math.max(0, Math.min(100, (this.eng.heroHp / st.maxHp) * 100));
      this.el.heroHpFill.style.width = `${hpPct}%`;
      this.el.heroHpText.textContent = `${ns.formatNum(Math.max(0, Math.ceil(this.eng.heroHp)))} / ${ns.formatNum(st.maxHp)} (+${st.hpRegen.toFixed(1)}/s)`;

      const mpPct = Math.max(0, Math.min(100, (this.eng.heroMp / st.maxMp) * 100));
      this.el.heroMpFill.style.width = `${mpPct}%`;
      this.el.heroMpText.textContent = `${Math.floor(this.eng.heroMp)} / ${st.maxMp} MP (+${st.mpRegen.toFixed(1)}/s)`;

      const b = s.buffs || {};
      const buffPills = [];
      if (b.healBlessing > 0) {
        const hs = this.eng.getAllyBuffSpec('healBlessing');
        buffPills.push(`<span class="buff-pill">💚 +${hs.pct}% HP/s (${Math.ceil(b.healBlessing)}s)</span>`);
      }
      if (b.manaBlessing > 0) {
        const ms = this.eng.getAllyBuffSpec('manaBlessing');
        buffPills.push(`<span class="buff-pill" style="border-color:#38bdf8;color:#bae6fd">💙 +${ms.pct}% MP/s (${Math.ceil(b.manaBlessing)}s)</span>`);
      }
      if (b.guildValor > 0) {
        const vs = this.eng.getAllyBuffSpec('guildValor');
        buffPills.push(`<span class="buff-pill" style="border-color:#fb7185;color:#fecdd3">🔥 +${vs.pct}% ATK (${Math.ceil(b.guildValor)}s)</span>`);
      }
      if (b.regenScroll > 0) buffPills.push(`<span class="buff-pill" style="border-color:#facc15;color:#fef08a">⚡ +200% Hồi (${Math.ceil(b.regenScroll)}s)</span>`);
      this.el.activeBuffsRow.innerHTML = buffPills.join('');

      if (this.eng.heroShield > 0) {
        this.el.heroShieldWrap.classList.remove('hidden');
        this.el.heroShieldFill.style.width = `${Math.min(100, (this.eng.heroShield / st.maxHp) * 100)}%`;
      } else {
        this.el.heroShieldWrap.classList.add('hidden');
      }

      // Boss timer & Dungeon banner
      if (this.eng.bossTimer > 0 && !this.eng.dungeon) {
        this.el.bossTimerText.classList.remove('hidden');
        this.el.bossTimerText.textContent = `BOSS: ${this.eng.bossTimer.toFixed(1)}s`;
      } else {
        this.el.bossTimerText.classList.add('hidden');
      }

      const cl = s.clan || { emblem: '🛡️', level: 1 };
      this.el.hudClanPill.textContent = `${cl.emblem} Lv.${cl.level}`;

      if (this.eng.dungeon) {
        this.el.dungeonBanner.classList.remove('hidden');
        if (this.eng.dungeon.isWorldBoss) {
          this.el.dungeonBannerText.textContent = `🌍 ${this.eng.worldBoss.name} — ${this.eng.dungeon.timeLeft.toFixed(1)}s`;
        } else {
          const cfg = ns.DUNGEONS_DATA.find((d) => d.id === this.eng.dungeon.id);
          this.el.dungeonBannerText.textContent = `${cfg.icon} ${cfg.name} (Lv.${this.eng.dungeon.lv || 1}) — ${this.eng.dungeon.timeLeft.toFixed(1)}s`;
        }
      } else {
        this.el.dungeonBanner.classList.add('hidden');
      }

      // Currencies & DPS
      this.el.curGold.textContent = ns.formatNum(s.gold);
      this.el.curDust.textContent = ns.formatNum(s.dust);
      this.el.curCore.textContent = ns.formatNum(s.cores);
      this.el.curShards.textContent = ns.formatNum(s.shards);
      this.el.curWood.textContent = ns.formatNum((s.gatherRes && s.gatherRes.wood) || 0);
      this.el.curOre.textContent = ns.formatNum((s.gatherRes && s.gatherRes.ore) || 0);
      this.el.curHerb.textContent = ns.formatNum((s.gatherRes && s.gatherRes.herb) || 0);
      this.el.curCrystal.textContent = ns.formatNum((s.gatherRes && s.gatherRes.crystal) || 0);
      this.el.statDps.textContent = ns.formatNum(this.eng.getCurrentDps());

      // Skill bar cooldown overlays
      this.updateSkillBarCooldowns();
      this.renderConsumablesBar();

      if (this.activeTab === 'maps') {
        this.worldMap.render(this.selectedMapNode);
      } else if (this.activeTab === 'clan') {
        this.renderClanTab();
      }

      if (this.dirty) {
        this.dirty = false;
        this.refreshAll();
      }
    }

    refreshAll() {
      const s = this.eng.state;
      const zone = this.eng.getActiveZone();
      const resCfg = zone && zone.resource ? ns.GATHER_RESOURCES[zone.resource] : null;
      const ws = s.world || { mapTier: 1, heroX: 1380, heroY: 1100 };
      const effLv = this.eng.getEffectiveStage();
      this.el.zoneName.textContent = s.restingAtCamp
        ? '⛺ Trại Nghỉ (An Toàn)'
        : `${zone.icon || ''} ${zone.name}${resCfg ? ' (' + resCfg.icon + ')' : ''}`;
      this.el.stageLabel.textContent = s.restingAtCamp
        ? `Đang nghỉ ngơi • Hồi HP & MP x2 (${ns.formatNum(this.eng.getStats().hpRegen)}/s)`
        : !s.pushMode && s.farmMapId
        ? `Thám Hiểm Lv.${effLv} (${Math.round(ws.heroX)}, ${Math.round(ws.heroY)}) • Wave ${s.wave}/9`
        : `Ải ${s.stage} — Wave ${s.wave}/10`;
      this.el.waveBar.style.width = `${(s.wave / 10) * 100}%`;

      if (this.el.btnCamp) {
        this.el.btnCamp.textContent = s.restingAtCamp ? '⚔️ XUẤT TRẬN' : '⛺ TRẠI NGHỈ';
        this.el.btnCamp.className = `pixel-btn ${s.restingAtCamp ? 'btn-push' : 'btn-farm'}`;
      }
      this.el.btnMode.textContent = s.pushMode ? 'VƯỢT ẢI' : 'CÀY ĐỒ';
      this.el.btnMode.className = `pixel-btn ${s.pushMode ? 'btn-push' : 'btn-farm'}`;
      if (s.bossFailed && !s.pushMode) {
        this.el.btnRetryBoss.classList.remove('hidden');
      } else {
        this.el.btnRetryBoss.classList.add('hidden');
      }

      this.el.invBadge.textContent = s.inventory.length;
      const availSp = this.eng.getAvailableSkillPoints();
      if (this.el.spBadge) {
        this.el.spBadge.textContent = availSp;
        this.el.spBadge.classList.toggle('hidden', availSp <= 0);
      }
      this.el.autoSalvageSelect.value = String(s.autoSalvageBelow);

      const skillSig = ns.SKILLS_DATA.map((c) => `${c.id}:${s.skills[c.id].auto}`).join('|');
      if (this.lastSkillSig !== skillSig) {
        this.lastSkillSig = skillSig;
        this.renderSkillBar();
      }
      if (this.activeTab === 'hero') this.renderHeroTab();
      else if (this.activeTab === 'gear') this.renderGearTab();
      else if (this.activeTab === 'maps') this.renderMapsTab();
      else if (this.activeTab === 'clan') this.renderClanTab();
      else if (this.activeTab === 'skills') this.renderSkillsTab();
      else if (this.activeTab === 'rebirth') this.renderRebirthTab();
    }

    switchTab(tabId) {
      this.activeTab = tabId;
      document.querySelectorAll('.tab-btn').forEach((b) => {
        b.classList.toggle('active', b.dataset.tab === tabId);
      });
      document.querySelectorAll('.tab-pane').forEach((p) => {
        p.classList.toggle('active', p.id === `tab-${tabId}`);
      });
      this.dirty = false;
      this.refreshAll();
    }

    renderSkillBar() {
      const s = this.eng.state;
      this.el.skillsBar.innerHTML = ns.SKILLS_DATA.map((cfg) => {
        const sObj = s.skills[cfg.id];
        return `
          <div class="skill-slot ${sObj.cdLeft > 0 ? 'on-cd' : ''}" data-skill="${cfg.id}">
            <div class="skill-cd-overlay" data-cd-id="${cfg.id}" style="height:0%"></div>
            <span class="skill-icon">${cfg.icon}</span>
            <div class="skill-meta">
              <span class="skill-name">${cfg.name}</span>
              <span class="skill-auto-tag ${sObj.auto ? '' : 'off'}" data-auto="${cfg.id}">
                AUTO: ${sObj.auto ? 'BẬT' : 'TẮT'} • ${cfg.mpCost}💧
              </span>
            </div>
          </div>
        `;
      }).join('');

      this.el.skillsBar.querySelectorAll('.skill-slot').forEach((slot) => {
        slot.addEventListener('click', (e) => {
          const autoTarget = e.target.closest('[data-auto]');
          const id = slot.dataset.skill;
          if (autoTarget) {
            this.eng.state.skills[id].auto = !this.eng.state.skills[id].auto;
            this.dirty = true;
          } else {
            this.eng.castSkill(id);
          }
        });
      });
      this.updateSkillBarCooldowns();
    }

    updateSkillBarCooldowns() {
      for (const cfg of ns.SKILLS_DATA) {
        const ov = this.el.skillsBar.querySelector(`[data-cd-id="${cfg.id}"]`);
        if (!ov) continue;
        const left = this.eng.state.skills[cfg.id].cdLeft;
        ov.style.height = left > 0 ? `${Math.min(100, (left / cfg.cd) * 100)}%` : '0%';
      }
    }

    renderConsumablesBar() {
      const s = this.eng.state;
      const cons = s.consumables || {};
      const sig = `${cons.hpPot || 0}:${cons.mpPot || 0}:${cons.regenScroll || 0}:${!!s.autoHpPot}`;
      if (this.lastPotBarSig === sig) return;
      this.lastPotBarSig = sig;

      this.el.consumablesBar.innerHTML =
        ns.CONSUMABLES_DATA.map((c) => {
          const cnt = cons[c.id] || 0;
          return `
            <button class="pixel-btn btn-xs ${cnt > 0 ? 'btn-push' : ''}" data-use-pot="${c.id}" ${cnt > 0 ? '' : 'disabled'} title="${c.desc}">
              ${c.icon} ${c.name} (${cnt})
            </button>
          `;
        }).join('') +
        `<label class="auto-pot-label" title="Tự động uống Bình Máu khi HP dưới 35%">
          <input type="checkbox" id="chk-auto-pot" ${s.autoHpPot ? 'checked' : ''} /> Auto 🧪 &lt;35%
        </label>`;

      this.el.consumablesBar.querySelectorAll('[data-use-pot]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.eng.useConsumable(btn.dataset.usePot);
          this.dirty = true;
        });
      });

      document.getElementById('chk-auto-pot').addEventListener('change', (e) => {
        this.eng.state.autoHpPot = e.target.checked;
        this.eng.save();
      });
    }

    calcBulkInfo(key) {
      let lv = this.eng.state.statLv[key];
      let gold = this.eng.state.gold;
      let count = 0;
      let totalCost = 0;
      const max = this.bulkMode === 'max' ? 500 : Number(this.bulkMode);

      while (count < max) {
        const c = this.eng.getStatUpgradeCost(key, lv);
        if (this.bulkMode === 'max' && gold < c) break;
        if (this.bulkMode !== 'max' && count >= max) break;
        totalCost += c;
        gold -= c;
        lv++;
        count++;
        if (this.bulkMode === 'max' && count >= 500) break;
      }
      if (this.bulkMode === 'max' && count === 0) {
        totalCost = this.eng.getStatUpgradeCost(key, lv);
      }
      return { count: Math.max(1, count), totalCost, affordable: this.eng.state.gold >= totalCost };
    }

    renderHeroTab() {
      const s = this.eng.state;
      const st = this.eng.getStats();
      const rows = [
        { key: 'atk', title: 'Sức Mạnh (ATK)', sub: '+4+ ATK cơ bản / cấp' },
        { key: 'hp', title: 'Sinh Lực (HP)', sub: '+26+ HP cơ bản / cấp' },
        { key: 'mp', title: 'Thể Lực / Mana (MP)', sub: '+15 Max MP & +0.25 MP/s / cấp' },
        { key: 'def', title: 'Giáp (DEF)', sub: '+2 Giáp / cấp' },
        { key: 'crit', title: 'Chính Xác (Crit)', sub: '+0.6% Tỷ lệ Bạo / cấp' },
        { key: 'goldFind', title: 'Tham Lam (Gold)', sub: '+8% Vàng rơi / cấp' }
      ];

      const infos = rows.map((r) => ({ r, info: this.calcBulkInfo(r.key) }));
      const gRes = s.gatherRes || {};
      const cons = s.consumables || {};
      const potAffSig = ns.CONSUMABLES_DATA.map(
        (c) =>
          `${cons[c.id] || 0}:${s.gold >= c.goldCost}:${Object.entries(c.craftCosts).every(([k, a]) => (gRes[k] || 0) >= a)}`
      ).join(',');
      const party = s.party || [];
      const partySig = party
        .map((m, idx) => `${m.unlocked}:${m.classId}:${s.gold >= (ns.PARTY_SLOT_COSTS[idx] || 0)}`)
        .join(',');
      const sig =
        this.bulkMode +
        '|' +
        partySig +
        '|' +
        infos.map((x) => `${s.statLv[x.r.key]}:${x.info.count}:${x.info.affordable}`).join(',') +
        `|${st.atk}:${st.maxHp}:${st.maxMp}:${st.def}:${st.hpRegen.toFixed(1)}:${st.mpRegen.toFixed(1)}:${s.rebirthCount}|${potAffSig}`;
      if (this.lastHeroSig === sig) return;
      this.lastHeroSig = sig;

      this.el.partyList.innerHTML = party
        .map((mem, idx) => {
          const cls = ns.CLASSES_DATA[mem.classId] || ns.CLASSES_DATA.warrior;
          if (!mem.unlocked) {
            const cost = ns.PARTY_SLOT_COSTS[idx] || 500;
            const can = s.gold >= cost;
            return `
              <div class="upgrade-row">
                <div class="upg-info">
                  <span class="upg-title">🔒 Đồng Đội Ô ${idx + 1}/4</span>
                  <span class="upg-sub">Mở khóa để lập Team 4 người đi Map & Phó bản</span>
                </div>
                <button class="pixel-btn btn-xs ${can ? 'btn-push' : ''}" data-unlock-party="${idx}" ${can ? '' : 'disabled'}>
                  Chiêu mộ (${ns.formatNum(cost)} 🪙)
                </button>
              </div>
            `;
          }
          const opts = ns.CLASS_ORDER.map((cid) => {
            const c = ns.CLASSES_DATA[cid];
            return `<option value="${cid}" ${cid === mem.classId ? 'selected' : ''}>${c.icon} ${c.name}</option>`;
          }).join('');
          return `
            <div class="upgrade-row">
              <div class="upg-info">
                <span class="upg-title">${cls.icon} ${idx === 0 ? 'Đội Trưởng' : `Thành Viên ${idx + 1}`} — ${cls.name}</span>
                <span class="upg-sub">${cls.desc}</span>
              </div>
              <select class="pixel-select" data-party-cls="${idx}">${opts}</select>
            </div>
          `;
        })
        .join('');

      this.el.partyList.querySelectorAll('[data-unlock-party]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.eng.unlockPartySlot(Number(btn.dataset.unlockParty));
          this.dirty = true;
        });
      });
      this.el.partyList.querySelectorAll('[data-party-cls]').forEach((sel) => {
        sel.addEventListener('change', (e) => {
          this.eng.setPartyClass(Number(sel.dataset.partyCls), e.target.value);
          this.dirty = true;
        });
      });

      this.el.upgradeList.innerHTML = infos
        .map(({ r, info }) => {
          return `
            <div class="upgrade-row">
              <div class="upg-info">
                <span class="upg-title">${r.title} <small>(Lv.${s.statLv[r.key]})</small></span>
                <span class="upg-sub">${r.sub}</span>
              </div>
              <button class="pixel-btn btn-xs ${info.affordable ? 'btn-push' : ''}" data-upg="${r.key}" ${info.affordable ? '' : 'disabled'}>
                +${info.count} (${ns.formatNum(info.totalCost)} 🪙)
              </button>
            </div>
          `;
        })
        .join('');

      this.el.upgradeList.querySelectorAll('[data-upg]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.eng.buyStatUpgrade(btn.dataset.upg, this.bulkMode);
          this.dirty = true;
        });
      });

      const statsView = [
        ['ATK', ns.formatNum(st.atk)],
        ['HP Tối đa', ns.formatNum(st.maxHp)],
        ['MP Tối đa', ns.formatNum(st.maxMp)],
        ['Giáp (DEF)', ns.formatNum(st.def)],
        ['Hồi HP/s', `+${st.hpRegen.toFixed(1)}/s (~${Math.round(st.fullHpSeconds)}s đầy)`],
        ['Hồi MP/s', `+${st.mpRegen.toFixed(1)}/s`],
        ['Tốc Đánh', `${st.aspd.toFixed(2)} /s`],
        ['Tỷ lệ Bạo', `${st.critRate.toFixed(1)}%`],
        ['ST Bạo', `${Math.round(st.critDmg)}%`],
        ['Hút Máu', `${st.lifesteal.toFixed(1)}%`],
        ['Rớt Vàng', `+${Math.round(st.goldFind)}%`],
        ['May Mắn Đồ', `+${Math.round(st.lootLuck)}%`]
      ];
      this.el.statsGrid.innerHTML = statsView
        .map(([k, v]) => `<div class="stat-row"><span>${k}</span><strong>${v}</strong></div>`)
        .join('');

      this.el.potionsShopList.innerHTML = ns.CONSUMABLES_DATA.map((c) => {
        const cnt = cons[c.id] || 0;
        const canBuy = s.gold >= c.goldCost;
        const canCraft = Object.entries(c.craftCosts).every(([k, a]) => (gRes[k] || 0) >= a);
        const craftTxt = Object.entries(c.craftCosts)
          .map(([k, a]) => `${a}${ns.GATHER_RESOURCES[k].icon}`)
          .join(' ');
        return `
          <div class="upgrade-row">
            <div class="upg-info">
              <span class="upg-title">${c.icon} ${c.name} <small>(Đang có: ${cnt})</small></span>
              <span class="upg-sub">${c.desc}</span>
            </div>
            <div class="gear-actions">
              <button class="pixel-btn btn-xs ${canBuy ? 'btn-push' : ''}" data-buy-pot="${c.id}" ${canBuy ? '' : 'disabled'}>
                Mua (${c.goldCost}🪙)
              </button>
              <button class="pixel-btn btn-xs ${canCraft ? 'btn-shard' : ''}" data-craft-pot="${c.id}" ${canCraft ? '' : 'disabled'}>
                Chế (${craftTxt})
              </button>
            </div>
          </div>
        `;
      }).join('');

      this.el.potionsShopList.querySelectorAll('[data-buy-pot]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.eng.buyConsumable(btn.dataset.buyPot);
          this.dirty = true;
        });
      });
      this.el.potionsShopList.querySelectorAll('[data-craft-pot]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.eng.craftConsumable(btn.dataset.craftPot);
          this.dirty = true;
        });
      });
    }

    renderGearTab() {
      const s = this.eng.state;
      if (!this.forgeSlot) this.forgeSlot = 'weapon';
      if (this.forgeTier === undefined) this.forgeTier = 0;
      if (this.forgeQuality === undefined) this.forgeQuality = 0;

      const resSig = ns.RESOURCE_ORDER.map((k) => `${this.eng.getResourceCount(k)}:${this.eng.getResourceQualityCount(k, 1)}:${this.eng.getResourceQualityCount(k, 2)}`).join(',');
      const gemSig = Object.keys(s.gems || {}).map((k) => `${k}:${s.gems[k]}`).join(',');
      const skSig = `${s.heroLv}|${this.eng.getSkillNodeRank('smith_craft')}|${this.eng.getSkillNodeRank('smith_upgrade')}|${this.eng.getSkillNodeRank('gem_unlock')}|${this.eng.getSkillNodeRank('gem_socket')}`;
      const gearSig =
        (s.talents.slotPower || 0) +
        '|' +
        s.gold + '|' + s.dust + '|' +
        this.forgeSlot + ':' + this.forgeTier + ':' + this.forgeQuality + '|' +
        resSig + '|' + gemSig + '|' + skSig + '|' +
        ns.SLOT_ORDER.map((id) => `${s.slotEnhance[id]}:${s.equipped[id] ? s.equipped[id].uid + ':' + (s.equipped[id].upgradeLv || 0) + ':' + JSON.stringify(s.equipped[id].sockets || []) : ''}`).join(',') +
        '|' +
        s.inventory.map((i) => `${i.uid}:${i.upgradeLv || 0}:${JSON.stringify(i.sockets || [])}`).join(',');
      if (this.lastGearSig === gearSig) return;
      this.lastGearSig = gearSig;

      this.el.equippedSlots.innerHTML = ns.SLOT_ORDER.map((slotId) => {
        const cfg = ns.SLOTS[slotId];
        const item = s.equipped[slotId];
        const slotLv = s.slotEnhance[slotId] || 0;
        const cost = this.eng.getSlotEnhanceCost(slotId);
        const canAfford = s.dust >= cost;
        const rarCls = item ? `rarity-${item.rarity}` : '';
        const upgTag = item && (item.upgradeLv || 0) > 0 ? ` <span style="color:#facc15">+${item.upgradeLv}</span>` : '';
        const gemIcons = item && Array.isArray(item.sockets)
          ? item.sockets.map((sk) => {
              if (!sk) return '◇';
              const g = ns.GEMS_DATA.find((x) => x.id === sk.gemId);
              return g ? g.icon : '💎';
            }).join('')
          : '';

        return `
          <div class="equip-slot-card">
            <div class="equip-slot-top">
              <div class="equip-slot-main" data-inspect-slot="${slotId}">
                <div class="item-icon-box ${rarCls}">${cfg.icon}</div>
                <div>
                  <div class="${rarCls}" style="font-size:16px">${item ? `${item.name}${upgTag}` : `[Trống] ${cfg.label}`}</div>
                  <div class="hint-text">Ô +${slotLv}${gemIcons ? ` • Ngọc: ${gemIcons}` : ''}</div>
                </div>
              </div>
              <button class="pixel-btn btn-xs ${canAfford ? 'btn-push' : ''}" data-enhance="${slotId}" ${canAfford ? '' : 'disabled'}>
                Ô (${ns.formatNum(cost)}✨)
              </button>
            </div>
          </div>
        `;
      }).join('');

      this.el.equippedSlots.querySelectorAll('[data-enhance]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.eng.enhanceSlot(btn.dataset.enhance);
          this.dirty = true;
        });
      });

      this.el.equippedSlots.querySelectorAll('[data-inspect-slot]').forEach((el) => {
        el.addEventListener('click', () => {
          const item = this.eng.state.equipped[el.dataset.inspectSlot];
          if (item) this.openItemModal(item, true);
        });
      });

      this.renderForgePanel();
      this.renderGemPanel();
      this.renderResourcesBag();

      this.el.invCount.textContent = s.inventory.length;
      this.el.invCap.textContent = s.invCap;

      this.el.inventoryGrid.innerHTML = s.inventory
        .map((item) => {
          const cfg = ns.SLOTS[item.slotId];
          const pow = this.eng.getItemPower(item);
          const upg = item.upgradeLv || 0;
          const sockCount = Array.isArray(item.sockets) ? item.sockets.filter(Boolean).length : 0;
          const maxSock = item.maxSockets || (Array.isArray(item.sockets) ? item.sockets.length : 0);
          return `
            <div class="inv-item rarity-${item.rarity}" data-uid="${item.uid}" title="${item.name}">
              <span class="inv-item-lv">Lv.${item.stage}${upg > 0 ? ` +${upg}` : ''}</span>
              ${maxSock > 0 ? `<span class="inv-item-stars">💎${sockCount}/${maxSock}</span>` : ''}
              <span style="font-size:22px">${cfg.icon}</span>
              <span class="inv-item-power">${ns.formatNum(pow)}</span>
              ${item.source === 'forged' ? `<span class="merge-badge" title="Đồ Rèn">⚒️</span>` : ''}
            </div>
          `;
        })
        .join('');

      this.el.inventoryGrid.querySelectorAll('[data-uid]').forEach((card) => {
        card.addEventListener('click', () => {
          const item = this.eng.state.inventory.find((i) => i.uid === card.dataset.uid);
          if (item) this.openItemModal(item, false);
        });
      });
    }

    renderForgePanel() {
      const s = this.eng.state;
      const smithLv = this.eng.getSkillNodeRank('smith_craft');
      const effPct = Math.round(this.eng.getForgeEfficiency() * 100);
      const maxRarName = ns.RARITIES[this.eng.getForgeUnlockRarity()].name;
      if (this.el.forgeSkillBadge) {
        this.el.forgeSkillBadge.textContent = smithLv > 0
          ? `Nghề Rèn Lv.${smithLv} • Hiệu suất ${effPct}% • Mở khóa: ${maxRarName}`
          : `Chưa nâng Nghề Rèn (Hiệu suất ${effPct}%, tối đa ${maxRarName})`;
      }

      const slotOpts = ns.SLOT_ORDER.map((id) => `<option value="${id}" ${this.forgeSlot === id ? 'selected' : ''}>${ns.SLOTS[id].icon} ${ns.SLOTS[id].label}</option>`).join('');
      const tierOpts = ns.FORGE_TIERS.map((t) => `<option value="${t.tier}" ${this.forgeTier === t.tier ? 'selected' : ''}>Bậc ${t.tier + 1}: ${t.name} (Lv.${t.reqHeroLv}+)</option>`).join('');
      const qualOpts = ns.RESOURCE_QUALITIES.map((q) => `<option value="${q.id}" ${this.forgeQuality === q.id ? 'selected' : ''}>NL: ${q.name}${q.bonusAffix > 0 ? ` (+${Math.round((q.mult - 1) * 100)}%, +${q.bonusAffix} dòng)` : ''}</option>`).join('');

      const { gold, resCosts, tCfg } = this.eng.getForgeCost(this.forgeSlot, this.forgeTier);
      const lvOk = (s.heroLv || 1) >= tCfg.reqHeroLv;
      const goldOk = s.gold >= gold;
      const resOk = this.eng.canAffordResources(resCosts, this.forgeQuality);
      const canForge = lvOk && goldOk && resOk && s.inventory.length < s.invCap;

      const costHtml = Object.keys(resCosts).map((k) => {
        const r = ns.RESOURCES[k] || { icon: '📦', name: k };
        const have = this.eng.getResourceQualityCount(k, this.forgeQuality);
        const need = resCosts[k];
        return `<span style="color:${have >= need ? '#4ade80' : '#f87171'}">${r.icon} ${have}/${need}</span>`;
      }).join(' ');

      this.el.forgePanel.innerHTML = `
        <div class="forge-controls">
          <select id="forge-slot-sel" class="pixel-select">${slotOpts}</select>
          <select id="forge-tier-sel" class="pixel-select">${tierOpts}</select>
          <select id="forge-qual-sel" class="pixel-select">${qualOpts}</select>
        </div>
        <div class="forge-cost-row">
          <div>
            <span style="color:${goldOk ? '#ffd447' : '#f87171'}">🪙 ${ns.formatNum(gold)}</span> • ${costHtml}
            ${!lvOk ? `<div class="hint-text" style="color:#f87171">Yêu cầu Hero Lv.${tCfg.reqHeroLv}</div>` : `<div class="hint-text">Chỉ số cố định Lv.${tCfg.stageEquiv} + 2~4 dòng ngẫu nhiên • ${tCfg.sockets[0]}–${tCfg.sockets[1]} lỗ ngọc</div>`}
          </div>
          <button id="btn-forge-now" class="pixel-btn btn-xs ${canForge ? 'btn-push' : ''}" ${canForge ? '' : 'disabled'}>⚒️ Rèn Ngay</button>
        </div>
      `;

      document.getElementById('forge-slot-sel').addEventListener('change', (e) => {
        this.forgeSlot = e.target.value;
        this.dirty = true;
      });
      document.getElementById('forge-tier-sel').addEventListener('change', (e) => {
        this.forgeTier = parseInt(e.target.value, 10) || 0;
        this.dirty = true;
      });
      document.getElementById('forge-qual-sel').addEventListener('change', (e) => {
        this.forgeQuality = parseInt(e.target.value, 10) || 0;
        this.dirty = true;
      });
      document.getElementById('btn-forge-now').addEventListener('click', () => {
        this.eng.forgeItem(this.forgeSlot, this.forgeTier, this.forgeQuality);
        this.dirty = true;
      });
    }

    renderGemPanel() {
      const gemLv = this.eng.getSkillNodeRank('gem_unlock');
      const sockRate = this.eng.getGemSocketSuccessRate();
      const gemEff = Math.round(this.eng.getGemEfficiency() * 100);
      if (this.el.gemSkillBadge) {
        this.el.gemSkillBadge.textContent = gemLv > 0
          ? `Nghề Ngọc Lv.${gemLv} • Hiệu suất ${gemEff}% • Khảm ${sockRate}%`
          : `Chưa nâng Nghề Ngọc (Hiệu suất ${gemEff}%, Khảm ${sockRate}%)`;
      }

      const maxCraftTier = this.eng.getGemCraftMaxTier();
      this.el.gemPanel.innerHTML = ns.GEMS_DATA.map((g) => {
        const counts = [1, 2, 3, 4, 5].map((t) => {
          const c = this.eng.getGemCount(g.id, t);
          return c > 0 ? `<span style="color:${g.color}">C${t}:${c}</span>` : '';
        }).filter(Boolean).join(' ');

        const resCfg = ns.RESOURCES[g.craftRes] || { icon: '📦', name: g.craftRes };
        const canT1 = this.eng.state.gold >= 60 && this.eng.canAffordResources({ crystal: g.craftCrystal, [g.craftRes]: 3 });
        // Check if any higher tier upgrade (T1->T2..T5) is possible
        let upgBtn = '';
        for (let t = 2; t <= maxCraftTier; t++) {
          if (this.eng.getGemCount(g.id, t - 1) >= 3) {
            const cNeed = t * 2;
            const canUp = this.eng.getResourceCount('crystal') >= cNeed;
            upgBtn = `<button class="pixel-btn btn-xs ${canUp ? 'btn-shard' : ''}" data-gem-up="${g.id}:${t}" ${canUp ? '' : 'disabled'}>Ghép C${t} (3 C${t - 1}+${cNeed}💎)</button>`;
            break;
          }
        }

        return `
          <div class="gem-row">
            <div style="min-width:0;flex:1">
              <div>${g.icon} <strong style="color:${g.color}">${g.name}</strong> <small class="hint-text">(+${g.baseVal}${g.unit} ${g.statLabel})</small></div>
              <div class="hint-text">${counts || 'Chưa có viên nào'} • Chế C1: 60🪙 ${g.craftCrystal}💎 3${resCfg.icon}</div>
            </div>
            <div style="display:flex;gap:4px;flex-wrap:wrap;justify-content:flex-end">
              ${upgBtn}
              <button class="pixel-btn btn-xs ${canT1 ? 'btn-push' : ''}" data-gem-craft="${g.id}" ${canT1 ? '' : 'disabled'}>Chế C1</button>
            </div>
          </div>
        `;
      }).join('');

      this.el.gemPanel.querySelectorAll('[data-gem-craft]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.eng.craftGem(btn.dataset.gemCraft, 1);
          this.dirty = true;
        });
      });
      this.el.gemPanel.querySelectorAll('[data-gem-up]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const [gid, t] = btn.dataset.gemUp.split(':');
          this.eng.craftGem(gid, parseInt(t, 10));
          this.dirty = true;
        });
      });
    }

    renderResourcesBag() {
      this.el.resourcesBag.innerHTML = ns.RESOURCE_ORDER.map((k) => {
        const r = ns.RESOURCES[k];
        const amt = this.eng.getResourceCount(k);
        const pure = this.eng.getResourceQualityCount(k, 1) - this.eng.getResourceQualityCount(k, 2);
        const perf = this.eng.getResourceQualityCount(k, 2);
        const qBadge = (pure > 0 || perf > 0)
          ? `<small style="font-size:12px">${pure > 0 ? `<span style="color:#4ade80">TK:${pure}</span>` : ''}${perf > 0 ? ` <span style="color:#38bdf8">HM:${perf}</span>` : ''}</small>`
          : '';
        return `
          <div class="res-chip" title="${r.name}: ${r.desc}">
            <span>${r.icon} ${r.name} ${qBadge}</span>
            <strong style="color:${r.color}">${ns.formatNum(amt)}</strong>
          </div>
        `;
      }).join('');
    }

    openItemModal(item, isEquipped) {
      const rar = ns.RARITIES[item.rarity];
      const cfg = ns.SLOTS[item.slotId];
      const curEquipped = this.eng.state.equipped[item.slotId];
      const pow = this.eng.getItemPower(item);
      const curPow = this.eng.getItemPower(curEquipped);
      const diff = pow - curPow;
      const upgLv = item.upgradeLv || 0;
      const upgMult = 1 + upgLv * 0.12;
      const effectiveMain = Math.round(item.mainVal * upgMult);

      this.el.modalItemName.textContent = `${cfg.icon} ${item.name}${upgLv > 0 ? ` +${upgLv}` : ''}`;
      this.el.modalItemName.style.color = rar.color;

      let diffHtml = '';
      if (!isEquipped) {
        const cls = diff >= 0 ? 'compare-up' : 'compare-down';
        diffHtml = `<div class="${cls}">So với đang mặc: ${diff >= 0 ? '+' : ''}${ns.formatNum(diff)} Lực chiến</div>`;
      }

      const affHtml = item.affixes.length
        ? item.affixes.map((a) => `<div>• +${a.val}${a.unit} ${a.label}</div>`).join('')
        : '<div class="hint-text">Không có dòng ngẫu nhiên</div>';

      const specHtml = item.special
        ? `<div style="color:#fb923c;margin-top:4px">★ [${item.special.name}]: ${item.special.desc}</div>`
        : '';

      // Upgrade section
      const upgCost = this.eng.getItemUpgradeCost(item);
      const upgRate = this.eng.getUpgradeSuccessRate(item);
      const smithUpgLv = this.eng.getSkillNodeRank('smith_upgrade');
      const canUpg =
        upgLv < 15 &&
        this.eng.state.gold >= upgCost.gold &&
        this.eng.state.dust >= upgCost.dust &&
        this.eng.getResourceCount('ore') >= upgCost.ore &&
        (upgCost.shadowDust === 0 || this.eng.getResourceCount('shadowDust') >= upgCost.shadowDust);

      const upgHtml =
        upgLv >= 15
          ? `<div style="color:#4ade80;margin-top:4px">🔨 Đã đạt cấp cường hóa tối đa (+15)!</div>`
          : `<div style="border-top:1px solid #353e59;padding-top:6px;margin-top:4px">
               <div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
                 <span>🔨 Nâng cấp +${upgLv} → +${upgLv + 1} <strong style="color:${upgRate >= 70 ? '#4ade80' : '#fb923c'}">(${upgRate}%)</strong></span>
                 <button class="pixel-btn btn-xs ${canUpg ? 'btn-push' : ''}" id="m-upg-item" ${canUpg ? '' : 'disabled'}>Nâng Cấp</button>
               </div>
               <div class="hint-text">Phí: ${ns.formatNum(upgCost.gold)}🪙 ${upgCost.dust}✨ ${upgCost.ore}🪨${upgCost.shadowDust > 0 ? ` ${upgCost.shadowDust}🌑` : ''}${smithUpgLv === 0 ? ' • (Chưa nâng Nghề Rèn: phí cao & tỉ lệ thấp)' : ''}</div>
             </div>`;

      // Gem Sockets section
      if (!Array.isArray(item.sockets)) {
        item.sockets = new Array(item.maxSockets || (item.rarity >= 1 ? 1 : 0)).fill(null);
      }
      const sockRate = this.eng.getGemSocketSuccessRate();
      const gemEff = Math.round(this.eng.getGemEfficiency() * 100);
      const ownedGems = [];
      for (const g of ns.GEMS_DATA) {
        for (let t = 1; t <= 5; t++) {
          const cnt = this.eng.getGemCount(g.id, t);
          if (cnt > 0) ownedGems.push({ gem: g, tier: t, count: cnt });
        }
      }

      const socketsHtml =
        item.sockets.length === 0
          ? `<div class="hint-text" style="margin-top:4px">💎 Trang bị cơ bản không có lỗ khảm ngọc.</div>`
          : `<div style="border-top:1px solid #353e59;padding-top:6px;margin-top:4px">
               <div>💎 Lỗ Khảm Ngọc (${item.sockets.filter(Boolean).length}/${item.sockets.length}) • Tỉ lệ: <strong>${sockRate}%</strong> • Hiệu suất: <strong>${gemEff}%</strong></div>
               <div class="socket-row">
                 ${item.sockets
                   .map((sk, idx) => {
                     if (sk) {
                       const g = ns.GEMS_DATA.find((x) => x.id === sk.gemId);
                       const val = Math.round(g.baseVal * (ns.GEM_TIER_MULT[sk.tier - 1] || 1) * this.eng.getGemEfficiency());
                       return `<span class="socket-pill filled">${g.icon} ${g.name} C${sk.tier} (+${val}${g.unit} ${g.statLabel}) <button class="pixel-btn btn-xs btn-neutral" data-unsocket="${idx}">Tháo</button></span>`;
                     }
                     if (ownedGems.length === 0) {
                       return `<span class="socket-pill">◇ Trống (Chưa có ngọc)</span>`;
                     }
                     const opts = ownedGems
                       .map((og) => `<option value="${og.gem.id}:${og.tier}">${og.gem.icon} ${og.gem.name} C${og.tier} (x${og.count})</option>`)
                       .join('');
                     return `<span class="socket-pill"><select class="pixel-select" data-sock-sel="${idx}">${opts}</select><button class="pixel-btn btn-xs btn-push" data-socket="${idx}">Khảm</button></span>`;
                   })
                   .join('')}
               </div>
             </div>`;

      const sourceLabel = item.source === 'forged' ? '⚒️ Đồ Rèn' : '👹 Rớt từ Quái (Cơ bản)';
      this.el.modalItemBody.innerHTML = `
        <div style="color:${rar.color}">${rar.name} • ${sourceLabel} • Lực chiến: ${ns.formatNum(pow)}</div>
        ${diffHtml}
        <div style="border-top:1px solid #353e59;padding-top:4px">
          <strong>Chỉ số cố định: +${ns.formatNum(effectiveMain)} ${MAIN_STAT_LABELS[item.mainStat]}</strong>
          ${upgLv > 0 ? `<small class="hint-text"> (Gốc ${ns.formatNum(item.mainVal)} +${upgLv * 12}%)</small>` : ''}
        </div>
        <div>${affHtml}</div>
        ${specHtml}
        ${upgHtml}
        ${socketsHtml}
      `;

      const upgBtn = document.getElementById('m-upg-item');
      if (upgBtn) {
        upgBtn.addEventListener('click', () => {
          this.eng.upgradeItem(item.uid, isEquipped);
          this.dirty = true;
          this.openItemModal(item, isEquipped);
        });
      }

      this.el.modalItemBody.querySelectorAll('[data-socket]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const idx = parseInt(btn.dataset.socket, 10);
          const sel = this.el.modalItemBody.querySelector(`[data-sock-sel="${idx}"]`);
          if (!sel) return;
          const [gid, t] = sel.value.split(':');
          this.eng.socketGem(item.uid, isEquipped, idx, gid, parseInt(t, 10));
          this.dirty = true;
          this.openItemModal(item, isEquipped);
        });
      });

      this.el.modalItemBody.querySelectorAll('[data-unsocket]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const idx = parseInt(btn.dataset.unsocket, 10);
          this.eng.unsocketGem(item.uid, isEquipped, idx);
          this.dirty = true;
          this.openItemModal(item, isEquipped);
        });
      });

      if (isEquipped) {
        this.el.modalItemActions.innerHTML = `<button class="pixel-btn btn-neutral" id="m-ok">Đóng</button>`;
        document.getElementById('m-ok').addEventListener('click', () => this.el.itemModal.classList.add('hidden'));
      } else {
        const salvMult = 1 + this.eng.getSkillNodeRank('smith_salvage') * 0.2;
        const dustGain = Math.round(rar.dust * (1 + (this.eng.state.talents.gold || 0) * 0.3) * salvMult);
        const oreGain = Math.max(1, Math.round((1 + item.rarity) * salvMult));
        this.el.modalItemActions.innerHTML = `
          <button class="pixel-btn btn-danger" id="m-salvage">Rã (+${dustGain}✨ +${oreGain}🪨)</button>
          <button class="pixel-btn btn-push" id="m-equip">Trang Bị</button>
        `;
        document.getElementById('m-salvage').addEventListener('click', () => {
          this.eng.salvageItem(item.uid);
          this.el.itemModal.classList.add('hidden');
          this.dirty = true;
        });
        document.getElementById('m-equip').addEventListener('click', () => {
          this.eng.equipItem(item.uid);
          this.el.itemModal.classList.add('hidden');
          this.dirty = true;
        });
      }

      this.el.itemModal.classList.remove('hidden');
    }

    renderMapsTab() {
      const s = this.eng.state;
      const bld = s.buildings || {};
      const gRes = s.gatherRes || {};
      const cl = s.clan || { level: 1 };

      this.worldMap.render(this.selectedMapNode);
      this.el.btnReturnPush.classList.toggle('hidden', s.pushMode);

      const sel = this.selectedMapNode;
      const selKey = `${sel.type}:${sel.id || ''}:${sel.x || ''}:${sel.y || ''}`;
      const spawnSig = this.eng.worldSpawns.map((sp) => `${sp.uid}:${Math.floor(sp.ttl / 10)}`).join(',');
      const curTier = (s.world && s.world.mapTier) || 1;
      const wb = this.eng.worldBoss;
      const wbSig = `${wb.id}:${Math.floor(wb.hp / 250)}:${Math.ceil(wb.respawnTimer)}:${wb.yourDmg}`;
      const mapSig =
        `${curTier}|${selKey}|${spawnSig}|${wbSig}|${this.eng.worldScoutCd > 0}|` +
        `${s.pushMode}:${s.farmMapId}:${s.maxStage}:${cl.level}:${!!this.eng.dungeon}|` +
        Object.values(bld).join(',') +
        '|' +
        ns.BUILDINGS_DATA.map((b) => this.eng.canUpgradeBuilding(b.id)).join(',') +
        '|' +
        ns.CRAFT_RECIPES.map((r) => Object.entries(r.costs).every(([k, a]) => (gRes[k] || 0) >= a)).join(',');
      if (this.lastMapSig === mapSig) return;
      this.lastMapSig = mapSig;

      this.el.worldTierBar.innerHTML = ns.WORLD_MAPS.map((w) => {
        const unlocked = s.maxStage >= w.unlockStage;
        const active = curTier === w.tier;
        return `
          <button class="pixel-btn btn-xs ${active ? 'btn-shard' : unlocked ? 'btn-farm' : ''}" data-world-tier="${w.tier}" ${!unlocked ? 'disabled' : ''} title="${w.desc}">
            ${w.icon} TG ${w.tier} (Lv.${w.minLv}-${w.maxLv})${unlocked ? '' : ` 🔒Ải ${w.unlockStage}`}
          </button>
        `;
      }).join('');

      this.el.worldTierBar.querySelectorAll('[data-world-tier]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.eng.selectWorldTier(Number(btn.dataset.worldTier));
          this.worldMap.centerOn(ns.BASE_X, ns.BASE_Y);
          this.lastMapSig = '';
          this.dirty = true;
        });
      });

      const scoutBtn = document.getElementById('btn-wm-scout');
      if (scoutBtn) {
        scoutBtn.disabled = this.eng.worldScoutCd > 0;
        scoutBtn.textContent = this.eng.worldScoutCd > 0 ? `🔍 ${Math.ceil(this.eng.worldScoutCd)}s` : '🔍 Quét';
      }

      this.renderWorldNodeDetail();
      this.renderWorldBossCard();
      this.renderWorldRadarList();

      this.el.craftList.innerHTML = ns.CRAFT_RECIPES.map((r) => {
        const can = Object.entries(r.costs).every(([k, a]) => (gRes[k] || 0) >= a);
        const costTxt = Object.entries(r.costs)
          .map(([k, a]) => `${a}${ns.GATHER_RESOURCES[k].icon}`)
          .join(' ');
        return `
          <div class="upgrade-row">
            <div class="upg-info">
              <span class="upg-title">${r.icon} ${r.name}</span>
              <span class="upg-sub">${r.desc}</span>
            </div>
            <button class="pixel-btn btn-xs ${can ? 'btn-shard' : ''}" data-craft="${r.id}" ${can ? '' : 'disabled'}>
              Đúc (${costTxt})
            </button>
          </div>
        `;
      }).join('');

      this.el.craftList.querySelectorAll('[data-craft]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.eng.craftRecipe(btn.dataset.craft);
          this.dirty = true;
        });
      });
    }

    renderWorldBossCard() {
      const wb = this.eng.worldBoss;
      const pct = Math.max(0, Math.min(100, (wb.hp / wb.maxHp) * 100));
      const allRaiders = [...wb.raiders, { name: 'Bạn (Hero)', dmg: wb.yourDmg }]
        .sort((a, b) => b.dmg - a.dmg)
        .slice(0, 4);
      const rankTxt = allRaiders.map((r, i) => `#${i + 1} ${r.name}: ${ns.formatNum(r.dmg)}`).join(' • ');
      const can = wb.respawnTimer <= 0 && !this.eng.dungeon;

      this.el.worldBossCard.innerHTML = `
        <div class="node-detail-head">
          <div>
            <strong style="color:#fb7185">🐉 ${wb.name}</strong>
            <div class="hint-text">Sát thương của bạn: <strong style="color:#ffd447">${ns.formatNum(wb.yourDmg)}</strong></div>
          </div>
          <button class="pixel-btn btn-xs ${can ? 'btn-boss' : ''}" id="btn-enter-wb" ${can ? '' : 'disabled'}>
            ${wb.respawnTimer > 0 ? `Hồi sinh ${Math.ceil(wb.respawnTimer)}s` : '⚔️ Đánh (30s)'}
          </button>
        </div>
        <div class="wb-hp-bar">
          <div class="wb-hp-fill" style="width:${pct}%"></div>
          <span class="hp-bar-text">${ns.formatNum(wb.hp)} / ${ns.formatNum(wb.maxHp)} HP</span>
        </div>
        <div class="hint-text">BXH Server: ${rankTxt}</div>
      `;

      const btn = document.getElementById('btn-enter-wb');
      if (btn) {
        btn.addEventListener('click', () => {
          this.eng.enterWorldBoss();
          this.lastMapSig = '';
          this.dirty = true;
        });
      }
    }

    renderWorldRadarList() {
      const spawns = this.eng.worldSpawns;
      if (!spawns.length) {
        this.el.worldRadarList.innerHTML = `<div class="hint-text">Chưa có phó bản hay rương nào. Bấm "🔍 Quét" để tìm!</div>`;
        return;
      }
      this.el.worldRadarList.innerHTML = spawns
        .map((sp) => {
          const mins = Math.floor(sp.ttl / 60);
          const secs = Math.floor(sp.ttl % 60).toString().padStart(2, '0');
          let lvTag = 'Miễn phí';
          if (sp.kind === 'ally') lvTag = 'Buff HP/MP';
          else if (sp.kind === 'dungeon') {
            lvTag = `Lv.${sp.lv} • Tự do`;
          }
          return `
            <div class="upgrade-row">
              <div class="upg-info">
                <span class="upg-title">${sp.icon} ${sp.name} <small>(${lvTag})</small></span>
                <span class="upg-sub">Tọa độ (${sp.x}, ${sp.y}) • Còn ${mins}:${secs}</span>
              </div>
              <button class="pixel-btn btn-xs btn-farm" data-radar="${sp.uid}">Tới Xem</button>
            </div>
          `;
        })
        .join('');

      this.el.worldRadarList.querySelectorAll('[data-radar]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const sp = this.eng.worldSpawns.find((x) => x.uid === btn.dataset.radar);
          if (!sp) return;
          this.worldMap.centerOn(sp.x, sp.y);
          this.selectedMapNode = { type: 'spawn', id: sp.uid, x: sp.x, y: sp.y };
          this.lastMapSig = '';
          this.renderMapsTab();
        });
      });
    }

    renderWorldNodeDetail() {
      const s = this.eng.state;
      const sel = this.selectedMapNode;
      const maxLv = this.eng.getMaxBuildingLv();
      const cl = s.clan || { name: 'Hội Aetheria', emblem: '🛡️', level: 1 };

      if (sel.type === 'building') {
        const b = ns.BUILDINGS_DATA.find((x) => x.id === sel.id) || ns.BUILDINGS_DATA[0];
        const lv = (s.buildings && s.buildings[b.id]) || 0;
        const capped = lv >= maxLv;
        const costs = this.eng.getBuildingCosts(b.id);
        const costTxt = Object.entries(costs)
          .map(([k, amt]) => `${ns.formatNum(amt)} ${ns.GATHER_RESOURCES[k].icon}`)
          .join(' + ');
        const can = this.eng.canUpgradeBuilding(b.id);

        this.el.worldNodeDetail.innerHTML = `
          <div class="node-detail-head">
            <div>
              <strong style="color:#ffd447">${b.icon} ${b.name} (Lv.${lv}/${maxLv})</strong>
              <div class="hint-text">Quản lý bởi ${cl.emblem} ${cl.name} (Clan Lv.${cl.level})</div>
            </div>
            <button class="pixel-btn btn-xs ${can ? 'btn-push' : ''}" id="wn-bld-upg" ${can ? '' : 'disabled'}>
              ${capped ? 'Đạt giới hạn Clan' : lv === 0 ? `Xây (${costTxt})` : `Nâng (${costTxt})`}
            </button>
          </div>
          <div class="upg-sub">${b.desc}</div>
          ${capped ? `<div style="color:#fb923c;font-size:15px">Hãy cống hiến ở tab 🏴 Clan để mở khóa cấp công trình cao hơn!</div>` : ''}
        `;

        const btn = document.getElementById('wn-bld-upg');
        if (btn) {
          btn.addEventListener('click', () => {
            this.eng.upgradeBuilding(b.id);
            this.lastMapSig = '';
            this.dirty = true;
          });
        }
      } else if (sel.type === 'spawn') {
        const sp = this.eng.worldSpawns.find((x) => x.uid === sel.id);
        if (!sp) {
          this.el.worldNodeDetail.innerHTML = `<div class="hint-text">Điểm này đã biến mất hoặc được chinh phục. Hãy chọn điểm khác trên bản đồ!</div>`;
          return;
        }
        if (sp.kind === 'treasure') {
          this.el.worldNodeDetail.innerHTML = `
            <div class="node-detail-head">
              <div>
                <strong style="color:#ffd447">${sp.icon} ${sp.name} (${sp.x}, ${sp.y})</strong>
                <div class="hint-text">Rương kho báu ngẫu nhiên! Hành quân tới đây để tự động mở nhận Vàng, Gỗ, Đá & Đồ Hiếm+.</div>
              </div>
              <button class="pixel-btn btn-xs btn-push" id="wn-march-sp">🧭 Hành Quân Tới</button>
            </div>
          `;
          document.getElementById('wn-march-sp').addEventListener('click', () => {
            this.eng.marchToWorldPos(sp.x, sp.y);
            this.lastMapSig = '';
            this.dirty = true;
          });
        } else if (sp.kind === 'ally') {
          this.el.worldNodeDetail.innerHTML = `
            <div class="node-detail-head">
              <div>
                <strong style="color:#4ade80">${sp.icon} ${sp.name} (${sp.x}, ${sp.y})</strong>
                <div class="hint-text">Đội quân đồng minh trên bản đồ! Hành quân tới đây để nhận Buff +150% Hồi HP & MP trong 90s!</div>
              </div>
              <button class="pixel-btn btn-xs btn-push" id="wn-march-ally">🧭 Tới Nhận Buff</button>
            </div>
          `;
          document.getElementById('wn-march-ally').addEventListener('click', () => {
            this.eng.marchToWorldPos(sp.x, sp.y);
            this.lastMapSig = '';
            this.dirty = true;
          });
        } else {
          const d = ns.DUNGEONS_DATA.find((x) => x.id === sp.dungeonId) || ns.DUNGEONS_DATA[0];
          const lvCfg = ns.DUNGEON_LEVELS.find((l) => l.lv === sp.lv) || ns.DUNGEON_LEVELS[0];
          const unlocked = s.maxStage >= lvCfg.unlockStage;
          const can = unlocked && !this.eng.dungeon;

          this.el.worldNodeDetail.innerHTML = `
            <div class="node-detail-head">
              <div>
                <strong style="color:#fb7185">${d.icon} ${d.name} — ${lvCfg.name} (${lvCfg.rewardMult}x)</strong>
                <div class="hint-text">Tọa độ (${sp.x}, ${sp.y}) • Không giới hạn lượt • Không tốn MP ${unlocked ? '' : `• Cần Ải ${lvCfg.unlockStage}`}</div>
              </div>
              <button class="pixel-btn btn-xs ${can ? 'btn-boss' : ''}" id="wn-enter-sp" ${can ? '' : 'disabled'}>
                ${unlocked ? `⚔️ Vào (${d.duration}s)` : `Khóa (Ải ${lvCfg.unlockStage})`}
              </button>
            </div>
          `;

          document.getElementById('wn-enter-sp').addEventListener('click', () => {
            this.eng.enterWorldDungeon(sp.uid);
            this.lastMapSig = '';
            this.dirty = true;
          });
        }
      } else if (sel.type === 'ground') {
        const tier = (s.world && s.world.mapTier) || 1;
        const biomeId = sel.biome || ns.getWorldBiome(sel.x, sel.y, tier);
        const localLv = ns.getWorldLevelAt(sel.x, sel.y, tier);
        const zCfg = ns.MAP_TYPES.find((m) => m.id === biomeId) || ns.MAP_TYPES[0];
        const resCfg = ns.GATHER_RESOURCES[zCfg.resource];

        this.el.worldNodeDetail.innerHTML = `
          <div class="node-detail-head">
            <div>
              <strong style="color:${resCfg.color}">${zCfg.icon} Vùng ${zCfg.name} — Quái Lv.${localLv} (${sel.x}, ${sel.y})</strong>
              <div class="hint-text">Hero đang hành quân/treo máy tự do tại vùng này để khai thác ${resCfg.name} ${resCfg.icon}.</div>
            </div>
            <button class="pixel-btn btn-xs btn-farm" id="wn-march-xy">🧭 Hành Quân Lại</button>
          </div>
        `;
        document.getElementById('wn-march-xy').addEventListener('click', () => {
          this.eng.marchToWorldPos(sel.x, sel.y);
          this.lastMapSig = '';
          this.dirty = true;
        });
      }
    }

    renderClanTab() {
      const s = this.eng.state;
      const cl = s.clan || { name: 'Hội Aetheria', emblem: '🛡️', level: 1, exp: 0 };
      const expNext = this.eng.getClanExpNext();
      const hallLv = (s.buildings && s.buildings.clanHall) || 0;
      const unlockedMembers = this.eng.getClanUnlockedMembers();
      const maxBldLv = this.eng.getMaxBuildingLv();
      const rate = this.eng.getClanProductionRate();

      const canGold = s.gold >= 50 * cl.level;
      const canWood = (s.gatherRes.wood || 0) >= 10 * cl.level;
      const canOre = (s.gatherRes.ore || 0) >= 10 * cl.level;
      const allyCds = s.allyBuffCds || {};
      const buffs = s.buffs || {};
      const allySig = ns.ALLY_BUFFS_DATA.map((a) => `${Math.ceil(allyCds[a.id] || 0)}:${Math.ceil(buffs[a.id] || 0)}`).join(',');

      const clanSig = `${cl.name}|${cl.emblem}|${cl.level}|${cl.exp}|${Object.values(s.buildings || {}).join(',')}|${canGold}:${canWood}:${canOre}|${allySig}`;
      if (this.lastClanSig === clanSig) return;
      this.lastClanSig = clanSig;

      const expPct = Math.min(100, (cl.exp / expNext) * 100);
      const emblemBtns = ns.CLAN_EMBLEMS.map(
        (em) => `<button class="pixel-btn btn-xs ${cl.emblem === em ? 'btn-shard' : ''}" data-emblem="${em}">${em}</button>`
      ).join('');

      const rateParts = [
        rate.gold > 0 ? `+${(rate.gold * 60).toFixed(0)} 🪙/phút` : '',
        rate.wood > 0 ? `+${(rate.wood * 60).toFixed(0)} 🪵/phút` : '',
        rate.ore > 0 ? `+${(rate.ore * 60).toFixed(0)} 🪨/phút` : '',
        rate.herb > 0 ? `+${(rate.herb * 60).toFixed(0)} 🌿/phút` : '',
        rate.crystal > 0 ? `+${(rate.crystal * 60).toFixed(0)} 💎/phút` : ''
      ]
        .filter(Boolean)
        .join(' • ');

      this.el.clanOverviewBox.innerHTML = `
        <div class="clan-header-row">
          <span style="font-size:22px;color:#ffd447">${cl.emblem} ${cl.name} <small>(Cấp ${cl.level})</small></span>
          <span class="hint-text">Giới hạn Công trình: Lv.${maxBldLv}</span>
        </div>
        <div class="clan-exp-bar">
          <div class="clan-exp-fill" style="width:${expPct}%"></div>
          <span class="clan-exp-text">EXP Clan: ${cl.exp} / ${expNext}</span>
        </div>
        <div class="upg-sub">Buff Clan: <strong>+${(cl.level - 1) * 10 + hallLv * 8}% ATK & HP</strong> • Thành viên: <strong>${unlockedMembers}/${ns.CLAN_MEMBERS_DATA.length}</strong></div>
        <div class="upg-sub" style="color:#66e3ff">Sản lượng thụ động: ${rateParts || '0'}</div>
        <div class="clan-header-row">
          <input id="clan-name-input" class="pixel-input" maxlength="24" value="${cl.name}" placeholder="Tên Clan..." />
          <button id="btn-save-clan" class="pixel-btn btn-xs btn-push">Đổi Tên</button>
        </div>
        <div class="clan-emblems">${emblemBtns}</div>
      `;

      document.getElementById('btn-save-clan').addEventListener('click', () => {
        const val = document.getElementById('clan-name-input').value;
        this.eng.setClanIdentity(val, cl.emblem);
        this.dirty = true;
      });
      this.el.clanOverviewBox.querySelectorAll('[data-emblem]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const val = document.getElementById('clan-name-input').value;
          this.eng.setClanIdentity(val, btn.dataset.emblem);
          this.dirty = true;
        });
      });

      const contribs = [
        { kind: 'gold', title: 'Cống Hiến Vàng', sub: '+18 EXP Clan', cost: `${ns.formatNum(50 * cl.level)} 🪙`, can: canGold },
        { kind: 'wood', title: 'Cống Hiến Gỗ', sub: '+24 EXP Clan', cost: `${10 * cl.level} 🪵`, can: canWood },
        { kind: 'ore', title: 'Cống Hiến Khoáng Sản', sub: '+24 EXP Clan', cost: `${10 * cl.level} 🪨`, can: canOre }
      ];

      this.el.allyBuffsList.innerHTML = ns.ALLY_BUFFS_DATA.map((ab) => {
        const spec = this.eng.getAllyBuffSpec(ab.id);
        const cdLeft = Math.ceil(allyCds[ab.id] || 0);
        const activeLeft = Math.ceil(buffs[ab.id] || 0);
        const ready = cdLeft <= 0;
        const effectTxt = ab.id === 'guildValor'
          ? `+${spec.pct}% ATK & +60% Hồi phục (${spec.duration}s)`
          : `+${spec.pct}% tốc độ hồi (${spec.duration}s)`;
        return `
          <div class="upgrade-row">
            <div class="upg-info">
              <span class="upg-title">${spec.icon} ${spec.name} <small>(${spec.bldIcon} ${spec.bldName} Lv.${spec.bldLv})</small></span>
              <span class="upg-sub">${activeLeft > 0 ? `Đang hiệu lực: ${activeLeft}s • ` : ''}${effectTxt}</span>
            </div>
            <button class="pixel-btn btn-xs ${ready ? 'btn-push' : ''}" data-ally-buff="${ab.id}" ${ready ? '' : 'disabled'}>
              ${ready ? `Xin Buff (${spec.cd}s CD)` : `Chờ ${cdLeft}s`}
            </button>
          </div>
        `;
      }).join('');

      this.el.allyBuffsList.querySelectorAll('[data-ally-buff]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.eng.requestAllyBuff(btn.dataset.allyBuff);
          this.dirty = true;
        });
      });

      this.el.clanContributeList.innerHTML = contribs
        .map(
          (c) => `
          <div class="upgrade-row">
            <div class="upg-info">
              <span class="upg-title">${c.title}</span>
              <span class="upg-sub">${c.sub}</span>
            </div>
            <button class="pixel-btn btn-xs ${c.can ? 'btn-push' : ''}" data-contrib="${c.kind}" ${c.can ? '' : 'disabled'}>
              Góp (${c.cost})
            </button>
          </div>
        `
        )
        .join('');

      this.el.clanContributeList.querySelectorAll('[data-contrib]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.eng.contributeClan(btn.dataset.contrib);
          this.dirty = true;
        });
      });

      this.el.clanMembersList.innerHTML = ns.CLAN_MEMBERS_DATA.map((m, idx) => {
        const active = idx < unlockedMembers;
        return `
          <div class="upgrade-row" style="opacity:${active ? 1 : 0.45}">
            <div class="upg-info">
              <span class="upg-title">${m.icon} ${m.name} <small>(${m.role})</small></span>
              <span class="upg-sub">${active ? m.bonus : `Mở khóa khi Đại Sảnh Clan đạt Lv.${idx}`}</span>
            </div>
            <span class="hint-text">${active ? '✅ Đang làm việc' : '🔒 Khóa'}</span>
          </div>
        `;
      }).join('');
    }

    renderSkillTreePanel() {
      const s = this.eng.state;
      const lv = s.heroLv || 1;
      const exp = s.heroExp || 0;
      const need = this.eng.getHeroExpNeeded(lv);
      const avail = this.eng.getAvailableSkillPoints();
      const spent = this.eng.getSpentSkillPoints();
      const maxSp = this.eng.getMaxSkillPoints();
      const unlearnCost = this.eng.getUnlearnCost();
      const resetCost = this.eng.getResetSkillTreeCost();
      const canUnlearnPay = s.gold >= unlearnCost.gold && s.cores >= unlearnCost.cores && this.eng.getResourceCount('crystal') >= unlearnCost.crystal;
      const canResetPay = spent > 0 && s.gold >= resetCost.gold && s.cores >= resetCost.cores && this.eng.getResourceCount('crystal') >= resetCost.crystal;

      if (this.el.heroLvSummary) {
        this.el.heroLvSummary.textContent = `Hero Lv.${lv} (${ns.formatNum(exp)}/${ns.formatNum(need)} EXP)`;
      }

      const skSig = `${lv}|${Math.floor(exp / 10)}|${avail}|${spent}|${s.unlearnCount || 0}|${canUnlearnPay}|${canResetPay}|` +
        ns.SKILL_NODES.map((n) => this.eng.getSkillNodeRank(n.id)).join(',');
      if (this.lastSkillTreeSig === skSig) return;
      this.lastSkillTreeSig = skSig;

      const branchesHtml = ns.SKILL_BRANCHES.map((br) => {
        const nodes = ns.SKILL_NODES.filter((n) => n.branch === br.id);
        const brSpent = nodes.reduce((sum, n) => sum + this.eng.getSkillNodeRank(n.id), 0);
        const brMax = nodes.reduce((sum, n) => sum + n.maxRank, 0);
        const nodesHtml = nodes.map((n) => {
          const rank = this.eng.getSkillNodeRank(n.id);
          const maxed = rank >= n.maxRank;
          const upChk = this.eng.canUpgradeSkillNode(n.id);
          const unChk = this.eng.canUnlearnSkillNode(n.id);
          const lockNote = !maxed && !upChk.ok && upChk.reason !== 'Thiếu SP'
            ? `<span style="color:#fb923c">🔒 ${upChk.reason}</span>`
            : '';
          const unBtn = rank > 0
            ? `<button class="pixel-btn btn-xs btn-danger" data-sk-unlearn="${n.id}" ${unChk.ok && canUnlearnPay ? '' : 'disabled'} title="${unChk.ok ? `Quên 1 cấp (${ns.formatNum(unlearnCost.gold)}🪙 ${unlearnCost.cores}🔮 ${unlearnCost.crystal}💎)` : unChk.reason}">-1</button>`
            : '';
          return `
            <div class="skill-node-row">
              <div class="upg-info">
                <span class="upg-title">${n.icon} ${n.name} <small>(${rank}/${n.maxRank})</small></span>
                <span class="upg-sub">${n.desc} ${lockNote}</span>
              </div>
              <div style="display:flex;gap:4px;align-items:center">
                ${unBtn}
                <button class="pixel-btn btn-xs ${upChk.ok ? 'btn-push' : ''}" data-sk-node="${n.id}" ${upChk.ok ? '' : 'disabled'}>
                  ${maxed ? 'MAX' : '+1 SP'}
                </button>
              </div>
            </div>
          `;
        }).join('');

        return `
          <div class="skill-branch-card">
            <div class="skill-branch-title" style="color:${br.color}">
              <span>${br.icon} ${br.name} (${brSpent}/${brMax} SP)</span>
              <small class="hint-text">${br.desc}</small>
            </div>
            ${nodesHtml}
          </div>
        `;
      }).join('');

      this.el.skillTreePanel.innerHTML = `
        <div class="skill-sp-header">
          <div>
            <strong>Điểm Kỹ Năng (SP): <span style="color:#facc15">${avail}</span></strong>
            <span class="hint-text"> (Đã dùng ${spent}/${maxSp} • Tối đa ${ns.MAX_SKILL_POINTS} SP)</span>
            <div class="hint-text">Phí Quên -1 SP: ${ns.formatNum(unlearnCost.gold)}🪙 ${unlearnCost.cores}🔮 ${unlearnCost.crystal}💎 (Tăng dần nếu đổi nghề nhiều lần!)</div>
          </div>
          <button class="pixel-btn btn-xs btn-danger" id="btn-reset-sp" ${canResetPay ? '' : 'disabled'}>
            🔄 Tẩy Toàn Bộ (${ns.formatNum(resetCost.gold)}🪙 ${resetCost.cores}🔮 ${resetCost.crystal}💎)
          </button>
        </div>
        ${branchesHtml}
      `;

      this.el.skillTreePanel.querySelectorAll('[data-sk-node]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.eng.upgradeSkillNode(btn.dataset.skNode);
          this.dirty = true;
        });
      });

      this.el.skillTreePanel.querySelectorAll('[data-sk-unlearn]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.eng.unlearnSkillNode(btn.dataset.skUnlearn);
          this.dirty = true;
        });
      });

      const resetBtn = document.getElementById('btn-reset-sp');
      if (resetBtn) {
        resetBtn.addEventListener('click', () => {
          this.eng.resetSkillTree();
          this.dirty = true;
        });
      }
    }

    renderSkillsTab() {
      const s = this.eng.state;
      this.renderSkillTreePanel();
      this.el.skillsUpgradeList.innerHTML = ns.SKILLS_DATA.map((cfg) => {
        const sObj = s.skills[cfg.id];
        const cost = this.eng.getSkillUpgradeCost(cfg.id);
        const can = s.cores >= cost;
        return `
          <div class="upgrade-row">
            <div class="upg-info">
              <span class="upg-title">${cfg.icon} ${cfg.name} <small>(Lv.${sObj.lv})</small></span>
              <span class="upg-sub">${cfg.desc} (CD: ${cfg.cd}s)</span>
            </div>
            <button class="pixel-btn btn-xs ${can ? 'btn-push' : ''}" data-sk-upg="${cfg.id}" ${can ? '' : 'disabled'}>
              Nâng (${ns.formatNum(cost)} 🔮)
            </button>
          </div>
        `;
      }).join('');

      this.el.skillsUpgradeList.querySelectorAll('[data-sk-upg]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.eng.upgradeSkill(btn.dataset.skUpg);
          this.dirty = true;
        });
      });

      const p = s.pet;
      if (!p.unlocked) {
        const can = s.gold >= 200;
        this.el.petPanel.innerHTML = `
          <div>
            <div class="upg-title">🧚 Tinh Linh Đồng Hành</div>
            <div class="upg-sub">Tự động hút đồ siêu tốc, bắn phụ trợ +10% ATK & +15% Vàng.</div>
          </div>
          <button class="pixel-btn btn-xs ${can ? 'btn-push' : ''}" id="btn-pet-act" ${can ? '' : 'disabled'}>
            Mở Khóa (200 🪙)
          </button>
        `;
      } else {
        const cost = Math.floor(2 * Math.pow(1.4, p.lv - 1));
        const can = s.cores >= cost;
        this.el.petPanel.innerHTML = `
          <div>
            <div class="upg-title">🧚 Tinh Linh Đồng Hành <small>(Lv.${p.lv})</small></div>
            <div class="upg-sub">Đang tăng +${10 + (p.lv - 1) * 5}% ATK & +${Math.round((10 + (p.lv - 1) * 5) * 1.5)}% Vàng.</div>
          </div>
          <button class="pixel-btn btn-xs ${can ? 'btn-push' : ''}" id="btn-pet-act" ${can ? '' : 'disabled'}>
            Nâng (${ns.formatNum(cost)} 🔮)
          </button>
        `;
      }
      document.getElementById('btn-pet-act').addEventListener('click', () => {
        this.eng.unlockOrUpgradePet();
        this.dirty = true;
      });
    }

    renderRebirthTab() {
      const s = this.eng.state;
      const gain = this.eng.getRebirthGain();
      this.el.rebirthMaxStage.textContent = s.maxStageRun;
      this.el.rebirthGain.textContent = `+${ns.formatNum(gain)} 🌟`;
      this.el.btnRebirth.disabled = gain <= 0;

      this.el.talentsList.innerHTML = ns.TALENTS_DATA.map((t) => {
        const lv = s.talents[t.id] || 0;
        const maxed = t.maxLv && lv >= t.maxLv;
        const cost = this.eng.getTalentCost(t.id);
        const can = !maxed && s.shards >= cost;
        return `
          <div class="upgrade-row">
            <div class="upg-info">
              <span class="upg-title">🌟 ${t.name} <small>(Lv.${lv}${t.maxLv ? '/' + t.maxLv : ''})</small></span>
              <span class="upg-sub">${t.desc}</span>
            </div>
            <button class="pixel-btn btn-xs ${can ? 'btn-shard' : ''}" data-tal="${t.id}" ${can ? '' : 'disabled'}>
              ${maxed ? 'TỐI ĐA' : `Nâng (${cost} 🌟)`}
            </button>
          </div>
        `;
      }).join('');

      this.el.talentsList.querySelectorAll('[data-tal]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.eng.buyTalent(btn.dataset.tal);
          this.dirty = true;
        });
      });
    }

    openBestiaryModal() {
      const b = this.eng.state.bestiary || {};
      const entries = Object.values(ns.ENEMIES).filter((e) => !e.isMimic);
      const unlockedCount = entries.filter((e) => (b[e.id] || 0) > 0).length;
      const masteryCount = this.eng.getBestiaryMasteryCount();

      this.el.bestiarySummary.textContent = `Đã mở khóa: ${unlockedCount}/${entries.length} loài • Tinh thông (200+ con): ${masteryCount} loài (+${masteryCount}% ATK & HP toàn Team)`;

      this.el.bestiaryGrid.innerHTML = entries
        .map((e) => {
          const kills = b[e.id] || 0;
          const imgUrl = ns.getSpriteDataUrl(e.id);
          const fam = e.family === 'forest' ? '🌲 Rừng' : e.family === 'stone' ? '🪨 Đá' : '✨ Ma thuật';
          const bonusTxt = kills >= 200 ? '★ Tinh thông (+1% Team)' : kills >= 50 ? '+5% ST & Đồ' : kills >= 10 ? '+2% ST' : 'Chưa đạt mốc (10)';
          return `
            <div class="bestiary-card" style="opacity:${kills > 0 ? 1 : 0.48}">
              <img class="bestiary-sprite" src="${imgUrl}" alt="${e.name}" style="${kills > 0 ? '' : 'filter:brightness(0)'}" />
              <div style="min-width:0">
                <div style="font-size:17px;color:${e.isBoss ? '#fb923c' : '#eef2ff'}">${kills > 0 ? e.name : '???'}</div>
                <div class="hint-text">${e.role} • ${fam}</div>
                <div style="font-size:14px;color:#4ade80">Diệt: ${kills} • ${bonusTxt}</div>
              </div>
            </div>
          `;
        })
        .join('');

      this.el.bestiaryModal.classList.remove('hidden');
    }

    showOfflineModal(data) {
      const mins = Math.floor(data.elapsedSec / 60);
      const hrs = Math.floor(mins / 60);
      const timeStr = hrs > 0 ? `${hrs} giờ ${mins % 60} phút` : `${mins} phút`;
      const resCfg = data.gatherKey ? ns.GATHER_RESOURCES[data.gatherKey] : null;
      this.el.offlineBody.innerHTML = `
        <p>Trong lúc bạn vắng mặt <strong>${timeStr}</strong>, Hero đã miệt mài chiến đấu!</p>
        <div>• Quái tiêu diệt: <strong>${ns.formatNum(data.totalKills)}</strong></div>
        <div style="color:#ffd447">• Vàng nhặt được: <strong>+${ns.formatNum(data.goldGain)} 🪙</strong></div>
        <div style="color:#66e3ff">• Bụi Rèn tích lũy: <strong>+${ns.formatNum(data.dustGain)} ✨</strong></div>
        ${resCfg && data.gatherGain > 0 ? `<div style="color:${resCfg.color}">• Tài nguyên khai thác: <strong>+${ns.formatNum(data.gatherGain)} ${resCfg.icon} ${resCfg.name}</strong></div>` : ''}
        <div>• Trang bị giữ lại: <strong>${data.keptItems} món</strong> (Đã tự rã ${data.salvagedItems} đồ)</div>
      `;
      this.el.offlineModal.classList.remove('hidden');
    }
  }

  ns.GameUI = GameUI;
})(window.Aetheria);
