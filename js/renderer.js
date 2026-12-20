window.Aetheria = window.Aetheria || {};

(function (ns) {
  'use strict';

  class BattleRenderer {
    constructor(canvas, engine) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.engine = engine;
    }

    render() {
      const ctx = this.ctx;
      const w = this.canvas.width;
      const h = this.canvas.height;
      const eng = this.engine;
      const zone = eng.dungeon
        ? {
            skyTop: '#191124',
            skyBot: '#331c47',
            groundTop: '#4a3556',
            groundBot: '#21162b',
            hillColor: '#261738'
          }
        : eng.getActiveZone();

      ctx.imageSmoothingEnabled = false;

      // Sky
      const skyGrad = ctx.createLinearGradient(0, 0, 0, eng.groundY);
      skyGrad.addColorStop(0, zone.skyTop);
      skyGrad.addColorStop(1, zone.skyBot);
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, w, eng.groundY);

      // Twinkling pixel stars & glowing moon
      for (let i = 0; i < 28; i++) {
        const sx = ((i * 97 - Math.floor(eng.worldScroll * 0.06)) % w + w) % w;
        const sy = 16 + ((i * 53) % 135);
        const tw = 0.2 + 0.35 * Math.abs(Math.sin(eng.simTime * 2 + i));
        ctx.fillStyle = `rgba(255,255,255,${tw.toFixed(2)})`;
        ctx.fillRect(sx, sy, i % 4 === 0 ? 3 : 2, i % 4 === 0 ? 3 : 2);
      }
      ctx.fillStyle = 'rgba(255, 240, 190, 0.08)';
      ctx.beginPath();
      ctx.arc(w - 92, 54, 42, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 240, 190, 0.28)';
      ctx.fillRect(w - 110, 36, 36, 36);
      ctx.fillStyle = 'rgba(255, 255, 235, 0.45)';
      ctx.fillRect(w - 104, 42, 16, 16);

      // Far Parallax Mountain Silhouettes
      ctx.fillStyle = 'rgba(10, 14, 28, 0.35)';
      const farSpan = 220;
      const farOff = Math.floor(eng.worldScroll * 0.12) % farSpan;
      for (let x = -farSpan; x < w + farSpan; x += farSpan) {
        const fx = x - farOff;
        ctx.beginPath();
        ctx.moveTo(fx, eng.groundY);
        ctx.lineTo(fx + 75, eng.groundY - 108);
        ctx.lineTo(fx + 145, eng.groundY - 62);
        ctx.lineTo(fx + 190, eng.groundY - 94);
        ctx.lineTo(fx + farSpan, eng.groundY);
        ctx.closePath();
        ctx.fill();
      }

      // Mid-ground Parallax Hills & Biome Landmarks
      ctx.fillStyle = zone.hillColor;
      const hillSpan = 160;
      const hillOff = Math.floor(eng.worldScroll * 0.28) % hillSpan;
      for (let x = -hillSpan; x < w + hillSpan; x += hillSpan) {
        const hx = x - hillOff;
        if (zone.id === 'mine') {
          ctx.fillRect(hx + 20, 0, 24, 52);
          ctx.fillRect(hx + 26, 52, 12, 22);
          ctx.fillRect(hx + 95, 0, 32, 38);
          ctx.fillRect(hx + 105, 38, 12, 18);
          ctx.fillRect(hx + 45, eng.groundY - 46, 70, 46);
          ctx.fillStyle = '#38bdf8';
          ctx.fillRect(hx + 64, eng.groundY - 26, 6, 8);
          ctx.fillRect(hx + 86, eng.groundY - 18, 8, 6);
          ctx.fillStyle = zone.hillColor;
        } else if (zone.id === 'forest' || zone.id === 'swamp') {
          ctx.fillRect(hx + 20, eng.groundY - 58, 100, 58);
          ctx.fillRect(hx + 44, eng.groundY - 82, 52, 24);
          ctx.fillStyle = '#452719';
          ctx.fillRect(hx + 18, eng.groundY - 38, 8, 38);
          ctx.fillRect(hx + 124, eng.groundY - 28, 6, 28);
          ctx.fillStyle = zone.id === 'forest' ? '#1e5e3a' : '#285e4f';
          ctx.fillRect(hx + 6, eng.groundY - 62, 32, 26);
          ctx.fillRect(hx + 12, eng.groundY - 78, 20, 16);
          ctx.fillStyle = zone.id === 'forest' ? '#2e7d4f' : '#357a67';
          ctx.fillRect(hx + 114, eng.groundY - 48, 26, 20);
          ctx.fillStyle = zone.hillColor;
        } else if (zone.id === 'crystal') {
          ctx.fillRect(hx + 20, eng.groundY - 58, 100, 58);
          ctx.fillStyle = '#38bdf8';
          ctx.fillRect(hx + 14, eng.groundY - 44, 10, 44);
          ctx.fillRect(hx + 16, eng.groundY - 58, 6, 14);
          ctx.fillStyle = '#bae6fd';
          ctx.fillRect(hx + 18, eng.groundY - 50, 2, 24);
          ctx.fillStyle = zone.hillColor;
        } else {
          ctx.fillRect(hx + 20, eng.groundY - 58, 100, 58);
          ctx.fillRect(hx + 44, eng.groundY - 82, 52, 24);
        }
      }

      // Ground with crisp 2-tone pixel trim
      ctx.fillStyle = zone.groundTop;
      ctx.fillRect(0, eng.groundY, w, 14);
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.fillRect(0, eng.groundY, w, 3);
      ctx.fillStyle = zone.groundBot;
      ctx.fillRect(0, eng.groundY + 14, w, h - eng.groundY - 14);
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.fillRect(0, eng.groundY + 14, w, 3);

      // Scrolling pixel tufts & pebbles
      const tileW = 48;
      const gOff = Math.floor(eng.worldScroll) % tileW;
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      for (let x = -tileW; x < w + tileW; x += tileW) {
        ctx.fillRect(x - gOff + 10, eng.groundY + 4, 10, 4);
        ctx.fillStyle = 'rgba(0,0,0,0.22)';
        ctx.fillRect(x - gOff + 28, eng.groundY + 24, 8, 6);
        ctx.fillStyle = 'rgba(255,255,255,0.12)';
      }

      // Camp scene (Tent + Campfire + Warm Glow) when resting
      if (eng.state.restingAtCamp) {
        const tentX = eng.heroX - 96;
        const fireX = eng.heroX + 76;
        const gy = eng.groundY;
        const flicker = Math.sin(eng.simTime * 14) * 3;

        // Warm campfire aura
        ctx.fillStyle = 'rgba(251, 146, 60, 0.14)';
        ctx.beginPath();
        ctx.arc(fireX, gy - 14, 54 + flicker, 0, Math.PI * 2);
        ctx.fill();

        // Pixel Tent
        ctx.fillStyle = '#7c4a2d';
        ctx.beginPath();
        ctx.moveTo(tentX - 38, gy);
        ctx.lineTo(tentX, gy - 54);
        ctx.lineTo(tentX + 38, gy);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#9a5f3c';
        ctx.beginPath();
        ctx.moveTo(tentX, gy - 54);
        ctx.lineTo(tentX + 38, gy);
        ctx.lineTo(tentX + 8, gy);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#1e1b29';
        ctx.fillRect(tentX - 9, gy - 26, 18, 26);

        // Campfire logs & animated pixel flames
        ctx.fillStyle = '#5c341d';
        ctx.fillRect(fireX - 12, gy - 6, 24, 6);
        ctx.fillStyle = '#ea580c';
        ctx.fillRect(fireX - 8, gy - 20 - flicker * 0.5, 16, 14 + flicker * 0.5);
        ctx.fillStyle = '#facc15';
        ctx.fillRect(fireX - 4, gy - 16 - flicker * 0.7, 8, 10 + flicker * 0.7);

        // Camp status banner
        ctx.font = 'bold 16px VT323, monospace';
        ctx.fillStyle = '#4ade80';
        ctx.textAlign = 'center';
        ctx.fillText('⛺ TRẠI NGHỈ • HỒI HP & MP x2 (AN TOÀN)', w / 2, 42);
        ctx.textAlign = 'left';
      }

      // Loot drops on ground
      for (const d of eng.drops) {
        this.drawDrop(ctx, d);
      }

      // Party Companions (slots 1..3)
      const party = eng.state.party || [];
      let backX = eng.heroX - 30;
      for (let i = 3; i >= 1; i--) {
        const mem = party[i];
        if (!mem || !mem.unlocked) continue;
        const mx = eng.heroX - i * 34;
        backX = Math.min(backX, mx - 24);
        const mCls = ns.CLASSES_DATA[mem.classId] || ns.CLASSES_DATA.archer;
        const mSprite = mCls.id === 'warrior' ? 'hero_walk' : mCls.sprite;
        const lunge = eng.partySwingTimers && eng.partySwingTimers[i] > 0 ? 5 : 0;
        const bob = Math.abs(Math.sin(eng.worldScroll * 0.08 + i)) * 2;
        ctx.fillStyle = 'rgba(0,0,0,0.3)';
        ctx.fillRect(mx - 14, eng.groundY - 2, 28, 5);
        ns.drawSprite(ctx, mSprite, mx + lunge, eng.groundY - bob, 3.0, false, false);
      }

      // Pet
      if (eng.state.pet.unlocked) {
        const petBob = Math.sin(eng.simTime * 5) * 5;
        ns.drawSprite(ctx, 'pet', backX - 16, eng.groundY - 34 + petBob, 3.2, false, false);
      }

      // Main Hero (slot 0)
      const leaderCls = ns.CLASSES_DATA[(party[0] && party[0].classId) || 'warrior'] || ns.CLASSES_DATA.warrior;
      const heroBob = Math.abs(Math.sin(eng.worldScroll * 0.08)) * 3;
      let heroKey = leaderCls.sprite;
      if (leaderCls.id === 'warrior') {
        heroKey = 'hero_idle';
        if (eng.heroSwingTimer > 0) heroKey = 'hero_atk';
        else if (Math.floor(eng.worldScroll / 16) % 2 === 1) heroKey = 'hero_walk';
      }
      const heroLunge = leaderCls.id !== 'warrior' && eng.heroSwingTimer > 0 ? 5 : 0;

      // Shadow
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.fillRect(eng.heroX - 18, eng.groundY - 2, 36, 6);

      if (eng.battleCryTimer > 0) {
        ctx.strokeStyle = 'rgba(251, 146, 60, 0.7)';
        ctx.lineWidth = 3;
        ctx.strokeRect(eng.heroX - 28, eng.groundY - 58, 56, 56);
      }

      ns.drawSprite(ctx, heroKey, eng.heroX + heroLunge, eng.groundY - heroBob, 3.4, false, false);

      // Melee weapon slash arc VFX
      if (eng.heroSwingTimer > 0 && !leaderCls.ranged) {
        ctx.save();
        ctx.strokeStyle = 'rgba(253, 224, 71, 0.85)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(eng.heroX + 26, eng.groundY - 26, 30, -0.95, 0.65);
        ctx.stroke();
        ctx.restore();
      }

      if (eng.heroShield > 0) {
        ctx.strokeStyle = 'rgba(77, 166, 255, 0.8)';
        ctx.fillStyle = 'rgba(77, 166, 255, 0.16)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(eng.heroX, eng.groundY - 26, 36, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      if (eng.whirlwindFlash > 0) {
        ctx.strokeStyle = 'rgba(102, 227, 255, 0.85)';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(eng.heroX + 35, eng.groundY - 28, 75, -0.9, 0.9);
        ctx.stroke();
      }

      // Enemies
      for (const e of eng.enemies) {
        const bob = e.fly ? Math.sin(eng.simTime * 6 + e.x * 0.05) * 6 : 0;
        ctx.fillStyle = 'rgba(0,0,0,0.35)';
        ctx.fillRect(e.x - 16, eng.groundY - 2, 32, 6);

        if (e.isElite) {
          const auraColor = e.eliteTier ? e.eliteTier.color : '#4ade80';
          const tier = e.eliteTier ? e.eliteTier.tier : 1;
          const cx = e.x;
          const cy = e.y - e.scale * 6 + bob;
          const pulse = 24 + tier * 4 + Math.sin(eng.simTime * 6) * 3;

          ctx.save();
          ctx.fillStyle = auraColor + '28';
          ctx.beginPath();
          ctx.arc(cx, cy, pulse, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = auraColor;
          ctx.lineWidth = tier >= 2 ? 3 : 2;
          ctx.beginPath();
          ctx.arc(cx, cy, pulse, 0, Math.PI * 2);
          ctx.stroke();

          if (tier >= 2) {
            for (let k = 0; k < tier + 1; k++) {
              const ang = eng.simTime * 3 + (k * Math.PI * 2) / (tier + 1);
              const ox = Math.round(cx + Math.cos(ang) * (pulse + 3));
              const oy = Math.round(cy + Math.sin(ang) * (pulse + 3));
              ctx.fillStyle = auraColor;
              ctx.fillRect(ox - 2, oy - 2, 4, 4);
            }
          }
          ctx.restore();
        }

        ns.drawSprite(ctx, e.tplId, e.x, e.y + bob, e.scale, true, e.hitFlash > 0);

        // Enemy HP bar
        const barW = e.isBoss ? 86 : 44;
        const barH = e.isBoss ? 8 : 5;
        const bx = Math.round(e.x - barW / 2);
        const by = Math.round(e.y - e.scale * 12 - 14 + bob);
        ctx.fillStyle = '#090b12';
        ctx.fillRect(bx - 1, by - 1, barW + 2, barH + 2);
        ctx.fillStyle = '#3b1219';
        ctx.fillRect(bx, by, barW, barH);
        ctx.fillStyle = e.isBoss ? '#f97316' : '#ef4444';
        ctx.fillRect(bx, by, Math.max(0, Math.round(barW * (e.hp / e.maxHp))), barH);
      }

      // Projectiles, Enemy Projectiles & Meteors
      for (const p of eng.projectiles) {
        ctx.fillStyle = p.color || '#67e8f9';
        ctx.fillRect(Math.round(p.x - 4), Math.round(p.y - 4), 9, 6);
      }

      for (const ep of eng.enemyProjectiles || []) {
        ctx.fillStyle = ep.color || '#ef4444';
        const sz = ep.big ? 12 : 7;
        ctx.fillRect(Math.round(ep.x - sz / 2), Math.round(ep.y - sz / 2), sz, sz);
      }

      for (const m of eng.meteors) {
        ctx.fillStyle = '#f97316';
        ctx.fillRect(Math.round(m.x - 10), Math.round(m.y - 10), 20, 20);
        ctx.fillStyle = '#fde047';
        ctx.fillRect(Math.round(m.x - 5), Math.round(m.y - 5), 10, 10);
      }

      for (const lb of eng.lightningBolts) {
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(lb.x - 10, 0);
        ctx.lineTo(lb.x + 12, 110);
        ctx.lineTo(lb.x - 8, 190);
        ctx.lineTo(lb.x, eng.groundY - 12);
        ctx.stroke();
      }

      // Enemy AoE shockwave rings
      for (const ar of eng.aoeRings || []) {
        const prog = 1 - ar.life / ar.maxLife;
        const r = Math.max(8, ar.maxRadius * prog);
        ctx.save();
        ctx.globalAlpha = Math.max(0, (ar.life / ar.maxLife) * 0.75);
        ctx.fillStyle = ar.color + '28';
        ctx.strokeStyle = ar.color;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(ar.x, ar.y + 8, r, r * 0.42, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Particles
      for (const pt of eng.particles) {
        ctx.fillStyle = pt.color;
        ctx.fillRect(Math.round(pt.x), Math.round(pt.y), pt.size, pt.size);
      }

      // Floating damage/loot texts
      ctx.textAlign = 'center';
      for (const ft of eng.floatTexts) {
        ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
        ctx.font = `bold ${ft.size}px "VT323", monospace`;
        ctx.fillStyle = '#000';
        ctx.fillText(ft.text, Math.round(ft.x) + 2, Math.round(ft.y) + 2);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, Math.round(ft.x), Math.round(ft.y));
      }
      ctx.globalAlpha = 1;
    }

    drawDrop(ctx, d) {
      const x = Math.round(d.x);
      const y = Math.round(d.y);
      if (d.kind === 'gold') {
        ctx.fillStyle = '#ffd447';
        ctx.fillRect(x - 4, y - 8, 8, 8);
        ctx.fillStyle = '#fffbeb';
        ctx.fillRect(x - 2, y - 6, 3, 3);
      } else if (d.kind === 'dust') {
        ctx.fillStyle = '#66e3ff';
        ctx.fillRect(x - 4, y - 9, 8, 9);
      } else if (d.kind === 'core') {
        ctx.fillStyle = '#d480ff';
        ctx.fillRect(x - 5, y - 10, 10, 10);
      } else if (d.kind === 'wood') {
        ctx.fillStyle = '#78350f';
        ctx.fillRect(x - 6, y - 7, 12, 7);
        ctx.fillStyle = '#c08457';
        ctx.fillRect(x - 5, y - 6, 10, 3);
      } else if (d.kind === 'ore') {
        ctx.fillStyle = '#475569';
        ctx.fillRect(x - 5, y - 9, 10, 9);
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(x - 3, y - 7, 4, 4);
      } else if (d.kind === 'herb') {
        ctx.fillStyle = '#22c55e';
        ctx.fillRect(x - 4, y - 9, 8, 9);
        ctx.fillStyle = '#bbf7d0';
        ctx.fillRect(x - 2, y - 8, 3, 4);
      } else if (d.kind === 'crystal') {
        ctx.fillStyle = '#0284c7';
        ctx.fillRect(x - 4, y - 11, 8, 11);
        ctx.fillStyle = '#7dd3fc';
        ctx.fillRect(x - 2, y - 9, 4, 5);
      } else if (d.kind === 'item') {
        const rar = ns.RARITIES[d.payload.rarity];
        if (d.payload.rarity >= 2) {
          ctx.fillStyle = rar.color + '44';
          ctx.fillRect(x - 4, y - 90, 8, 86);
        }
        ctx.fillStyle = '#090b12';
        ctx.fillRect(x - 8, y - 14, 16, 14);
        ctx.fillStyle = rar.color;
        ctx.fillRect(x - 6, y - 12, 12, 10);
        ctx.fillStyle = '#fde047';
        ctx.fillRect(x - 2, y - 8, 4, 4);
      }
    }
  }

  ns.BattleRenderer = BattleRenderer;
})(window.Aetheria);
