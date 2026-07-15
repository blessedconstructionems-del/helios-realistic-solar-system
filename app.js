(() => {
  const data = window.SOLAR_SYSTEM;
  const canvas = document.getElementById("space");
  const ctx = canvas.getContext("2d", { alpha: false });

  const ui = {
    speedRange: document.getElementById("speedRange"),
    speedValue: document.getElementById("speedValue"),
    pauseBtn: document.getElementById("pauseBtn"),
    toggleOrbits: document.getElementById("toggleOrbits"),
    toggleLabels: document.getElementById("toggleLabels"),
    toggleAsteroids: document.getElementById("toggleAsteroids"),
    planetList: document.getElementById("planetList"),
    detailPanel: document.getElementById("detailPanel"),
    detailKicker: document.getElementById("detailKicker"),
    detailTitle: document.getElementById("detailTitle"),
    detailLead: document.getElementById("detailLead"),
    detailStats: document.getElementById("detailStats"),
    closeDetail: document.getElementById("closeDetail"),
    focusBtn: document.getElementById("focusBtn"),
    statusLine: document.getElementById("statusLine"),
    scaleReadout: document.getElementById("scaleReadout"),
    timeReadout: document.getElementById("timeReadout"),
  };

  const state = {
    width: 0,
    height: 0,
    dpr: 1,
    time: 0,
    day: 0,
    speed: 1,
    paused: false,
    showOrbits: true,
    showLabels: true,
    showAsteroids: true,
    selectedId: null,
    focusId: null,
    camera: { x: 0, y: 0, zoom: 1, targetZoom: 1, targetX: 0, targetY: 0 },
    drag: { active: false, moved: false, lastX: 0, lastY: 0 },
    stars: [],
    brightStars: [],
    nebulae: [],
    milkyWay: [],
    asteroids: [],
    meteors: [],
    dust: [],
    reducedMotion: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  };

  const bodies = data.bodies.map((body, index) => ({
    ...body,
    angle: (index * 0.73 + body.distanceAu * 0.4) % (Math.PI * 2),
    spin: Math.random() * Math.PI * 2,
    surfaceSeed: index * 9973 + 42,
  }));

  function hash(n) {
    const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  }

  function resize() {
    state.dpr = Math.min(window.devicePixelRatio || 1, 2);
    state.width = window.innerWidth;
    state.height = window.innerHeight;
    canvas.width = Math.floor(state.width * state.dpr);
    canvas.height = Math.floor(state.height * state.dpr);
    canvas.style.width = `${state.width}px`;
    canvas.style.height = `${state.height}px`;
    ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
    seedField();
  }

  function seedField() {
    const area = state.width * state.height;
    const starCount = Math.floor(area / 1400);
    state.stars = Array.from({ length: starCount }, (_, i) => {
      const layer = hash(i + 1);
      const warm = hash(i + 90);
      return {
        x: hash(i + 11) * state.width,
        y: hash(i + 29) * state.height,
        r: 0.25 + hash(i + 47) * (layer > 0.85 ? 1.8 : 1.1),
        a: 0.25 + hash(i + 63) * 0.75,
        tw: hash(i + 71) * Math.PI * 2,
        layer,
        color:
          warm > 0.88
            ? [255, 210, 170]
            : warm > 0.72
              ? [190, 210, 255]
              : warm < 0.08
                ? [255, 180, 140]
                : [230, 238, 255],
      };
    });

    state.brightStars = Array.from({ length: 28 }, (_, i) => ({
      x: hash(i + 400) * state.width,
      y: hash(i + 500) * state.height,
      r: 1.2 + hash(i + 600) * 1.6,
      a: 0.55 + hash(i + 700) * 0.4,
      tw: hash(i + 800) * Math.PI * 2,
      color: hash(i + 900) > 0.5 ? [255, 245, 220] : [200, 220, 255],
    }));

    // Dense milky-way particle band
    state.milkyWay = Array.from({ length: Math.floor(area / 2200) }, (_, i) => {
      const t = hash(i + 1200);
      const along = (t - 0.5) * 1.35;
      const across = (hash(i + 1300) - 0.5) * (0.08 + Math.abs(along) * 0.04);
      return {
        along,
        across,
        r: 0.4 + hash(i + 1400) * 1.4,
        a: 0.04 + hash(i + 1500) * 0.18,
        hue: 200 + hash(i + 1600) * 80,
        warm: hash(i + 1700),
      };
    });

    state.nebulae = [
      { x: 0.18, y: 0.28, r: 0.42, h: 265, s: 70, l: 45, a: 0.07 },
      { x: 0.72, y: 0.22, r: 0.36, h: 210, s: 80, l: 50, a: 0.06 },
      { x: 0.55, y: 0.68, r: 0.48, h: 300, s: 55, l: 40, a: 0.05 },
      { x: 0.32, y: 0.62, r: 0.3, h: 190, s: 65, l: 48, a: 0.045 },
      { x: 0.84, y: 0.55, r: 0.28, h: 25, s: 70, l: 50, a: 0.03 },
      { x: 0.12, y: 0.75, r: 0.34, h: 230, s: 60, l: 42, a: 0.04 },
    ];

    state.dust = Array.from({ length: 40 }, (_, i) => ({
      x: hash(i + 2000) * state.width,
      y: hash(i + 2100) * state.height,
      r: 50 + hash(i + 2200) * 160,
      hue: 200 + hash(i + 2300) * 90,
      a: 0.012 + hash(i + 2400) * 0.03,
    }));

    state.asteroids = Array.from({ length: 320 }, (_, i) => {
      const a = hash(i + 3000) * Math.PI * 2;
      const dist = 2.05 + hash(i + 3100) * 1.25;
      return {
        a,
        dist,
        r: 0.35 + hash(i + 3200) * 1.5,
        speed: 0.14 + hash(i + 3300) * 0.16,
        shade: 120 + hash(i + 3400) * 90,
        ecc: 0.85 + hash(i + 3500) * 0.25,
      };
    });

    state.meteors = [];
  }

  function bodyPosition(body) {
    const au = data.auPixels * state.camera.zoom;
    const e = body.eccentricity || 0;
    const dist = body.distanceAu * au * (1 - e * Math.cos(body.angle));
    const tilt = body.tilt || 0;
    const x = Math.cos(body.angle) * dist;
    const y = Math.sin(body.angle) * dist * (0.4 + tilt * 0.18);
    return { x, y, dist };
  }

  function worldToScreen(x, y) {
    return {
      x: state.width / 2 + state.camera.x + x,
      y: state.height / 2 + state.camera.y + y,
    };
  }

  function screenToWorld(sx, sy) {
    return {
      x: sx - state.width / 2 - state.camera.x,
      y: sy - state.height / 2 - state.camera.y,
    };
  }

  function sunScreen() {
    return worldToScreen(0, 0);
  }

  function drawBackground() {
    // Deep space base
    const g = ctx.createRadialGradient(
      state.width * 0.48,
      state.height * 0.42,
      0,
      state.width * 0.5,
      state.height * 0.5,
      Math.max(state.width, state.height) * 0.85
    );
    g.addColorStop(0, "#0a1022");
    g.addColorStop(0.28, "#050912");
    g.addColorStop(0.65, "#02040a");
    g.addColorStop(1, "#000000");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, state.width, state.height);

    // Soft nebulae
    for (const n of state.nebulae) {
      const x = n.x * state.width + state.camera.x * 0.015;
      const y = n.y * state.height + state.camera.y * 0.015;
      const r = n.r * Math.max(state.width, state.height);
      const ng = ctx.createRadialGradient(x, y, 0, x, y, r);
      ng.addColorStop(0, `hsla(${n.h}, ${n.s}%, ${n.l}%, ${n.a})`);
      ng.addColorStop(0.45, `hsla(${n.h + 20}, ${n.s - 10}%, ${n.l - 5}%, ${n.a * 0.45})`);
      ng.addColorStop(1, "transparent");
      ctx.fillStyle = ng;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Milky Way band
    ctx.save();
    const cx = state.width * 0.5 + state.camera.x * 0.02;
    const cy = state.height * 0.52 + state.camera.y * 0.02;
    ctx.translate(cx, cy);
    ctx.rotate(-0.42);

    const bandW = Math.max(state.width, state.height) * 1.4;
    const bandH = Math.max(state.width, state.height) * 0.22;
    const band = ctx.createLinearGradient(0, -bandH, 0, bandH);
    band.addColorStop(0, "rgba(40, 50, 100, 0)");
    band.addColorStop(0.35, "rgba(90, 100, 170, 0.05)");
    band.addColorStop(0.48, "rgba(180, 170, 230, 0.11)");
    band.addColorStop(0.52, "rgba(255, 230, 210, 0.09)");
    band.addColorStop(0.65, "rgba(90, 110, 180, 0.05)");
    band.addColorStop(1, "rgba(40, 50, 100, 0)");
    ctx.fillStyle = band;
    ctx.fillRect(-bandW, -bandH, bandW * 2, bandH * 2);

    // Dusty core glow of the galaxy
    const core = ctx.createRadialGradient(bandW * 0.12, 0, 0, bandW * 0.12, 0, bandH * 1.6);
    core.addColorStop(0, "rgba(255, 210, 160, 0.1)");
    core.addColorStop(0.35, "rgba(180, 140, 220, 0.06)");
    core.addColorStop(1, "transparent");
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.ellipse(bandW * 0.12, 0, bandH * 1.8, bandH * 0.7, 0, 0, Math.PI * 2);
    ctx.fill();

    for (const p of state.milkyWay) {
      const x = p.along * bandW;
      const y = p.across * bandW;
      const falloff = Math.exp(-Math.abs(p.across) * 28) * Math.exp(-Math.abs(p.along) * 0.6);
      if (falloff < 0.02) continue;
      const col =
        p.warm > 0.82
          ? `rgba(255, 220, 180, ${p.a * falloff})`
          : p.warm < 0.15
            ? `rgba(160, 190, 255, ${p.a * falloff})`
            : `hsla(${p.hue}, 40%, 80%, ${p.a * falloff})`;
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(x, y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Soft dust blobs
    for (const cloud of state.dust) {
      const x = cloud.x + state.camera.x * 0.01;
      const y = cloud.y + state.camera.y * 0.01;
      const cg = ctx.createRadialGradient(x, y, 0, x, y, cloud.r);
      cg.addColorStop(0, `hsla(${cloud.hue}, 70%, 60%, ${cloud.a})`);
      cg.addColorStop(1, "transparent");
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.arc(x, y, cloud.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Stars with parallax + twinkle
    for (const star of state.stars) {
      const pulse = state.reducedMotion
        ? 1
        : 0.7 + Math.sin(state.time * (1.1 + star.layer) + star.tw) * 0.3;
      const sx = (star.x + state.camera.x * star.layer * 0.06 + state.width * 4) % state.width;
      const sy = (star.y + state.camera.y * star.layer * 0.06 + state.height * 4) % state.height;
      const a = star.a * pulse;
      ctx.fillStyle = `rgba(${star.color[0]}, ${star.color[1]}, ${star.color[2]}, ${a})`;
      ctx.beginPath();
      ctx.arc(sx, sy, star.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Bright stars with cross flares
    for (const star of state.brightStars) {
      const pulse = state.reducedMotion
        ? 1
        : 0.75 + Math.sin(state.time * 1.6 + star.tw) * 0.25;
      const sx = (star.x + state.camera.x * 0.03 + state.width * 4) % state.width;
      const sy = (star.y + state.camera.y * 0.03 + state.height * 4) % state.height;
      const [r, g, b] = star.color;
      const glow = ctx.createRadialGradient(sx, sy, 0, sx, sy, star.r * 6);
      glow.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${0.35 * pulse})`);
      glow.addColorStop(0.4, `rgba(${r}, ${g}, ${b}, ${0.08 * pulse})`);
      glow.addColorStop(1, "transparent");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(sx, sy, star.r * 6, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${0.18 * pulse})`;
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.moveTo(sx - star.r * 5, sy);
      ctx.lineTo(sx + star.r * 5, sy);
      ctx.moveTo(sx, sy - star.r * 5);
      ctx.lineTo(sx, sy + star.r * 5);
      ctx.stroke();

      ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${star.a * pulse})`;
      ctx.beginPath();
      ctx.arc(sx, sy, star.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Occasional meteors
    for (const m of state.meteors) {
      const alpha = Math.min(1, m.life * 2) * Math.min(1, (1 - m.life) * 3);
      const grad = ctx.createLinearGradient(m.x, m.y, m.x - m.vx * 12, m.y - m.vy * 12);
      grad.addColorStop(0, `rgba(255, 250, 240, ${0.9 * alpha})`);
      grad.addColorStop(1, "transparent");
      ctx.strokeStyle = grad;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(m.x, m.y);
      ctx.lineTo(m.x - m.vx * 12, m.y - m.vy * 12);
      ctx.stroke();
    }
  }

  function drawOrbit(body) {
    if (!body.distanceAu) return;
    const au = data.auPixels * state.camera.zoom;
    const rx = body.distanceAu * au;
    const ry = rx * (0.4 + (body.tilt || 0) * 0.18);
    const center = sunScreen();

    ctx.beginPath();
    ctx.ellipse(center.x, center.y, rx, ry, 0, 0, Math.PI * 2);
    const og = ctx.createRadialGradient(center.x, center.y, rx * 0.2, center.x, center.y, rx);
    og.addColorStop(0, "rgba(180, 200, 255, 0.03)");
    og.addColorStop(1, "rgba(180, 200, 255, 0.16)");
    ctx.strokeStyle = state.selectedId === body.id ? "rgba(160, 210, 255, 0.4)" : "rgba(160, 185, 230, 0.12)";
    ctx.lineWidth = state.selectedId === body.id ? 1.4 : 1;
    ctx.stroke();
  }

  function drawAsteroidBelt() {
    if (!state.showAsteroids) return;
    const au = data.auPixels * state.camera.zoom;
    const sun = sunScreen();

    // Soft belt haze
    ctx.save();
    ctx.translate(sun.x, sun.y);
    ctx.scale(1, 0.4);
    const mid = 2.65 * au;
    const haze = ctx.createRadialGradient(0, 0, 2.0 * au, 0, 0, 3.4 * au);
    haze.addColorStop(0, "transparent");
    haze.addColorStop(0.4, "rgba(180, 170, 150, 0.05)");
    haze.addColorStop(0.7, "rgba(160, 150, 130, 0.08)");
    haze.addColorStop(1, "transparent");
    ctx.fillStyle = haze;
    ctx.beginPath();
    ctx.arc(0, 0, 3.4 * au, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    for (const rock of state.asteroids) {
      const dist = rock.dist * au;
      const x = Math.cos(rock.a) * dist;
      const y = Math.sin(rock.a) * dist * 0.4 * rock.ecc;
      const p = worldToScreen(x, y);

      // Light from sun
      const lit = 0.45 + 0.55 * Math.max(0, Math.cos(rock.a));
      const s = rock.shade;
      ctx.beginPath();
      ctx.fillStyle = `rgba(${s * lit + 30}, ${s * lit * 0.95 + 20}, ${s * lit * 0.85 + 10}, 0.85)`;
      ctx.arc(p.x, p.y, rock.r * Math.max(0.65, state.camera.zoom * 0.85), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function lightDirFromSun(px, py) {
    const sun = sunScreen();
    const dx = sun.x - px;
    const dy = sun.y - py;
    const len = Math.hypot(dx, dy) || 1;
    return { x: dx / len, y: dy / len, dist: len };
  }

  function drawSun(body, p, radius) {
    const pulse = state.reducedMotion ? 1 : 0.92 + Math.sin(state.time * 1.3) * 0.08;
    const r = radius * pulse;

    // Outer corona layers
    for (let i = 5; i >= 1; i--) {
      const gr = ctx.createRadialGradient(p.x, p.y, r * 0.3, p.x, p.y, r * (2.2 + i * 1.1));
      gr.addColorStop(0, `rgba(255, 200, 80, ${0.08 / i})`);
      gr.addColorStop(0.35, `rgba(255, 140, 40, ${0.05 / i})`);
      gr.addColorStop(0.7, `rgba(255, 80, 20, ${0.02 / i})`);
      gr.addColorStop(1, "transparent");
      ctx.fillStyle = gr;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r * (2.2 + i * 1.1), 0, Math.PI * 2);
      ctx.fill();
    }

    // Lens bloom
    const bloom = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 8);
    bloom.addColorStop(0, "rgba(255, 230, 160, 0.45)");
    bloom.addColorStop(0.15, "rgba(255, 180, 70, 0.22)");
    bloom.addColorStop(0.4, "rgba(255, 120, 30, 0.08)");
    bloom.addColorStop(1, "transparent");
    ctx.fillStyle = bloom;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r * 8, 0, Math.PI * 2);
    ctx.fill();

    // Soft radial rays
    if (!state.reducedMotion) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(state.time * 0.05);
      for (let i = 0; i < 12; i++) {
        const ang = (i / 12) * Math.PI * 2;
        const len = r * (4 + Math.sin(state.time * 2 + i) * 1.2);
        ctx.rotate(ang);
        const ray = ctx.createLinearGradient(0, 0, len, 0);
        ray.addColorStop(0, "rgba(255, 220, 120, 0.12)");
        ray.addColorStop(1, "transparent");
        ctx.strokeStyle = ray;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(r * 0.8, 0);
        ctx.lineTo(len, 0);
        ctx.stroke();
        ctx.rotate(-ang);
      }
      ctx.restore();
    }

    // Photosphere
    const core = ctx.createRadialGradient(
      p.x - r * 0.15,
      p.y - r * 0.18,
      r * 0.05,
      p.x,
      p.y,
      r
    );
    core.addColorStop(0, "#fffdf2");
    core.addColorStop(0.2, "#ffe9a8");
    core.addColorStop(0.5, "#ffc24a");
    core.addColorStop(0.8, "#ff8a1a");
    core.addColorStop(1, "#e04a00");
    ctx.beginPath();
    ctx.fillStyle = core;
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fill();

    // Granulation / surface noise
    ctx.save();
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.clip();
    for (let i = 0; i < 40; i++) {
      const a = hash(body.surfaceSeed + i * 3) * Math.PI * 2 + state.time * 0.15;
      const d = hash(body.surfaceSeed + i * 5) * r * 0.85;
      const sx = p.x + Math.cos(a) * d;
      const sy = p.y + Math.sin(a) * d * 0.9;
      const sr = r * (0.04 + hash(body.surfaceSeed + i * 7) * 0.1);
      ctx.fillStyle = `rgba(255, 140, 40, ${0.05 + hash(body.surfaceSeed + i) * 0.08})`;
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }
    // Limb darkening ring
    const limb = ctx.createRadialGradient(p.x, p.y, r * 0.55, p.x, p.y, r);
    limb.addColorStop(0, "transparent");
    limb.addColorStop(1, "rgba(120, 30, 0, 0.35)");
    ctx.fillStyle = limb;
    ctx.fillRect(p.x - r, p.y - r, r * 2, r * 2);
    ctx.restore();
  }

  function drawRings(body, p, radius, behind) {
    if (!body.rings) return;
    const tilt = body.rings.tilt || 0.35;
    const light = lightDirFromSun(p.x, p.y);

    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(tilt * 0.15);
    ctx.scale(1, 0.32 + Math.abs(Math.sin(tilt)) * 0.08);

    const inner = radius * body.rings.inner;
    const outer = radius * body.rings.outer;

    // Only draw half based on depth for proper occlusion feel
    const start = behind ? Math.PI : 0;
    const end = behind ? Math.PI * 2 : Math.PI;

    // Multiple ring bands
    const bands = [
      { i: 0.0, o: 0.18, a: 0.25 },
      { i: 0.2, o: 0.42, a: 0.55 },
      { i: 0.45, o: 0.52, a: 0.15 }, // cassini-like gap softer
      { i: 0.55, o: 0.78, a: 0.7 },
      { i: 0.8, o: 0.88, a: 0.22 },
      { i: 0.9, o: 1.0, a: 0.4 },
    ];

    for (const band of bands) {
      const bi = inner + (outer - inner) * band.i;
      const bo = inner + (outer - inner) * band.o;
      const ring = ctx.createRadialGradient(0, 0, bi, 0, 0, bo);
      const base = body.rings.color || "rgba(220, 205, 170, 0.55)";
      ring.addColorStop(0, "transparent");
      ring.addColorStop(0.2, base.replace(/[\d.]+\)$/, `${band.a * 0.4})`));
      ring.addColorStop(0.5, base.replace(/[\d.]+\)$/, `${band.a})`));
      ring.addColorStop(0.85, base.replace(/[\d.]+\)$/, `${band.a * 0.5})`));
      ring.addColorStop(1, "transparent");

      ctx.beginPath();
      ctx.fillStyle = ring;
      ctx.arc(0, 0, bo, start, end);
      ctx.arc(0, 0, bi, end, start, true);
      ctx.fill("evenodd");
    }

    // Specular edge lit by sun
    const lit = 0.4 + 0.6 * Math.max(0, -light.x);
    ctx.strokeStyle = `rgba(255, 245, 220, ${0.08 * lit})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(0, 0, outer * 0.92, start, end);
    ctx.stroke();

    ctx.restore();
  }

  function drawPlanetSurface(body, p, radius, light) {
    const lx = p.x - light.x * radius * 0.35;
    const ly = p.y - light.y * radius * 0.35;

    // Base sphere
    const bodyGrad = ctx.createRadialGradient(lx, ly, radius * 0.05, p.x, p.y, radius);
    bodyGrad.addColorStop(0, body.core || lighten(body.color, 0.35));
    bodyGrad.addColorStop(0.45, body.color);
    bodyGrad.addColorStop(0.85, body.atmosphere || shade(body.color, 0.55));
    bodyGrad.addColorStop(1, shade(body.color, 0.25));

    ctx.beginPath();
    ctx.fillStyle = bodyGrad;
    ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.beginPath();
    ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
    ctx.clip();

    // Spin-based feature offset
    const spinX = Math.cos(body.spin) * radius * 0.15;
    const spinY = Math.sin(body.spin * 0.7) * radius * 0.08;

    if (body.cratered) {
      for (let i = 0; i < 18; i++) {
        const a = hash(body.surfaceSeed + i) * Math.PI * 2 + body.spin * 0.3;
        const d = hash(body.surfaceSeed + i + 40) * radius * 0.75;
        const cx = p.x + Math.cos(a) * d + spinX * 0.3;
        const cy = p.y + Math.sin(a) * d * 0.9;
        const cr = radius * (0.04 + hash(body.surfaceSeed + i + 80) * 0.12);
        ctx.beginPath();
        ctx.fillStyle = `rgba(40, 35, 30, ${0.12 + hash(body.surfaceSeed + i) * 0.15})`;
        ctx.arc(cx, cy, cr, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.strokeStyle = "rgba(255,255,255,0.06)";
        ctx.lineWidth = 1;
        ctx.arc(cx - cr * 0.15, cy - cr * 0.15, cr * 0.7, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    if (body.cloudy || body.id === "venus") {
      for (let i = -4; i <= 4; i++) {
        ctx.beginPath();
        ctx.strokeStyle = `rgba(255, 240, 200, ${0.05 + (i % 2 === 0 ? 0.05 : 0)})`;
        ctx.lineWidth = radius * 0.14;
        const y = p.y + i * radius * 0.18 + Math.sin(body.spin + i) * 2;
        ctx.moveTo(p.x - radius, y);
        ctx.bezierCurveTo(
          p.x - radius * 0.3,
          y + 3 + spinY,
          p.x + radius * 0.3,
          y - 3 - spinY,
          p.x + radius,
          y
        );
        ctx.stroke();
      }
    }

    if (body.earthlike) {
      // Continents
      const lands = [
        [-0.25, -0.15, 0.38, 0.28, 0.5],
        [0.22, 0.1, 0.3, 0.22, -0.4],
        [-0.05, 0.28, 0.22, 0.14, 0.8],
        [0.3, -0.28, 0.18, 0.12, -0.2],
        [-0.35, 0.15, 0.16, 0.2, 0.3],
      ];
      for (const [ox, oy, rw, rh, rot] of lands) {
        ctx.save();
        ctx.translate(p.x + ox * radius + spinX, p.y + oy * radius + spinY);
        ctx.rotate(rot + body.spin * 0.15);
        ctx.beginPath();
        ctx.fillStyle = "rgba(46, 120, 70, 0.72)";
        ctx.ellipse(0, 0, radius * rw, radius * rh, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.fillStyle = "rgba(90, 150, 70, 0.25)";
        ctx.ellipse(-radius * rw * 0.15, -radius * rh * 0.1, radius * rw * 0.5, radius * rh * 0.45, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Polar ice
      ctx.beginPath();
      ctx.fillStyle = "rgba(240, 248, 255, 0.55)";
      ctx.ellipse(p.x, p.y - radius * 0.82, radius * 0.38, radius * 0.16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(p.x, p.y + radius * 0.84, radius * 0.32, radius * 0.13, 0, 0, Math.PI * 2);
      ctx.fill();

      // Cloud wisps
      for (let i = 0; i < 6; i++) {
        const a = hash(body.surfaceSeed + i + 200) * Math.PI * 2 + body.spin * 0.5;
        const d = hash(body.surfaceSeed + i + 220) * radius * 0.55;
        ctx.beginPath();
        ctx.fillStyle = `rgba(255,255,255,${0.12 + hash(body.surfaceSeed + i) * 0.12})`;
        ctx.ellipse(
          p.x + Math.cos(a) * d,
          p.y + Math.sin(a) * d * 0.7,
          radius * (0.12 + hash(body.surfaceSeed + i + 240) * 0.14),
          radius * 0.05,
          a,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }
    }

    if (body.dusty || body.id === "mars") {
      // Darker highlands
      for (let i = 0; i < 10; i++) {
        const a = hash(body.surfaceSeed + i + 300) * Math.PI * 2 + body.spin * 0.2;
        const d = hash(body.surfaceSeed + i + 320) * radius * 0.7;
        ctx.beginPath();
        ctx.fillStyle = `rgba(80, 30, 15, ${0.1 + hash(body.surfaceSeed + i) * 0.12})`;
        ctx.ellipse(
          p.x + Math.cos(a) * d,
          p.y + Math.sin(a) * d * 0.85,
          radius * (0.1 + hash(body.surfaceSeed + i + 340) * 0.15),
          radius * (0.06 + hash(body.surfaceSeed + i + 360) * 0.08),
          a,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }
      // Polar caps
      ctx.beginPath();
      ctx.fillStyle = "rgba(255, 245, 240, 0.55)";
      ctx.ellipse(p.x, p.y - radius * 0.78, radius * 0.28, radius * 0.14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.fillStyle = "rgba(255, 245, 240, 0.35)";
      ctx.ellipse(p.x, p.y + radius * 0.8, radius * 0.2, radius * 0.1, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    if (body.bands) {
      const bandCount = body.paleBands ? 7 : 9;
      for (let i = -bandCount; i <= bandCount; i++) {
        const y = p.y + i * radius * (0.1 + (body.paleBands ? 0.01 : 0)) + Math.sin(body.spin * 0.5 + i) * 1.5;
        const alpha = body.paleBands
          ? 0.04 + (Math.abs(i) % 2) * 0.04
          : 0.07 + (Math.abs(i) % 2) * 0.07;
        ctx.beginPath();
        ctx.strokeStyle = body.paleBands
          ? `rgba(160, 120, 60, ${alpha})`
          : `rgba(90, 50, 25, ${alpha})`;
        ctx.lineWidth = radius * (0.08 + (Math.abs(i) % 3) * 0.02);
        ctx.moveTo(p.x - radius, y);
        ctx.bezierCurveTo(
          p.x - radius * 0.4,
          y + Math.sin(i + body.spin) * 3,
          p.x + radius * 0.4,
          y - Math.sin(i + body.spin) * 3,
          p.x + radius,
          y
        );
        ctx.stroke();
      }

      if (body.id === "jupiter") {
        // Great Red Spot
        const spotX = p.x + radius * 0.28 + Math.cos(body.spin) * radius * 0.08;
        const spotY = p.y + radius * 0.2;
        const spot = ctx.createRadialGradient(spotX, spotY, 0, spotX, spotY, radius * 0.32);
        spot.addColorStop(0, "rgba(200, 80, 50, 0.65)");
        spot.addColorStop(0.55, "rgba(180, 70, 40, 0.4)");
        spot.addColorStop(1, "transparent");
        ctx.fillStyle = spot;
        ctx.beginPath();
        ctx.ellipse(spotX, spotY, radius * 0.3, radius * 0.16, -0.25, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    if (body.stormy || body.id === "neptune") {
      // Dark storm
      const sx = p.x + radius * 0.2 + Math.cos(body.spin) * radius * 0.1;
      const sy = p.y + radius * 0.1;
      const storm = ctx.createRadialGradient(sx, sy, 0, sx, sy, radius * 0.28);
      storm.addColorStop(0, "rgba(10, 20, 60, 0.55)");
      storm.addColorStop(1, "transparent");
      ctx.fillStyle = storm;
      ctx.beginPath();
      ctx.ellipse(sx, sy, radius * 0.26, radius * 0.14, 0.2, 0, Math.PI * 2);
      ctx.fill();

      // High-altitude streaks
      for (let i = -3; i <= 3; i++) {
        ctx.beginPath();
        ctx.strokeStyle = `rgba(180, 210, 255, ${0.05 + (i % 2 === 0 ? 0.04 : 0)})`;
        ctx.lineWidth = radius * 0.06;
        const y = p.y + i * radius * 0.18;
        ctx.moveTo(p.x - radius, y);
        ctx.quadraticCurveTo(p.x, y + Math.sin(body.spin + i) * 2, p.x + radius, y);
        ctx.stroke();
      }
    }

    // Night side / terminator from sun direction
    const darkX = p.x + light.x * radius * 0.15;
    const darkY = p.y + light.y * radius * 0.15;
    const shadeGrad = ctx.createRadialGradient(
      p.x - light.x * radius * 0.55,
      p.y - light.y * radius * 0.55,
      radius * 0.15,
      darkX,
      darkY,
      radius * 1.15
    );
    shadeGrad.addColorStop(0, "rgba(0,0,0,0)");
    shadeGrad.addColorStop(0.45, "rgba(0,0,0,0.05)");
    shadeGrad.addColorStop(0.72, "rgba(0,0,0,0.35)");
    shadeGrad.addColorStop(1, "rgba(0,0,0,0.72)");
    ctx.fillStyle = shadeGrad;
    ctx.fillRect(p.x - radius, p.y - radius, radius * 2, radius * 2);

    // Specular highlight
    const spec = ctx.createRadialGradient(
      p.x - light.x * radius * 0.4,
      p.y - light.y * radius * 0.4,
      0,
      p.x - light.x * radius * 0.4,
      p.y - light.y * radius * 0.4,
      radius * 0.55
    );
    spec.addColorStop(0, "rgba(255,255,255,0.28)");
    spec.addColorStop(0.35, "rgba(255,255,255,0.08)");
    spec.addColorStop(1, "transparent");
    ctx.fillStyle = spec;
    ctx.beginPath();
    ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

    // Atmospheric rim glow
    if (body.haze || body.earthlike || body.id === "venus" || body.id === "mars") {
      const hazeColor = body.haze || "rgba(140, 190, 255, 0.35)";
      const halo = ctx.createRadialGradient(p.x, p.y, radius * 0.82, p.x, p.y, radius * 1.45);
      halo.addColorStop(0, "transparent");
      halo.addColorStop(0.55, hazeColor.replace(/[\d.]+\)$/, "0.08)"));
      halo.addColorStop(0.85, hazeColor.replace(/[\d.]+\)$/, "0.22)"));
      halo.addColorStop(1, "transparent");
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(p.x, p.y, radius * 1.45, 0, Math.PI * 2);
      ctx.fill();

      // Thin bright limb on sunlit edge
      ctx.save();
      ctx.beginPath();
      ctx.arc(p.x, p.y, radius * 1.02, 0, Math.PI * 2);
      ctx.strokeStyle = hazeColor.replace(/[\d.]+\)$/, "0.35)");
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawMoon(body, p, radius) {
    if (!body.moons || body.id !== "earth") return;
    const moonR = Math.max(1.4, radius * 0.27);
    const orbitR = radius * 2.4;
    const ang = body.spin * 1.3 + state.time * 0.4;
    const mx = p.x + Math.cos(ang) * orbitR;
    const my = p.y + Math.sin(ang) * orbitR * 0.45;
    const light = lightDirFromSun(mx, my);

    // Tiny orbit hint
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, orbitR, orbitR * 0.45, 0, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(200, 210, 230, 0.08)";
    ctx.lineWidth = 1;
    ctx.stroke();

    const g = ctx.createRadialGradient(
      mx - light.x * moonR * 0.4,
      my - light.y * moonR * 0.4,
      moonR * 0.1,
      mx,
      my,
      moonR
    );
    g.addColorStop(0, "#f0eee8");
    g.addColorStop(0.5, "#c8c4b8");
    g.addColorStop(1, "#6a665c");
    ctx.beginPath();
    ctx.fillStyle = g;
    ctx.arc(mx, my, moonR, 0, Math.PI * 2);
    ctx.fill();

    const shade = ctx.createRadialGradient(
      mx - light.x * moonR * 0.5,
      my - light.y * moonR * 0.5,
      moonR * 0.2,
      mx,
      my,
      moonR
    );
    shade.addColorStop(0, "transparent");
    shade.addColorStop(1, "rgba(0,0,0,0.55)");
    ctx.fillStyle = shade;
    ctx.beginPath();
    ctx.arc(mx, my, moonR, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawBody(body) {
    const pos = bodyPosition(body);
    const p = worldToScreen(pos.x, pos.y);
    const scale = Math.max(0.7, Math.min(1.8, state.camera.zoom));
    const radius = body.radius * scale;
    const selected = state.selectedId === body.id;
    const light = lightDirFromSun(p.x, p.y);

    if (body.id === "sun") {
      drawSun(body, p, radius);
      body._screen = { x: p.x, y: p.y, r: radius };
      if (state.showLabels) drawLabel(body, p, radius, selected);
      return;
    }

    // Soft selection ring
    if (selected) {
      ctx.beginPath();
      ctx.strokeStyle = "rgba(150, 210, 255, 0.7)";
      ctx.lineWidth = 1.5;
      ctx.setLineDash([5, 5]);
      ctx.arc(p.x, p.y, radius + 10, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      const selGlow = ctx.createRadialGradient(p.x, p.y, radius, p.x, p.y, radius + 28);
      selGlow.addColorStop(0, "rgba(120, 190, 255, 0.12)");
      selGlow.addColorStop(1, "transparent");
      ctx.fillStyle = selGlow;
      ctx.beginPath();
      ctx.arc(p.x, p.y, radius + 28, 0, Math.PI * 2);
      ctx.fill();
    }

    // Rings behind planet
    if (body.rings) drawRings(body, p, radius, true);

    drawPlanetSurface(body, p, radius, light);

    // Rings in front
    if (body.rings) drawRings(body, p, radius, false);

    drawMoon(body, p, radius);

    // Cast soft light bloom toward sunlit side for gas giants
    if (body.bands || body.stormy) {
      const bloom = ctx.createRadialGradient(p.x, p.y, radius * 0.5, p.x, p.y, radius * 2.2);
      bloom.addColorStop(0, "transparent");
      bloom.addColorStop(0.6, `rgba(255, 220, 160, 0.02)`);
      bloom.addColorStop(1, "transparent");
      ctx.fillStyle = bloom;
      ctx.beginPath();
      ctx.arc(p.x, p.y, radius * 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    if (state.showLabels) drawLabel(body, p, radius, selected);

    body._screen = { x: p.x, y: p.y, r: radius };
  }

  function drawLabel(body, p, radius, selected) {
    if (!body.distanceAu && body.id !== "sun") return;
    const offsetIndex = bodies.findIndex((b) => b.id === body.id);
    const side = offsetIndex % 2 === 0 ? 1 : -1;
    const labelX = p.x + side * Math.min(16, radius * 0.2);
    const labelY = p.y + radius + 16 + (offsetIndex % 3) * 2;

    ctx.font = `${selected ? 600 : 500} 12px Avenir Next, Segoe UI, sans-serif`;
    ctx.textAlign = "center";
    ctx.lineWidth = 3;
    ctx.strokeStyle = "rgba(0,0,0,0.55)";
    ctx.strokeText(body.name, labelX, labelY);
    ctx.fillStyle = selected ? "#f2f7ff" : "rgba(200, 215, 240, 0.82)";
    ctx.fillText(body.name, labelX, labelY);
  }

  function lighten(hex, amount) {
    const { r, g, b } = hexToRgb(hex);
    return `rgb(${Math.round(r + (255 - r) * amount)}, ${Math.round(g + (255 - g) * amount)}, ${Math.round(b + (255 - b) * amount)})`;
  }

  function shade(hex, amount) {
    const { r, g, b } = hexToRgb(hex);
    return `rgb(${Math.round(r * amount)}, ${Math.round(g * amount)}, ${Math.round(b * amount)})`;
  }

  function hexToRgb(hex) {
    const clean = hex.replace("#", "");
    const full =
      clean.length === 3
        ? clean
            .split("")
            .map((c) => c + c)
            .join("")
        : clean;
    const num = parseInt(full, 16);
    return {
      r: (num >> 16) & 255,
      g: (num >> 8) & 255,
      b: num & 255,
    };
  }

  function spawnMeteor() {
    if (state.meteors.length > 3) return;
    const edge = Math.floor(Math.random() * 4);
    let x, y, vx, vy;
    if (edge === 0) {
      x = Math.random() * state.width;
      y = -10;
      vx = (Math.random() - 0.3) * 6;
      vy = 4 + Math.random() * 5;
    } else if (edge === 1) {
      x = state.width + 10;
      y = Math.random() * state.height * 0.5;
      vx = -(4 + Math.random() * 5);
      vy = 2 + Math.random() * 4;
    } else {
      x = Math.random() * state.width;
      y = Math.random() * state.height * 0.4;
      vx = 3 + Math.random() * 5;
      vy = 3 + Math.random() * 4;
    }
    state.meteors.push({ x, y, vx, vy, life: 1 });
  }

  function update(dt) {
    if (!state.paused && !state.reducedMotion) {
      state.day += dt * 24 * state.speed;
      for (const body of bodies) {
        if (!body.orbitDays) continue;
        const omega = (Math.PI * 2) / body.orbitDays;
        body.angle += omega * dt * 24 * state.speed;
        body.spin += dt * (0.35 + 1 / Math.max(body.radius, 1));
      }
      for (const rock of state.asteroids) {
        rock.a += rock.speed * dt * 0.02 * state.speed;
      }

      if (Math.random() < dt * 0.12) spawnMeteor();
      for (let i = state.meteors.length - 1; i >= 0; i--) {
        const m = state.meteors[i];
        m.x += m.vx;
        m.y += m.vy;
        m.life -= dt * 0.55;
        if (m.life <= 0) state.meteors.splice(i, 1);
      }
    }

    state.camera.zoom += (state.camera.targetZoom - state.camera.zoom) * Math.min(1, dt * 6);
    state.camera.x += (state.camera.targetX - state.camera.x) * Math.min(1, dt * 5);
    state.camera.y += (state.camera.targetY - state.camera.y) * Math.min(1, dt * 5);

    if (state.focusId) {
      const body = bodies.find((b) => b.id === state.focusId);
      if (body) {
        const pos = bodyPosition(body);
        state.camera.targetX = -pos.x;
        state.camera.targetY = -pos.y;
      }
    }

    ui.timeReadout.textContent = `Day ${Math.floor(state.day).toLocaleString()}`;
    ui.scaleReadout.textContent = `${(1 / state.camera.zoom).toFixed(2)}× field`;
  }

  function render() {
    drawBackground();

    // Subtle sun glare across the field
    const sun = sunScreen();
    const glare = ctx.createRadialGradient(sun.x, sun.y, 0, sun.x, sun.y, Math.max(state.width, state.height) * 0.55);
    glare.addColorStop(0, "rgba(255, 200, 100, 0.04)");
    glare.addColorStop(0.3, "rgba(255, 160, 60, 0.015)");
    glare.addColorStop(1, "transparent");
    ctx.fillStyle = glare;
    ctx.fillRect(0, 0, state.width, state.height);

    if (state.showOrbits) {
      for (const body of bodies) drawOrbit(body);
    }

    drawAsteroidBelt();

    const ordered = [...bodies].sort((a, b) => bodyPosition(a).y - bodyPosition(b).y);
    for (const body of ordered) drawBody(body);

    // Cinematic vignette
    const vig = ctx.createRadialGradient(
      state.width / 2,
      state.height / 2,
      Math.min(state.width, state.height) * 0.28,
      state.width / 2,
      state.height / 2,
      Math.max(state.width, state.height) * 0.78
    );
    vig.addColorStop(0, "rgba(0,0,0,0)");
    vig.addColorStop(0.65, "rgba(0,0,0,0.15)");
    vig.addColorStop(1, "rgba(0,0,0,0.62)");
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, state.width, state.height);
  }

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    state.time += dt;
    update(dt);
    render();
    requestAnimationFrame(frame);
  }

  function pickBody(sx, sy) {
    let hit = null;
    let best = Infinity;
    for (const body of bodies) {
      if (!body._screen) continue;
      const dx = sx - body._screen.x;
      const dy = sy - body._screen.y;
      const dist = Math.hypot(dx, dy);
      const threshold = Math.max(body._screen.r + 10, 16);
      if (dist <= threshold && dist < best) {
        best = dist;
        hit = body;
      }
    }
    return hit;
  }

  function selectBody(body, { focus = false } = {}) {
    if (!body) {
      state.selectedId = null;
      ui.detailPanel.hidden = true;
      ui.statusLine.textContent = "Sol system · live simulation";
      syncList();
      return;
    }

    state.selectedId = body.id;
    ui.detailPanel.hidden = false;
    ui.detailKicker.textContent = body.kind;
    ui.detailTitle.textContent = body.name;
    ui.detailLead.textContent = body.blurb;
    ui.detailStats.innerHTML = Object.entries(body.facts)
      .map(
        ([key, value]) => `
        <div>
          <dt>${labelize(key)}</dt>
          <dd>${value}</dd>
        </div>`
      )
      .join("");
    ui.statusLine.textContent = `${body.name} · ${body.kind.toLowerCase()}`;
    syncList();

    if (focus) focusBody(body);
  }

  function focusBody(body) {
    state.focusId = body.id;
    const base =
      body.id === "sun" ? 0.55 : body.distanceAu < 2 ? 1.55 : body.distanceAu < 10 ? 0.75 : 0.4;
    state.camera.targetZoom = clamp(base, 0.18, 2.8);
    const pos = bodyPosition(body);
    state.camera.targetX = -pos.x;
    state.camera.targetY = -pos.y;
  }

  function labelize(key) {
    return key.replace(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase());
  }

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function syncList() {
    for (const btn of ui.planetList.querySelectorAll(".planet-item")) {
      const active = btn.dataset.id === state.selectedId;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-selected", String(active));
    }
  }

  function buildList() {
    ui.planetList.innerHTML = bodies
      .map(
        (body) => `
      <button type="button" class="planet-item" role="option" data-id="${body.id}" aria-selected="false">
        <span class="planet-swatch" style="background:${body.color}; color:${body.color}"></span>
        <span class="planet-name">${body.name}</span>
        <span class="planet-meta">${body.distanceAu ? body.distanceAu + " AU" : "center"}</span>
      </button>`
      )
      .join("");

    ui.planetList.addEventListener("click", (event) => {
      const btn = event.target.closest(".planet-item");
      if (!btn) return;
      const body = bodies.find((b) => b.id === btn.dataset.id);
      selectBody(body, { focus: true });
    });
  }

  canvas.addEventListener("pointerdown", (event) => {
    state.drag.active = true;
    state.drag.moved = false;
    state.drag.lastX = event.clientX;
    state.drag.lastY = event.clientY;
    canvas.setPointerCapture(event.pointerId);
    canvas.classList.add("is-dragging");
  });

  canvas.addEventListener("pointermove", (event) => {
    if (!state.drag.active) return;
    const dx = event.clientX - state.drag.lastX;
    const dy = event.clientY - state.drag.lastY;
    if (Math.hypot(dx, dy) > 3) state.drag.moved = true;
    state.drag.lastX = event.clientX;
    state.drag.lastY = event.clientY;
    state.focusId = null;
    state.camera.targetX += dx;
    state.camera.targetY += dy;
    state.camera.x += dx;
    state.camera.y += dy;
  });

  function endDrag(event) {
    if (!state.drag.active) return;
    state.drag.active = false;
    canvas.classList.remove("is-dragging");
    try {
      canvas.releasePointerCapture(event.pointerId);
    } catch (_) {
      /* ignore */
    }
    if (!state.drag.moved) {
      const hit = pickBody(event.clientX, event.clientY);
      selectBody(hit);
    }
  }

  canvas.addEventListener("pointerup", endDrag);
  canvas.addEventListener("pointercancel", endDrag);

  canvas.addEventListener(
    "wheel",
    (event) => {
      event.preventDefault();
      const factor = Math.exp(-event.deltaY * 0.0012);
      const next = clamp(state.camera.targetZoom * factor, 0.16, 3.2);
      const before = screenToWorld(event.clientX, event.clientY);
      state.camera.targetZoom = next;
      const ratio = next / Math.max(state.camera.zoom, 0.0001);
      state.camera.targetX = state.camera.x - before.x * (ratio - 1) * 0.35;
      state.camera.targetY = state.camera.y - before.y * (ratio - 1) * 0.35;
      state.focusId = null;
    },
    { passive: false }
  );

  ui.speedRange.addEventListener("input", () => {
    state.speed = Number(ui.speedRange.value);
    ui.speedValue.textContent = `${state.speed.toFixed(1)}×`;
  });

  ui.pauseBtn.addEventListener("click", () => {
    state.paused = !state.paused;
    ui.pauseBtn.textContent = state.paused ? "Resume" : "Pause";
    ui.pauseBtn.setAttribute("aria-pressed", String(state.paused));
  });

  ui.toggleOrbits.addEventListener("change", () => {
    state.showOrbits = ui.toggleOrbits.checked;
  });
  ui.toggleLabels.addEventListener("change", () => {
    state.showLabels = ui.toggleLabels.checked;
  });
  ui.toggleAsteroids.addEventListener("change", () => {
    state.showAsteroids = ui.toggleAsteroids.checked;
  });

  ui.closeDetail.addEventListener("click", () => selectBody(null));
  ui.focusBtn.addEventListener("click", () => {
    const body = bodies.find((b) => b.id === state.selectedId);
    if (body) focusBody(body);
  });

  window.addEventListener("keydown", (event) => {
    if (event.key === "Escape") selectBody(null);
    if (event.key === " " && event.target === document.body) {
      event.preventDefault();
      ui.pauseBtn.click();
    }
  });

  window.addEventListener("resize", resize);

  state.camera.zoom = state.camera.targetZoom = 0.78;
  buildList();
  resize();
  selectBody(bodies.find((b) => b.id === "earth"));
  requestAnimationFrame(frame);
})();
