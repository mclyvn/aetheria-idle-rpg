window.Aetheria = window.Aetheria || {};

(function (ns) {
  'use strict';

  let ctx = null;
  let muted = false;

  function ensureCtx() {
    if (muted) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    const ac = ensureCtx();
    if (!ac) return;
    const now = ac.currentTime;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type || 'square';
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + dur);
    }
    gain.gain.setValueAtTime(vol || 0.05, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    osc.stop(now + dur);
  }

  ns.Audio = {
    setMuted(v) {
      muted = !!v;
    },
    isMuted() {
      return muted;
    },
    hit() {
      tone(190, 0.06, 'square', 0.035, 80);
    },
    crit() {
      tone(420, 0.09, 'sawtooth', 0.05, 160);
    },
    coin() {
      tone(980, 0.06, 'square', 0.025, 1320);
    },
    rareLoot() {
      tone(523, 0.08, 'triangle', 0.06);
      setTimeout(() => tone(659, 0.08, 'triangle', 0.06), 70);
      setTimeout(() => tone(784, 0.14, 'triangle', 0.07), 140);
    },
    skill() {
      tone(300, 0.15, 'sawtooth', 0.045, 620);
    },
    upgrade() {
      tone(440, 0.07, 'square', 0.035, 660);
    },
    boss() {
      tone(140, 0.22, 'sawtooth', 0.06, 90);
    }
  };
})(window.Aetheria);
