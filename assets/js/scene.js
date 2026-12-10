import * as THREE from '../vendor/three.module.min.js';

const REDUCE = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const ACCENT = 0x5b7cff;

function accentHex() {
  const v = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim();
  try { return new THREE.Color(v || '#5b7cff').getHex(); } catch (e) { return ACCENT; }
}
function makeRenderer(host) {
  try {
    const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    r.setClearAlpha(0);
    host.appendChild(r.domElement);
    return r;
  } catch (e) { return null; }
}


/* ================= hero: abstract 3D form (default) ================= */
function abstractHero() {
  const host = document.querySelector('.hero-scene');
  if (!host) return null;
  const renderer = makeRenderer(host);
  if (!renderer) return null;

  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
  cam.position.set(0, 0, 6.4);

  const group = new THREE.Group();
  scene.add(group);

  const uniforms = {
    uTime: { value: 0 },
    uAccent: { value: new THREE.Color(accentHex()) },
    uMouse: { value: new THREE.Vector2(0, 0) }
  };

  const NOISE = `
  vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
  vec4 mod289(vec4 x){return x-floor(x*(1.0/289.0))*289.0;}
  vec4 permute(vec4 x){return mod289(((x*34.0)+1.0)*x);}
  vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}
  float snoise(vec3 v){
    const vec2 C=vec2(1.0/6.0,1.0/3.0); const vec4 D=vec4(0.0,0.5,1.0,2.0);
    vec3 i=floor(v+dot(v,C.yyy)); vec3 x0=v-i+dot(i,C.xxx);
    vec3 g=step(x0.yzx,x0.xyz); vec3 l=1.0-g; vec3 i1=min(g.xyz,l.zxy); vec3 i2=max(g.xyz,l.zxy);
    vec3 x1=x0-i1+C.xxx; vec3 x2=x0-i2+C.yyy; vec3 x3=x0-D.yyy;
    i=mod289(i);
    vec4 p=permute(permute(permute(i.z+vec4(0.0,i1.z,i2.z,1.0))+i.y+vec4(0.0,i1.y,i2.y,1.0))+i.x+vec4(0.0,i1.x,i2.x,1.0));
    float n_=0.142857142857; vec3 ns=n_*D.wyz-D.xzx;
    vec4 j=p-49.0*floor(p*ns.z*ns.z);
    vec4 x_=floor(j*ns.z); vec4 y_=floor(j-7.0*x_);
    vec4 x=x_*ns.x+ns.yyyy; vec4 y=y_*ns.x+ns.yyyy; vec4 h=1.0-abs(x)-abs(y);
    vec4 b0=vec4(x.xy,y.xy); vec4 b1=vec4(x.zw,y.zw);
    vec4 s0=floor(b0)*2.0+1.0; vec4 s1=floor(b1)*2.0+1.0; vec4 sh=-step(h,vec4(0.0));
    vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy; vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
    vec3 p0=vec3(a0.xy,h.x); vec3 p1=vec3(a0.zw,h.y); vec3 p2=vec3(a1.xy,h.z); vec3 p3=vec3(a1.zw,h.w);
    vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
    p0*=norm.x; p1*=norm.y; p2*=norm.z; p3*=norm.w;
    vec4 m=max(0.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0); m=m*m;
    return 42.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
  }`;

  const mat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: NOISE + `
      uniform float uTime; uniform vec2 uMouse;
      varying vec3 vNormal; varying vec3 vPos; varying float vDisp;
      float fbm(vec3 p){
        float s = 0.0, a = 0.5;
        for (int i = 0; i < 3; i++) { s += a * snoise(p); p *= 1.94; a *= 0.46; }
        return s;
      }
      void main() {
        vec3 n = normalize(normal);
        float t = uTime * 0.22;
        float d = fbm(position * 0.72 + vec3(t, t * 0.7, -t * 0.5));
        d += 0.22 * snoise(position * 2.1 + vec3(-t * 1.3, t, t * 0.4));
        float disp = d * 0.27 + 0.02 * uMouse.x;
        vDisp = d;
        vec3 p = position + n * disp;
        vPos = p;
        vNormal = normalize(normalMatrix * n);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: `
      uniform vec3 uAccent;
      varying vec3 vNormal; varying vec3 vPos; varying float vDisp;
      void main() {
        vec3 n = normalize(vNormal);
        vec3 viewDir = vec3(0.0, 0.0, 1.0);
        float fres = pow(1.0 - clamp(abs(dot(n, viewDir)), 0.0, 1.0), 2.1);
        vec3 key = normalize(vec3(-0.55, 0.75, 0.62));
        float spec = pow(max(dot(n, key), 0.0), 26.0);
        float sky = smoothstep(-1.0, 1.0, n.y);
        vec3 base = mix(vec3(0.012, 0.018, 0.034), vec3(0.10, 0.15, 0.28), sky);
        vec3 col = base;
        col += uAccent * fres * 1.15;
        col += vec3(0.75, 0.86, 1.0) * spec * 0.9;
        col += uAccent * smoothstep(0.25, 0.9, vDisp) * 0.22;
        gl_FragColor = vec4(col, 1.0);
      }`,
    transparent: false,
    side: THREE.FrontSide,
    depthWrite: true
  });

  const geo = new THREE.SphereGeometry(1.55, 180, 120);
  const blob = new THREE.Mesh(geo, mat);
  blob.scale.set(0.94, 1.09, 0.94);
  group.add(blob);

  // faint orbital cage, far behind the form
  const shell = new THREE.Mesh(
    new THREE.IcosahedronGeometry(2.9, 1),
    new THREE.MeshBasicMaterial({ color: accentHex(), wireframe: true, transparent: true, opacity: 0.09, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  shell.position.z = -2.6;
  group.add(shell);

  // orbit points
  const orbitPts = [];
  for (let i = 0; i < 900; i++) {
    const r = 2.35 + Math.random() * 0.85;
    const th = Math.random() * Math.PI * 2;
    const ph = Math.acos(2 * Math.random() - 1);
    orbitPts.push(new THREE.Vector3(r * Math.sin(ph) * Math.cos(th), r * Math.cos(ph) * 0.55, r * Math.sin(ph) * Math.sin(th)));
  }
  const orbit = new THREE.Points(new THREE.BufferGeometry().setFromPoints(orbitPts),
    new THREE.PointsMaterial({ size: 0.022, color: 0xffffff, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false }));
  group.add(orbit);

  let mx = 0, my = 0, tx = 0, ty = 0;
  window.addEventListener('mousemove', (e) => {
    tx = (e.clientX / window.innerWidth - 0.5) * 2;
    ty = (e.clientY / window.innerHeight - 0.5) * 2;
  }, { passive: true });

  function size() {
    const r = host.getBoundingClientRect();
    const w = Math.max(1, r.width), h = Math.max(1, r.height);
    renderer.setSize(w, h, false);
    cam.aspect = w / h; cam.updateProjectionMatrix();
  }
  new ResizeObserver(size).observe(host);
  size();

  let raf = null, t0 = performance.now();
  function frame(now) {
    const t = (now - t0) / 1000;
    uniforms.uTime.value = REDUCE ? 3.2 : t;
    mx += (tx - mx) * 0.04; my += (ty - my) * 0.04;
    uniforms.uMouse.value.set(mx, my);
    group.rotation.y = t * 0.16 + mx * 0.3;
    group.rotation.x = my * 0.16 + Math.sin(t * 0.24) * 0.06;
    shell.rotation.y = -t * 0.04;
    orbit.rotation.y = t * 0.07;
    group.position.set(0.62, -0.05 + Math.sin(t * 0.45) * 0.04, 0);
    renderer.render(scene, cam);
    if (!REDUCE) raf = requestAnimationFrame(frame);
  }
  frame(performance.now());

  return {
    el: host,
    stop() { if (raf) cancelAnimationFrame(raf); raf = null; },
    start() { if (!raf && !REDUCE) raf = requestAnimationFrame(frame); },
    renderOnce() { renderer.render(scene, cam); }
  };
}

/* ================= hero: portrait point-cloud sculpture (alt: ?face) ================= */

/* ================= hero: steel-blue wireframe structure ================= */
function wireHero() {
  const host = document.querySelector('.hero-scene');
  if (!host) return null;
  const renderer = makeRenderer(host);
  if (!renderer) return null;

  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
  cam.position.set(0, 0, 6.4);

  const group = new THREE.Group();
  scene.add(group);

  function displacedWire(radius, detail, amp, opacity) {
    const geo = new THREE.IcosahedronGeometry(radius, detail);
    const pos = geo.attributes.position;
    const v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      const n = Math.sin(v.x * 2.1 + v.z * 0.7) * Math.cos(v.y * 1.7) * 0.6
              + Math.sin(v.z * 2.7 - v.x * 0.9) * 0.4;
      v.multiplyScalar(1 + n * amp);
      pos.setXYZ(i, v.x, v.y, v.z);
    }
    const seg = new THREE.WireframeGeometry(geo);
    return new THREE.LineSegments(seg, new THREE.LineBasicMaterial({
      color: accentHex(), transparent: true, opacity: opacity,
      blending: THREE.AdditiveBlending, depthWrite: false
    }));
  }

  const core = displacedWire(1.95, 4, 0.13, 0.26);
  const cage = displacedWire(2.75, 1, 0.07, 0.13);
  const halo = displacedWire(3.5, 1, 0.04, 0.07);
  group.add(core, cage, halo);

  const nodeGeo = new THREE.BufferGeometry();
  const nodes = [];
  for (let i = 0; i < 220; i++) {
    const th = Math.random() * Math.PI * 2;
    const ph = Math.acos(2 * Math.random() - 1);
    const r = 2.05 + Math.random() * 1.2;
    nodes.push(new THREE.Vector3(r * Math.sin(ph) * Math.cos(th), r * Math.cos(ph), r * Math.sin(ph) * Math.sin(th)));
  }
  nodeGeo.setFromPoints(nodes);
  const nodePts = new THREE.Points(nodeGeo, new THREE.PointsMaterial({
    size: 0.028, color: 0xA9BEFF, transparent: true, opacity: 0.55,
    blending: THREE.AdditiveBlending, depthWrite: false
  }));
  group.add(nodePts);

  let mx = 0, my = 0, tx = 0, ty = 0;
  window.addEventListener('mousemove', (e) => {
    tx = (e.clientX / window.innerWidth - 0.5) * 2;
    ty = (e.clientY / window.innerHeight - 0.5) * 2;
  }, { passive: true });

  function size() {
    const r = host.getBoundingClientRect();
    const w = Math.max(1, r.width), h = Math.max(1, r.height);
    renderer.setSize(w, h, false);
    cam.aspect = w / h; cam.updateProjectionMatrix();
  }
  new ResizeObserver(size).observe(host);
  size();

  let raf = null;
  const t0 = performance.now();
  function frame(now) {
    const t = (now - t0) / 1000;
    mx += (tx - mx) * 0.04; my += (ty - my) * 0.04;
    group.rotation.y = t * 0.12 + mx * 0.34;
    group.rotation.x = my * 0.18 + Math.sin(t * 0.22) * 0.07;
    cage.rotation.y = -t * 0.06;
    halo.rotation.x = t * 0.05;
    nodePts.rotation.y = t * 0.09;
    group.position.set(0, 0.05 + Math.sin(t * 0.4) * 0.03, 0);
    renderer.render(scene, cam);
    if (!REDUCE) raf = requestAnimationFrame(frame);
  }
  frame(performance.now());

  return {
    el: host,
    stop() { if (raf) cancelAnimationFrame(raf); raf = null; },
    start() { if (!raf && !REDUCE) raf = requestAnimationFrame(frame); },
    renderOnce() { renderer.render(scene, cam); }
  };
}

function portraitHero() {
  const host = document.querySelector('.hero-scene');
  if (!host) return null;
  const renderer = makeRenderer(host);
  if (!renderer) return null;

  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
  cam.position.set(0, 0, 7.6);

  const group = new THREE.Group();
  scene.add(group);

  const WU = 3.44, HU = 4.3;
  const N = 34000;
  const target = new Float32Array(N * 3);
  const start = new Float32Array(N * 3);
  const colors = new Float32Array(N * 3);
  const delays = new Float32Array(N);
  const pos = new Float32Array(N * 3);

  const img = new Image();
  let built = false, count = 0;

  const cA = new THREE.Color('#22304F');
  const cB = new THREE.Color('#8FA6D8');
  const cC = new THREE.Color('#FFFFFF');

  const uniforms = {
    uTime: { value: 0 },
    uScan: { value: 9 },
    uSize: { value: 0.078 * Math.min(window.devicePixelRatio || 1, 2) },
    uAccent: { value: new THREE.Color(accentHex()) }
  };

  function build() {
    const w = img.naturalWidth, h = img.naturalHeight;
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    const ctx = cv.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(img, 0, 0);
    const data = ctx.getImageData(0, 0, w, h).data;

    let n = 0;
    for (let y = 0; y < h && n < N; y++) {
      for (let x = 0; x < w && n < N; x++) {
        const i = (y * w + x) * 4;
        if (data[i + 3] < 40) continue;
        const z = (data[i] / 255 - 0.5) * 0.6;
        const l = data[i + 1] / 255;
        const px = (x / w - 0.5) * WU;
        const py = (0.5 - y / h) * HU + 0.05;

        // fake studio light: key light from upper-left, cool fill from right
        const nx = (x / w - 0.5) * 2;
        const shade = 1.0 - (nx + 1) * 0.2;

        const c = new THREE.Color();
        const v = Math.max(0, Math.min(1, Math.pow(l, 0.85) * shade * 1.85));
        if (v > 0.5) c.copy(cB).lerp(cC, Math.min(1, (v - 0.5) / 0.5));
        else c.copy(cA).lerp(cB, v / 0.5);

        target[n * 3] = px; target[n * 3 + 1] = py; target[n * 3 + 2] = z;
        colors[n * 3] = c.r; colors[n * 3 + 1] = c.g; colors[n * 3 + 2] = c.b;

        const spread = 1.6 + Math.random() * 2.1;
        start[n * 3] = px * 1.3 + (Math.random() - 0.5) * 2 * spread;
        start[n * 3 + 1] = py * 1.3 + (Math.random() - 0.5) * 2 * spread;
        start[n * 3 + 2] = (Math.random() - 0.5) * 2 * spread * 1.5;

        delays[n] = 0.15 + Math.random() * 0.8 + (1 - (y / h)) * 0.3;
        n++;
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const mat = new THREE.ShaderMaterial({
      uniforms,
      vertexShader: `
        attribute vec3 color;
        uniform float uTime, uScan, uSize;
        varying vec3 vColor;
        varying float vGlow;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          float d = abs(position.y - uScan);
          vGlow = smoothstep(0.26, 0.0, d) * 0.75;
          float breathe = 0.94 + 0.06 * sin(uTime * 1.1 + position.y * 2.2);
          vColor = color + vec3(0.2, 0.32, 0.6) * vGlow;
          gl_PointSize = uSize * breathe * (1.0 + vGlow * 0.9) * (300.0 / max(0.001, -mv.z));
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `
        varying vec3 vColor;
        varying float vGlow;
        void main() {
          vec2 c = gl_PointCoord - 0.5;
          float d = length(c);
          if (d > 0.5) discard;
          float a = smoothstep(0.5, 0.06, d);
          gl_FragColor = vec4(vColor, a * (0.9 + vGlow * 0.3));
        }`,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });

    group.add(new THREE.Points(geo, mat));

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(1.74, 1.752, 160),
      new THREE.MeshBasicMaterial({ color: accentHex(), transparent: true, opacity: 0.28, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    ring.position.set(0, 0.62, -0.7);
    group.add(ring);

    count = n;
    built = true;
  }

  let mx = 0, my = 0, tx = 0, ty = 0;
  window.addEventListener('mousemove', (e) => {
    tx = (e.clientX / window.innerWidth - 0.5) * 2;
    ty = (e.clientY / window.innerHeight - 0.5) * 2;
  }, { passive: true });

  function size() {
    const r = host.getBoundingClientRect();
    const w = Math.max(1, r.width), h = Math.max(1, r.height);
    renderer.setSize(w, h, false);
    cam.aspect = w / h; cam.updateProjectionMatrix();
  }
  new ResizeObserver(size).observe(host);
  size();

  let raf = null, t0 = performance.now();
  const ease = (x) => 1 - Math.pow(1 - x, 3);

  function frame(now) {
    const t = (now - t0) / 1000;
    uniforms.uTime.value = t;
    if (built) {
      for (let i = 0; i < count; i++) {
        const p = Math.min(1, Math.max(0, (t - delays[i]) / 1.9));
        const e = REDUCE ? 1 : ease(p);
        const j = i * 3;
        pos[j] = start[j] + (target[j] - start[j]) * e;
        pos[j + 1] = start[j + 1] + (target[j + 1] - start[j + 1]) * e;
        pos[j + 2] = start[j + 2] + (target[j + 2] - start[j + 2]) * e;
      }
      const g = group.children[0].geometry;
      g.attributes.position.needsUpdate = true;
      g.computeBoundingSphere();
      // scan line sweeps down the figure
      const cycle = (t * 0.42) % 1;
      uniforms.uScan.value = 2.6 - cycle * 5.2;
    }
    mx += (tx - mx) * 0.045; my += (ty - my) * 0.045;
    group.rotation.y = mx * 0.24 + Math.sin(t * 0.22) * 0.045;
    group.rotation.x = my * 0.11;
    group.position.y = -0.12 + Math.sin(t * 0.5) * 0.03;
    renderer.render(scene, cam);
    if (!REDUCE) raf = requestAnimationFrame(frame);
  }

  img.onload = () => { build(); t0 = performance.now(); frame(performance.now()); };
  img.src = 'assets/img/portrait-points.png';
  frame(performance.now());

  return {
    el: host,
    stop() { if (raf) cancelAnimationFrame(raf); raf = null; },
    start() { if (!raf && !REDUCE) raf = requestAnimationFrame(frame); },
    renderOnce() { renderer.render(scene, cam); }
  };
}

