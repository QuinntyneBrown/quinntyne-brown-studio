/**
 * Quinntyne Brown Studio — WebGPU 3D Visual Stage & Deterministic Motion Runtime
 *
 * Pure deterministic film-time engine:
 *   await window.render(t)
 * renders the exact visual state at film time `t` (seconds) with zero drift,
 * supporting both deterministic 30fps Playwright/CDP capture (`?render=1`)
 * and interactive preview scrubbing in any browser.
 *
 * 3D Layer:
 *   Uses vendored Three.js WebGPURenderer (docs/video/assets/vendor/three.webgpu.min.js)
 *   with automatic WebGL2 backend and high-DPI Canvas2D optical fallback so
 *   headless Chromium renders a rich 9-blade camera aperture iris, golden-hour
 *   depth-of-field bokeh particles, studio rim light, and 3D camera glides reliably.
 */

const STAGE_W = 1920;
const STAGE_H = 1080;

/* --------------------------------------------------------------------------
   Deterministic Easing & Math Primitives
   -------------------------------------------------------------------------- */

function clamp(v, lo = 0, hi = 1) {
  return Math.max(lo, Math.min(hi, v));
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function easeOutCubic(t) {
  const x = clamp(t);
  return 1 - Math.pow(1 - x, 3);
}

function easeInOutCubic(t) {
  const x = clamp(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

function easeOutExpo(t) {
  const x = clamp(t);
  return x >= 1 ? 1 : 1 - Math.pow(2, -10 * x);
}

/** Damped spring curve with subtle editorial overshoot (pure function of u in [0,1]). */
function easeSpring(t) {
  const x = clamp(t);
  if (x === 0 || x === 1) return x;
  return 1 - Math.exp(-6.5 * x) * Math.cos(10.5 * x);
}

function seededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function formatTimecode(sec) {
  const s = Math.max(0, sec);
  const mins = Math.floor(s / 60);
  const rem = Math.floor(s % 60);
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

/* --------------------------------------------------------------------------
   3D Photography Studio World (Three.js WebGPU -> WebGL2 -> Canvas2D)
   -------------------------------------------------------------------------- */

function generateBokehParticles(count = 54) {
  const rand = seededRandom(20260418);
  const items = [];
  const palette = ['#dcb96c', '#c9a27a', '#8f9a7c', '#f5f5f0', '#ecd9a8'];
  for (let i = 0; i < count; i++) {
    items.push({
      x: (rand() - 0.5) * 2.2,
      y: (rand() - 0.5) * 1.3,
      z: -0.5 - rand() * 3.2,
      radius: 14 + rand() * 58,
      speedX: (rand() - 0.5) * 0.032,
      speedY: 0.012 + rand() * 0.028,
      phase: rand() * Math.PI * 2,
      alpha: 0.08 + rand() * 0.24,
      color: palette[Math.floor(rand() * palette.length)],
    });
  }
  return items;
}

class ThreeWebGPUStudioStage {
  constructor(container) {
    this.container = container;
    this.backend = 'initializing';
    this.particles = generateBokehParticles(54);
    this.three = null;
    this.renderer = null;
    this.scene = null;
    this.camera = null;
    this.apertureGroup = null;
    this.blades = [];
    this.lensRing = null;
    this.bokehMeshes = [];
    this.rimLight = null;
    this.keyLight = null;
    this.canvas2d = null;
    this.ctx2d = null;
  }

  async init() {
    const force2d = new URLSearchParams(location.search).get('backend') === 'canvas2d';
    if (!force2d) {
      try {
        const THREE = await import('./vendor/three.webgpu.min.js');
        this.three = THREE;
        const renderer = new THREE.WebGPURenderer({
          antialias: true,
          alpha: false,
          powerPreference: 'high-performance',
        });
        renderer.setPixelRatio(1);
        renderer.setSize(STAGE_W, STAGE_H, false);
        await renderer.init();

        const isWebGPU = Boolean(renderer.backend && renderer.backend.isWebGPUBackend);
        this.backend = isWebGPU ? 'webgpu' : 'webgl2';
        this.renderer = renderer;
        this.container.innerHTML = '';
        this.container.appendChild(renderer.domElement);
        this._buildThreeScene(THREE);
        // Smoke-render one frame to verify no shader/context exception
        this.renderer.render(this.scene, this.camera);
        return this.backend;
      } catch (err) {
        console.warn('[stage-runtime] Three.js WebGPU/WebGL2 unavailable, activating Canvas2D optical stage:', err?.message || err);
      }
    }

    // Seamless high-DPI Canvas2D optical studio fallback (guaranteed deterministic)
    this.backend = 'canvas2d';
    const canvas = document.createElement('canvas');
    canvas.width = STAGE_W;
    canvas.height = STAGE_H;
    this.container.innerHTML = '';
    this.container.appendChild(canvas);
    this.canvas2d = canvas;
    this.ctx2d = canvas.getContext('2d');
    return this.backend;
  }

  _buildThreeScene(THREE) {
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x171b17);
    scene.fog = new THREE.FogExp2(0x171b17, 0.065);

    const camera = new THREE.PerspectiveCamera(38, STAGE_W / STAGE_H, 0.1, 40);
    camera.position.set(0, 0, 8.2);

    // Studio three-point lighting: soft warm key, golden-hour rim, cool sage fill
    const ambient = new THREE.AmbientLight(0xf5f5f0, 0.45);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xfff1d6, 2.2);
    keyLight.position.set(5, 4, 6);
    scene.add(keyLight);

    const rimLight = new THREE.PointLight(0xdcb96c, 9.5, 24, 1.5);
    rimLight.position.set(3.8, 2.6, 2.2);
    scene.add(rimLight);

    const sageFill = new THREE.PointLight(0x8f9a7c, 6.2, 22, 1.6);
    sageFill.position.set(-4.2, -2.4, 3.0);
    scene.add(sageFill);

    // 9-blade mechanical optical camera-aperture iris
    const apertureGroup = new THREE.Group();
    apertureGroup.position.set(0, 0, -1.2);
    scene.add(apertureGroup);

    // Outer anodized darkroom lens barrel ring + golden-hour inner brass ring
    const outerRingGeo = new THREE.TorusGeometry(3.45, 0.085, 24, 128);
    const outerRingMat = new THREE.MeshStandardMaterial({
      color: 0x2b2d28,
      metalness: 0.72,
      roughness: 0.28,
    });
    const outerRing = new THREE.Mesh(outerRingGeo, outerRingMat);
    apertureGroup.add(outerRing);

    const brassRingGeo = new THREE.TorusGeometry(3.18, 0.022, 16, 128);
    const brassRingMat = new THREE.MeshStandardMaterial({
      color: 0xdcb96c,
      metalness: 0.85,
      roughness: 0.22,
      emissive: 0x4a3a17,
      emissiveIntensity: 0.35,
    });
    const brassRing = new THREE.Mesh(brassRingGeo, brassRingMat);
    brassRing.position.z = 0.09;
    apertureGroup.add(brassRing);

    const sageRingGeo = new THREE.TorusGeometry(2.85, 0.014, 12, 96);
    const sageRingMat = new THREE.MeshStandardMaterial({
      color: 0x8f9a7c,
      metalness: 0.5,
      roughness: 0.35,
    });
    const sageRing = new THREE.Mesh(sageRingGeo, sageRingMat);
    sageRing.position.z = 0.05;
    apertureGroup.add(sageRing);

    // 9 curved beveled iris blades
    const bladeShape = new THREE.Shape();
    bladeShape.moveTo(0, 0);
    bladeShape.quadraticCurveTo(1.35, 0.42, 2.55, 0.14);
    bladeShape.lineTo(2.75, -0.58);
    bladeShape.quadraticCurveTo(1.15, -0.78, -0.18, -0.34);
    bladeShape.closePath();

    const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
      depth: 0.035,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.012,
      bevelSegments: 2,
    });
    const bladeMat = new THREE.MeshStandardMaterial({
      color: 0x242620,
      metalness: 0.78,
      roughness: 0.32,
      emissive: 0x161914,
      emissiveIntensity: 0.3,
    });

    const bladeCount = 9;
    const blades = [];
    for (let i = 0; i < bladeCount; i++) {
      const pivot = new THREE.Group();
      const angle = (i / bladeCount) * Math.PI * 2;
      pivot.position.set(Math.cos(angle) * 3.12, Math.sin(angle) * 3.12, (i % 3) * 0.012);
      pivot.rotation.z = angle + Math.PI * 0.72;
      const mesh = new THREE.Mesh(bladeGeo, bladeMat);
      pivot.add(mesh);
      apertureGroup.add(pivot);
      blades.push({ pivot, baseAngle: angle + Math.PI * 0.72 });
    }

    // Luminous soft-bokeh discs created with radial gradient canvas texture
    const bokehTex = this._createBokehTexture(THREE);
    const bokehMeshes = [];
    for (const p of this.particles) {
      const mat = new THREE.MeshBasicMaterial({
        map: bokehTex,
        color: new THREE.Color(p.color),
        transparent: true,
        opacity: p.alpha,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const size = (p.radius / 58) * 1.15;
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size, size), mat);
      mesh.position.set(p.x * 5.4, p.y * 3.4, p.z * 1.3);
      scene.add(mesh);
      bokehMeshes.push({ mesh, spec: p });
    }

    this.scene = scene;
    this.camera = camera;
    this.apertureGroup = apertureGroup;
    this.blades = blades;
    this.lensRing = brassRing;
    this.bokehMeshes = bokehMeshes;
    this.rimLight = rimLight;
    this.keyLight = keyLight;
  }

  _createBokehTexture(THREE) {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
    g.addColorStop(0.0, 'rgba(255,255,255,0.95)');
    g.addColorStop(0.55, 'rgba(255,255,255,0.42)');
    g.addColorStop(0.84, 'rgba(255,255,255,0.18)');
    g.addColorStop(1.0, 'rgba(255,255,255,0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tex;
  }

  renderState({ t, beatPulse, apertureOpen, cameraShiftX, cameraShiftY, cameraTilt }) {
    if (this.renderer && this.scene && this.camera) {
      // Smooth 3D perspective camera glide
      this.camera.position.x = cameraShiftX * 0.65 + Math.sin(t * 0.35) * 0.22;
      this.camera.position.y = cameraShiftY * 0.35 + Math.cos(t * 0.28) * 0.14;
      this.camera.position.z = 8.1 - apertureOpen * 0.45 - beatPulse * 0.08;
      this.camera.lookAt(cameraShiftX * 0.2, cameraShiftY * 0.1, -1.2);
      this.camera.rotation.z = cameraTilt * 0.025;

      // Aperture iris opens/breathes deterministically with chapters & musical beat
      this.apertureGroup.rotation.z = t * 0.08 + apertureOpen * 0.42;
      const openAngle = lerp(0.06, 0.56, clamp(apertureOpen + beatPulse * 0.06));
      for (const b of this.blades) {
        b.pivot.rotation.z = b.baseAngle - openAngle;
      }

      // Golden-hour rim light breathes subtly on the beat
      this.rimLight.intensity = 8.5 + beatPulse * 3.5;
      this.rimLight.position.x = 3.6 + Math.sin(t * 0.5) * 0.9;
      this.rimLight.position.y = 2.4 + Math.cos(t * 0.42) * 0.6;

      // Drift bokeh particles deterministically as a pure function of `t`
      for (const { mesh, spec } of this.bokehMeshes) {
        const px = ((spec.x + t * spec.speedX + 2.2) % 2.4) - 1.2;
        const py = ((spec.y + t * spec.speedY + 1.4) % 1.6) - 0.8;
        mesh.position.x = px * 5.4;
        mesh.position.y = py * 3.4;
        mesh.material.opacity = clamp(spec.alpha * (0.78 + 0.35 * Math.sin(t * 1.4 + spec.phase) + beatPulse * 0.25), 0.03, 0.48);
      }

      this.renderer.render(this.scene, this.camera);
      return;
    }

    if (this.ctx2d) {
      this._renderCanvas2D({ t, beatPulse, apertureOpen, cameraShiftX, cameraShiftY });
    }
  }

  _renderCanvas2D({ t, beatPulse, apertureOpen, cameraShiftX, cameraShiftY }) {
    const ctx = this.ctx2d;
    // Deep studio obsidian background with subtle warm radial illumination
    const bg = ctx.createRadialGradient(
      STAGE_W * (0.58 + cameraShiftX * 0.06),
      STAGE_H * (0.44 + cameraShiftY * 0.05),
      40,
      STAGE_W * 0.5,
      STAGE_H * 0.5,
      STAGE_W * 0.72
    );
    bg.addColorStop(0, '#2a2e25');
    bg.addColorStop(0.55, '#1a1e19');
    bg.addColorStop(1, '#121512');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, STAGE_W, STAGE_H);

    // Golden-hour bokeh particles behind aperture
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    for (const p of this.particles) {
      const nx = ((p.x + t * p.speedX + 2.4) % 2.4) - 1.2;
      const ny = ((p.y + t * p.speedY + 1.6) % 1.6) - 0.8;
      const x = STAGE_W * 0.5 + nx * (STAGE_W * 0.48) - cameraShiftX * 45;
      const y = STAGE_H * 0.5 - ny * (STAGE_H * 0.48) - cameraShiftY * 30;
      const r = p.radius * (1 + beatPulse * 0.08);
      const alpha = clamp(p.alpha * (0.85 + 0.3 * Math.sin(t * 1.3 + p.phase) + beatPulse * 0.2), 0.04, 0.45);
      const g = ctx.createRadialGradient(x, y, 2, x, y, r);
      g.addColorStop(0, p.color);
      g.addColorStop(0.65, p.color + '66');
      g.addColorStop(1, p.color + '00');
      ctx.globalAlpha = alpha;
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // 9-blade mechanical camera aperture iris
    const cx = STAGE_W * 0.5 + cameraShiftX * 65;
    const cy = STAGE_H * 0.5 + cameraShiftY * 40;
    const outerR = 460;
    const innerR = lerp(110, 390, clamp(apertureOpen + beatPulse * 0.05));

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(t * 0.07 + apertureOpen * 0.35);

    // Outer barrel ring
    ctx.strokeStyle = 'rgba(220, 185, 108, 0.28)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, outerR, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(143, 154, 124, 0.20)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, outerR - 36, 0, Math.PI * 2);
    ctx.stroke();

    // Engraved lens barrel focus ticks
    ctx.strokeStyle = 'rgba(245, 245, 240, 0.14)';
    ctx.lineWidth = 1.2;
    for (let k = 0; k < 72; k++) {
      const a = (k / 72) * Math.PI * 2;
      const len = k % 6 === 0 ? 18 : 8;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * (outerR + 8), Math.sin(a) * (outerR + 8));
      ctx.lineTo(Math.cos(a) * (outerR + 8 + len), Math.sin(a) * (outerR + 8 + len));
      ctx.stroke();
    }

    // Clip aperture blades inside barrel
    ctx.beginPath();
    ctx.arc(0, 0, outerR - 4, 0, Math.PI * 2);
    ctx.clip();

    const blades = 9;
    for (let i = 0; i < blades; i++) {
      const a0 = (i / blades) * Math.PI * 2;
      const a1 = ((i + 1) / blades) * Math.PI * 2;
      const px = Math.cos(a0) * outerR;
      const py = Math.sin(a0) * outerR;
      const ix0 = Math.cos(a0 + 0.28) * innerR;
      const iy0 = Math.sin(a0 + 0.28) * innerR;
      const ix1 = Math.cos(a1 + 0.28) * innerR;
      const iy1 = Math.sin(a1 + 0.28) * innerR;
      const ox1 = Math.cos(a1 + 0.22) * (outerR + 60);
      const oy1 = Math.sin(a1 + 0.22) * (outerR + 60);

      const bladeGrad = ctx.createLinearGradient(px, py, ix1, iy1);
      bladeGrad.addColorStop(0, 'rgba(30, 34, 28, 0.88)');
      bladeGrad.addColorStop(1, 'rgba(46, 50, 42, 0.76)');
      ctx.fillStyle = bladeGrad;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(ix0, iy0);
      ctx.lineTo(ix1, iy1);
      ctx.lineTo(ox1, oy1);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = 'rgba(220, 185, 108, 0.24)';
      ctx.lineWidth = 1.25;
      ctx.stroke();
    }
    ctx.restore();
  }
}

