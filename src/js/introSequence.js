import gsap from 'gsap';
import { audioManager } from './audioManager.js';
import { createFireRing } from './fireRing.js';

const EMBLEM_SRC = '/assets/tiger-emblem.jpg';

/**
 * Wait for the tiger emblem image to finish decoding before launching Phase 1,
 * so the surrounding storm and piece strikes are never skipped while decoding.
 */
function waitForEmblemReady(timeoutMs = 1000) {
  return new Promise((resolve) => {
    let settled = false;
    const done = () => {
      if (settled) return;
      settled = true;
      resolve();
    };

    const timer = window.setTimeout(done, timeoutMs);
    const img = new Image();
    img.src = EMBLEM_SRC;
    if (typeof img.decode === 'function') {
      img
        .decode()
        .then(() => {
          window.clearTimeout(timer);
          done();
        })
        .catch(() => {
          window.clearTimeout(timer);
          done();
        });
    } else {
      img.onload = () => {
        window.clearTimeout(timer);
        done();
      };
      img.onerror = () => {
        window.clearTimeout(timer);
        done();
      };
    }
  });
}

/**
 * Prepare SVG lightning stroke paths for instant strike drawing animation.
 */
function prepBoltPaths(selector) {
  const paths = Array.from(document.querySelectorAll(`${selector} path`));
  paths.forEach((p) => {
    const len = typeof p.getTotalLength === 'function' ? p.getTotalLength() : 900;
    gsap.set(p, {
      strokeDasharray: len,
      strokeDashoffset: len,
    });
  });
  return paths;
}

/**
 * IntroSequence —
 *   1. Ambient storm lightning crackles around the black screen edges
 *   2. Left & right bolts strike in to spawn Mảnh 1 & Mảnh 3, which float in mid-air
 *   3. Heavy center bolt strikes in to spawn Mảnh 2 at the center
 *   4. Floating side pieces lock together → Tiger Roar → 3D Dojo Doors Push-Open
 */