/* ================= band: 3D data landscape ================= */
function bandScene() {
  const host = document.querySelector('.band-scene');
  if (!host) return null;
  const renderer = makeRenderer(host);
  if (!renderer) return null;

  const scene = new THREE.Scene();
  const fogCol = new THREE.Color('#07080A');
  scene.fog = new THREE.Fog(fogCol, 5.5, 13.5);

  const cam = new THREE.PerspectiveCamera(40, 1, 0.1, 200);
  cam.position.set(0, 2.35, 8.2);

  const COLS = 46, ROWS = 24, GAP = 0.32;
  const geo = new THREE.BoxGeometry(0.11, 1, 0.11);
  const mat = new THREE.MeshBasicMaterial({ color: accentHex(), transparent: true, opacity: 0.55, wireframe: true });
  const mesh = new THREE.InstancedMesh(geo, mat, COLS * ROWS);
  const dummy = new THREE.Object3D();
  const data = [];
  for (let x = 0; x < COLS; x++) {
    for (let z = 0; z < ROWS; z++) {
      data.push({ x: (x - COLS / 2) * GAP, z: (z - ROWS / 2) * GAP });
    }
  }
  scene.add(mesh);

  function size() {
    const r = host.getBoundingClientRect();
    const w = Math.max(1, r.width), h = Math.max(1, r.height);
    renderer.setSize(w, h, false);
    cam.aspect = w / h; cam.updateProjectionMatrix();
  }
  new ResizeObserver(size).observe(host);
  size();

  let raf = null, t0 = performance.now();
  function frame(now) {
    const t = (now - t0) / 1000;
    for (let i = 0; i < data.length; i++) {
      const d = data[i];
      const dist = Math.sqrt(d.x * d.x + d.z * d.z);
      const h = 0.1 + Math.max(0, Math.sin(dist * 1.05 - t * 0.85) * 0.95 + Math.sin(d.x * 0.65 + t * 0.45) * 0.3 + 0.85) * 0.52;
      dummy.position.set(d.x, h / 2, d.z);
      dummy.scale.set(1, h, 1);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
    cam.position.x = Math.sin(t * 0.11) * 1.1;
    cam.lookAt(0, 0.15, 0);
    renderer.render(scene, cam);
    if (!REDUCE) raf = requestAnimationFrame(frame);
  }
  frame(performance.now());

  return {
    el: host,
    stop() { if (raf) cancelAnimationFrame(raf); raf = null; },
    start() { if (!raf && !REDUCE) { raf = requestAnimationFrame(frame); } },
    renderOnce() { renderer.render(scene, cam); }
  };
}


/* ================= per-page 3D objects ================= */
function shape(name) {
  const g = new THREE.Group();
  const wire = (geo, op, col) => new THREE.Mesh(geo, new THREE.MeshBasicMaterial({
    color: col || accentHex(), wireframe: true, transparent: true, opacity: op,
    blending: THREE.AdditiveBlending, depthWrite: false
  }));
  const dots = (geo, size, op) => new THREE.Points(geo, new THREE.PointsMaterial({
    size, color: 0xffffff, transparent: true, opacity: op,
    blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true
  }));

  if (name === 'network') {
    const R = 1.25;
    const geo = new THREE.IcosahedronGeometry(R, 2);
    g.add(wire(geo, 0.09));
    const pos = geo.attributes.position;
    const seen = new Set(), pts = [];
    for (let i = 0; i < pos.count; i++) {
      const v = new THREE.Vector3().fromBufferAttribute(pos, i);
      const k = v.toArray().map((n) => n.toFixed(2)).join(',');
      if (seen.has(k)) continue; seen.add(k); pts.push(v);
    }
    g.add(dots(new THREE.BufferGeometry().setFromPoints(pts), 0.045, 0.75));
    const hub = new THREE.Mesh(new THREE.IcosahedronGeometry(R * 0.42, 1),
      new THREE.MeshBasicMaterial({ color: accentHex(), wireframe: true, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false }));
    g.add(hub);
  } else if (name === 'knot') {
    const geo = new THREE.TorusKnotGeometry(0.95, 0.26, 128, 12, 2, 3);
    g.add(wire(geo, 0.18));
    const pts = [];
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i += 6) pts.push(new THREE.Vector3().fromBufferAttribute(p, i));
    g.add(dots(new THREE.BufferGeometry().setFromPoints(pts), 0.035, 0.6));
  } else if (name === 'lattice') {
    const geo = new THREE.BoxGeometry(2.2, 2.2, 2.2, 4, 4, 4);
    g.add(wire(geo, 0.12));
    const pts = [];
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i += 3) pts.push(new THREE.Vector3().fromBufferAttribute(p, i));
    g.add(dots(new THREE.BufferGeometry().setFromPoints(pts), 0.04, 0.7));
  } else if (name === 'rings') {
    for (let i = 0; i < 5; i++) {
      const r = 0.55 + i * 0.24;
      const t = new THREE.Mesh(new THREE.TorusGeometry(r, 0.006 + i * 0.004, 8, 120),
        new THREE.MeshBasicMaterial({ color: i % 2 ? accentHex() : 0xffffff, transparent: true, opacity: 0.28 - i * 0.03, blending: THREE.AdditiveBlending, depthWrite: false }));
      t.rotation.x = Math.PI / 2 + i * 0.28;
      t.rotation.y = i * 0.4;
      g.add(t);
    }
    g.add(dots(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0)]), 0.09, 0.9));
  } else if (name === 'helix') {
    const a = [], b = [], segs = [];
    for (let i = 0; i < 120; i++) {
      const t = (i / 120) * Math.PI * 6;
      a.push(new THREE.Vector3(Math.cos(t) * 0.85, (i / 120 - 0.5) * 3.1, Math.sin(t) * 0.85));
      b.push(new THREE.Vector3(-Math.cos(t) * 0.85, (i / 120 - 0.5) * 3.1, -Math.sin(t) * 0.85));
      if (i % 5 === 0) segs.push(a[a.length - 1], b[b.length - 1]);
    }
    g.add(new THREE.Points(new THREE.BufferGeometry().setFromPoints(a.concat(b)),
      new THREE.PointsMaterial({ size: 0.05, color: 0xffffff, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false })));
    g.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(segs),
      new THREE.LineBasicMaterial({ color: accentHex(), transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false })));
  } else {
    const geo = new THREE.PlaneGeometry(3.4, 3.4, 26, 26);
    g.add(wire(geo, 0.22));
    const pts = [];
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i += 2) pts.push(new THREE.Vector3().fromBufferAttribute(p, i));
    g.add(dots(new THREE.BufferGeometry().setFromPoints(pts), 0.032, 0.55));
    g.rotation.x = -Math.PI / 2.6;
  }
  return g;
}