/* --------------------------------------------------------------------------
   Declarative Motion Choreography Helpers
   -------------------------------------------------------------------------- */

function parseCursorSpec(raw) {
  if (!raw) return null;
  // Format: "x1,y1 -> x2,y2 @start..end" (percentages of browser viewport 0..100)
  const m = raw.match(/([\d.]+)\s*,\s*([\d.]+)\s*->\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*@\s*([\d.]+)\.\.([\d.]+))?/);
  if (!m) return null;
  return {
    x1: Number(m[1]),
    y1: Number(m[2]),
    x2: Number(m[3]),
    y2: Number(m[4]),
    start: m[5] !== undefined ? Number(m[5]) : 0.18,
    end: m[6] !== undefined ? Number(m[6]) : 0.62,
  };
}

function parseClickSpec(raw) {
  if (!raw) return null;
  // Format: "x,y @at"
  const m = raw.match(/([\d.]+)\s*,\s*([\d.]+)\s*@\s*([\d.]+)/);
  if (!m) return null;
  return { x: Number(m[1]), y: Number(m[2]), at: Number(m[3]) };
}

function parseLensSpec(raw) {
  if (!raw) return null;
  // Format: "x,y,zoom @start..end"
  const m = raw.match(/([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*@\s*([\d.]+)\.\.([\d.]+)/);
  if (!m) return null;
  return {
    x: Number(m[1]),
    y: Number(m[2]),
    zoom: Number(m[3]),
    start: Number(m[4]),
    end: Number(m[5]),
  };
}

function parseLineRange(raw) {
  const set = new Set();
  if (!raw) return set;
  for (const part of raw.split(',')) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    if (trimmed.includes('-')) {
      const [a, b] = trimmed.split('-').map(Number);
      for (let i = a; i <= b; i++) set.add(i);
    } else {
      set.add(Number(trimmed));
    }
  }
  return set;
}

/* --------------------------------------------------------------------------
   Stage Runtime Controller
   -------------------------------------------------------------------------- */

async function bootStage() {
  const params = new URLSearchParams(location.search);
  const isRenderMode = params.get('render') === '1';
  if (isRenderMode) {
    document.body.classList.add('render-mode');
  }

  const stageEl = document.getElementById('stage');
  const stage3dEl = document.getElementById('stage-3d');
  const scenes = [...document.querySelectorAll('#scenes > .scene')];
  const hudChaptersEl = document.getElementById('hud-chapters');
  const hudTelemetryEl = document.getElementById('hud-telemetry');
  const hudProgressEl = document.getElementById('hud-progress-fill');
  const captionEl = document.getElementById('stage-captions');
  const shutterTop = document.getElementById('shutter-top');
  const shutterBottom = document.getElementById('shutter-bottom');
  const lightLeak = document.getElementById('light-leak');

  // Fit stage cleanly in interactive preview mode
  function fitStage() {
    if (isRenderMode) {
      document.documentElement.style.setProperty('--stage-scale', '1');
      return;
    }
    const scale = Math.min(window.innerWidth / STAGE_W, window.innerHeight / STAGE_H);
    document.documentElement.style.setProperty('--stage-scale', String(scale));
  }
  fitStage();
  window.addEventListener('resize', fitStage);

  // Resolve timing manifest (injected by timing.js, or synthesize fallback defaults)
  const timing = window.VIDEO_TIMING || {
    bpm: 120,
    beatSec: 0.5,
    barSec: 2.0,
    beatOffsetSec: 0,
    duration: scenes.length * 5,
    scenes: scenes.map((el, idx) => ({
      id: el.id || `scene-${idx}`,
      chapter: el.dataset.chapter || `Scene ${idx + 1}`,
      start: idx * 5,
      end: (idx + 1) * 5,
    })),
    captions: [],
  };

  // Build unique chapter pills in top HUD
  const chapters = [];
  for (const s of timing.scenes) {
    const label = s.chapter || s.id;
    if (!chapters.includes(label)) chapters.push(label);
  }
  if (hudChaptersEl) {
    hudChaptersEl.innerHTML = chapters
      .map((ch, idx) => `<span class="hud-pill" data-ch-index="${idx}">${ch}</span>`)
      .join('');
  }
  const hudPills = hudChaptersEl ? [...hudChaptersEl.querySelectorAll('.hud-pill')] : [];

  // Map scene DOM nodes by id (fallback to index)
  const sceneEntries = timing.scenes.map((meta, idx) => {
    const el = document.getElementById(meta.id) || scenes[idx];
    const browserViewport = el ? el.querySelector('.browser-viewport') : null;
    const browserFrame = el ? el.querySelector('.browser-frame') : null;
    const shotImg = el ? el.querySelector('.browser-viewport img.shot') : null;
    const shotNext = el ? el.querySelector('.browser-viewport img.shot-next') : null;
    const cursorEl = el ? el.querySelector('.stage-cursor') : null;
    const rippleEl = el ? el.querySelector('.click-ripple') : null;
    const lensEl = el ? el.querySelector('.stage-lens') : null;
    const calloutEl = el ? el.querySelector('.stage-callout') : null;
    const kineticEls = el ? [...el.querySelectorAll('[data-kinetic]')] : [];
    const codeLines = el ? [...el.querySelectorAll('.code-line')] : [];
    const flowNodes = el ? [...el.querySelectorAll('.flow-node')] : [];
    const flowPulses = el ? [...el.querySelectorAll('.flow-pulse')] : [];

    return {
      idx,
      meta,
      el,
      transition: (el && el.dataset.transition) || (idx === 0 ? 'iris' : 'swipe-left'),
      theme: (el && el.dataset.theme) || 'dark',
      browserViewport,
      browserFrame,
      shotImg,
      shotNext,
      cursorEl,
      rippleEl,
      lensEl,
      calloutEl,
      kineticEls,
      codeLines,
      flowNodes,
      flowPulses,
      cursorSpec: el ? parseCursorSpec(el.dataset.cursor) : null,
      clickSpec: el ? parseClickSpec(el.dataset.click) : null,
      lensSpec: el ? parseLensSpec(el.dataset.lens) : null,
      spotlightLines: el ? parseLineRange(el.dataset.spotlight) : new Set(),
      spotlightAt: el && el.dataset.spotlightAt ? Number(el.dataset.spotlightAt) : 0.25,
      swapAt: el && el.dataset.swapAt ? Number(el.dataset.swapAt) : 0.52,
    };
  });

  // Initialize Three.js WebGPU 3D studio world + wait for fonts & images
  const studio3d = new ThreeWebGPUStudioStage(stage3dEl);
  const backend = await studio3d.init();
  window.__STAGE_BACKEND = backend;

  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready;
  }
  const imgs = [...document.querySelectorAll('img')];
  await Promise.all(
    imgs.map((img) => {
      if (img.complete && img.naturalWidth > 0) return Promise.resolve();
      return new Promise((res) => {
        img.addEventListener('load', res, { once: true });
        img.addEventListener('error', res, { once: true });
      });
    })
  );

  // Pure deterministic frame renderer: `await window.render(t)`
  function renderSync(rawT) {
    const duration = Math.max(0.1, timing.duration || 1);
    const t = clamp(rawT, 0, duration);
    const beatSec = timing.beatSec || 0.5;
    const barSec = timing.barSec || 2.0;
    const offset = timing.beatOffsetSec || 0;
    const musicT = Math.max(0, t - offset);
    const beatFrac = (musicT % beatSec) / beatSec;
    const beatPulse = Math.pow(1 - beatFrac, 3.2);
    const currentBar = Math.floor(musicT / barSec) + 1;

    // Locate active scene
    let activeIdx = sceneEntries.length - 1;
    for (let i = 0; i < sceneEntries.length; i++) {
      if (t >= sceneEntries[i].meta.start && t < sceneEntries[i].meta.end) {
        activeIdx = i;
        break;
      }
    }
    const active = sceneEntries[activeIdx];
    const prev = activeIdx > 0 ? sceneEntries[activeIdx - 1] : null;
    const localT = Math.max(0, t - active.meta.start);
    const sceneDur = Math.max(0.25, active.meta.end - active.meta.start);
    const progress = clamp(localT / sceneDur);
    const transDur = Math.min(0.68, sceneDur * 0.24);
    const transU = clamp(localT / transDur);

    stageEl.dataset.activeTheme = active.theme;

    // Reset transition overlays
    shutterTop.style.transform = 'translateY(-102%)';
    shutterBottom.style.transform = 'translateY(102%)';
    lightLeak.style.opacity = '0';

    // Update all scene transforms & transition masks
    for (const entry of sceneEntries) {
      if (!entry.el) continue;
      if (entry.idx === activeIdx) {
        entry.el.classList.add('is-visible');
        entry.el.style.zIndex = '12';
        applySceneTransition(entry, transU, false);
        updateSceneInternals(entry, progress, localT, beatPulse);
      } else if (prev && entry.idx === prev.idx && transU < 1) {
        entry.el.classList.add('is-visible');
        entry.el.style.zIndex = '11';
        applySceneTransition(entry, transU, true, active.transition);
        updateSceneInternals(entry, 1, Math.max(0, prev.meta.end - prev.meta.start), beatPulse);
      } else {
        entry.el.classList.remove('is-visible');
        entry.el.style.opacity = '0';
        entry.el.style.clipPath = 'none';
        entry.el.style.transform = 'none';
      }
    }

    // 3D photography studio camera-aperture & bokeh state
    let apertureOpen = 0.72;
    if (activeIdx === 0) {
      // Dramatic opening aperture bloom from closed to wide open
      apertureOpen = lerp(0.08, 0.88, easeOutExpo(clamp(localT / 1.8)));
    } else if (transU < 1) {
      // Aperture breathes closed and blooms open on chapter changes
      apertureOpen = lerp(0.22, 0.82, easeOutCubic(transU));
    } else if (activeIdx === sceneEntries.length - 1 && progress > 0.72) {
      // Subtle elegant closing breath during outro
      apertureOpen = lerp(0.82, 0.42, easeInOutCubic((progress - 0.72) / 0.28));
    }

    const camShiftX = Math.sin(activeIdx * 1.35 + progress * 0.6) * 0.65;
    const camShiftY = Math.cos(activeIdx * 0.95 + progress * 0.4) * 0.35;
    const camTilt = Math.sin(t * 0.22);

    studio3d.renderState({
      t,
      beatPulse,
      apertureOpen,
      cameraShiftX: camShiftX,
      cameraShiftY: camShiftY,
      cameraTilt: camTilt,
    });

    // Update top broadcast HUD
    if (hudProgressEl) {
      hudProgressEl.style.width = `${(t / duration) * 100}%`;
    }
    const activeChapterName = active.meta.chapter || active.meta.id;
    const activeChIndex = chapters.indexOf(activeChapterName);
    for (const pill of hudPills) {
      const idx = Number(pill.dataset.chIndex);
      pill.classList.toggle('is-active', idx === activeChIndex);
      pill.classList.toggle('is-done', idx < activeChIndex);
    }
    if (hudTelemetryEl) {
      hudTelemetryEl.textContent = `BAR ${String(currentBar).padStart(2, '0')} · ${formatTimecode(t)} / ${formatTimecode(duration)}`;
    }

    // Update cinema caption bar
    if (captionEl) {
      const cap = (timing.captions || []).find((c) => t >= c.start && t < c.end);
      if (cap && cap.text) {
        captionEl.textContent = cap.text;
        const fadeIn = clamp((t - cap.start) / 0.16);
        const fadeOut = clamp((cap.end - t) / 0.18);
        captionEl.style.opacity = String(Math.min(fadeIn, fadeOut));
      } else {
        captionEl.style.opacity = '0';
      }
    }
  }

  function applySceneTransition(entry, u, isOutgoing, incomingKind) {
    const kind = isOutgoing ? incomingKind : entry.transition;
    const e = easeOutExpo(u);

    if (isOutgoing) {
      entry.el.style.clipPath = 'none';
      if (kind === 'swipe-left') {
        entry.el.style.opacity = String(1 - u * 0.45);
        entry.el.style.transform = `translate3d(${-e * 120}px, 0, 0) scale(${1 - e * 0.03})`;
      } else if (kind === 'swipe-right') {
        entry.el.style.opacity = String(1 - u * 0.45);
        entry.el.style.transform = `translate3d(${e * 120}px, 0, 0) scale(${1 - e * 0.03})`;
      } else if (kind === 'swipe-up') {
        entry.el.style.opacity = String(1 - u * 0.5);
        entry.el.style.transform = `translate3d(0, ${-e * 90}px, 0) scale(${1 - e * 0.03})`;
      } else if (kind === 'shutter') {
        entry.el.style.opacity = u < 0.48 ? '1' : '0';
        entry.el.style.transform = 'none';
      } else {
        entry.el.style.opacity = String(1 - easeInOutCubic(u));
        entry.el.style.transform = `scale(${1 + e * 0.02})`;
      }
      return;
    }

    // Incoming scene
    if (kind === 'swipe-left') {
      const cut = (1 - e) * 100;
      entry.el.style.opacity = '1';
      entry.el.style.clipPath = u >= 0.999 ? 'none' : `inset(0 0 0 ${cut.toFixed(2)}%)`;
      entry.el.style.transform = `translate3d(${(1 - e) * 90}px, 0, 0)`;
      if (u < 0.98) {
        const lx = lerp(STAGE_W + 120, -240, e);
        lightLeak.style.transform = `translate3d(${lx}px, 0, 0)`;
        lightLeak.style.opacity = String(Math.sin(u * Math.PI) * 0.85);
      }
    } else if (kind === 'swipe-right') {
      const cut = (1 - e) * 100;
      entry.el.style.opacity = '1';
      entry.el.style.clipPath = u >= 0.999 ? 'none' : `inset(0 ${cut.toFixed(2)}% 0 0)`;
      entry.el.style.transform = `translate3d(${-(1 - e) * 90}px, 0, 0)`;
      if (u < 0.98) {
        const lx = lerp(-240, STAGE_W + 120, e);
        lightLeak.style.transform = `translate3d(${lx}px, 0, 0)`;
        lightLeak.style.opacity = String(Math.sin(u * Math.PI) * 0.85);
      }
    } else if (kind === 'swipe-up') {
      const cut = (1 - e) * 100;
      entry.el.style.opacity = '1';
      entry.el.style.clipPath = u >= 0.999 ? 'none' : `inset(${cut.toFixed(2)}% 0 0 0)`;
      entry.el.style.transform = `translate3d(0, ${(1 - e) * 60}px, 0)`;
    } else if (kind === 'shutter') {
      // Mechanical twin-curtain camera shutter snap
      entry.el.style.clipPath = 'none';
      entry.el.style.opacity = u >= 0.48 ? '1' : '0';
      entry.el.style.transform = u >= 0.48 ? `scale(${lerp(1.03, 1, easeOutCubic((u - 0.48) / 0.52))})` : 'none';
      const bladeClose = u < 0.48 ? easeOutCubic(u / 0.48) : 1 - easeOutExpo((u - 0.48) / 0.52);
      const topY = lerp(-102, 0, bladeClose);
      const botY = lerp(102, 0, bladeClose);
      shutterTop.style.transform = `translateY(${topY.toFixed(2)}%)`;
      shutterBottom.style.transform = `translateY(${botY.toFixed(2)}%)`;
    } else if (kind === 'iris') {
      const r = e * 125;
      entry.el.style.opacity = String(clamp(u * 2.4));
      entry.el.style.clipPath = u >= 0.999 ? 'none' : `circle(${r.toFixed(2)}% at 50% 50%)`;
      entry.el.style.transform = `scale(${lerp(1.04, 1, e)})`;
    } else {
      entry.el.style.clipPath = 'none';
      entry.el.style.opacity = String(easeInOutCubic(u));
      entry.el.style.transform = `scale(${lerp(1.025, 1, e)})`;
    }
  }

  function updateSceneInternals(entry, progress, localT, beatPulse) {
    // 1. Spring-eased kinetic elements (`data-kinetic="0.0"`, `"0.12"`, etc.)
    for (const kEl of entry.kineticEls) {
      const delay = Number(kEl.dataset.kinetic || 0);
      const u = clamp((localT - delay) / 0.72);
      const s = easeSpring(u);
      const kind = kEl.dataset.kineticKind || 'rise';
      kEl.style.opacity = String(clamp(u * 2.1));
      if (kind === 'rule') {
        kEl.style.transform = `scaleX(${s.toFixed(4)})`;
      } else if (kind === 'scale') {
        kEl.style.transform = `scale(${lerp(0.92, 1, s).toFixed(4)})`;
      } else {
        kEl.style.transform = `translate3d(0, ${((1 - s) * 34).toFixed(2)}px, 0)`;
      }
    }

    // 2. Subtle 3D perspective glide on floating browser frames
    if (entry.browserFrame) {
      const rx = lerp(2.2, 0.4, easeOutCubic(progress));
      const ry = lerp(-2.6, 1.4, easeInOutCubic(progress));
      const scale = lerp(0.985, 1.008, progress);
      entry.browserFrame.style.transform = `rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) scale(${scale.toFixed(4)})`;
    }

    // 3. Secondary live-site screenshot swap after click
    if (entry.shotNext) {
      const swapU = clamp((progress - entry.swapAt) / 0.08);
      entry.shotNext.style.opacity = String(easeOutCubic(swapU));
    }

    // 4. Animated cursor path + click press + tactile click ripple
    if (entry.cursorEl && entry.cursorSpec && entry.browserViewport) {
      const vw = entry.browserViewport.clientWidth || 1400;
      const vh = entry.browserViewport.clientHeight || 620;
      const cs = entry.cursorSpec;
      const cu = clamp((progress - cs.start) / Math.max(0.05, cs.end - cs.start));
      const ce = easeInOutCubic(cu);
      const cx = lerp(cs.x1, cs.x2, ce) * 0.01 * vw;
      // Gentle natural arc in cursor travel
      const arcY = -Math.sin(ce * Math.PI) * 26;
      const cy = lerp(cs.y1, cs.y2, ce) * 0.01 * vh + arcY;
      const vis = progress >= cs.start - 0.04 ? clamp((progress - (cs.start - 0.04)) / 0.06) : 0;

      let pressScale = 1;
      if (entry.clickSpec) {
        const dt = progress - entry.clickSpec.at;
        if (dt >= 0 && dt < 0.08) {
          pressScale = 1 - Math.sin((dt / 0.08) * Math.PI) * 0.22;
        }
      }
      entry.cursorEl.style.opacity = String(vis);
      entry.cursorEl.style.transform = `translate3d(${cx.toFixed(1)}px, ${cy.toFixed(1)}px, 0) scale(${pressScale.toFixed(3)})`;
    }

    if (entry.rippleEl && entry.clickSpec && entry.browserViewport) {
      const vw = entry.browserViewport.clientWidth || 1400;
      const vh = entry.browserViewport.clientHeight || 620;
      const dt = progress - entry.clickSpec.at;
      if (dt >= 0 && dt <= 0.16) {
        const ru = dt / 0.16;
        const rx = entry.clickSpec.x * 0.01 * vw;
        const ry = entry.clickSpec.y * 0.01 * vh;
        entry.rippleEl.style.opacity = String((1 - ru) * 0.95);
        entry.rippleEl.style.transform = `translate3d(${rx.toFixed(1)}px, ${ry.toFixed(1)}px, 0) scale(${lerp(0.35, 1.85, easeOutCubic(ru)).toFixed(3)})`;
      } else {
        entry.rippleEl.style.opacity = '0';
      }
    }

    // 5. Optical magnifying lens zoom-in onto clicked UI element
    if (entry.lensEl && entry.lensSpec && entry.browserViewport) {
      const ls = entry.lensSpec;
      const vw = entry.browserViewport.clientWidth || 1400;
      const vh = entry.browserViewport.clientHeight || 620;
      const activeImg = (entry.shotNext && progress >= entry.swapAt + 0.04) ? entry.shotNext : entry.shotImg;

      if (progress >= ls.start && progress <= ls.end && activeImg) {
        const inU = clamp((progress - ls.start) / 0.09);
        const outU = clamp((ls.end - progress) / 0.09);
        const alpha = Math.min(easeOutCubic(inU), easeOutCubic(outU));
        const scale = lerp(0.68, 1.0, easeSpring(inU));

        const lx = ls.x * 0.01 * vw;
        const ly = ls.y * 0.01 * vh;
        const lensR = 140;
        const zoom = ls.zoom;

        // Compute rendered image cover box inside viewport so magnification aligns to exact pixels
        const natW = activeImg.naturalWidth || 1920;
        const natH = activeImg.naturalHeight || 1080;
        const imgAspect = natW / natH;
        const boxAspect = vw / vh;
        let dispW, dispH, offX, offY;
        if (boxAspect > imgAspect) {
          dispW = vw;
          dispH = vw / imgAspect;
          offX = 0;
          offY = 0; // object-position: top center
        } else {
          dispH = vh;
          dispW = vh * imgAspect;
          offX = (vw - dispW) * 0.5;
          offY = 0;
        }

        const bgW = dispW * zoom;
        const bgH = dispH * zoom;
        const bgX = lensR - (lx - offX) * zoom;
        const bgY = lensR - (ly - offY) * zoom;

        entry.lensEl.style.backgroundImage = `url("${activeImg.src}")`;
        entry.lensEl.style.backgroundSize = `${bgW.toFixed(1)}px ${bgH.toFixed(1)}px`;
        entry.lensEl.style.backgroundPosition = `${bgX.toFixed(1)}px ${bgY.toFixed(1)}px`;
        entry.lensEl.style.left = `${lx.toFixed(1)}px`;
        entry.lensEl.style.top = `${ly.toFixed(1)}px`;
        entry.lensEl.style.opacity = String(alpha);
        entry.lensEl.style.transform = `scale(${scale.toFixed(3)})`;
      } else {
        entry.lensEl.style.opacity = '0';
      }
    }

    // 6. Floating callout card reveal
    if (entry.calloutEl) {
      const showAt = Number(entry.calloutEl.dataset.at || 0.35);
      const u = clamp((progress - showAt) / 0.12);
      const s = easeSpring(u);
      entry.calloutEl.style.opacity = String(clamp(u * 1.8));
      entry.calloutEl.style.transform = `translate3d(0, ${((1 - s) * 18).toFixed(1)}px, 0)`;
    }

    // 7. Real-code line spotlight & architectural data-flow nodes
    if (entry.codeLines.length > 0 && entry.spotlightLines.size > 0) {
      const spotOn = progress >= entry.spotlightAt;
      for (const lineEl of entry.codeLines) {
        const ln = Number(lineEl.dataset.line || 0);
        if (!spotOn) {
          lineEl.classList.remove('is-dimmed', 'is-spotlight');
        } else if (entry.spotlightLines.has(ln)) {
          lineEl.classList.add('is-spotlight');
          lineEl.classList.remove('is-dimmed');
        } else {
          lineEl.classList.add('is-dimmed');
          lineEl.classList.remove('is-spotlight');
        }
      }
    }

    if (entry.flowNodes.length > 0) {
      const activeNodeIdx = Math.min(
        entry.flowNodes.length - 1,
        Math.floor(progress * entry.flowNodes.length * 1.15)
      );
      entry.flowNodes.forEach((node, idx) => {
        node.classList.toggle('is-active', idx <= activeNodeIdx);
      });
    }

    for (const pulse of entry.flowPulses) {
      const cy = lerp(4, 32, (progress * 3.5 + beatPulse * 0.15) % 1);
      pulse.setAttribute('cy', cy.toFixed(1));
    }
  }

  // Expose deterministic async render(t)
  window.render = async function render(t) {
    renderSync(t);
    // Ensure DOM layout & WebGPU/Canvas2D paint settle before frame capture
    await new Promise((res) => requestAnimationFrame(() => res()));
  };

  // Initial pose at t = 0
  await window.render(0);

  // Interactive browser preview controls (auto-hidden in ?render=1 mode)
  if (!isRenderMode) {
    const bar = document.createElement('div');
    bar.id = 'preview-controls';
    const playBtn = document.createElement('button');
    playBtn.textContent = 'Play';
    const scrub = document.createElement('input');
    scrub.type = 'range';
    scrub.min = '0';
    scrub.max = String(timing.duration || 25);
    scrub.step = '0.033';
    scrub.value = '0';
    const label = document.createElement('span');
    label.textContent = `00:00 · ${backend}`;
    bar.append(playBtn, scrub, label);
    document.body.appendChild(bar);

    let playing = false;
    let curT = 0;
    let lastTs = 0;

    function tick(ts) {
      if (!playing) return;
      if (!lastTs) lastTs = ts;
      const dt = (ts - lastTs) / 1000;
      lastTs = ts;
      curT += dt;
      if (curT >= (timing.duration || 25)) {
        curT = 0;
      }
      scrub.value = String(curT);
      label.textContent = `${formatTimecode(curT)} · ${backend}`;
      renderSync(curT);
      requestAnimationFrame(tick);
    }

    playBtn.addEventListener('click', () => {
      playing = !playing;
      playBtn.textContent = playing ? 'Pause' : 'Play';
      lastTs = 0;
      if (playing) requestAnimationFrame(tick);
    });
    scrub.addEventListener('input', () => {
      playing = false;
      playBtn.textContent = 'Play';
      curT = Number(scrub.value);
      label.textContent = `${formatTimecode(curT)} · ${backend}`;
      renderSync(curT);
    });
  }

  return { backend, duration: timing.duration, scenes: sceneEntries.length };
}

window.__STAGE_READY = bootStage();
