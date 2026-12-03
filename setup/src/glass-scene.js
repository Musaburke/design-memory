// Setup page background: real 3D glass, close up and out of focus (a macro shot, not an object floating in space).
// Built into setup/assets/glass.js by `npm run build:glass` (Three.js is bundled, so the page works offline).
// Calm at rest; each rating adds a short surge, and the resting speed rises a little with progress.
import {
  WebGLRenderer, Scene, PerspectiveCamera, Color, Group, Mesh, TorusGeometry, PlaneGeometry, SphereGeometry, WebGLRenderTarget, HalfFloatType,
  MeshPhysicalMaterial, MeshBasicMaterial, CanvasTexture, PMREMGenerator, ACESFilmicToneMapping, SRGBColorSpace, Vector2,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { BokehPass } from 'three/examples/jsm/postprocessing/BokehPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

const INK = '#1f2a2a';

// A soft lit backdrop the glass refracts: this is what makes it glow and pop instead of looking grey.
// Drawn once into `base`; the live texture is base plus any ink that is still spreading.
function backdrop() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 640;
  const g = c.getContext('2d');
  g.fillStyle = INK; g.fillRect(0, 0, c.width, c.height);
  const blob = (x, y, r, col) => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, c.width, c.height); };
  blob(760, 260, 460, 'rgba(176, 222, 184, 1)');
  blob(560, 470, 340, 'rgba(120, 186, 138, .95)');
  blob(900, 520, 260, 'rgba(214, 222, 200, .8)');
  blob(260, 560, 300, 'rgba(150, 104, 62, .55)');
  const live = document.createElement('canvas'); live.width = c.width; live.height = c.height;
  live.getContext('2d').drawImage(c, 0, 0);
  const t = new CanvasTexture(live); t.colorSpace = SRGBColorSpace;
  return { tex: t, base: c, live };
}

// Ink in water: a rating drops a cloud of colour behind the big ring. It billows out in soft curling
// tendrils (seen directly and bent through the glass), then thins away and the glass is back to its own green.
function inkCloud() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 320;
  const g = c.getContext('2d');
  let drops = [], left = 0, rgb = '0,0,0', clock = 0;
  return {
    canvas: c,
    get active() { return left > 0; },
    spill(colour) {
      rgb = colour; left = 3.6;
      for (let i = 0; i < 40; i++) {
        const a = Math.random() * Math.PI * 2, sp = 18 + Math.random() * 46;
        drops.push({ x: 300 + (Math.random() - .5) * 30, y: 150 + (Math.random() - .5) * 24, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * .7 - 8,
          r: 3 + Math.random() * 6, life: .5 + Math.random() * .5, seed: Math.random() * 50, grow: 8 + Math.random() * 12 });
      }
    },
    step(dt) {
      if (left <= 0) return;
      left -= dt; clock += dt;
      // the whole cloud thins steadily (about 3 s back to clear)...
      g.globalCompositeOperation = 'destination-out';
      g.fillStyle = `rgba(0,0,0,${1 - Math.exp(-dt / 1.0)})`; g.fillRect(0, 0, c.width, c.height);
      g.globalCompositeOperation = 'source-over';
      // ...while each drop drifts on a slow swirl, slows down, and swells as it spreads
      for (const d of drops) {
        d.vx += Math.sin(d.y * .035 + d.seed + clock * .9) * 34 * dt;
        d.vy += Math.cos(d.x * .03 + d.seed * 1.3 + clock * .7) * 34 * dt - 4 * dt;
        const drag = Math.exp(-dt * .9); d.vx *= drag; d.vy *= drag;
        d.x += d.vx * dt; d.y += d.vy * dt; d.r += d.grow * dt; d.life -= dt / 2.4;
        if (d.life <= 0) continue;
        const gr = g.createRadialGradient(d.x, d.y, 0, d.x, d.y, d.r);
        gr.addColorStop(0, `rgba(${rgb},${.035 * d.life})`); // faint per frame: it builds up as it trails gr.addColorStop(1, `rgba(${rgb},0)`);
        g.fillStyle = gr; g.beginPath(); g.arc(d.x, d.y, d.r, 0, Math.PI * 2); g.fill();
      }
      drops = drops.filter((d) => d.life > 0);
      if (left <= 0) { drops = []; g.clearRect(0, 0, c.width, c.height); }
    },
  };
}

