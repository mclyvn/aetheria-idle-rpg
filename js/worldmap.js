window.Aetheria = window.Aetheria || {};

(function (ns) {
  'use strict';

  const BIOME_PALETTE = {
    forest: { fill: '#1a3a2a', accent: '#25593d', prop: '🌲' },
    mine: { fill: '#272338', accent: '#3c3654', prop: '⛰️' },
    volcano: { fill: '#3b1817', accent: '#5c2420', prop: '🌋' },
    swamp: { fill: '#1a3b36', accent: '#27594e', prop: '🌿' },
    crystal: { fill: '#281842', accent: '#3f2569', prop: '💠' },
    glacier: { fill: '#1b3552', accent: '#2d547d', prop: '❄️' }
  };

  class WorldMapRenderer {
    constructor(canvas, engine) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.eng = engine;
      this.camX = ns.BASE_X - canvas.width / 2;
      this.camY = ns.BASE_Y - canvas.height / 2;
    }

    clampCam() {
      const maxX = Math.max(0, ns.WORLD_WIDTH - this.canvas.width);
      const maxY = Math.max(0, ns.WORLD_HEIGHT - this.canvas.height);
      this.camX = Math.max(0, Math.min(maxX, this.camX));
      this.camY = Math.max(0, Math.min(maxY, this.camY));
    }

    panBy(dx, dy) {
      this.camX += dx;
      this.camY += dy;
      this.clampCam();
    }

    centerOn(wx, wy) {
      this.camX = wx - this.canvas.width / 2;
      this.camY = wy - this.canvas.height / 2;
      this.clampCam();
    }

    screenToWorld(clientX, clientY) {
      const rect = this.canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return { x: ns.BASE_X, y: ns.BASE_Y };
      const sx = (clientX - rect.left) * (this.canvas.width / rect.width);
      const sy = (clientY - rect.top) * (this.canvas.height / rect.height);
      return {
        x: Math.round(sx + this.camX),
        y: Math.round(sy + this.camY)
      };
    }

    hitTest(clientX, clientY) {
      const pt = this.screenToWorld(clientX, clientY);
      let best = null;
      let bestDist = 28;

      for (const b of ns.BUILDINGS_DATA) {
        const d = Math.hypot(pt.x - b.mapX, pt.y - b.mapY);
        if (d < bestDist) {
          bestDist = d;
          best = { type: 'building', id: b.id, x: b.mapX, y: b.mapY };
        }
      }

      for (const sp of this.eng.worldSpawns) {
        const d = Math.hypot(pt.x - sp.x, pt.y - sp.y);
        if (d < bestDist) {
          bestDist = d;
          best = { type: 'spawn', id: sp.uid, x: sp.x, y: sp.y };
        }
      }

      if (best) return best;
      const tier = (this.eng.state.world && this.eng.state.world.mapTier) || 1;
      return {
        type: 'ground',
        x: Math.max(40, Math.min(ns.WORLD_WIDTH - 40, pt.x)),
        y: Math.max(40, Math.min(ns.WORLD_HEIGHT - 40, pt.y)),
        biome: ns.getWorldBiome(pt.x, pt.y, tier)
      };
    }

    render(selectedNode) {
      const ctx = this.ctx;
      const w = this.canvas.width;
      const h = this.canvas.height;
      const s = this.eng.state;
      const ws = s.world || { mapTier: 1, heroX: 1380, heroY: 1100, targetX: 1380, targetY: 1100 };
      const mapTier = ws.mapTier || 1;
      const worldCfg = ns.WORLD_MAPS.find((x) => x.tier === mapTier) || ns.WORLD_MAPS[0];

      this.clampCam();
      ctx.imageSmoothingEnabled = false;

      // Render visible 40x40 terrain tiles
      const tile = 40;
      const startCol = Math.floor(this.camX / tile);
      const endCol = Math.ceil((this.camX + w) / tile);
      const startRow = Math.floor(this.camY / tile);
      const endRow = Math.ceil((this.camY + h) / tile);

      for (let r = startRow; r <= endRow; r++) {
        for (let c = startCol; c <= endCol; c++) {
          const wx = c * tile + 20;
          const wy = r * tile + 20;
          const biome = ns.getWorldBiome(wx, wy, mapTier);
          const pal = BIOME_PALETTE[biome];
          const sx = c * tile - this.camX;
          const sy = r * tile - this.camY;

          ctx.fillStyle = pal.fill;
          ctx.fillRect(sx, sy, tile + 1, tile + 1);

          // Deterministic decorative patch or prop
          const hash = Math.abs((c * 73856093) ^ (r * 19349663)) % 19;
          if (hash < 3) {
            ctx.fillStyle = pal.accent;
            ctx.fillRect(sx + 6, sy + 6, 26, 26);
          } else if (hash === 7 && Math.hypot(wx - ns.BASE_X, wy - ns.BASE_Y) > 190) {
            ctx.font = '16px sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.globalAlpha = 0.55;
            ctx.fillText(pal.prop, sx + 20, sy + 20);
            ctx.globalAlpha = 1;
          }

          ctx.strokeStyle = 'rgba(255,255,255,0.035)';
          ctx.lineWidth = 1;
          ctx.strokeRect(sx, sy, tile, tile);
        }
      }

      // Clan Territory Perimeter around (800, 600)
      const bx = ns.BASE_X - this.camX;
      const by = ns.BASE_Y - this.camY;
      ctx.fillStyle = 'rgba(51, 59, 82, 0.55)';
      ctx.fillRect(bx - 150, by - 115, 300, 230);
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.strokeRect(bx - 150, by - 115, 300, 230);
      ctx.setLineDash([]);

      // Territory Title
      ctx.font = '15px "VT323", monospace';
      ctx.fillStyle = '#fde68a';
      ctx.textAlign = 'center';
      ctx.fillText(`🏴 Lãnh Địa ${s.clan ? s.clan.name : 'Clan'}`, bx, by - 122);

      // Draw Clan Buildings
      for (const b of ns.BUILDINGS_DATA) {
        const sx = b.mapX - this.camX;
        const sy = b.mapY - this.camY;
        if (sx < -40 || sx > w + 40 || sy < -40 || sy > h + 40) continue;
        const lv = (s.buildings && s.buildings[b.id]) || 0;
        const can = this.eng.canUpgradeBuilding(b.id);
        const isSel = selectedNode && selectedNode.type === 'building' && selectedNode.id === b.id;
        this.drawMarker(ctx, sx, sy, b.icon, b.name, `Lv.${lv}`, can ? '#4ade80' : '#facc15', b.id === 'clanHall' ? '#2e1d4f' : '#1b2438', isSel);
      }

      // Draw Random Spawns (Dungeons, Treasures & Ally Camps)
      for (const sp of this.eng.worldSpawns) {
        const sx = sp.x - this.camX;
        const sy = sp.y - this.camY;
        if (sx < -40 || sx > w + 40 || sy < -40 || sy > h + 40) continue;
        const isSel = selectedNode && selectedNode.type === 'spawn' && selectedNode.id === sp.uid;
        const badge = sp.kind === 'treasure' ? 'MIỄN PHÍ' : sp.kind === 'ally' ? 'BUFF' : `Lv.${sp.lv}`;
        const border = sp.kind === 'treasure' ? '#ffd447' : sp.kind === 'ally' ? '#4ade80' : '#fb7185';
        const bg = sp.kind === 'treasure' ? '#382a14' : sp.kind === 'ally' ? '#133322' : '#301322';
        this.drawMarker(ctx, sx, sy, sp.icon, sp.name, badge, border, bg, isSel);
      }

      // Draw Marching Line & Target Flag
      const hx = ws.heroX - this.camX;
      const hy = ws.heroY - this.camY;
      const tx = ws.targetX - this.camX;
      const ty = ws.targetY - this.camY;

      if (Math.hypot(ws.targetX - ws.heroX, ws.targetY - ws.heroY) > 4) {
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.moveTo(hx, hy);
        ctx.lineTo(tx, ty);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.font = '16px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('🚩', tx, ty - 6);
      }

      // Draw Hero Expedition Token on Open World
      if (hx >= -30 && hx <= w + 30 && hy >= -30 && hy <= h + 30) {
        ctx.fillStyle = 'rgba(56, 189, 248, 0.28)';
        ctx.beginPath();
        ctx.arc(hx, hy, 18 + Math.sin(this.eng.simTime * 5) * 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.font = '18px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('⚔️', hx, hy);

        ctx.font = '13px "VT323", monospace';
        ctx.fillStyle = '#7dd3fc';
        ctx.fillText('HERO', hx, hy + 22);
      }

      // Minimap (top-right) & World Tier badge (top-left)
      if (worldCfg.tint) {
        ctx.fillStyle = worldCfg.tint;
        ctx.fillRect(0, 0, w, h);
      }
      ctx.fillStyle = 'rgba(10, 12, 20, 0.85)';
      ctx.fillRect(8, 8, 215, 22);
      ctx.strokeStyle = '#4d587a';
      ctx.lineWidth = 1;
      ctx.strokeRect(8, 8, 215, 22);
      ctx.font = '15px "VT323", monospace';
      ctx.fillStyle = '#ffd447';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${worldCfg.icon} ${worldCfg.name} (Lv.${worldCfg.minLv}-${worldCfg.maxLv})`, 14, 19);

      this.drawMinimap(ctx, w, ws);
    }

    drawMarker(ctx, x, y, icon, label, badge, borderColor, bgColor, isSel) {
      if (isSel) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3;
        ctx.strokeRect(x - 21, y - 21, 42, 42);
      }

      ctx.fillStyle = bgColor;
      ctx.fillRect(x - 16, y - 16, 32, 32);
      ctx.strokeStyle = borderColor;
      ctx.lineWidth = 2;
      ctx.strokeRect(x - 16, y - 16, 32, 32);

      ctx.font = '18px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(icon, x, y);

      ctx.font = '13px "VT323", monospace';
      ctx.fillStyle = 'rgba(10, 12, 20, 0.85)';
      ctx.fillRect(x - 36, y + 17, 72, 13);
      ctx.fillStyle = '#eef2ff';
      ctx.fillText(label.slice(0, 13), x, y + 23);

      if (badge) {
        ctx.fillStyle = '#090b12';
        ctx.fillRect(x - 20, y - 27, 40, 11);
        ctx.fillStyle = borderColor;
        ctx.fillText(badge, x, y - 21);
      }
    }

    drawMinimap(ctx, canvasW, ws) {
      const mw = 96;
      const mh = 72;
      const mx = canvasW - mw - 8;
      const my = 8;

      ctx.fillStyle = 'rgba(10, 12, 20, 0.88)';
      ctx.fillRect(mx - 2, my - 2, mw + 4, mh + 4);

      // 6 Biome regions on minimap (3x2 grid)
      const cw = mw / 3;
      const ch = mh / 2;
      ctx.fillStyle = '#1b3d2c';
      ctx.fillRect(mx, my, cw, ch);
      ctx.fillStyle = '#2d2842';
      ctx.fillRect(mx + cw, my, cw, ch);
      ctx.fillStyle = '#4a1d1b';
      ctx.fillRect(mx + cw * 2, my, cw, ch);
      ctx.fillStyle = '#1c423b';
      ctx.fillRect(mx, my + ch, cw, ch);
      ctx.fillStyle = '#331d54';
      ctx.fillRect(mx + cw, my + ch, cw, ch);
      ctx.fillStyle = '#22456b';
      ctx.fillRect(mx + cw * 2, my + ch, cw, ch);

      // Base dot
      ctx.fillStyle = '#facc15';
      ctx.fillRect(mx + (ns.BASE_X / ns.WORLD_WIDTH) * mw - 2, my + (ns.BASE_Y / ns.WORLD_HEIGHT) * mh - 2, 5, 5);

      // Spawns dots
      for (const sp of this.eng.worldSpawns) {
        ctx.fillStyle = sp.kind === 'treasure' ? '#ffd447' : sp.kind === 'ally' ? '#4ade80' : '#fb7185';
        ctx.fillRect(mx + (sp.x / ns.WORLD_WIDTH) * mw - 1, my + (sp.y / ns.WORLD_HEIGHT) * mh - 1, 3, 3);
      }

      // Hero dot
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(mx + (ws.heroX / ns.WORLD_WIDTH) * mw - 2, my + (ws.heroY / ns.WORLD_HEIGHT) * mh - 2, 4, 4);

      // Camera viewport rect
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1;
      ctx.strokeRect(
        mx + (this.camX / ns.WORLD_WIDTH) * mw,
        my + (this.camY / ns.WORLD_HEIGHT) * mh,
        (this.canvas.width / ns.WORLD_WIDTH) * mw,
        (this.canvas.height / ns.WORLD_HEIGHT) * mh
      );
    }
  }

  ns.WorldMapRenderer = WorldMapRenderer;
})(window.Aetheria);