export function createIntroSequence({ onDoorsOpen, onComplete, lockScroll, unlockScroll }) {
  const stage = document.getElementById('intro-stage');
  const skipBtn = document.getElementById('intro-skip-btn');
  const soundPrompt = document.getElementById('intro-sound-prompt');
  const entryGate = document.getElementById('intro-entry-gate');
  const enterBtn = document.getElementById('intro-enter-btn');
  const fireRing = createFireRing(
    document.getElementById('fire-ring-canvas'),
    document.querySelector('.emblem-assembly')
  );

  let tl = null;
  let floatTweens = [];
  let active = false;
  let gateOpen = false;
  let gateFadeTimer = null;
  let runToken = 0;
  let roarTriggered = false;
  let doorsOpenFired = false;

  function hideEntryGate({ immediate = true } = {}) {
    gateOpen = false;
    if (gateFadeTimer) {
      window.clearTimeout(gateFadeTimer);
      gateFadeTimer = null;
    }
    if (!entryGate) return;
    if (immediate) {
      entryGate.classList.remove('is-fading');
      entryGate.hidden = true;
    } else {
      entryGate.classList.add('is-fading');
      gateFadeTimer = window.setTimeout(() => {
        entryGate.hidden = true;
        entryGate.classList.remove('is-fading');
        gateFadeTimer = null;
      }, 180);
    }
  }

  function stopFloating() {
    floatTweens.forEach((tw) => tw.kill());
    floatTweens = [];
  }

  function startPieceFloat(pieceSel, { yOffset, rotateTo, duration }) {
    const tw = gsap.to(pieceSel, {
      y: yOffset,
      rotate: rotateTo,
      duration,
      yoyo: true,
      repeat: -1,
      ease: 'sine.inOut',
    });
    floatTweens.push(tw);
  }

  function hideSoundPrompt() {
    if (soundPrompt) soundPrompt.hidden = true;
  }

  function showSoundPrompt() {
    if (soundPrompt && !audioManager.isMuted()) {
      soundPrompt.hidden = false;
    }
  }

  async function triggerThunder(thunderIndex) {
    const result = await audioManager.playThunder(thunderIndex);
    if (result.blockedByAutoplay && active) {
      showSoundPrompt();
    }
  }

  async function triggerRoar() {
    if (roarTriggered) return;
    roarTriggered = true;
    const result = await audioManager.playTigerRoar();
    if (result.blockedByAutoplay && active) {
      showSoundPrompt();
    }
  }

  function resetInitialState() {
    stopFloating();
    fireRing.stop();
    roarTriggered = false;
    doorsOpenFired = false;
    hideSoundPrompt();

    // Doors start hidden so Phase 1 & Phase 2 play cleanly on pure pitch black (#050404)
    gsap.set('.door-viewport', { scale: 1, opacity: 0 });
    gsap.set('.door-leaf--left', { rotateY: 0 });
    gsap.set('.door-leaf--right', { rotateY: 0 });
    gsap.set('.door-seam-glow', { opacity: 0, scaleY: 0.6 });
    gsap.set('.door-interior-glow', { opacity: 0 });

    gsap.set('.lightning-flash', { opacity: 0 });
    gsap.set('.fire-ring-canvas', { opacity: 0 });
    gsap.set('.ambient-bolt', { opacity: 0 });
    gsap.set('.bolt-strike', { opacity: 0 });
    gsap.set('.bolt-impact-spark', { opacity: 0, scale: 0.95, transformOrigin: 'center center' });
    gsap.set('.electric-arc', { opacity: 0 });

    [
      '.ambient-bolt--tl',
      '.ambient-bolt--tr',
      '.ambient-bolt--ml',
      '.ambient-bolt--mr',
      '.ambient-bolt--bl',
      '.ambient-bolt--br',
      '.bolt-strike--left',
      '.bolt-strike--right',
      '.bolt-strike--center',
    ].forEach(prepBoltPaths);

    gsap.set('.emblem-assembly', { opacity: 1, scale: 1, x: 0, y: 0 });
    gsap.set('.emblem-door-split', { opacity: 0 });

    // Side pieces start separated left & right; center piece starts right in the middle
    gsap.set('.tiger-piece--left', { x: -148, y: 0, rotate: -6, opacity: 0, scale: 0.96 });
    gsap.set('.tiger-piece--right', { x: 148, y: 0, rotate: 6, opacity: 0, scale: 0.96 });
    gsap.set('.tiger-piece--center', { x: 0, y: 0, rotate: 0, opacity: 0, scale: 1.08 });
    gsap.set('.piece-seam-edge', { opacity: 0.96 });

    gsap.set('.emblem-aura', { opacity: 0, scale: 0.95 });
    gsap.set('.roar-ring--outer', { opacity: 0, scale: 0.95 });
    gsap.set('.roar-ring--inner', { opacity: 0, scale: 0.95 });
    gsap.set('.intro-caption', { opacity: 0, y: 14 });
  }

  function finishIntro({ immediate = false } = {}) {
    runToken += 1;
    stopFloating();
    fireRing.stop();
    if (immediate) {
      audioManager.stopIntroSounds();
    }
    if (tl) {
      tl.kill();
      tl = null;
    }
    active = false;
    hideEntryGate({ immediate: true });
    hideSoundPrompt();
    document.body.classList.remove('intro-active', 'intro-locked');
    if (stage) stage.setAttribute('aria-hidden', 'true');
    if (unlockScroll) unlockScroll();

    if (immediate && onDoorsOpen && !doorsOpenFired) {
      doorsOpenFired = true;
      onDoorsOpen();
    }
    if (onComplete) onComplete();
  }

  function addAmbientFlash(timeline, boltSel, startTime, duration = 0.24) {
    const pathSel = `${boltSel} path`;
    timeline.call(() => prepBoltPaths(boltSel), [], startTime);
    timeline.set(boltSel, { opacity: 1 }, startTime);
    timeline.to(
      pathSel,
      {
        strokeDashoffset: 0,
        duration: 0.08,
        ease: 'power2.out',
      },
      startTime
    );
    timeline.to(
      '.lightning-flash',
      { opacity: 0.09, duration: 0.04, ease: 'power2.out' },
      startTime + 0.01
    );
    timeline.to(
      '.lightning-flash',
      { opacity: 0, duration: 0.14, ease: 'power2.out' },
      startTime + 0.06
    );
    timeline
      .to(boltSel, { opacity: 0.24, duration: 0.04, ease: 'none' }, startTime + 0.08)
      .to(boltSel, { opacity: 0.95, duration: 0.04, ease: 'none' }, startTime + 0.12)
      .to(boltSel, { opacity: 0, duration: Math.max(0.08, duration - 0.14), ease: 'power2.out' }, startTime + 0.16);
  }

  function addBoltStrike(
    timeline,
    { boltSel, pieceSel, startTime, thunderIndex = 0, flashPeak, joltX, joltY, restX, restY, endScale = 1, onLand }
  ) {
    const sparkSel = `${boltSel} .bolt-impact-spark`;
    const pathSel = `${boltSel} path`;

    timeline.call(() => triggerThunder(thunderIndex), [], startTime);
    timeline.set(boltSel, { opacity: 1 }, startTime);
    timeline.to(
      pathSel,
      {
        strokeDashoffset: 0,
        duration: 0.09,
        ease: 'power2.out',
      },
      startTime
    );

    // Sky flash pulse
    timeline
      .to('.lightning-flash', { opacity: flashPeak, duration: 0.05, ease: 'power2.out' }, startTime + 0.02)
      .to('.lightning-flash', { opacity: flashPeak * 0.32, duration: 0.05, ease: 'none' }, startTime + 0.08)
      .to('.lightning-flash', { opacity: flashPeak * 0.88, duration: 0.04, ease: 'none' }, startTime + 0.14)
      .to('.lightning-flash', { opacity: 0, duration: 0.18, ease: 'power2.out' }, startTime + 0.19);

    // Impact spark bloom at exact piece drop zone
    timeline.fromTo(
      sparkSel,
      { opacity: 1, scale: 0.95 },
      { opacity: 0, scale: 1.6, duration: 0.3, ease: 'power2.out' },
      startTime + 0.06
    );

    // Tiger piece snaps sharply into view out of the bolt impact
    timeline.to(
      pieceSel,
      {
        opacity: 1,
        scale: endScale,
        duration: 0.08,
        ease: 'power2.out',
      },
      startTime + 0.07
    );
    timeline
      .to(pieceSel, { x: joltX, y: joltY, duration: 0.05, ease: 'none' }, startTime + 0.07)
      .to(
        pieceSel,
        {
          x: restX,
          y: restY,
          duration: 0.09,
          ease: 'power2.out',
          onComplete: onLand,
        },
        startTime + 0.12
      );

    // Double strobe flicker on bolt before fading away
    timeline
      .to(boltSel, { opacity: 0.22, duration: 0.05, ease: 'none' }, startTime + 0.11)
      .to(boltSel, { opacity: 1, duration: 0.04, ease: 'none' }, startTime + 0.16)
      .to(boltSel, { opacity: 0, duration: 0.12, ease: 'power2.out' }, startTime + 0.22);
  }

  function runTimeline(token) {
    const audioReady = Promise.race([
      audioManager.preloadAll(),
      new Promise((resolve) => window.setTimeout(resolve, 1000)),
    ]);

    Promise.all([waitForEmblemReady(1000), audioReady]).then(() => {
      if (!active || token !== runToken) return;

      tl = gsap.timeline({
        onComplete: () => finishIntro({ immediate: false }),
      });

      // 0.05s – 0.34s: Surrounding perimeter storm buildup around the black screen
      addAmbientFlash(tl, '.ambient-bolt--tl', 0.05, 0.24);
      addAmbientFlash(tl, '.ambient-bolt--br', 0.16, 0.24);
      addAmbientFlash(tl, '.ambient-bolt--ml', 0.24, 0.24);

      // 0.36s: Diagonal left bolt strikes in → Mảnh 1 appears & floats gently
      addBoltStrike(tl, {
        boltSel: '.bolt-strike--left',
        pieceSel: '.tiger-piece--left',
        startTime: 0.36,
        thunderIndex: 0,
        flashPeak: 0.22,
        joltX: -156,
        joltY: 0,
        restX: -148,
        restY: 0,
        onLand: () => {
          if (active && token === runToken) {
            startPieceFloat('.tiger-piece--left', {
              yOffset: -10,
              rotateTo: -4.2,
              duration: 0.95,
            });
          }
        },
      });

      // 0.65s – 0.90s: Right-side perimeter storm crackles while Mảnh 1 levitates
      addAmbientFlash(tl, '.ambient-bolt--tr', 0.65, 0.24);
      addAmbientFlash(tl, '.ambient-bolt--mr', 0.78, 0.24);

      // 0.92s: Diagonal right bolt strikes in → Mảnh 3 appears & floats counter-phase
      addBoltStrike(tl, {
        boltSel: '.bolt-strike--right',
        pieceSel: '.tiger-piece--right',
        startTime: 0.92,
        thunderIndex: 1,
        flashPeak: 0.22,
        joltX: 156,
        joltY: 0,
        restX: 148,
        restY: 0,
        onLand: () => {
          if (active && token === runToken) {
            startPieceFloat('.tiger-piece--right', {
              yOffset: -11,
              rotateTo: 4.2,
              duration: 1.05,
            });
          }
        },
      });

      // 1.24s – 1.58s: Storm intensifies around borders while both side pieces float
      addAmbientFlash(tl, '.ambient-bolt--bl', 1.24, 0.24);
      addAmbientFlash(tl, '.ambient-bolt--tl', 1.38, 0.24);
      addAmbientFlash(tl, '.ambient-bolt--tr', 1.46, 0.24);

      // 1.62s: Heavy center bolt slams straight down → Mảnh 2 appears dead-center
      addBoltStrike(tl, {
        boltSel: '.bolt-strike--center',
        pieceSel: '.tiger-piece--center',
        startTime: 1.62,
        thunderIndex: 2,
        flashPeak: 0.32,
        joltX: 0,
        joltY: 6,
        restX: 0,
        restY: 0,
        endScale: 1,
      });

      // Subtle vertical stage jolt when the center bolt lands
      tl.to('.emblem-assembly', { y: 5, duration: 0.045, ease: 'none' }, 1.69)
        .to('.emblem-assembly', { y: -2.5, duration: 0.045, ease: 'none' }, 1.735)
        .to('.emblem-assembly', { y: 0, duration: 0.09, ease: 'power2.out' }, 1.78);

      // 1.92s – 2.22s: Electric arcs link the floating side pieces to the newly spawned center piece
      // Warm glowing embers begin stirring around the ring before ignition
      tl.call(
        () => {
          if (active && token === runToken) fireRing.start({ initialIntensity: 0.18 });
        },
        [],
        1.9
      );
      tl.to('.fire-ring-canvas', { opacity: 0.78, duration: 0.35, ease: 'power2.out' }, 1.9);

      tl.to('.electric-arc', { opacity: 0.94, duration: 0.05, ease: 'none' }, 1.92)
        .to('.electric-arc', { opacity: 0.2, duration: 0.05, ease: 'none' }, 1.98)
        .to('.electric-arc', { opacity: 1, duration: 0.05, ease: 'none' }, 2.04)
        .to('.electric-arc', { opacity: 0.3, duration: 0.05, ease: 'none' }, 2.1)
        .to('.electric-arc', { opacity: 0, duration: 0.12, ease: 'power2.out' }, 2.15);

      // 2.18s – 2.88s: Stop levitation & surge all 3 pieces tightly into the complete tiger emblem
      tl.call(() => stopFloating(), [], 2.18);
      tl.to(
        ['.tiger-piece--left', '.tiger-piece--center', '.tiger-piece--right'],
        {
          x: 0,
          y: 0,
          rotate: 0,
          scale: 1,
          duration: 0.7,
          ease: 'power4.inOut',
        },
        2.18
      );

      // 2.88s – 4.25s: Lock flash → Fire Ring ERUPTS → Tiger Roar + Shockwave Rings on pure black
      tl.call(
        () => {
          triggerRoar();
          fireRing.setIntensity(1.35);
          fireRing.burst(65);
        },
        [],
        2.88
      );
      tl.to('.fire-ring-canvas', { opacity: 1, duration: 0.12, ease: 'power2.out' }, 2.88);
      tl.call(() => fireRing.setIntensity(1.0), [], 3.28);

      tl.to('.lightning-flash', { opacity: 0.28, duration: 0.05, ease: 'power2.out' }, 2.88).to(
        '.lightning-flash',
        { opacity: 0, duration: 0.32, ease: 'power2.out' },
        2.93
      );

      tl.to('.piece-seam-edge', { opacity: 0, duration: 0.52, ease: 'power2.out' }, 2.92);

      tl.to('.emblem-aura', { opacity: 1, scale: 1.14, duration: 0.48, ease: 'power2.out' }, 2.88);

      tl.to('.emblem-assembly', { scale: 1.07, duration: 0.22, ease: 'power2.out' }, 2.88)
        .to('.emblem-assembly', { x: -5, duration: 0.055, ease: 'none' })
        .to('.emblem-assembly', { x: 5, duration: 0.055, ease: 'none' })
        .to('.emblem-assembly', { x: -3, duration: 0.055, ease: 'none' })
        .to('.emblem-assembly', { x: 3, duration: 0.055, ease: 'none' })
        .to('.emblem-assembly', { x: 0, scale: 1.02, duration: 0.35, ease: 'power2.out' });

      tl.fromTo(
        '.roar-ring--inner',
        { scale: 0.95, opacity: 0.9 },
        { scale: 1.88, opacity: 0, duration: 1.0, ease: 'power2.out' },
        2.89
      );
      tl.fromTo(
        '.roar-ring--outer',
        { scale: 0.98, opacity: 0.68 },
        { scale: 2.38, opacity: 0, duration: 1.25, ease: 'power2.out' },
        3.01
      );

      tl.to('.intro-caption', { opacity: 1, y: 0, duration: 0.55, ease: 'power2.out' }, 2.98);

      // 4.15s – 5.95s: Wooden dojo doors materialize behind emblem & push open 3D into the dojo
      tl.to('.door-viewport', { opacity: 1, duration: 0.42, ease: 'power2.out' }, 4.15);

      tl.to('.emblem-door-split', { opacity: 1, duration: 0.14, ease: 'none' }, 4.48);
      tl.call(() => fireRing.setIntensity(0), [], 4.35);
      tl.to('.fire-ring-canvas', { opacity: 0, duration: 0.45, ease: 'power2.out' }, 4.35);
      tl.to('.emblem-assembly', { opacity: 0, duration: 0.16, ease: 'none' }, 4.52);
      tl.to(['.intro-caption', '.emblem-aura'], { opacity: 0, duration: 0.32, ease: 'power2.out' }, 4.45);

      tl.to('.door-seam-glow', { opacity: 1, scaleY: 1, duration: 0.34, ease: 'power2.out' }, 4.46);
      tl.to('.door-interior-glow', { opacity: 1, duration: 0.72, ease: 'power2.out' }, 4.58);

      // Trigger Home Hero Shadow → Fighters illumination right as doors swing open
      tl.call(
        () => {
          if (!doorsOpenFired) {
            doorsOpenFired = true;
            if (onDoorsOpen) onDoorsOpen();
          }
        },
        [],
        4.72
      );

      tl.to('.door-leaf--left', { rotateY: -108, duration: 1.25, ease: 'power3.inOut' }, 4.66);
      tl.to('.door-leaf--right', { rotateY: 108, duration: 1.25, ease: 'power3.inOut' }, 4.66);
      tl.to('.door-seam-glow', { opacity: 0, duration: 0.45, ease: 'power2.out' }, 4.72);
      tl.to('.door-viewport', { scale: 1.16, opacity: 0, duration: 0.9, ease: 'power2.inOut' }, 5.05);
    });
  }

  function start({ fromUserGesture = false } = {}) {
    if (!stage) {
      finishIntro({ immediate: true });
      return;
    }

    if (tl) {
      tl.kill();
      tl = null;
    }

    const token = ++runToken;
    active = true;
    document.body.classList.add('intro-active', 'intro-locked');
    stage.setAttribute('aria-hidden', 'false');
    if (lockScroll) lockScroll();

    resetInitialState();

    // Begin preloading emblem & audio buffers immediately so clicking Enter starts with zero delay
    waitForEmblemReady(2500);
    audioManager.preloadAll();

    if (fromUserGesture || !entryGate) {
      if (fromUserGesture) audioManager.unlockSync();
      hideEntryGate({ immediate: true });
      runTimeline(token);
      return;
    }

    // First page load: show minimal 1-click entry gate so browser unlocks Web Audio cleanly
    gateOpen = true;
    entryGate.classList.remove('is-fading');
    entryGate.hidden = false;
  }

  function enterWithSound() {
    if (!active || !gateOpen) return;
    // Unlock AudioContext synchronously inside the user gesture event handler
    audioManager.unlockSync();
    const token = runToken;
    hideEntryGate({ immediate: false });
    window.setTimeout(() => {
      if (active && token === runToken) {
        runTimeline(token);
      }
    }, 180);
  }

  // Bind controls
  if (enterBtn) {
    enterBtn.addEventListener('click', enterWithSound);
  }

  if (skipBtn) {
    skipBtn.addEventListener('click', () => finishIntro({ immediate: true }));
  }

  if (soundPrompt) {
    soundPrompt.addEventListener('click', async () => {
      hideSoundPrompt();
      await audioManager.unlock();
      await audioManager.playTigerRoar();
    });
  }

  if (stage) {
    stage.addEventListener(
      'pointerdown',
      async (e) => {
        if (!active) return;
        if (gateOpen) return;
        if (e.target.closest('#intro-skip-btn')) return;
        const wasUnlocked = await audioManager.unlock();
        if (wasUnlocked && soundPrompt && !soundPrompt.hidden) {
          hideSoundPrompt();
          await audioManager.playTigerRoar();
        }
      },
      { passive: true }
    );
  }

  window.addEventListener('keydown', (e) => {
    if (!active) return;
    if (e.key === 'Escape') {
      finishIntro({ immediate: true });
      return;
    }
    if (gateOpen && (e.key === 'Enter' || e.key === ' ')) {
      if (document.activeElement === skipBtn) return;
      e.preventDefault();
      enterWithSound();
    }
  });

  return {
    start,
    skip: () => finishIntro({ immediate: true }),
    replay: () => start({ fromUserGesture: true }),
    isActive: () => active,
  };
}