export function start(canvas, { still = false, onFail } = {}) {
  let renderer;
  try { renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); }
  catch (e) { onFail?.(e); return null; }
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.3;
  renderer.outputColorSpace = SRGBColorSpace;

  const scene = new Scene();
  scene.background = new Color(INK);
  const pmrem = new PMREMGenerator(renderer);
  // The studio the glass reflects, tinted mint (lights) and deep green (walls), so reflections read green, not grey chrome.
  const room = new RoomEnvironment();
  room.traverse((o) => {
    if (!o.material) return;
    if (o.material.isMeshBasicMaterial) o.material.color.multiply(new Color(.78, 1, .84));
    else o.material.color?.multiply(new Color(.42, .62, .5));
  });

  scene.environment = pmrem.fromScene(room, 0.04).texture;
  scene.environmentIntensity = 1.05;

  const camera = new PerspectiveCamera(32, 1, .1, 100);
  camera.position.set(0, 0, 8);

  const bd = backdrop(), ink = inkCloud(), liveCtx = bd.live.getContext('2d');
  // a faint fixed noise layer: dithers what's left of any banding
  const noise = document.createElement('canvas'); noise.width = 256; noise.height = 160;
  { const nx = noise.getContext('2d'), im = nx.createImageData(256, 160);
    for (let i = 0; i < im.data.length; i += 4) { const v = Math.random() * 255; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 6; }
    nx.putImageData(im, 0, 0); }
  const back = new Mesh(new PlaneGeometry(26, 16), new MeshBasicMaterial({ map: bd.tex, toneMapped: false }));
  function inkFrame(dt) {
    if (!ink.active) return;
    ink.step(dt);
    liveCtx.drawImage(bd.base, 0, 0);
    // softened so faint ink has no colour steps (the depth blur would magnify them into a grid)
    liveCtx.filter = 'blur(10px)';
    liveCtx.drawImage(ink.canvas, 0, 0, bd.live.width, bd.live.height);
    liveCtx.filter = 'none';
    liveCtx.drawImage(noise, 0, 0, bd.live.width, bd.live.height);
    bd.tex.needsUpdate = true;
  }
  back.position.set(1.5, 0, -6);
  scene.add(back);

  const glass = (tint, dist) => new MeshPhysicalMaterial({
    color: tint, transmission: 1, thickness: 2.2, roughness: .1, ior: 1.45,
    attenuationColor: '#3f9a6c', attenuationDistance: dist * 1.6, clearcoat: 1, clearcoatRoughness: .06,
    specularIntensity: 1, envMapIntensity: 1.1, dispersion: .2,
  });
  const bronze = new MeshPhysicalMaterial({ color: '#b98a5a', metalness: 1, roughness: .22, clearcoat: .6, envMapIntensity: 1.4 });

  // One shell = a flattened glass ring with a thin bronze rim along its outer edge.
  function shell(R, tube, flat, mat) {
    const g = new Group();
    const body = new Mesh(new TorusGeometry(R, tube, 96, 360), mat);
    body.scale.set(1, 1, flat);
    const rim = new Mesh(new TorusGeometry(R + tube * .96, tube * .045, 24, 360), bronze);
    rim.scale.set(1, 1, flat);
    g.add(body, rim);
    return g;
  }
  const world = new Group(); scene.add(world);
  // One big ring that holds still on the right, and a small glass pebble (a squashed sphere) drifting low,
  // mostly clear of the ring so the two don't pile up.
  const a = shell(3.7, 1.15, .4, glass('#bfe3c6', .9)); a.position.set(3.3, .2, -1.6); a.rotation.set(1.0, .38, .2);
  const b = new Mesh(new SphereGeometry(.47, 128, 96), glass('#e2f2e2', 1.4)); b.scale.set(1, .62, .8);
  b.material.roughness = .22; b.material.clearcoatRoughness = .2; // soft highlights: no hard dots on a small shape
  b.position.set(1.7, -2.1, -.3);
  world.add(a, b);

  // 4x multisampled, half-float buffers: clean edges and smooth highlights through the post passes.
  const composer = new EffectComposer(renderer, new WebGLRenderTarget(1, 1, { samples: 4, type: HalfFloatType }));
  composer.addPass(new RenderPass(scene, camera));
  const bokeh = new BokehPass(scene, camera, { focus: 9.4, aperture: .0045, maxblur: .011 });
  composer.addPass(bokeh);
  composer.addPass(new OutputPass());

  // Sharp on any screen (device pixels, capped at 2x); steps down on its own if frames run slow.
  let ratio = Math.min(devicePixelRatio || 1, 2), slow = 0, frames = 0;
  function size() {
    const w = innerWidth, h = innerHeight;
    renderer.setPixelRatio(ratio); renderer.setSize(w, h, false);
    composer.setPixelRatio(ratio); composer.setSize(w, h);
    camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  size();

  let t = 0, surge = 0, rest = 1, raf = 0, last = 0;
  const mouse = new Vector2(), look = new Vector2();
  addEventListener('pointermove', (e) => mouse.set(e.clientX / innerWidth - .5, e.clientY / innerHeight - .5), { passive: true });
  const SPEED = .3;
  function pose() {
    // the big ring only follows the pointer a touch; the medium ring does the moving
    world.rotation.set(look.y * .06, look.x * .09, 0);
    b.rotation.set(Math.sin(t * .5) * .7, t * .4, .4 + Math.sin(t * .31) * .5);
    b.position.set(1.7 + Math.cos(t * .27) * .5, -2.1 + Math.sin(t * .33) * .18, -.3 + Math.sin(t * .21) * .25);
  }
  function draw() { pose(); composer.render(); }
  function frame(now) {
    const raw = (now - (last || now)) / 1000, dt = Math.min(.05, raw); last = now;
    if (raw > 0 && ++frames > 30) { slow = raw > .036 ? slow + 1 : Math.max(0, slow - 1); if (slow > 40 && ratio > .75) { ratio *= .8; slow = 0; size(); } }
    t += dt * SPEED * (rest + surge * 4);
    surge *= Math.exp(-dt / .8); inkFrame(dt);
    look.lerp(mouse, Math.min(1, dt * 2));
    draw();
    raf = requestAnimationFrame(frame);
  }
  const holdStill = () => still || matchMedia('(prefers-reduced-motion: reduce)').matches || document.hidden || document.documentElement.classList.contains('still');
  const run = () => { cancelAnimationFrame(raf); last = 0; if (holdStill()) { draw(); return; } raf = requestAnimationFrame(frame); };
  document.addEventListener('visibilitychange', run);
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', run);
  addEventListener('resize', () => { size(); if (holdStill()) draw(); });
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); cancelAnimationFrame(raf); });
  canvas.addEventListener('webglcontextrestored', run);
  t = 6; run();

  return {
    // like: green ink, dislike: red ink. Held still (reduced motion), only the speed-up is skipped too.
    rate(verdict) { if (holdStill()) return; surge = 1; ink.spill(verdict === 'like' ? '92,178,112' : '196,86,64'); },
    progress(p) { rest = 1 + .6 * p; },
    speed: () => SPEED * (rest + surge * 4),
    ratio: () => ratio,
  };
}
