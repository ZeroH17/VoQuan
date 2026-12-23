/**
 * FireRing — 60fps Canvas 2D additive-blended realistic burning fire ring
 * Pre-baked radial sprites + molten ring shimmer + volumetric rising flames + streak sparks
 */

function bakeSprite(size, stops) {
  const off = document.createElement('canvas');
  off.width = size;
  off.height = size;
  const octx = off.getContext('2d');
  const half = size / 2;
  const grad = octx.createRadialGradient(half, half, 0, half, half, half);
  stops.forEach(([offset, color]) => grad.addColorStop(offset, color));
  octx.fillStyle = grad;
  octx.fillRect(0, 0, size, size);
  return off;
}

export function createFireRing(canvasEl, emblemEl) {
  if (!canvasEl) {
    return {
      start: () => {},
      setIntensity: () => {},
      burst: () => {},
      stop: () => {},
    };
  }

  const ctx = canvasEl.getContext('2d', { alpha: true });
  const sprites = {
    whiteHot: bakeSprite(64, [
      [0, 'rgba(255, 252, 232, 0.95)'],
      [0.35, 'rgba(255, 224, 130, 0.65)'],
      [0.72, 'rgba(255, 160, 48, 0.16)'],
      [1, 'rgba(255, 120, 20, 0)'],
    ]),
    gold: bakeSprite(64, [
      [0, 'rgba(255, 228, 128, 0.85)'],
      [0.42, 'rgba(255, 166, 38, 0.5)'],
      [0.78, 'rgba(228, 86, 18, 0.14)'],
      [1, 'rgba(180, 42, 8, 0)'],
    ]),
    orangeRed: bakeSprite(64, [
      [0, 'rgba(255, 146, 34, 0.72)'],
      [0.46, 'rgba(224, 68, 16, 0.42)'],
      [0.82, 'rgba(152, 22, 6, 0.12)'],
      [1, 'rgba(90, 10, 4, 0)'],
    ]),
    ember: bakeSprite(32, [
      [0, 'rgba(255, 250, 220, 1)'],
      [0.32, 'rgba(255, 198, 72, 0.8)'],
      [0.7, 'rgba(255, 112, 22, 0.2)'],
      [1, 'rgba(255, 80, 10, 0)'],
    ]),
  };

  let width = 640;
  let height = 640;
  let cx = 320;
  let cy = 320;
  let ringRadius = 180;
  let dpr = 1;

  let rafId = null;
  let lastTime = 0;
  let elapsed = 0;
  let running = false;

  let currentIntensity = 0;
  let targetIntensity = 0;

  let flames = [];
  let sparks = [];
  let resizeHandler = null;

  const MAX_FLAMES = 195;
  const MAX_SPARKS = 110;

  function measure() {
    const rect = canvasEl.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = rect.width;
    height = rect.height;
    canvasEl.width = Math.round(width * dpr);
    canvasEl.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cx = width * 0.5;
    cy = height * 0.5;

    // Match the generated tiger emblem's glowing circular golden ring precisely
    const emblemRect = emblemEl ? emblemEl.getBoundingClientRect() : null;
    const emblemSize = emblemRect && emblemRect.width > 0 ? emblemRect.width : width / 1.5;
    ringRadius = emblemSize * 0.385;
  }

  function spawnFlame({ burstMode = false } = {}) {
    const angle = Math.random() * Math.PI * 2;
    const radialJitter = (Math.random() - 0.45) * (burstMode ? 18 : 10);
    const r = ringRadius + radialJitter;

    const tangentSpeed = (Math.random() - 0.5) * 0.55;
    const outSpeed = burstMode
      ? 55 + Math.random() * 145
      : 14 + Math.random() * 44;
    const nx = Math.cos(angle);
    const ny = Math.sin(angle);

    // Slight natural clockwise/upward buoyancy like real fire licking off a hot ring
    const vx = nx * outSpeed - ny * tangentSpeed * 38 + (Math.random() - 0.5) * 18;
    const vy = ny * outSpeed + nx * tangentSpeed * 38 - (burstMode ? 55 + Math.random() * 110 : 38 + Math.random() * 88);

    flames.push({
      x: cx + nx * r,
      y: cy + ny * r,
      vx,
      vy,
      life: 0,
      maxLife: burstMode ? 0.5 + Math.random() * 0.55 : 0.45 + Math.random() * 0.62,
      size: burstMode ? 32 + Math.random() * 34 : 20 + Math.random() * 30,
      freq: 6 + Math.random() * 9,
      phase: Math.random() * Math.PI * 2,
      swirl: (Math.random() - 0.5) * 28,
      hot: Math.random() < 0.35,
    });
  }

  function spawnSpark({ burstMode = false } = {}) {
    const angle = Math.random() * Math.PI * 2;
    const r = ringRadius + (Math.random() - 0.5) * 12;
    const nx = Math.cos(angle);
    const ny = Math.sin(angle);
    const speed = burstMode ? 95 + Math.random() * 240 : 28 + Math.random() * 96;

    sparks.push({
      x: cx + nx * r,
      y: cy + ny * r,
      prevX: cx + nx * r,
      prevY: cy + ny * r,
      vx: nx * speed - ny * (Math.random() - 0.5) * 55,
      vy: ny * speed - (burstMode ? 60 + Math.random() * 140 : 52 + Math.random() * 125),
      life: 0,
      maxLife: burstMode ? 0.55 + Math.random() * 0.9 : 0.6 + Math.random() * 1.15,
      size: burstMode ? 1.8 + Math.random() * 2.8 : 1.1 + Math.random() * 2.2,
      freq: 10 + Math.random() * 16,
      phase: Math.random() * Math.PI * 2,
    });
  }

  function drawMoltenRing(intensity, time) {
    if (intensity <= 0.02) return;
    const segs = 96;

    // Outer warm corona pass
    ctx.beginPath();
    for (let i = 0; i <= segs; i += 1) {
      const a = (i / segs) * Math.PI * 2;
      const wobble =
        Math.sin(a * 7 + time * 9.5) * 2.6 +
        Math.sin(a * 13 - time * 14.2) * 1.4;
      const rr = ringRadius + wobble;
      const px = cx + Math.cos(a) * rr;
      const py = cy + Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.strokeStyle = `rgba(255, 134, 24, ${Math.min(0.68, 0.42 * intensity)})`;
    ctx.lineWidth = 10 + Math.sin(time * 12) * 2;
    ctx.stroke();

    // Inner incandescent white-gold filament pass
    ctx.strokeStyle = `rgba(255, 244, 200, ${Math.min(0.9, 0.65 * intensity)})`;
    ctx.lineWidth = 2.6 + Math.sin(time * 18) * 0.6;
    ctx.stroke();
  }

  function tick(now) {
    if (!running) return;
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;
    elapsed += dt;

    // Smooth intensity ramp
    const rampSpeed = targetIntensity > currentIntensity ? 9 : 4.2;
    currentIntensity += (targetIntensity - currentIntensity) * Math.min(1, dt * rampSpeed);

    ctx.clearRect(0, 0, width, height);
    ctx.globalCompositeOperation = 'lighter';

    // Spawn new flames & sparks proportional to current burn intensity
    if (currentIntensity > 0.03) {
      const desiredFlames = Math.min(MAX_FLAMES, Math.round(MAX_FLAMES * Math.min(1.15, currentIntensity)));
      let spawnCount = Math.min(12, Math.max(0, Math.round((desiredFlames - flames.length) * 0.35 + 4 * currentIntensity)));
      for (let i = 0; i < spawnCount && flames.length < MAX_FLAMES; i += 1) {
        spawnFlame({ burstMode: false });
      }

      const desiredSparks = Math.min(MAX_SPARKS, Math.round(MAX_SPARKS * Math.min(1.15, currentIntensity)));
      let sparkCount = Math.min(6, Math.max(0, Math.round((desiredSparks - sparks.length) * 0.25 + 2 * currentIntensity)));
      for (let i = 0; i < sparkCount && sparks.length < MAX_SPARKS; i += 1) {
        spawnSpark({ burstMode: false });
      }
    }

    // 1. Shimmering incandescent golden ring core
    drawMoltenRing(currentIntensity, elapsed);

    // 2. Volumetric rising flame tongues
    for (let i = flames.length - 1; i >= 0; i -= 1) {
      const p = flames[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        flames.splice(i, 1);
        continue;
      }

      const t = p.life / p.maxLife;
      const flicker = Math.sin(elapsed * p.freq + p.phase) * p.swirl;
      p.vx += flicker * dt;
      p.vy -= 48 * dt; // upward convective buoyancy
      p.x += p.vx * dt;
      p.y += p.vy * dt;

      // Velocity damping for silky licking tongues
      const drag = Math.pow(0.42, dt);
      p.vx *= drag;
      p.vy *= Math.pow(0.68, dt);

      const alpha = (1 - t) * (t < 0.14 ? t / 0.14 : 1) * Math.min(1.15, currentIntensity + 0.12);
      if (alpha <= 0.01) continue;

      const drawSize = p.size * (1 - t * 0.52);
      const sprite =
        t < 0.24 && p.hot
          ? sprites.whiteHot
          : t < 0.52
          ? sprites.gold
          : sprites.orangeRed;

      // Elongate slightly upward along motion vector to read as real flame licks
      const angle = Math.atan2(p.vy, p.vx) + Math.PI * 0.5;
      ctx.save();
      ctx.globalAlpha = Math.min(0.92, alpha);
      ctx.translate(p.x, p.y);
      ctx.rotate(angle);
      ctx.drawImage(sprite, -drawSize * 0.44, -drawSize * 0.72, drawSize * 0.88, drawSize * 1.44);
      ctx.restore();
    }

    // 3. Swirling drifting ember sparks with glowing streak tails
    for (let i = sparks.length - 1; i >= 0; i -= 1) {
      const s = sparks[i];
      s.life += dt;
      if (s.life >= s.maxLife) {
        sparks.splice(i, 1);
        continue;
      }

      const t = s.life / s.maxLife;
      s.prevX = s.x;
      s.prevY = s.y;
      s.vx += Math.sin(elapsed * s.freq + s.phase) * 95 * dt;
      s.vy -= 42 * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;

      const twinkle = 0.6 + 0.4 * Math.sin(elapsed * s.freq * 1.7 + s.phase);
      const alpha = (1 - t * t) * twinkle * Math.min(1.1, currentIntensity + 0.2);
      if (alpha <= 0.02) continue;

      // Glowing streak tail
      ctx.globalAlpha = Math.min(0.85, alpha * 0.8);
      ctx.strokeStyle = 'rgba(255, 198, 76, 0.9)';
      ctx.lineWidth = s.size * 0.75;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(s.prevX, s.prevY);
      ctx.lineTo(s.x, s.y);
      ctx.stroke();

      // Bright ember head
      const d = s.size * 4.4;
      ctx.globalAlpha = Math.min(1, alpha);
      ctx.drawImage(sprites.ember, s.x - d * 0.5, s.y - d * 0.5, d, d);
    }

    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    rafId = window.requestAnimationFrame(tick);
  }

  function start({ initialIntensity = 0 } = {}) {
    measure();
    flames = [];
    sparks = [];
    elapsed = 0;
    currentIntensity = initialIntensity;
    targetIntensity = initialIntensity;

    if (!running) {
      running = true;
      lastTime = performance.now();
      resizeHandler = () => measure();
      window.addEventListener('resize', resizeHandler);
      rafId = window.requestAnimationFrame(tick);
    }
  }

  function setIntensity(value) {
    targetIntensity = Math.max(0, value);
  }

  function burst(count = 60) {
    const flameBurst = Math.round(count * 0.72);
    const sparkBurst = Math.round(count * 0.75);
    for (let i = 0; i < flameBurst && flames.length < MAX_FLAMES + 40; i += 1) {
      spawnFlame({ burstMode: true });
    }
    for (let i = 0; i < sparkBurst && sparks.length < MAX_SPARKS + 40; i += 1) {
      spawnSpark({ burstMode: true });
    }
  }

  function stop() {
    running = false;
    if (rafId !== null) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    }
    if (resizeHandler) {
      window.removeEventListener('resize', resizeHandler);
      resizeHandler = null;
    }
    flames = [];
    sparks = [];
    currentIntensity = 0;
    targetIntensity = 0;
    ctx.clearRect(0, 0, width, height);
  }

  return { start, setIntensity, burst, stop };
}
