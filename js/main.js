window.Aetheria = window.Aetheria || {};

(function (ns) {
  'use strict';

  window.addEventListener('DOMContentLoaded', () => {
    ns.initSprites();

    const engine = new ns.GameEngine();
    engine.init();

    const canvas = document.getElementById('battle-canvas');
    const renderer = new ns.BattleRenderer(canvas, engine);
    const ui = new ns.GameUI(engine);

    let lastTime = performance.now();
    let uiTimer = 0;
    let saveTimer = 0;

    function loop(now) {
      const dt = Math.min(0.1, (now - lastTime) / 1000);
      lastTime = now;

      engine.update(dt);
      renderer.render();

      uiTimer += dt;
      if (uiTimer >= 0.08) {
        uiTimer = 0;
        ui.refreshFast();
      }

      saveTimer += dt;
      if (saveTimer >= 8) {
        saveTimer = 0;
        engine.save();
      }

      requestAnimationFrame(loop);
    }

    window.addEventListener('beforeunload', () => {
      engine.save();
    });

    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }

    requestAnimationFrame(loop);
  });
})(window.Aetheria);