function objectScenes() {
  const out = [];
  document.querySelectorAll('[data-obj]').forEach((host) => {
    const renderer = makeRenderer(host);
    if (!renderer) return;
    const scene = new THREE.Scene();
    const cam = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
    cam.position.set(0, 0, 5.2);
    const group = shape(host.dataset.obj || 'network');
    scene.add(group);

    function size() {
      const r = host.getBoundingClientRect();
      const w = Math.max(1, r.width), h = Math.max(1, r.height);
      renderer.setSize(w, h, false);
      cam.aspect = w / h; cam.updateProjectionMatrix();
    }
    new ResizeObserver(size).observe(host);
    size();

    let mx = 0, my = 0, tx = 0, ty = 0, raf = null;
    host.addEventListener('pointermove', (e) => {
      const r = host.getBoundingClientRect();
      tx = ((e.clientX - r.left) / r.width - 0.5) * 2;
      ty = ((e.clientY - r.top) / r.height - 0.5) * 2;
    });
    const t0 = performance.now();
    function frame(now) {
      const t = (now - t0) / 1000;
      mx += (tx - mx) * 0.06; my += (ty - my) * 0.06;
      group.rotation.y = t * 0.22 + mx * 0.5;
      group.rotation.x = Math.sin(t * 0.3) * 0.16 + my * 0.35;
      group.rotation.z = Math.sin(t * 0.18) * 0.1;
      renderer.render(scene, cam);
      if (!REDUCE) raf = requestAnimationFrame(frame);
    }
    frame(performance.now());
    out.push({
      el: host,
      stop() { if (raf) cancelAnimationFrame(raf); raf = null; },
      start() { if (!raf && !REDUCE) raf = requestAnimationFrame(frame); },
      renderOnce() { renderer.render(scene, cam); }
    });
  });
  return out;
}

const heroHost = document.querySelector('.hero-scene');
const wantFace = heroHost && (heroHost.dataset.hero === 'face' || /(^|[?&])face(=|&|$)/.test(location.search));
const scenes = [(wantFace ? portraitHero() : wireHero()), bandScene(), ...objectScenes()].filter(Boolean);

if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      const s = scenes.find((x) => x.el === e.target);
      if (!s) return;
      if (e.isIntersecting) { s.start(); s.renderOnce(); } else s.stop();
    });
  }, { threshold: 0.01 });
  scenes.forEach((s) => io.observe(s.el));
}
document.addEventListener('visibilitychange', () => {
  scenes.forEach((s) => (document.hidden ? s.stop() : s.start()));
});
window.addEventListener('themechange', () => scenes.forEach((s) => s.renderOnce()));
