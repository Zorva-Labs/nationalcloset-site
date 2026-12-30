/* The interactive 3D view: the same design, built as real geometry you can
   orbit, zoom and click. Walls are one-sided, so the walls between you and
   the room disappear as you swing around it (the dollhouse view). Plan
   (x, y) maps to three.js (x, z); elevation is y. */
import * as THREE from './vendor/three.module.min.js';
import { OrbitControls } from './vendor/OrbitControls.js';
import { openPantry, noPosts, standardXs, pantryPosts, POST, layoutWall, wallFrames, at, fronts, closetParts, closetDoors, counterRuns, counterThick, construction, cornerLeg, cornerTurn, closetRunStarts, closetRightPanels, nextWall, supportParts, trimRuns, cornerReach, shelfCount, slideLen, drawerDepth, ceilingAt, ceilingLine, ceilingSpec, hasSink, sinkWidth, takesCounter, isCornerCab, cornerGeom, cornerFaces, cornerShape, legsOn, cornerToes, closetToe, floorBottom, openSides, slides, trackDepth, closetSlide, spiceRails, isSpice } from './engine.js';
import { dimensions3d } from './measure-grid.js';
import { navigationPad } from './resize.js';
import { resolveLook, finishOf, counterOf, pullSpots, SINKS } from './looks.js';
import { paintWood } from './wood.js';
export { FINISHES, COUNTERS } from './looks.js';

/* A seeded random, so every picture of a drawing comes out the same. */
const rng = (seed) => { let s = (seed >>> 0) % 2147483647 || 1; return () => ((s = (s * 16807) % 2147483647) / 2147483647); };
const hash = (str) => { let h = 2166136261; for (const c of String(str)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const shade = (hex, k) => { const c = new THREE.Color(hex); c.multiplyScalar(k); return `#${c.getHexString()}`; };
/* Draw at x and again one tile over, so a mark near the edge wraps. */
const wrapped = (g, W, H, draw) => { for (const ox of [-W, 0, W]) for (const oy of [-H, 0, H]) { g.save(); g.translate(ox, oy); draw(); g.restore(); } };

/* Stone: veins, specks or a concrete mottle. */
function paintStone(g, W, H, c, r) {
  g.fillStyle = c.color; g.fillRect(0, 0, W, H);
  if (c.mottle || c.speck) for (let i = 0; i < 50; i++) {
    const x = r() * W, y = r() * H, rad = 40 + r() * 170, col = r() < 0.5 ? '255,255,255' : '0,0,0', a = 0.03 + r() * 0.05;
    wrapped(g, W, H, () => { const gr = g.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, `rgba(${col},${a})`); gr.addColorStop(1, `rgba(${col},0)`); g.fillStyle = gr; g.fillRect(x - rad, y - rad, 2 * rad, 2 * rad); });
  }
  if (c.speck) for (let i = 0; i < 14000; i++) { g.globalAlpha = 0.25 + r() * 0.6; g.fillStyle = r() < 0.62 ? c.speck : r() < 0.5 ? '#ffffff' : shade(c.color, 0.7); const s = 0.8 + r() * 2.6; g.fillRect(r() * W, r() * H, s, s); }
  if (c.vein) {
    g.strokeStyle = c.vein; g.lineCap = 'round';
    for (let i = 0; i < 9; i++) {
      let x = r() * W, y = r() * H, ang = -0.5 + (r() - 0.5) * 0.6; const pts = [[x, y]], main = i < 5;
      for (let s = 0; s < (main ? 70 : 18); s++) { ang += (r() - 0.5) * 0.45; x += Math.cos(ang) * 18; y += Math.sin(ang) * 18; pts.push([x, y]); }
      const lw = main ? 0.8 + r() * 2.4 : 0.5 + r() * 0.8, a = main ? 0.3 + r() * 0.3 : 0.25;
      wrapped(g, W, H, () => {
        for (const [wmul, amul] of [[6, 0.12], [1, 1]]) { g.globalAlpha = a * amul; g.lineWidth = lw * wmul; g.beginPath(); pts.forEach(([px, py], k) => (k ? g.lineTo(px, py) : g.moveTo(px, py))); g.stroke(); }
      });
    }
  }
  g.globalAlpha = 1;
}
/* Pixel noise over what is already drawn, for carpet and concrete. */
function grainNoise(g, W, H, amt, r) {
  const im = g.getImageData(0, 0, W, H), d = im.data;
  for (let i = 0; i < d.length; i += 4) { const k = 1 + (r() - 0.5) * amt; d[i] *= k; d[i + 1] *= k; d[i + 2] *= k; }
  g.putImageData(im, 0, 0);
}
/* The floor, one repeat of it. Returns the inches the canvas covers (su across, sv along the boards). */
function paintFloor(g, W, H, type, c, r) {
  if (type === 'hardwood' || type === 'lvp') {
    const cols = type === 'lvp' ? 8 : 12, colW = W / cols, pxIn = H / 96;
    g.fillStyle = shade(c.color, 0.6); g.fillRect(0, 0, W, H);
    for (let i = 0; i < cols; i++) {
      let y = -r() * 48 * pxIn;
      while (y < H) {
        const len = (type === 'lvp' ? 48 : 18 + r() * 66) * pxIn, tone = type === 'lvp' ? 0.95 + r() * 0.1 : 0.86 + r() * 0.26;
        for (const oy of [0, y + len > H ? -H : null].filter((v) => v !== null)) {
          g.save(); g.beginPath(); g.rect(i * colW + 0.6, y + oy + 0.6, colW - 1.2, len - 1.2); g.clip();
          g.fillStyle = shade(c.color, tone); g.fillRect(i * colW, y + oy, colW, len);
          g.strokeStyle = c.grain;
          for (let l = 0; l < 7; l++) {
            const x0 = i * colW + r() * colW, a = 1 + r() * 3, k = 1 + r() * 2, ph = r() * 6.283;
            g.globalAlpha = 0.14 + r() * 0.22; g.lineWidth = 0.5 + r() * 1.2; g.beginPath();
            for (let yy = 0; yy <= len; yy += 6) { const xx = x0 + a * Math.sin((yy / len) * 6.283 * k + ph); if (yy) g.lineTo(xx, y + oy + yy); else g.moveTo(xx, y + oy + yy); }
            g.stroke();
          }
          g.restore(); g.globalAlpha = 1;
        }
        y += len;
      }
    }
    return { su: type === 'lvp' ? 56 : 60, sv: 96 };
  }
  if (type === 'tile') {
    g.fillStyle = c.grout; g.fillRect(0, 0, W, H);
    const t = W / 2;
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
      g.save(); g.beginPath(); g.rect(i * t + 1, j * t + 1, t - 2, t - 2); g.clip(); g.translate(i * t, j * t);
      paintStone(g, t, t, { color: shade(c.color, 0.96 + r() * 0.08), vein: c.vein, mottle: !c.vein }, r);
      g.restore();
    }
    return { su: 48, sv: 48 };
  }
  if (type === 'carpet') { g.fillStyle = c.color; g.fillRect(0, 0, W, H); grainNoise(g, W, H, 0.34, r); return { su: 18, sv: 18 }; }
  paintStone(g, W, H, { color: c.color, mottle: true }, r); grainNoise(g, W, H, 0.06, r);
  return { su: 120, sv: 120 };
}

export function createScene(host, { onPick } = {}) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  host.appendChild(renderer.domElement);
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  renderer.domElement.style.touchAction = 'none';
  host.style.position='relative';
  const measureOverlay=document.createElementNS('http://www.w3.org/2000/svg','svg');
  measureOverlay.setAttribute('data-measure-3d','');measureOverlay.setAttribute('aria-label','Model measurements in inches');
  Object.assign(measureOverlay.style,{position:'absolute',inset:'0',width:'100%',height:'100%',pointerEvents:'none',display:'none',overflow:'hidden'});
  host.appendChild(measureOverlay);
  let measuredDims=[],measurementMode=false;


  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#f4efe6');
  const camera = new THREE.PerspectiveCamera(38, 1, 1, 5000);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.maxPolarAngle = Math.PI / 2 - 0.02;
  controls.minDistance = 30;
  controls.screenSpacePanning=true;
  controls.enablePan=true;

  // a soft studio room reflected in every surface, so stainless and glass read as metal and glass
  scene.environment = (() => {
    const env = new THREE.Scene(), pm = new THREE.PMREMGenerator(renderer);
    const shell = new THREE.Mesh(new THREE.BoxGeometry(12, 6, 12), new THREE.MeshBasicMaterial({ color: '#d6d1c8', side: THREE.BackSide }));
    shell.position.y = 3; env.add(shell);
    const lamp = (w, h, x, y, z, ry, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(k, k, k * 0.96), side: THREE.DoubleSide })); m.position.set(x, y, z); m.rotation.y = ry; env.add(m); };
    lamp(7, 4, 0, 5.9, 0, 0, 9); env.children.at(-1).rotation.x = Math.PI / 2;
    lamp(5, 3, -5.9, 3, 0, Math.PI / 2, 6); lamp(4, 2.5, 5.9, 3.2, 1, -Math.PI / 2, 3.5); lamp(6, 2.5, 0, 3, -5.9, 0, 5); lamp(6, 1.2, 0, 0.6, 5.9, 0, 1.6);
    const tex = pm.fromScene(env, 0.035).texture; pm.dispose(); return tex;
  })();
  scene.environmentIntensity = 0.4;
  scene.add(new THREE.HemisphereLight('#ffffff', '#b8a992', 0.8));
  const sun = new THREE.DirectionalLight('#ffffff', 1.35);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.0004;
  scene.add(sun, sun.target);

  let root = new THREE.Group(); scene.add(root);
  let pickables = [], wallPickables=[],dropDesign=null,dropFrames=null,frameIds=new Map(),selected = null, fitted = false, frameInfo = null;
  const matCache = new Map();
  const mat = (color, { rough = 0.6, metal = 0, side = THREE.FrontSide, opacity = 1 } = {}) => {
    const key = `${color}|${rough}|${metal}|${side}|${opacity}`;
    if (!matCache.has(key)) matCache.set(key, new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, side, transparent: opacity < 1, opacity }));
    return matCache.get(key);
  };

  /* Textures drawn once per scene and kept: wood, stone, floors. */
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const texCache = new Map();
  const canvasTex = (key, w, h, paintFn) => {
    if (texCache.has(key)) return texCache.get(key);
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const info = paintFn(cv.getContext('2d', { willReadFrequently: true }), w, h, rng(hash(key)));
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; t.userData = info || {};
    texCache.set(key, t); return t;
  };
  const texMat = (key, tex, grain, { rough = 0.55, side = THREE.FrontSide } = {}) => {
    const k = `tex|${key}|${side}`;
    if (!matCache.has(k)) { const m = new THREE.MeshStandardMaterial({ map: tex, roughness: rough, metalness: 0, side }); m.userData.grain = grain; matCache.set(k, m); }
    return matCache.get(k);
  };
  /* A cabinet finish: paint is a flat color; a stain is wood grain, 12" across and 48" along the grain. */
  const finishMat = (key, { side } = {}) => {
    const f = finishOf(key);
    if (f.kind !== 'stain') return mat(f.color, { rough: 0.5, side });
    return texMat(f.key, canvasTex(`wood|${f.key}`, 512, 2048, (g, W, H, r) => paintWood(g, W, H, f, r)), { su: 12, sv: 48 }, { rough: 0.5, side });
  };
  const grooveMat = (key) => mat(shade(finishOf(key).color, 0.66), { rough: 0.7 });
  const counterMat = (key) => {
    const c = counterOf(key);
    if (c.wood) return texMat(`ct-${c.key}`, canvasTex(`wood|ct|${c.key}`, 512, 2048, (g, W, H, r) => paintWood(g, W, H, c, r)), { su: 12, sv: 48 }, { rough: c.rough });
    if (c.vein || c.speck || c.mottle) return texMat(`ct-${c.key}`, canvasTex(`stone|${c.key}`, 1024, 1024, (g, W, H, r) => paintStone(g, W, H, c, r)), { su: 48, sv: 48 }, { rough: c.rough });
    return mat(c.color, { rough: c.rough });
  };
  const metalMat = (m, side) => mat(m.color, { rough: m.rough, metal: m.metal, side });
  const floorMat = (fl) => {
    const type = fl.type.key, key = `floor|${type}|${fl.color.key}`;
    const W = type === 'carpet' ? 256 : type === 'hardwood' || type === 'lvp' ? 512 : 1024, H = type === 'carpet' ? 256 : 1024;
    const tex = canvasTex(key, W, H, (g, w, h, r) => paintFloor(g, w, h, type, fl.color, r));
    return { m: texMat(key, tex, null, { rough: { hardwood: 0.45, lvp: 0.5, tile: 0.3, carpet: 1, concrete: 0.35 }[type] }), tex };
  };
  /* Box faces get UVs in inches, turned so the grain runs the long way of each face — stiles up, rails across, drawer fronts across. */
  let rnd = rng(1);
  function grainUV(g, w, h, d, { su, sv }) {
    const uv = g.attributes.uv, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]], ou = rnd() * 4, ov = rnd() * 4;
    for (let fi = 0; fi < 6; fi++) {
      const [a, b] = dims[fi], swap = a > b;
      for (let v = 0; v < 4; v++) {
        const i = fi * 4 + v, u0 = uv.getX(i), v0 = uv.getY(i);
        if (swap) uv.setXY(i, ou + (v0 * b) / su, ov + (u0 * a) / sv); else uv.setXY(i, ou + (u0 * a) / su, ov + (v0 * b) / sv);
      }
    }
  }

  let sized = '', fixedSize = false;
  function resize() {
    if (fixedSize) return draw();
    const w = host.clientWidth || 600, h = host.clientHeight || 400;
    if (sized === `${w}x${h}`) return draw();
    sized = `${w}x${h}`;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    draw();
  }
  const ro = new ResizeObserver(resize); ro.observe(host);

  let raf = 0;
  // a hidden tab never runs animation frames, so render straight away there
  // controls.update() fires 'change' while it damps, which asks for another draw: the flag stops that recursion
  let drawing = false;
  function renderMeasurements(){
    if(!measuredDims.length){measureOverlay.style.display='none';measureOverlay.innerHTML='';return;}
    const w=host.clientWidth||600,h=host.clientHeight||400;
    measureOverlay.style.display='block';measureOverlay.setAttribute('viewBox',`0 0 ${w} ${h}`);
    const project=a=>{const p=new THREE.Vector3(...a).project(camera);return [(p.x+.999999)*w/2,(1-p.y)*h/2,p.z];};
    const valid=p=>p[2]>-1&&p[2]<1&&p[0]>=-30&&p[0]<=w+30&&p[1]>=-30&&p[1]<=h+30;
    const used=[],html=[];
    const f=n=>Math.round(n*10)/10;
    // The camera-facing wall runs are dimensioned; hidden backs do not create
    // misleading labels. Prioritize the selected unit, then other widths.
    const priority=d=>(d.id===selected?10:0)+(d.type==='return'?5:d.type==='gap'||d.type==='clearance'?3:d.type==='width'?2:1);const sorted=[...measuredDims].sort((a,b)=>priority(b)-priority(a));
    for(const d of sorted){
      const center=d.a.map((v,i)=>(v+d.b[i])/2);
      if(!d.always&&(camera.position.x-center[0])*d.normal[0]+(camera.position.z-center[2])*d.normal[1]<=0)continue;
      const a=project(d.a),b=project(d.b);if(a[2]<=-1||a[2]>=1||b[2]<=-1||b[2]>=1||(!valid(a)&&!valid(b)))continue;
      const dx=b[0]-a[0],dy=b[1]-a[1],l=Math.max(1,Math.hypot(dx,dy));
      const nx=-dy/l,ny=dx/l,mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2;
      const width=Math.max(28,d.label.length*6.4),clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
      const origin=[clamp(mx+nx*12,width/2+3,w-width/2-3),clamp(my+ny*12,10,h-10)],placements=[origin];
      for(let r=17;r<Math.max(w,h);r+=17)for(const [ox,oy] of [[0,r],[0,-r],[r,0],[-r,0],[r,r],[-r,r],[r,-r],[-r,-r]]){
        const x=origin[0]+ox,y=origin[1]+oy;if(x>width/2+3&&x<w-width/2-3&&y>9&&y<h-9)placements.push([x,y]);
      }
      const empty=([x,y])=>!used.some(q=>Math.abs(q.x-x)<(q.w+width)/2+3&&Math.abs(q.y-y)<15);
      const [x,ly]=placements.find(empty)||origin;used.push({x,y:ly,w:width});
      const tick=p=>`<line x1="${f(p[0]-nx*4)}" y1="${f(p[1]-ny*4)}" x2="${f(p[0]+nx*4)}" y2="${f(p[1]+ny*4)}"/>`;
      const leader=Math.hypot(x-mx,ly-my)>22?`<line x1="${f(mx)}" y1="${f(my)}" x2="${f(x)}" y2="${f(ly)}" stroke-dasharray="2 2" opacity=".65"/>`:'';
      html.push(`<g fill="none" stroke="#176b60" stroke-width="1.3"><line x1="${f(a[0])}" y1="${f(a[1])}" x2="${f(b[0])}" y2="${f(b[1])}"/>${tick(a)}${tick(b)}${leader}</g><text x="${f(x)}" y="${f(ly)}" text-anchor="middle" dominant-baseline="central" font-size="12" font-family="Arial,sans-serif" font-weight="700" fill="#12594f" stroke="#fff" stroke-width="3" stroke-linejoin="round" paint-order="stroke">${d.label}</text>`);
    }
    measureOverlay.innerHTML=html.join('');
  }
  const paint = () => { if (drawing) return; drawing = true; try { controls.update(); renderer.render(scene, camera);renderMeasurements(); } finally { drawing = false; } };
  const draw = () => { if (document.hidden) return paint(); if (raf) return; raf = requestAnimationFrame(() => { raf = 0; paint(); }); };
  controls.addEventListener('change', draw);
  // ResizeObserver waits for a rendered frame, which a background tab never gets
  resize();
  // damping needs a few frames after the pointer lets go
  let spin = 0;
  controls.addEventListener('end', () => { spin = 20; const tick = () => { if (spin-- > 0) { paint(); requestAnimationFrame(tick); } }; tick(); });

  // Move the camera and its orbit target together in screen-space. At every
  // zoom level a tap moves the drawing by about 14% of the canvas.
  function panView(dx,dy){
    const h=Math.max(1,renderer.domElement.clientHeight),w=Math.max(1,renderer.domElement.clientWidth);
    camera.updateMatrixWorld(true);
    const distance=camera.position.distanceTo(controls.target),unit=2*distance*Math.tan(THREE.MathUtils.degToRad(camera.fov/2))/h;
    const right=new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld,0);
    const up=new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld,1);
    const delta=right.multiplyScalar(-dx*w*.14*unit).add(up.multiplyScalar(dy*h*.14*unit));
    camera.position.add(delta);controls.target.add(delta);paint();
  }
  function zoomView(dir){
    const v=camera.position.clone().sub(controls.target),distance=v.length();
    if(!distance)return;
    v.setLength(THREE.MathUtils.clamp(distance*(dir>0?.8:1.25),controls.minDistance,controls.maxDistance));
    camera.position.copy(controls.target).add(v);paint();
  }
  let panMode=false;
  if(onPick)navigationPad(host,{pan:panView,zoom:zoomView,reset:()=>fit(),togglePan:()=>{
    panMode=!panMode;controls.mouseButtons.LEFT=panMode?THREE.MOUSE.PAN:THREE.MOUSE.ROTATE;
    controls.touches.ONE=panMode?THREE.TOUCH.PAN:THREE.TOUCH.ROTATE;
    renderer.domElement.style.cursor=panMode?'grab':'';
    return panMode;
  }});

  // A genuine primary click selects a unit or deselects on empty space. Right
  // drags, orbit/pan gestures, and pinch gestures never change the selection.
  const fingers=new Set();let down=null;
  const surface=renderer.domElement;
  surface.addEventListener('pointerdown',e=>{fingers.add(e.pointerId);down=fingers.size===1&&e.button===0?{id:e.pointerId,x:e.clientX,y:e.clientY}:null;});
  surface.addEventListener('pointermove',e=>{if(down&&e.pointerId===down.id&&Math.hypot(e.clientX-down.x,e.clientY-down.y)>5)down=null;});
  surface.addEventListener('pointercancel',e=>{fingers.delete(e.pointerId);down=null;});
  surface.addEventListener('pointerup',e=>{
    const was=down;down=null;fingers.delete(e.pointerId);
    if(!was||was.id!==e.pointerId||e.button!==0||fingers.size||Math.hypot(e.clientX-was.x,e.clientY-was.y)>5)return;
    const r=surface.getBoundingClientRect();if(!r.width||!r.height)return;
    scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);
    const ray=new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2),camera);
    const hit=ray.intersectObjects(pickables,false).find(h=>h.object.userData.id);
    onPick?.(hit?hit.object.userData.id:null);
  });

  /* A box from plan rect (s0..s1 along the wall, t0..t1 out from it) and height z0..z1, turned with the wall. */
  const turnQ = new Map();
  function wallQuat(f) {
    const key = `${f.u[0]},${f.u[1]}`;
    if (!turnQ.has(key)) turnQ.set(key, new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(f.u[0], 0, f.u[1]), UP, new THREE.Vector3(f.n[0], 0, f.n[1]))));
    return turnQ.get(key);
  }
  function box(f, s0, s1, t0, t1, z0, z1, material, id) {
    const w = Math.max(0.05, Math.abs(s1 - s0)), d = Math.max(0.05, Math.abs(t1 - t0)), h = Math.max(0.05, z1 - z0);
    const g = new THREE.BoxGeometry(w, h, d);
    if (material.userData?.grain) grainUV(g, w, h, d, material.userData.grain);
    const m = new THREE.Mesh(g, material);
    m.position.copy(P(f, (s0 + s1) / 2, (t0 + t1) / 2, z0 + h / 2));
    m.quaternion.copy(wallQuat(f));
    m.castShadow = true; m.receiveShadow = true;
    if (id) { m.userData.id = id; m.userData.wallId=frameIds.get(f); pickables.push(m); }
    root.add(m);
    return m;
  }
  /* A mesh built in wall terms (local x = up, y = along the wall, z = out) placed at c. */
  function onWall(f, g, material, c) {
    const m = new THREE.Mesh(g, material);
    m.matrixAutoUpdate = false;
    m.matrix.makeBasis(UP, new THREE.Vector3(f.u[0], 0, f.u[1]), new THREE.Vector3(f.n[0], 0, f.n[1])).setPosition(c);
    m.castShadow = true; root.add(m); return m;
  }
  /* A closet rod from s0 to s1, t out from the wall, at height z: round, oval or flat, with its end cups. */
  function rod(f, s0, s1, t, z, style, material) {
    const len = Math.max(0.1, s1 - s0), c = P(f, (s0 + s1) / 2, t, z);
    let g;
    if (style === 'flat') g = new THREE.BoxGeometry(1.1, len, 0.45);
    else if (style === 'oval') { g = new THREE.CylinderGeometry(1, 1, len, 24); g.scale(0.62, 1, 0.32); }
    else g = new THREE.CylinderGeometry(0.62, 0.62, len, 18);
    onWall(f, g, material, c);
    for (const [a, b] of [[s0, s0 + 0.35], [s1 - 0.35, s1]]) tube(P(f, a, t, z), P(f, b, t, z), style === 'round' ? 1.05 : 0.95, material, null, 20);
  }
  /* A cup (bin) pull: a hood open underneath, centered at [s, z] on the face at t. */
  function cup(f, [s, z], len, t, material) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, len, 20, 1, false, 0, Math.PI * 0.8), material);
    m.matrixAutoUpdate = false;
    m.matrix.makeBasis(new THREE.Vector3(f.n[0], 0, f.n[1]), new THREE.Vector3(f.u[0], 0, f.u[1]), UP).setPosition(P(f, s, t, z));
    m.castShadow = true; root.add(m);
  }

  /* A plan point (s along the wall, t out from it) at height z, as a three.js vector. */
  const P = (f, s, t, z) => { const a = at(f, s, t); return new THREE.Vector3(a[0], z, a[1]); };
  const UP = new THREE.Vector3(0, 1, 0);
  /* A round bar from one point to another. */
  function tube(p0, p1, r, material, id, seg = 18) {
    const dir = new THREE.Vector3().subVectors(p1, p0), len = dir.length();
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, seg), material);
    m.position.copy(p0).addScaledVector(dir, 0.5);
    m.quaternion.setFromUnitVectors(UP, dir.normalize());
    m.castShadow = true;
    if (id) { m.userData.id = id; pickables.push(m); }
    root.add(m); return m;
  }
  /* A bar pull: two standoffs off the face at t, the bar between them. a and b are [s, z]. */
  function barPull(f, a, b, t, off, r, material) {
    tube(P(f, a[0], t, a[1]), P(f, a[0], t + off, a[1]), r * 0.75, material);
    tube(P(f, b[0], t, b[1]), P(f, b[0], t + off, b[1]), r * 0.75, material);
    const ds = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(ds, dz) || 1, ext = Math.min(1, len * 0.06);
    tube(P(f, a[0] - (ds / len) * ext, t + off, a[1] - (dz / len) * ext), P(f, b[0] + (ds / len) * ext, t + off, b[1] + (dz / len) * ext), r, material);
  }
  /* A solid from eight corners (bottom four, then top four in the same order): tapered hoods. */
  function hexa(pts, material, id) {
    const [b0, b1, b2, b3, t0, t1, t2, t3] = pts, pos = [];
    for (const [a, b, c, d] of [[b0, b1, b2, b3], [t0, t1, t2, t3], [b0, b1, t1, t0], [b1, b2, t2, t1], [b2, b3, t3, t2], [b3, b0, t0, t3]]) pos.push(...a.toArray(), ...b.toArray(), ...c.toArray(), ...a.toArray(), ...c.toArray(), ...d.toArray());
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
    const gr = material.userData?.grain;
    if (gr) { const uv = []; for (let i = 0; i < pos.length; i += 3) uv.push((pos[i] + pos[i + 2]) / gr.su, pos[i + 1] / gr.sv); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); }
    const m = new THREE.Mesh(g, material); m.castShadow = true; m.receiveShadow = true;
    if (id) { m.userData.id = id; pickables.push(m); }
    root.add(m); return m;
  }
  /* A solid from a plan outline ([x, y] points) between heights z0 and z1, with holes (outlines) cut through it:
     the shaped bottoms, tops and shelves of corner cabinets, and a counter cut round a corner sink. */
  function prism(pts, z0, z1, material, id, holes = []) {
    const sh = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
    for (const hq of holes) sh.holes.push(new THREE.Path(hq.map(([x, y]) => new THREE.Vector2(x, y))));
    const g = new THREE.ExtrudeGeometry(sh, { depth: Math.max(0.05, z1 - z0), bevelEnabled: false, curveSegments: 1 });
    g.rotateX(Math.PI / 2); // plan y runs to three.js z, the extrusion runs down from z1
    const gr = material.userData?.grain;
    if (gr) { const pos = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / gr.su, pos.getZ(i) / gr.sv); }
    const m = new THREE.Mesh(g, material); m.position.y = z1;
    m.castShadow = true; m.receiveShadow = true;
    if (id) { m.userData.id = id; pickables.push(m); }
    root.add(m); return m;
  }
  /* Doors and drawers that open: each front with its pulls (and a drawer's box) goes in a group of its own, which
     the Open buttons swing about its hinge or slide out. Each keeps how far it is open (k, 0 to 1): the whole room's
     setting (want), unless its cabinet has one of its own (only, by item id). */
  let movers = [], only = {};
  const want = { doors: false, drawers: false };
  const keyOf = (m) => (m.kind === 'door' ? 'doors' : 'drawers');
  const wanted = (m) => ((only[m.id]?.[keyOf(m)] ?? want[keyOf(m)]) ? 1 : 0);
  function grab(kind, how, make, id) {
    const n0 = root.children.length; make();
    const kids = root.children.slice(n0); if (!kids.length) return null;
    const g = new THREE.Group(); g.matrixAutoUpdate = false;
    for (const k of kids) g.add(k); // they keep their place: the group starts where the room is
    root.add(g); const m = { g, kind, id, k: 0, ...how }; m.a = m.angle; movers.push(m); return m;
  }
  const ease = (k) => k * k * (3 - 2 * k);
  function pose() {
    for (const m of movers) {
      const k = ease(m.k);
      if (m.dir) m.g.matrix.makeTranslation(m.dir.x * m.dist * k, 0, m.dir.z * m.dist * k); // a drawer, or a sliding door along its track
      else {
        m.g.matrix.makeTranslation(m.pivot.x, m.pivot.y, m.pivot.z).multiply(new THREE.Matrix4().makeRotationAxis(m.axis, m.a * k)).multiply(new THREE.Matrix4().makeTranslation(-m.pivot.x, -m.pivot.y, -m.pivot.z));
        if (m.on) m.g.matrix.premultiply(m.on.g.matrix); // the second leaf of a pie-cut door rides on the first
        if (m.folds) for (const h of m.handles) h.visible = m.k < 0.4;
      }
      m.g.matrixWorldNeedsUpdate = true;
    }
  }
  // a hidden tab gets no animation frames: jump straight there
  function setOpen(o) {
    want.doors = !!o.doors; want.drawers = !!o.drawers; only = o.items || {};
    settleDoors();
    const step = () => {
      let moving = false;
      for (const m of movers) {
        const t = wanted(m);
        if (m.k !== t) m.k = document.hidden || Math.abs(t - m.k) <= 0.07 ? t : m.k + Math.sign(t - m.k) * 0.07;
        if (m.kind === 'door' && m.a !== m.angle) m.a = document.hidden || Math.abs(m.angle - m.a) <= 0.05 ? m.angle : m.a + Math.sign(m.angle - m.a) * 0.05;
        moving ||= m.k !== t || (m.kind === 'door' && m.a !== m.angle);
      }
      pose(); paint();
      if (moving) requestAnimationFrame(step);
    };
    step();
  }
  /* How many of each a cabinet has to open. */
  const frontsOf = (id) => ({ doors: movers.filter((m) => m.id === id && m.kind === 'door' && !m.on).length, drawers: movers.filter((m) => m.id === id && m.kind === 'drawer').length });
  /* How a door swings: about its hinge edge (or its top edge, a lift-up door), the free edge out into the room.
     plan: its outline in plan, for stopping it at whatever it would hit (doorStops). */
  const DOOR_SWING = THREE.MathUtils.degToRad(100), DOOR_STEP = THREE.MathUtils.degToRad(2);
  function doorSwing(f, fx0, fx1, fy0, fy1, t, hinge, lift) {
    const U3 = new THREE.Vector3(f.u[0], 0, f.u[1]), N3 = new THREE.Vector3(f.n[0], 0, f.n[1]);
    const out = (axis, v) => Math.sign(new THREE.Vector3().crossVectors(axis, v).dot(N3)) || 1;
    if (lift) return { pivot: P(f, fx0, t, fy1), axis: U3, angle: out(U3, UP.clone().negate()) * THREE.MathUtils.degToRad(80) };
    const right = hinge === 'R', pivot = P(f, right ? fx1 : fx0, t, 0);
    return { pivot, axis: UP, angle: out(UP, right ? U3.clone().negate() : U3) * DOOR_SWING, plan: { f, s0: fx0, s1: fx1, t, right, z0: fy0, z1: fy1 } };
  }
  /* The second leaf of a pie-cut door: the corner hinge folds it flat against the first, which then swings on its own hinge. */
  function pieFold(first, fc, fx0, fx1, fy0, fy1, t) {
    const u0 = first.plan.f.u, u1 = fc.f.u;
    let a = Math.atan2(u1[1], u1[0]) - Math.atan2(-u0[1], -u0[0]);
    a = Math.atan2(Math.sin(a), Math.cos(a));
    return { pivot: P(fc.f, 0, 0, 0), axis: UP, angle: a, on: first, plan: { f: fc.f, s0: fx0, s1: fx1, t, right: true, z0: fy0, z1: fy1 } };
  }
  const swung = (pts, c, a) => { const co = Math.cos(a), si = Math.sin(a); return pts.map(([x, z]) => [c.x + (x - c.x) * co + (z - c.z) * si, c.z - (x - c.x) * si + (z - c.z) * co]); };
  // a door's outline open by a (or the leaf riding on it): the inch by the hinge is left out, where a door always runs close by its neighbor
  const doorOutline = (m, a, th, skip = 1) => {
    const { f, s0, s1, t, right } = m.plan, r0 = Math.min(skip, (s1 - s0) / 4), a0 = right ? s0 : s0 + r0, a1 = right ? s1 - r0 : s1;
    return swung([at(f, a0, t), at(f, a1, t), at(f, a1, t + th), at(f, a0, t + th)], m.pivot, a);
  };
  // a folded leaf's free end lands at the first leaf's hinge, so its inch is left out the same way
  const doorShapes = (m, a, th) => [doorOutline(m, a, th), ...movers.filter((n) => n.on === m).map((n) => swung(doorOutline(n, n.angle, th), m.pivot, a))];
  const crosses = (a, b, c, e) => { const o = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); return o(a, b, c) * o(a, b, e) < 0 && o(c, e, a) * o(c, e, b) < 0; };
  const inside = (q, poly) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, zi] = poly[i], [xj, zj] = poly[j]; if ((zi > q[1]) !== (zj > q[1]) && q[0] < ((xj - xi) * (q[1] - zi)) / (zj - zi) + xi) c = !c; } return c; };
  const edges = (poly) => poly.map((q, i) => [q, poly[(i + 1) % poly.length]]);
  const touches = (A, B) => edges(A).some(([a, b]) => edges(B).some(([c, e]) => crosses(a, b, c, e))) || (B.length > 2 && inside(A[0], B)) || (A.length > 2 && inside(B[0], A));
  const sameHeight = (a, b) => Math.min(a.z1, b.z1) - Math.max(a.z0, b.z0) > 0.01;
  /* How far each door can swing before it meets a wall or another cabinet, a hood or an appliance at its height. */
  let doorT = 0.75;
  function doorStops(D, frames) {
    const solids = [];
    for (const w of D.walls) {
      const f = frames.get(w.id);
      if (w.kind === 'wall' && !w.doorway) solids.push({ poly: [at(f, 0, 0), at(f, Number(w.length) || 0, 0)], z0: -1e6, z1: 1e6 });
      for (const p of layoutWall(w, D)) {
        if (p.it.kind === 'gap' || p.w <= 0) continue;
        const d = Math.max(p.d, 0.75), box2 = { id: p.it.id, z0: p.y, z1: p.y + p.h }, cg = isCornerCab(p.it) ? cornerGeom(w, p, D, frames) : null;
        if (cg) { solids.push({ ...box2, poly: cg.outline() }); continue; }
        solids.push({ ...box2, poly: [at(f, p.x, 0), at(f, p.x + p.w, 0), at(f, p.x + p.w, d), at(f, p.x, d)] });
        const tn = cornerTurn(w, p, D), fn = tn && frames.get(tn.to.id);
        if (fn) solids.push({ ...box2, poly: [at(fn, tn.s0, 0), at(fn, tn.s1, 0), at(fn, tn.s1, d), at(fn, tn.s0, d)] });
      }
    }
    for (const m of movers) {
      if (!m.plan || m.on) continue;
      const near = solids.filter((b) => b.id !== m.id && sameHeight(m.plan, b)), dir = Math.sign(m.angle);
      let stop = 6 * DOOR_STEP;
      for (let a = stop; a <= DOOR_SWING + 1e-6; a += DOOR_STEP) {
        if (doorShapes(m, a * dir, doorT).some((sh) => near.some((b) => touches(sh, b.poly)))) break;
        stop = a;
      }
      m.stop = stop * dir;
    }
  }
  /* Doors that are open at the same time stop short of each other: the wider-open one gives way until they clear. */
  function settleDoors() {
    const doors = movers.filter((m) => m.plan && !m.on);
    for (const m of doors) m.angle = m.stop ?? m.angle;
    const on = doors.filter((m) => wanted(m) === 1), least = 15 * DOOR_STEP;
    for (let pass = 0, busy = true; busy && pass < 45; pass++) {
      busy = false;
      for (let i = 0; i < on.length; i++) for (let j = i + 1; j < on.length; j++) {
        const a = on[i], b = on[j]; if (a.id === b.id || !sameHeight(a.plan, b.plan)) continue;
        if (!doorShapes(a, a.angle, doorT).some((x) => doorShapes(b, b.angle, doorT).some((y) => touches(x, y)))) continue;
        for (const m of Math.abs(a.angle) > Math.abs(b.angle) + 1e-6 ? [a] : Math.abs(b.angle) > Math.abs(a.angle) + 1e-6 ? [b] : [a, b]) {
          if (Math.abs(m.angle) > least) { m.angle -= Math.sign(m.angle) * DOOR_STEP; busy = true; }
        }
      }
    }
  }
  const slideOut = (f, dist) => ({ dir: new THREE.Vector3(f.n[0], 0, f.n[1]), dist });

  const selLine = new THREE.LineBasicMaterial({ color: '#c8782f' });
  const glow = new THREE.MeshStandardMaterial({ color: '#fff6e0', emissive: '#fff1d0', emissiveIntensity: 1.6 });
  const screen = new THREE.MeshStandardMaterial({ color: '#0b1a12', emissive: '#58d68d', emissiveIntensity: 0.9 });

  /* A front-loading washer or dryer from y to y + H: console, porthole door, base. */
  function frontLoader(f, x0, x1, d, y, H, washer, M, id) {
    const W = x1 - x0, cx = (x0 + x1) / 2, white = M.white;
    box(f, x0, x1, 0, d - 0.5, y, y + H, white, id);
    box(f, x0 + 0.3, x1 - 0.3, d - 0.5, d, y + H - 6, y + H - 0.3, white, id);
    box(f, x0 + 2, x0 + 8, d, d + 0.1, y + H - 4.5, y + H - 1.5, M.body);
    tube(P(f, x1 - 5, d, y + H - 3), P(f, x1 - 5, d + 0.8, y + H - 3), 1.2, M.chrome, null, 20);
    const cz = y + (H - 6) / 2 + 1, r = Math.min(W, H - 8) * 0.34;
    tube(P(f, cx, d - 0.5, cz), P(f, cx, d + 0.5, cz), r + 1.2, M.chrome, id, 40);
    tube(P(f, cx, d - 0.4, cz), P(f, cx, d + 0.6, cz), r - 0.4, washer ? M.glassT : M.black, id, 36);
    box(f, x0 + 0.5, x1 - 0.5, 0, d - 1.5, y, y + 1.2, M.body, id);
  }
  /* Hangers along a rod: a hook over the rod and a shaped bar, turned to hang front to back. */
  let hangerGeo = null;
  function hangers(f, s0, s1, t, z, material, hookM) {
    if (!hangerGeo) {
      // wall terms: x up, y along the wall, z out from it
      const hook = new THREE.CatmullRomCurve3([[0, 0, -0.85], [0.7, 0, -0.5], [0.9, 0, 0.15], [0.45, 0, 0.75], [-0.3, 0, 0.7], [-0.9, 0, 0.2], [-1.75, 0, 0]].map((q) => new THREE.Vector3(...q)));
      const bar = new THREE.Shape();
      // the shoulders in the x (up) – z (out) plane: a gentle chevron, drawn as its outline
      bar.moveTo(-8.4, -3.3); bar.quadraticCurveTo(0, -2.9, 8.4, -3.3); bar.lineTo(8.4, -2.5); bar.quadraticCurveTo(0, -0.6, -8.4, -2.5); bar.closePath();
      const barG = new THREE.ExtrudeGeometry(bar, { depth: 0.45, bevelEnabled: false, curveSegments: 8 });
      // the shape is (out, up) with the extrusion along z: turn it to (x up, y along, z out)
      barG.applyMatrix4(new THREE.Matrix4().set(0, 1, 0, 0, 0, 0, 1, -0.225, 1, 0, 0, 0, 0, 0, 0, 1));
      hangerGeo = { hook: new THREE.TubeGeometry(hook, 16, 0.09, 6, false), bars: [barG] };
    }
    const n = Math.max(0, Math.floor((s1 - s0 - 3) / 2.25));
    if (!n) return;
    const basis = new THREE.Matrix4().makeBasis(UP, new THREE.Vector3(f.u[0], 0, f.u[1]), new THREE.Vector3(f.n[0], 0, f.n[1]));
    const put = (g, m) => {
      const im = new THREE.InstancedMesh(g, m, n);
      for (let i = 0; i < n; i++) {
        const sAt = s0 + 1.5 + (i + 0.5) * ((s1 - s0 - 3) / n) + (rnd() - 0.5) * 0.5;
        const mm = basis.clone().setPosition(P(f, sAt, t, z));
        im.setMatrixAt(i, mm);
      }
      im.castShadow = true; root.add(im);
    };
    put(hangerGeo.hook, hookM);
    for (const g of hangerGeo.bars) put(g, material);
  }
  /* A molding profile (in wall terms: out, up) run along the wall from s0 to s1, its origin at t, z. */
  const profiles = new Map();
  function molding(f, s0, s1, t, z, kind, h, material) {
    const key = `${kind}|${h}`;
    if (!profiles.has(key)) {
      const sh = new THREE.Shape();
      if (kind === 'base') { sh.moveTo(0, 0); sh.lineTo(0.625, 0); sh.lineTo(0.625, h - 0.9); sh.quadraticCurveTo(0.6, h - 0.2, 0.3, h); sh.lineTo(0, h); }
      else if (kind === 'crown') { const pr = h * 0.72; sh.moveTo(0, 0); sh.lineTo(pr, 0); sh.lineTo(pr, -0.45); sh.bezierCurveTo(pr * 0.55, -0.6, pr * 0.5, -h + 0.9, 0.35, -h + 0.35); sh.lineTo(0, -h); }
      else { const pr = h * 0.8; sh.moveTo(-0.75, 0); sh.lineTo(0.25, 0); sh.bezierCurveTo(pr * 0.35, 0.2, pr * 0.6, h - 0.9, pr, h - 0.45); sh.lineTo(pr, h); sh.lineTo(-0.75, h); }
      profiles.set(key, sh);
    }
    const len = Math.max(0.1, s1 - s0);
    const g = new THREE.ExtrudeGeometry(profiles.get(key), { depth: len, bevelEnabled: false, curveSegments: 8 });
    // shape (out, up) extruded along z: turn to wall terms (x up, y along, z out)
    g.applyMatrix4(new THREE.Matrix4().set(0, 1, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 1));
    const m = new THREE.Mesh(g, material);
    m.matrixAutoUpdate = false;
    m.matrix.makeBasis(UP, new THREE.Vector3(f.u[0], 0, f.u[1]), new THREE.Vector3(f.n[0], 0, f.n[1])).setPosition(P(f, s0, t, z));
    m.castShadow = true; m.receiveShadow = true; root.add(m);
  }

  /* The appliances, modeled from their real parts. s runs x0..x1 along the wall, t from the wall (0) to the front (d). */
  function appliance(f, p, it, M, D) {
    const x0 = p.x, x1 = p.x + p.w, W = p.w, y = p.y, H = p.h, d = Math.max(p.d, 0.75), id = it.id, cx = (x0 + x1) / 2;
    const { steel, steelDk, grate, black, body, chrome, wood, glassT } = M;
    switch (it.appliance) {
      case 'range': {
        const top = y + H, face = d;
        box(f, x0 + 0.6, x1 - 0.6, 0, face - 2.5, y, y + 4, grate, id);                         // recessed kick
        box(f, x0, x1, 0, face - 1.4, y + 4, top - 1, steel, id);                                 // body
        box(f, x0, x1, 0, face, top - 1, top, steel, id);                                         // cooktop deck
        box(f, x0, x1, 0, 2.2, top, top + 4.5, steel, id);                                        // backguard
        box(f, x0 + 0.3, x1 - 0.3, face - 1.4, face - 0.3, top - 6.5, top - 1, steelDk, id);      // control panel
        const doorZ0 = y + 5, doorZ1 = top - 7.2;
        box(f, x0 + 0.3, x1 - 0.3, face - 1.4, face, doorZ0, doorZ1, steel, id);                  // oven door
        box(f, x0 + W * 0.14, x1 - W * 0.14, face, face + 0.06, doorZ0 + 4, doorZ1 - 5, black);   // window
        barPull(f, [x0 + 2.5, doorZ1 - 2.2], [x1 - 2.5, doorZ1 - 2.2], face, 2, 0.55, chrome);    // tube handle
        // burners on a grid under continuous cast-iron grates
        const cols = W >= 46 ? 4 : W >= 34 ? 3 : 2, rows = 2;
        const s0 = x0 + 1.5, s1 = x1 - 1.5, t0 = 3.5, t1 = face - 2, cw = (s1 - s0) / cols, rd = (t1 - t0) / rows;
        const zG = top + 1.1;
        for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) {
          const bs = s0 + cw * (c + 0.5), bt = t0 + rd * (r + 0.5), big = (c + r) % 2 === 0;
          tube(P(f, bs, bt, top), P(f, bs, bt, top + 0.35), big ? 2.6 : 2.1, steelDk, id, 28);
          tube(P(f, bs, bt, top + 0.35), P(f, bs, bt, top + 0.8), big ? 1.7 : 1.35, grate, id, 24);
          tube(P(f, bs, bt, top + 0.8), P(f, bs, bt, top + 0.95), big ? 1.2 : 0.95, black, id, 20);
          // grate fingers across the burner
          box(f, bs - cw / 2 + 0.3, bs + cw / 2 - 0.3, bt - 0.22, bt + 0.22, zG - 0.5, zG, grate);
          box(f, bs - 0.22, bs + 0.22, bt - rd / 2 + 0.3, bt + rd / 2 - 0.3, zG - 0.5, zG, grate);
        }
        for (let c = 0; c <= cols; c++) { const gs = s0 + cw * c; box(f, gs - 0.3, gs + 0.3, t0 - 0.3, t1 + 0.3, top, zG, grate); }
        for (let r = 0; r <= rows; r++) { const gt = t0 + rd * r; box(f, s0 - 0.3, s1 + 0.3, gt - 0.3, gt + 0.3, top, zG, grate); }
        // knobs: one per burner and one for the oven
        const n = cols * rows + 1, zK = top - 3.75;
        for (let k = 0; k < n; k++) {
          const ks = x0 + 3 + ((W - 6) * (k + 0.5)) / n;
          tube(P(f, ks, face - 0.3, zK), P(f, ks, face + 0.2, zK), 1.25, black, id, 24);
          tube(P(f, ks, face + 0.2, zK), P(f, ks, face + 1.5, zK), 1.0, chrome, id, 24);
          box(f, ks - 0.12, ks + 0.12, face + 1.5, face + 1.56, zK + 0.2, zK + 0.9, black);
        }
        return;
      }
      case 'cooktop': {
        box(f, x0, x1, 0, d - 0.75, y, y + H - 0.3, body, id);
        box(f, x0 + 1, x1 - 1, 1.5, d - 2.5, y + H - 0.3, y + H + 0.2, black, id);
        const cols = W >= 34 ? 3 : 2;
        for (let c = 0; c < cols; c++) for (let r = 0; r < 2; r++) {
          const ring = new THREE.Mesh(new THREE.TorusGeometry(c % 2 ? 3 : 3.8, 0.12, 6, 40), steelDk);
          ring.position.copy(P(f, x0 + 1 + ((W - 2) * (c + 0.5)) / cols, 1.5 + ((d - 4) * (r + 0.5)) / 2, y + H + 0.22)); ring.rotation.x = Math.PI / 2; root.add(ring);
        }
        return;
      }
      case 'fridge': {
        const face = d, doorT = 2.2, gap = 0.2, fz = y + 3.8, freezerH = Math.round(H * 0.3);
        box(f, x0 + 0.5, x1 - 0.5, 0, face - doorT, y, y + H - 0.4, body, id);                   // cabinet, dark in the gaps
        box(f, x0, x0 + 0.6, 0, face - doorT, y, y + H, steel, id); box(f, x1 - 0.6, x1, 0, face - doorT, y, y + H, steel, id);
        box(f, x0, x1, 0, face - doorT, y + H - 0.6, y + H, steel, id);
        box(f, x0 + 1, x1 - 1, face - doorT - 0.2, face - doorT + 0.1, y, fz, grate, id);         // toe grille
        for (let i = 0; i < 6; i++) box(f, x0 + 1.5, x1 - 1.5, face - doorT + 0.1, face - doorT + 0.25, y + 0.6 + i * 0.5, y + 0.8 + i * 0.5, black);
        const fTop = fz + freezerH;
        box(f, x0 + gap, x1 - gap, face - doorT, face, fz, fTop - gap, steel, id);                // freezer drawer
        barPull(f, [x0 + 4, fTop - 3], [x1 - 4, fTop - 3], face, 2.2, 0.6, chrome);
        if (W >= 30) {
          const mid = cx;
          box(f, x0 + gap, mid - gap / 2, face - doorT, face, fTop, y + H - gap, steel, id);
          box(f, mid + gap / 2, x1 - gap, face - doorT, face, fTop, y + H - gap, steel, id);
          const hz0 = fTop + 5, hz1 = y + H - 8;
          barPull(f, [mid - 1.8, hz0], [mid - 1.8, hz1], face, 2.2, 0.6, chrome);
          barPull(f, [mid + 1.8, hz0], [mid + 1.8, hz1], face, 2.2, 0.6, chrome);
          // ice and water on the left door
          const ds = (x0 + mid) / 2 - 1, dz = fTop + (y + H - fTop) * 0.36;
          box(f, ds - 4, ds + 4, face, face + 0.08, dz, dz + 12, black);
          box(f, ds - 3.2, ds + 3.2, face - 0.8, face + 0.02, dz + 1, dz + 8.5, grate);
          box(f, ds - 2.5, ds + 2.5, face + 0.08, face + 0.1, dz + 9.6, dz + 11.2, screen);
        } else {
          const hingeR = it.hinge === 'R', hs = hingeR ? x0 + 2.5 : x1 - 2.5;
          box(f, x0 + gap, x1 - gap, face - doorT, face, fTop, y + H - gap, steel, id);
          barPull(f, [hs, fTop + 5], [hs, y + H - 8], face, 2.2, 0.6, chrome);
        }
        return;
      }
      case 'dw': {
        box(f, x0 + 0.5, x1 - 0.5, 0, d - 3, y, y + 4, grate, id);                               // kick
        box(f, x0, x1, 0, d - 1, y + 4, y + H - 0.4, body, id);
        box(f, x0 + 0.12, x1 - 0.12, d - 1, d, y + 4.2, y + H - 4.4, steel, id);                 // door
        box(f, x0 + 0.12, x1 - 0.12, d - 1, d - 0.05, y + H - 4.3, y + H - 0.5, steelDk, id);    // control strip
        box(f, x1 - 4.5, x1 - 2, d - 0.05, d + 0.02, y + H - 2.8, y + H - 2, screen);
        barPull(f, [x0 + 3, y + H - 6.5], [x1 - 3, y + H - 6.5], d, 1.8, 0.5, chrome);
        return;
      }
      case 'hood': {
        const skirt = 3.5, cw = Math.min(12, W * 0.4), ct = Math.min(10, d * 0.55), zTop = y + H;
        box(f, x0, x1, 0, d, y, y + skirt, steel, id);                                           // front band
        hexa([P(f, x0, 0, y + skirt), P(f, x1, 0, y + skirt), P(f, x1, d, y + skirt), P(f, x0, d, y + skirt),
          P(f, cx - cw / 2, 0, zTop), P(f, cx + cw / 2, 0, zTop), P(f, cx + cw / 2, ct, zTop), P(f, cx - cw / 2, ct, zTop)], M.steel2, id);
        const clg = p.clg ?? D.ceiling;
        if (clg > zTop) box(f, cx - cw / 2, cx + cw / 2, 0, ct, zTop, clg, steel, id); // chimney
        box(f, x0 + 1.2, x1 - 1.2, 1.2, d - 1.2, y - 0.05, y + 0.02, grate);                      // baffle filters
        for (let i = 1; i < 4; i++) box(f, x0 + 1.2 + ((W - 2.4) * i) / 4 - 0.15, x0 + 1.2 + ((W - 2.4) * i) / 4 + 0.15, 1.2, d - 1.2, y - 0.1, y, steelDk);
        for (const ls of [x0 + W * 0.22, x1 - W * 0.22]) tube(P(f, ls, d - 3, y - 0.15), P(f, ls, d - 3, y - 0.05), 1.1, glow, null, 20);
        for (let k = 0; k < 3; k++) box(f, cx - 3 + k * 3 - 0.6, cx - 3 + k * 3 + 0.6, d, d + 0.15, y + 1.3, y + 2.2, steelDk);
        return;
      }
      case 'micro': {
        const face = d, split = x0 + W * 0.74;
        box(f, x0, x1, 0, face - 1, y, y + H, steel, id);
        box(f, x0 + 0.2, split - 0.1, face - 1, face, y + 0.3, y + H - 2.4, black, id);           // door
        box(f, x0 + 2.5, split - 5, face, face + 0.04, y + 2.5, y + H - 4.6, M.glassT);           // window
        box(f, split + 0.1, x1 - 0.2, face - 1, face - 0.1, y + 0.3, y + H - 2.4, black, id);     // keypad
        box(f, split + 1, x1 - 1, face - 0.1, face - 0.05, y + H - 5.2, y + H - 3.8, screen);
        for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) box(f, split + 1.2 + c * ((x1 - split - 2.4) / 3), split + 1.2 + c * ((x1 - split - 2.4) / 3) + 1.3, face - 0.1, face + 0.05, y + 1.5 + r * 1.9, y + 2.6 + r * 1.9, steelDk);
        box(f, x0 + 0.2, x1 - 0.2, face - 1, face - 0.3, y + H - 2.3, y + H - 0.3, steelDk, id);  // vent grille
        barPull(f, [split - 2, y + 2], [split - 2, y + H - 4.4], face, 1.4, 0.45, chrome);
        return;
      }
      case 'fridgecol': case 'freezer': {
        const face = d, doorT = 2.2;
        box(f, x0 + 0.3, x1 - 0.3, 0, face - doorT, y, y + H, body, id);
        box(f, x0 + 1, x1 - 1, face - doorT - 0.2, face - doorT + 0.1, y, y + 4, grate, id);
        box(f, x0 + 0.15, x1 - 0.15, face - doorT, face, y + 4, y + H - 0.15, steel, id);
        const hs = it.hinge === 'R' ? x0 + 2.5 : x1 - 2.5;
        barPull(f, [hs, y + 16], [hs, y + H - 14], face, 2.2, 0.6, chrome);
        return;
      }
      case 'ice': case 'compactor': {
        box(f, x0 + 0.5, x1 - 0.5, 0, d - 3, y, y + 4, grate, id);
        box(f, x0, x1, 0, d - 1, y + 4, y + H, body, id);
        box(f, x0 + 0.12, x1 - 0.12, d - 1, d, y + 4.2, y + H - 0.4, steel, id);
        if (it.appliance === 'ice') box(f, x0 + 1.5, x1 - 1.5, d, d + 0.05, y + H - 4.6, y + H - 3.4, steelDk);
        barPull(f, [x0 + 2.2, y + H - 2.4], [x1 - 2.2, y + H - 2.4], d, 1.6, 0.45, chrome);
        return;
      }
      case 'washer': case 'dryer': frontLoader(f, x0, x1, d, y, H, it.appliance === 'washer', M, id); return;
      case 'stack': { const h1 = H / 2; frontLoader(f, x0, x1, d, y, h1, true, M, id); frontLoader(f, x0, x1, d, y + h1, H - h1, false, M, id); return; }
      case 'washertop': case 'dryertop': {
        // a box with its controls on a console at the back; a lid on top (washer) or a door on the front (dryer)
        const white = M.white, top = y + H - 6;
        box(f, x0, x1, 0, d, y + 1.2, top, white, id);
        box(f, x0 + 0.5, x1 - 0.5, 0, d - 1.5, y, y + 1.2, M.body, id);
        box(f, x0, x1, 0, 5, top, y + H, white, id);
        box(f, x0 + 3, x1 - 3, 5, 5.05, top + 1.5, top + 4.5, M.body);
        tube(P(f, cx, 5, top + 3), P(f, cx, 5.8, top + 3), 1.2, chrome, null, 20);
        if (it.appliance === 'washertop') { box(f, x0 + 1.2, x1 - 1.2, 6, d - 1.2, top, top + 0.15, M.plate2, id); box(f, cx - 3, cx + 3, d - 3.5, d - 2, top + 0.15, top + 0.5, M.body); }
        else { box(f, x0 + 2.5, x1 - 2.5, d, d + 0.4, y + 6, top - 4, white, id); box(f, x0 + 5, x1 - 5, d + 0.4, d + 1.2, top - 7.5, top - 6, M.body); }
        return;
      }
      case 'laundrycenter': {
        // one tall unit: a dryer over a top-loading washer, controls between them
        const white = M.white, mid = y + H * 0.52;
        box(f, x0, x1, 0, d, y + 1.2, y + H, white, id);
        box(f, x0 + 0.5, x1 - 0.5, 0, d - 1.5, y, y + 1.2, M.body, id);
        box(f, x0 + 0.3, x1 - 0.3, d, d + 0.3, mid - 5, mid, M.plate2, id);
        box(f, x0 + 3, x1 - 3, d + 0.3, d + 0.35, mid - 4, mid - 1, M.body);
        box(f, x0 + 2, x1 - 2, d, d + 0.5, mid + 2, y + H - 2, white, id);
        box(f, x0 + 5, x1 - 5, d + 0.5, d + 1.2, mid + 3, mid + 4.5, M.body);
        box(f, x0 + 2, x1 - 2, d, d + 0.2, y + 5, mid - 6.5, M.plate2, id);
        return;
      }
      case 'beverage':
      case 'wine': {
        box(f, x0, x1, 0, d - 1, y, y + H - 0.4, body, id);
        box(f, x0 + 0.5, x1 - 0.5, 0, d - 1.3, y, y + 4, grate, id);
        const z0 = y + 4.2, z1 = y + H - 0.6, fr = 1.4;
        box(f, x0 + 0.15, x1 - 0.15, d - 1, d, z0, z0 + fr, steel, id); box(f, x0 + 0.15, x1 - 0.15, d - 1, d, z1 - fr, z1, steel, id);
        box(f, x0 + 0.15, x0 + 0.15 + fr, d - 1, d, z0, z1, steel, id); box(f, x1 - 0.15 - fr, x1 - 0.15, d - 1, d, z0, z1, steel, id);
        box(f, x0 + fr, x1 - fr, d - 0.6, d - 0.45, z0 + fr, z1 - fr, glassT);
        const n = Math.max(3, Math.floor((z1 - z0) / 5.5)), cans = it.appliance === 'beverage';
        for (let i = 0; i < n; i++) {
          const sz = z0 + 2 + i * ((z1 - z0 - 3) / n);
          box(f, x0 + 1, x1 - 1, 2, d - 2, sz, sz + (cans ? 0.2 : 0.5), cans ? M.glassT : wood);
          if (cans) for (let b = 0; b < Math.floor((W - 3) / 2.8); b++) tube(P(f, x0 + 2.2 + b * 2.8, d - 3.5, sz + 0.2), P(f, x0 + 2.2 + b * 2.8, d - 3.5, sz + 4.8), 1.25, [M.can1, M.can2, M.can3][(b + i) % 3], null, 14);
          else for (let b = 0; b < Math.floor((W - 3) / 3.3); b++) tube(P(f, x0 + 2.4 + b * 3.3, d - 2.5, sz + 2), P(f, x0 + 2.4 + b * 3.3, d - 1.3, sz + 2), 1.3, i % 2 ? M.bottle : M.bottle2);
        }
        barPull(f, [x1 - 2.2, z0 + 4], [x1 - 2.2, z1 - 4], d, 1.6, 0.45, chrome);
        return;
      }
      default:
        box(f, x0, x1, 0, d - 0.5, y, y + H, steel, id);
    }
  }

  /* The faucet behind a basin: ms along the wall, ft out from it, on the counter top. */
  function faucet(f, style, ms, ft, top, fm) {
    const u = [f.u[0], f.u[1]];
    const arc = (R, r, zc, tc) => { const a = new THREE.Mesh(new THREE.TorusGeometry(R, r, 14, 32, Math.PI), fm); a.position.copy(P(f, ms, tc, zc)); a.rotation.y = -Math.atan2(f.n[1], f.n[0]); a.castShadow = true; root.add(a); };
    const lever = (z, side = 1) => { const hp = P(f, ms, ft, z); tube(hp, new THREE.Vector3(hp.x + u[0] * 3.2 * side, hp.y + 0.8, hp.z + u[1] * 3.2 * side), 0.3, fm, null, 12); };
    tube(P(f, ms, ft, top), P(f, ms, ft, top + 1.3), 1.15, fm, null, 24);
    if (style === 'bridge') {
      for (const k of [-4, 4]) { tube(P(f, ms + k, ft, top), P(f, ms + k, ft, top + 3.2), 0.7, fm, null, 20); tube(P(f, ms + k - 1.2, ft, top + 3.8), P(f, ms + k + 1.2, ft, top + 3.8), 0.22, fm, null, 10); tube(P(f, ms + k, ft - 1.2, top + 3.8), P(f, ms + k, ft + 1.2, top + 3.8), 0.22, fm, null, 10); tube(P(f, ms + k, ft, top + 3.2), P(f, ms + k, ft, top + 4), 0.35, fm, null, 12); }
      tube(P(f, ms - 4, ft, top + 2.6), P(f, ms + 4, ft, top + 2.6), 0.5, fm, null, 16);
      tube(P(f, ms, ft, top + 2.6), P(f, ms, ft, top + 9), 0.5, fm, null, 16);
      arc(2.8, 0.5, top + 9, ft + 2.8);
      tube(P(f, ms, ft + 5.6, top + 9), P(f, ms, ft + 5.6, top + 7), 0.5, fm, null, 16);
      return;
    }
    if (style === 'commercial') {
      tube(P(f, ms, ft, top + 1.3), P(f, ms, ft, top + 21), 0.55, fm, null, 18);
      for (let i = 0; i < 16; i++) { const ring = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.13, 8, 20), fm); ring.position.copy(P(f, ms, ft, top + 9 + i * 0.7)); ring.rotation.x = Math.PI / 2; root.add(ring); }
      arc(2.2, 0.55, top + 21, ft + 2.2);
      tube(P(f, ms, ft + 4.4, top + 21), P(f, ms, ft + 4.4, top + 17), 0.8, fm, null, 18);
      tube(P(f, ms, ft, top + 6), P(f, ms, ft + 8, top + 6.5), 0.45, fm, null, 14);
      lever(top + 3.5);
      return;
    }
    if (style === 'straight') {
      tube(P(f, ms, ft, top + 1.3), P(f, ms, ft, top + 7), 0.8, fm, null, 20);
      tube(P(f, ms, ft, top + 6.4), P(f, ms, ft + 8.5, top + 5.6), 0.45, fm, null, 16);
      tube(P(f, ms, ft, top + 7), P(f, ms, ft + 2.8, top + 8.2), 0.25, fm, null, 10);
      return;
    }
    const pd = style === 'pulldown', R = pd ? 4.4 : 3.6, rise = pd ? 15 : 13, r = pd ? 0.72 : 0.58;
    tube(P(f, ms, ft, top + 1.3), P(f, ms, ft, top + rise), r, fm, null, 20);
    arc(R, r, top + rise, ft + R);
    if (pd) tube(P(f, ms, ft + 2 * R, top + rise), P(f, ms, ft + 2 * R, top + rise - 3.4), 0.95, fm, null, 20);
    else { tube(P(f, ms, ft + 2 * R, top + rise), P(f, ms, ft + 2 * R, top + rise - 3.2), r, fm, null, 20); tube(P(f, ms, ft + 2 * R, top + rise - 3.2), P(f, ms, ft + 2 * R, top + rise - 4.2), 0.66, fm, null, 20); }
    lever(top + 6.5);
  }

  /* The counter of one run, cut around its sinks, with the basins and faucets. skip: spans left out, where a
     corner sink's counter (cornerCounter) goes instead. */
  function counterTop(f, c, lay, M, L, skip = []) {
    const top = c.top + c.t;
    // a plain piece from a to b, less the skipped spans
    const slab = (a, b) => { let s = a; for (const [k0, k1] of [...skip].sort((x, y) => x[0] - y[0])) { if (k1 <= s || k0 >= b) continue; if (k0 > s) box(f, s, k0, 0, c.d, c.top, top, M.ctop); s = Math.max(s, k1); } if (b - s > 0.01) box(f, s, b, 0, c.d, c.top, top, M.ctop); };
    // each sink its own type and faucet when the cabinet says so, else the room's; a bar sink runs shallower
    const sinks = lay.filter((q) => q.row === 'lower' && hasSink(q.it) && !isCornerCab(q.it) && q.x >= c.x0 - 0.3 && q.x + q.w <= c.x1 + 0.3)
      .map((q) => {
        const sk = (q.it.sinkType && SINKS.find((x) => x.key === q.it.sinkType)) || L.sink, apron = !!sk.apron;
        const w = Number(q.it.sinkW) > 0 ? sinkWidth(q.it) : Math.max(12, Math.min(q.w - (apron ? 3 : 6), 33)), mid = q.x + q.w / 2, t1 = apron ? c.d : c.d - 3.5;
        return { s0: mid - w / 2, s1: mid + w / 2, t0: Math.max(2.5, (apron ? c.d - 1.5 : t1) - (w < 20 ? 14 : 17)), t1, sk, apron, faucet: q.it.faucet || L.faucet };
      })
      .sort((a, b) => a.s0 - b.s0);
    let s = c.x0;
    for (const h of sinks) {
      slab(s, h.s0);
      box(f, h.s0, h.s1, 0, h.t0, c.top, top, M.ctop);
      if (!h.apron) box(f, h.s0, h.s1, h.t1, c.d, c.top, top, M.ctop);
      basin(f, { ...h, ct: c.t, ft: Math.max(1.2, h.t0 - 1.4) }, top, M);
      s = h.s1;
    }
    slab(s, c.x1);
  }
  /* A sink's basins (one or two), drain and faucet in the hole s0..s1, t0..t1 of a counter whose top is at top. */
  function basin(f, h, top, M) {
    const sk = h.sk, apron = h.apron, basinM = sk.metal ? mat(sk.color, { rough: 0.4, metal: 0.6 }) : mat(sk.color, { rough: 0.35 });
    const zb = top - (apron ? 10 : 9.5), b1 = apron ? h.t1 - 1.5 : h.t1;
    const bowls = sk.double && h.s1 - h.s0 >= 28 ? [[h.s0, (h.s0 + h.s1) / 2 - 1], [(h.s0 + h.s1) / 2 + 1, h.s1]] : [[h.s0, h.s1]];
    if (bowls.length > 1) box(f, bowls[0][1], bowls[1][0], h.t0, h.t1, top - (h.ct || 1.5), top, M.ctop);
    for (const [a0, a1] of bowls) {
      box(f, a0, a1, h.t0, b1, zb - 0.1, zb, basinM);
      box(f, a0, a0 + 0.1, h.t0, b1, zb, top, basinM); box(f, a1 - 0.1, a1, h.t0, b1, zb, top, basinM);
      box(f, a0, a1, h.t0, h.t0 + 0.1, zb, top, basinM); box(f, a0, a1, b1 - 0.1, b1, zb, top, basinM);
      const ms = (a0 + a1) / 2, mt = (h.t0 + b1) / 2;
      tube(P(f, ms, mt, zb), P(f, ms, mt, zb + 0.06), 1.7, M.chrome, null, 24);
      tube(P(f, ms, mt, zb + 0.06), P(f, ms, mt, zb + 0.08), 1.1, M.black, null, 20);
    }
    // the apron: the sink's own front, proud of the cabinet face
    if (apron) box(f, h.s0 - 0.25, h.s1 + 0.25, h.t1 - 1.5, h.t1 + 0.25, zb - 0.5, top, basinM);
    faucet(f, h.faucet, (h.s0 + h.s1) / 2, h.ft ?? h.t0 - 1.4, top, M.faucet);
  }
  /* The counter over a corner base: one piece round both legs, square in the corner or cut across with a diagonal
     front, and a sink's hole on the diagonal. */
  function cornerCounter(g, p, D, M, L) {
    const S = D.shop, d2 = Math.max(p.d, 12) + S.counterOverhang, z0 = p.y + p.h, top = z0 + counterThick(p.it, D);
    const outline = g.outline(d2);
    if (!hasSink(p.it)) { prism(outline, z0, top, M.ctop); return; }
    const sw = sinkWidth(p.it), hk = g.sink(sw, sw < 20 ? 14 : 17), f = hk.f;
    const hole = [at(f, hk.s0, hk.t0), at(f, hk.s1, hk.t0), at(f, hk.s1, hk.t1), at(f, hk.s0, hk.t1)];
    prism(outline, z0, top, M.ctop, null, [hole]);
    const sk = (p.it.sinkType && SINKS.find((x) => x.key === p.it.sinkType)) || L.sink;
    basin(f, { s0: hk.s0, s1: hk.s1, t0: hk.t0, t1: hk.t1, sk: { ...sk, apron: false }, apron: false, faucet: p.it.faucet || L.faucet, ct: top - z0 }, top, M);
  }

  /* An appliance built into a cabinet opening: ovens, microwave, coffee maker, warming drawer, microwave drawer. */
  function builtIn(f, app, x0, x1, y0, y1, face, M, id) {
    const W = x1 - x0, t0 = face - 1, t1 = face + 0.3;
    box(f, x0, x1, t0, t1, y0, y1, M.steel, id);
    if (app === 'oven') {
      box(f, x0 + 0.4, x1 - 0.4, t1, t1 + 0.1, y1 - 3.2, y1 - 0.4, M.black);
      box(f, x0 + W * 0.15, x1 - W * 0.15, t1, t1 + 0.12, y0 + 3, y1 - 8, M.glassT);
      barPull(f, [x0 + 2.5, y1 - 5.2], [x1 - 2.5, y1 - 5.2], t1, 1.8, 0.5, M.chrome);
    } else if (app === 'micro') {
      const split = x0 + W * 0.74;
      box(f, x0 + 0.3, split, t1, t1 + 0.1, y0 + 0.3, y1 - 0.3, M.black);
      box(f, x0 + 2, split - 3, t1 + 0.1, t1 + 0.15, y0 + 2.5, y1 - 2.5, M.glassT);
      box(f, split + 1, x1 - 1, t1, t1 + 0.1, y1 - 4.5, y1 - 3, M.screen);
      barPull(f, [split - 1.5, y0 + 2], [split - 1.5, y1 - 2], t1, 1.2, 0.4, M.chrome);
    } else if (app === 'coffee') {
      box(f, x0 + W * 0.25, x1 - W * 0.25, t1, t1 + 0.1, y0 + 1.5, y1 - 1.5, M.black);
      box(f, x0 + W * 0.25, x1 - W * 0.25, t1, t1 + 1.6, y0 + 1.5, y0 + 2, M.grate);
      tube(P(f, (x0 + x1) / 2, t1, y1 - 7), P(f, (x0 + x1) / 2, t1 + 1.8, y1 - 7), 0.7, M.chrome, null, 16);
      box(f, x0 + W * 0.3, x1 - W * 0.3, t1 + 0.1, t1 + 0.15, y1 - 4.5, y1 - 2.5, M.screen);
    } else {
      if (app === 'microdrawer') box(f, x0 + 0.4, x1 - 0.4, t1, t1 + 0.1, y1 - 3.2, y1 - 0.5, M.black);
      const hz = y1 - (app === 'microdrawer' ? 5 : 2.8);
      barPull(f, [x0 + 3, hz], [x1 - 3, hz], t1, 1.5, 0.45, M.chrome);
    }
  }

  /* One door or drawer front in the chosen style, from t0 out by the door thickness. */
  function front(f, fx0, fx1, fy0, fy1, t0, T, style, F, F2, G, id) {
    const w = fx1 - fx0, h = fy1 - fy0;
    const rail = style.rail ? Math.min(style.rail, w / 5, h / 5) : 0;
    if (!rail || h <= 2 || rail < 0.35) { box(f, fx0, fx1, t0, t0 + T, fy0, fy1, F, id); return; }
    const rec = style.raised ? 0.4 : 0.25, face = t0 + T;
    box(f, fx0, fx1, t0, face - rec, fy0, fy1, F, id);
    // stiles run full height, rails between them — the way the grain runs on a real door
    box(f, fx0, fx0 + rail, face - rec, face, fy0, fy1, F, id); box(f, fx1 - rail, fx1, face - rec, face, fy0, fy1, F, id);
    box(f, fx0 + rail, fx1 - rail, face - rec, face, fy0, fy0 + rail, F, id); box(f, fx0 + rail, fx1 - rail, face - rec, face, fy1 - rail, fy1, F, id);
    const i0 = fx0 + rail, i1 = fx1 - rail, j0 = fy0 + rail, j1 = fy1 - rail;
    if (style.raised && i1 - i0 > 3 && j1 - j0 > 3) {
      const b = Math.min(1.5, (i1 - i0) / 4, (j1 - j0) / 4), tb = face - rec, tt = face - 0.06;
      hexa([P(f, i0, tb, j0), P(f, i1, tb, j0), P(f, i1, tb, j1), P(f, i0, tb, j1), P(f, i0 + b, tt, j0 + b), P(f, i1 - b, tt, j0 + b), P(f, i1 - b, tt, j1 - b), P(f, i0 + b, tt, j1 - b)], F2, id);
    }
    if (style.bead) for (let x = i0 + 1.75; x < i1 - 0.8; x += 1.75) box(f, x - 0.06, x + 0.06, face - rec, face - rec + 0.03, j0, j1, G);
  }
  /* The pulls on one front, from pullSpots(). */
  function pulls(f, spots, t, M) {
    for (const q of spots) {
      if (q.type === 'bar') barPull(f, q.a, q.b, t, 1.1, 0.25, M.pull);
      else if (q.type === 'knob') {
        const [s, z] = q.c;
        tube(P(f, s, t, z), P(f, s, t + 0.14, z), 0.45, M.pull, null, 16);
        tube(P(f, s, t, z), P(f, s, t + 0.8, z), 0.2, M.pull, null, 12);
        const k = new THREE.Mesh(new THREE.SphereGeometry(0.62, 18, 12), M.pull); k.position.copy(P(f, s, t + 1.05, z)); k.castShadow = true; root.add(k);
      } else if (q.type === 'cup') cup(f, q.c, q.len, t, M.pull2);
      else if (q.type === 'edge') {
        const [s0, z] = q.a, s1 = q.b[0];
        if(q.vertical){const z1=q.b[1],edge=q.side==='left'?s0:s0-.8;box(f,edge,edge+.8,t+.35,t+.45,z,z1,M.pull);box(f,s0-.05,s0+.05,t-.75,t+.45,z,z1,M.pull);}
        else if (q.top) { box(f, s0, s1, t - 0.75, t + 0.45, z, z + 0.1, M.pull); box(f, s0, s1, t + 0.35, t + 0.45, z - 0.8, z + 0.1, M.pull); }
        else { box(f, s0, s1, t - 0.75, t + 0.45, z - 0.1, z, M.pull); box(f, s0, s1, t + 0.35, t + 0.45, z - 0.1, z + 0.8, M.pull); }
      }
    }
  }
  /* Switches, outlets, access panels, vents, plumbing, soffits: what is on the wall. */
  function obstacle(f, o, M) {
    const a = Number(o.from) || 0, b = a + (Number(o.width) || 0), z0 = Number(o.elev) || 0, z1 = z0 + (Number(o.height) || 0), dep = Math.max(0.2, Number(o.depth) || 0.25);
    const cx = (a + b) / 2, cz = (z0 + z1) / 2;
    switch (o.type) {
      case 'switch': box(f, a, b, 0, 0.25, z0, z1, M.plate); box(f, cx - 0.35, cx + 0.35, 0.25, 0.7, cz - 0.55, cz + 0.55, M.plate); return;
      case 'outlet': box(f, a, b, 0, 0.25, z0, z1, M.plate); for (const dz of [-1, 1]) box(f, cx - 0.7, cx + 0.7, 0.25, 0.4, cz + dz * 1.05 - 0.7, cz + dz * 1.05 + 0.7, M.plate2); return;
      case 'thermostat': box(f, a, b, 0, 1, z0, z1, M.plate); box(f, cx - 1, cx + 1, 1, 1.05, cz, cz + 1.4, M.screen); return;
      case 'access': box(f, a, b, 0, 0.25, z0, z1, M.plate); box(f, a + 0.75, b - 0.75, 0.25, 0.4, z0 + 0.75, z1 - 0.75, M.plate); return;
      case 'vent': { box(f, a, b, 0, 0.3, z0, z1, M.vent); const n = Math.max(2, Math.floor((z1 - z0) / 0.8)); for (let i = 1; i < n; i++) box(f, a + 0.6, b - 0.6, 0.3, 0.38, z0 + ((z1 - z0) * i) / n - 0.12, z0 + ((z1 - z0) * i) / n + 0.12, M.grate); return; }
      case 'plumbing': {
        for (const k of [0.22, 0.78]) { const s = a + (b - a) * k, z = z0 + (z1 - z0) * 0.7; tube(P(f, s, 0, z), P(f, s, 0.3, z), 1.1, M.plate, null, 16); tube(P(f, s, 0, z), P(f, s, 3.2, z), 0.3, M.chrome, null, 12); tube(P(f, s, 3.2, z - 0.5), P(f, s, 3.2, z + 0.6), 0.55, M.chrome, null, 14); }
        tube(P(f, cx, 0, z0 + (z1 - z0) * 0.25), P(f, cx, 0.3, z0 + (z1 - z0) * 0.25), 1.8, M.plate, null, 20); tube(P(f, cx, 0, z0 + (z1 - z0) * 0.25), P(f, cx, 2.5, z0 + (z1 - z0) * 0.25), 0.8, M.pvc, null, 16);
        return;
      }
      case 'soffit': case 'chase': box(f, a, b, 0, dep, z0, z1, M.wallM); return;
      case 'fireplace': {
        // surround with a firebox, a mantel shelf on top and a hearth in front
        const fw = Math.min(36, (b - a) * 0.6), fh = Math.min(30, (z1 - z0) * 0.6), fb0 = cx - fw / 2, fb1 = cx + fw / 2;
        box(f, a, fb0, 0, dep, z0, z1, M.stone); box(f, fb1, b, 0, dep, z0, z1, M.stone); box(f, fb0, fb1, 0, dep, z0 + fh + 2, z1, M.stone);
        box(f, fb0, fb1, 0, dep - 1, z0 + 2, z0 + fh + 2, M.soot);
        box(f, a - 3, b + 3, 0, dep + 2.5, z1, z1 + 3, M.mantel);
        box(f, a - 2, b + 2, 0, dep + 18, z0, z0 + 2, M.stone);
        return;
      }
      default: box(f, a, b, 0, dep, z0, z1, M.obst);
    }
  }

  function build(D, { sel, grid=false } = {}) {
    const turnOn=grid&&!measurementMode;measurementMode=grid;
    if (!fixedSize) resize();
    scene.remove(root); root.traverse((o) => o.geometry?.dispose()); root = new THREE.Group(); scene.add(root);
    pickables = []; wallPickables=[];movers = []; rnd = rng(7);
    const S = D.shop, frames = wallFrames(D), L = resolveLook(D), toeRuns = cornerToes(D);
    dropDesign=D;dropFrames=frames;frameIds=new Map([...frames].map(([id,f])=>[f,id]));
    const carc = mat('#ece6db', { rough: 0.8 });
    const boxM = mat('#dcc8a6', { rough: 0.7 }); // drawer boxes: birch
    /* A cabinet box, hollow so it shows inside with its doors open, built as the cut list has it: sides,
       a bottom and a top (a base: two stretchers) between them, the back behind those, between the sides. */
    const shell = (f, x0, x1, bd, z0, z1, F, id, top = true, base = false, bottom = true, open = {}) => {
      const t = S.t, st = Math.min(S.stretcher, (bd - S.backT) / 2), xa = x0 + (open.L ? 0 : t), xb = x1 - (open.R ? 0 : t); // a side left off: the rest runs out to the edge
      if (!open.L) box(f, x0, x0 + t, 0, bd, z0, z1, F, id);
      if (!open.R) box(f, x1 - t, x1, 0, bd, z0, z1, F, id);
      if (bottom) box(f, xa, xb, S.backT, bd, z0, z0 + t, F, id); // none when the floor is the bottom
      if (top && base) { box(f, xa, xb, bd - st, bd, z1 - t, z1, F, id); box(f, xa, xb, S.backT, S.backT + st, z1 - t, z1, F, id); }
      else if (top) box(f, xa, xb, S.backT, bd, z1 - t, z1, F, id);
      box(f, xa, xb, 0, S.backT, z0, z1, carc, id);
    };
    /* A drawer box behind its front (tf is the front's back face): sides, front, back and bottom. */
    const drawerBox = (f, s0, s1, tf, z0, h, depth, id) => {
      const bt = 0.5, tb = tf - depth;
      if (s1 - s0 < 2 || h < 1 || depth < 2) return;
      box(f, s0, s0 + bt, tb, tf, z0, z0 + h, boxM, id); box(f, s1 - bt, s1, tb, tf, z0, z0 + h, boxM, id);
      box(f, s0 + bt, s1 - bt, tb, tb + bt, z0, z0 + h, boxM, id); box(f, s0 + bt, s1 - bt, tf - bt, tf, z0, z0 + h, boxM, id);
      box(f, s0 + bt, s1 - bt, tb, tf, z0, z0 + 0.25, boxM, id);
    };
    const steel = mat('#c3c8cc', { rough: 0.32, metal: 0.6 });
    const cupM = mat('#2f2a26', { rough: 0.5, metal: 0.3 });
    // decorative mesh: the weave drawn once, the metal from the Finishes tab, one material per panel size so the weave keeps its scale
    const meshMat = (w, h) => {
      const st = L.mesh.step || 1.5, c = L.meshColor, k = `mesh|${L.mesh.key}|${c.key}|${Math.round(w * 16)}|${Math.round(h * 16)}`;
      if (!matCache.has(k)) {
        const base = canvasTex(`mesh|${L.mesh.key}`, 64, 64, (g) => {
          g.strokeStyle = '#fff'; g.lineWidth = 9; g.beginPath();
          if (L.mesh.key === 'square') for (const [a, b, c2, d2] of [[0, 0, 64, 0], [0, 0, 0, 64], [0, 64, 64, 64], [64, 0, 64, 64]]) { g.moveTo(a, b); g.lineTo(c2, d2); }
          else { g.moveTo(0, 0); g.lineTo(64, 64); g.moveTo(64, 0); g.lineTo(0, 64); }
          g.stroke();
        });
        const t = base.clone(); t.needsUpdate = true; t.repeat.set(w / st, h / st); texCache.set(k, t);
        matCache.set(k, new THREE.MeshStandardMaterial({ map: t, color: c.color, roughness: c.rough, metalness: c.metal, transparent: true, alphaTest: 0.02, depthWrite: false, side: THREE.DoubleSide }));
      }
      return matCache.get(k);
    };
    // a door that is a frame round a glass or mesh center
    const framedDoor = (f, fx0, fx1, fy0, fy1, z, F, kind, id) => {
      const T = S.doorT, rail = Math.min(L.door.rail || 2.25, (fx1 - fx0) / 5, (fy1 - fy0) / 5);
      box(f, fx0, fx0 + rail, z, z + T, fy0, fy1, F, id); box(f, fx1 - rail, fx1, z, z + T, fy0, fy1, F, id);
      box(f, fx0 + rail, fx1 - rail, z, z + T, fy0, fy0 + rail, F, id); box(f, fx0 + rail, fx1 - rail, z, z + T, fy1 - rail, fy1, F, id);
      if (kind === 'mesh') box(f, fx0 + rail, fx1 - rail, z + 0.3, z + 0.36, fy0 + rail, fy1 - rail, meshMat(fx1 - fx0 - 2 * rail, fy1 - fy0 - 2 * rail));
      else box(f, fx0 + rail, fx1 - rail, z + 0.3, z + 0.45, fy0 + rail, fy1 - rail, glass);
    };
    const glass = mat('#a9c2cf', { rough: 0.05, metal: 0.1, opacity: 0.45 });
    const wallM = mat(L.wall.color, { rough: 0.95 });
    const winM = mat('#cfe0ea', { rough: 0.1, opacity: 0.6 });
    const selM = mat('#d9a36b', { rough: 0.5 });
    const M = {
      steel, chrome: mat('#d8dadc', { rough: 0.15, metal: 0.9 }),
      steelDk: mat('#8a9095', { rough: 0.38, metal: 0.6 }), grate: mat('#1d1d1d', { rough: 0.55, metal: 0.35 }),
      black: mat('#0d0e10', { rough: 0.08, metal: 0.25 }), body: mat('#4a4d50', { rough: 0.6, metal: 0.3 }),
      basin: mat('#a9aeb2', { rough: 0.4, metal: 0.6 }), wood: mat('#a57b52', { rough: 0.7 }),
      glassT: mat('#1d2427', { rough: 0.05, metal: 0.2, opacity: 0.55 }), bottle: mat('#1f3a26', { rough: 0.15, metal: 0.1 }), bottle2: mat('#4a1620', { rough: 0.15, metal: 0.1 }),
      steel2: mat('#c3c8cc', { rough: 0.32, metal: 0.6, side: THREE.DoubleSide }),
      hanger: L.hangers.metal ? mat(L.hangers.color, { rough: 0.15, metal: 0.9 }) : mat(L.hangers.color, { rough: 0.55 }), hook: mat('#c9ccce', { rough: 0.2, metal: 0.9 }),
      pull: metalMat(L.pullColor), pull2: metalMat(L.pullColor, THREE.DoubleSide), rod: metalMat(L.rodColor), faucet: metalMat(L.faucetColor),
      white: mat('#f3f3f1', { rough: 0.35 }), mirror: mat('#dfe6ea', { rough: 0.02, metal: 1 }),
      can1: mat('#b7372f', { rough: 0.3, metal: 0.7 }), can2: mat('#c9ccd0', { rough: 0.25, metal: 0.8 }), can3: mat('#2f5f8a', { rough: 0.3, metal: 0.7 }),
      stone: mat('#e4e0d8', { rough: 0.85 }), soot: mat('#161514', { rough: 0.9 }), mantel: mat('#8a6446', { rough: 0.6 }),
      plate: mat('#f6f4ef', { rough: 0.4 }), plate2: mat('#e9e6df', { rough: 0.45 }), vent: mat('#efede8', { rough: 0.5, metal: 0.2 }), pvc: mat('#f2f2ee', { rough: 0.5 }), obst: mat('#d8cdb9', { rough: 0.8 }), screen, wallM,
    };
    const bb = new THREE.Box3();

    // walls, one-sided, facing the room
    for (const w of D.walls) {
      if (w.kind !== 'wall') continue;
      const f = frames.get(w.id), Lw = Number(w.length) || 0, C = D.ceiling;
      const holes = (w.openings || []).map((o) => ({ a: Number(o.from) || 0, b: (Number(o.from) || 0) + (Number(o.width) || 0), z0: o.type === 'window' ? Number(o.sill) || 0 : 0, z1: (o.type === 'window' ? Number(o.sill) || 0 : 0) + (Number(o.height) || 0), type: o.type }));
      const quad = (s0, s1, z0, z1, m) => {
        if (s1 - s0 < 0.01 || z1 - z0 < 0.01) return;
        const g = new THREE.PlaneGeometry(s1 - s0, z1 - z0);
        const mesh = new THREE.Mesh(g, m);
        const c = at(f, (s0 + s1) / 2, 0);
        mesh.position.set(c[0], (z0 + z1) / 2, c[1]);
        mesh.lookAt(c[0] + f.n[0], (z0 + z1) / 2, c[1] + f.n[1]);
        mesh.receiveShadow = true;mesh.userData.wallId=w.id;wallPickables.push(mesh);root.add(mesh);
      };
      // split the wall face around its openings: columns between opening edges
      const csp = ceilingSpec(w, D);
      const xs = [...new Set([0, Lw, csp.a, csp.b, ...holes.flatMap((h) => [Math.max(0, h.a), Math.min(Lw, h.b)])])].filter((x) => x >= 0 && x <= Lw).sort((a, b) => a - b);
      // the last piece of a column, from z up to the ceiling (sloped or flat), built in wall terms
      const toCeiling = (s0, s1, z) => {
        if (s1 - s0 < 0.01) return;
        const q = ceilingLine(w, D, s0, s1); if (Math.max(...q.map((c) => c[1])) - z < 0.01) return;
        const sh = new THREE.Shape(); sh.moveTo(s0, z); sh.lineTo(s1, z); for (const [x, hh] of [...q].reverse()) sh.lineTo(x, Math.max(z, hh)); sh.closePath();
        const mesh = new THREE.Mesh(new THREE.ShapeGeometry(sh), wallM);
        mesh.quaternion.copy(wallQuat(f)); const o = at(f, 0, 0); mesh.position.set(o[0], 0, o[1]);
        mesh.receiveShadow = true;mesh.userData.wallId=w.id;wallPickables.push(mesh);root.add(mesh);
      };
      for (let i = 0; i < xs.length - 1; i++) {
        const s0 = xs[i], s1 = xs[i + 1], mid = (s0 + s1) / 2;
        const inCol = holes.filter((h) => h.a <= mid && h.b >= mid).sort((a, b) => a.z0 - b.z0);
        let z = 0;
        for (const h of inCol) { quad(s0, s1, z, h.z0, wallM); if (h.type === 'window') quad(s0, s1, h.z0, h.z1, winM); z = h.z1; }
        toCeiling(s0, s1, z);
      }
      // casing around every opening, and a stool under a window
      const trim = mat('#fbfaf7', { rough: 0.5 }), cs = 3, ct = 0.75;
      for (const h of holes) {
        const a = Math.max(0, h.a), b = Math.min(Lw, h.b);
        box(f, a - cs, a, 0, ct, h.z0 - (h.type === 'window' ? cs : 0), h.z1 + cs, trim);
        box(f, b, b + cs, 0, ct, h.z0 - (h.type === 'window' ? cs : 0), h.z1 + cs, trim);
        box(f, a - cs, b + cs, 0, ct, h.z1, h.z1 + cs, trim);
        if (h.type === 'window') {
          box(f, a - cs - 1, b + cs + 1, 0, 3.25, h.z0 - 1, h.z0, trim);
          box(f, a - cs, b + cs, 0, ct, h.z0 - cs - 1, h.z0 - 1, trim);
          box(f, (a + b) / 2 - 0.75, (a + b) / 2 + 0.75, -0.2, 0.4, h.z0, h.z1, trim);
          box(f, a, b, -0.2, 0.4, (h.z0 + h.z1) / 2 - 0.75, (h.z0 + h.z1) / 2 + 0.75, trim);
        }
      }
      for (const o of w.obstacles || []) obstacle(f, o, M);
      bb.expandByPoint(new THREE.Vector3(...[at(f, 0, 0)[0], 0, at(f, 0, 0)[1]]));
      bb.expandByPoint(new THREE.Vector3(at(f, Lw, 0)[0], C, at(f, Lw, 0)[1]));
    }

    for (const w of D.walls) {
      const f = frames.get(w.id), lay = layoutWall(w, D), runStart = closetRunStarts(w, D, lay), rightPanels=closetRightPanels(w,D,lay,runStart);
      const MC = { ...M, ctop: counterMat(w.counter || L.keys.counter) };
      // a corner base has its counter in one piece round the corner, cut across a diagonal front and round a sink: the runs on both walls leave it out
      const sinkCorner = (q, ww) => q.row === 'lower' && isCornerCab(q.it) && q.it.kind === 'base' && takesCounter(q.it) && cornerGeom(ww, q, D, frames);
      const skip = lay.filter((q) => sinkCorner(q, w)).map((q) => [q.x, q.x + q.w]);
      for (const c of legsOn(w, D)) if (sinkCorner(c.p, c.wall)) skip.push(c.turn.into === 'start' ? [0, c.leg] : [(Number(w.length) || 0) - c.leg, Number(w.length) || 0]);
      // a run with a top of its own (butcher block on a pantry unit) in that material
      for (const c of counterRuns(lay, D, w)) counterTop(f, c, lay, c.mat ? { ...MC, ctop: counterMat(c.mat) } : MC, L, skip);
      for (const q of lay) { const g = sinkCorner(q, w); if (g) cornerCounter(g, q, D, q.it.ctop ? { ...MC, ctop: counterMat(q.it.ctop) } : MC, L); }
      const tr = trimRuns(w, D), TM = L.keys.trim === 'match' ? finishMat(L.keys.finish) : mat(L.trim.color, { rough: 0.45 });
      for(const b of tr.cabBase)molding(f,b.x0,b.x1,Math.max(0,b.d-.625),0,'base',b.h,TM);
      for (const b of tr.base) molding(f, b.x0, b.x1, 0, 0, 'base', b.h, TM);
      for (const c of tr.crown) {
        const q = ceilingLine(w, D, c.x0, c.x1);
        for (let i = 1; i < q.length; i++) {
          const [xa, ha] = q[i - 1], [xb, hb] = q[i];
          if (Math.abs(hb - ha) < 0.01) { molding(f, xa, xb, 0, ha, 'crown', c.h, TM); continue; }
          // along a slope: a raked piece, tilted to the ceiling
          const len = Math.hypot(xb - xa, hb - ha), g = new THREE.BoxGeometry(c.h, len, c.h * 0.7);
          g.rotateZ(-Math.atan2(hb - ha, xb - xa));
          onWall(f, g, TM, P(f, (xa + xb) / 2, c.h * 0.35, (ha + hb) / 2 - c.h / 2));
        }
      }
      for (const c of tr.cabCrown) molding(f, Math.max(0,c.x0 - 0.75), Math.min(Number(w.length)||c.x1,c.x1 + 0.75), c.d, c.top, 'cab', c.h, TM);
      for (const p of lay) {
        const it = p.it; if (it.kind === 'gap' || p.w <= 0) continue;
        const isSel = sel === it.id, fk = it.finish || L.keys.finish;
        const F = isSel ? selM : finishMat(fk), F2 = isSel ? mat('#d9a36b', { rough: 0.5, side: THREE.DoubleSide }) : finishMat(fk, { side: THREE.DoubleSide }), G = grooveMat(fk);
        const id = it.id;
        const x0 = p.x, x1 = p.x + p.w, y = p.y, h = p.h, d = Math.max(p.d, 0.75);
        p.clg = w.kind === 'island' ? Number(D.ceiling) : ceilingAt(w, D, (x0 + x1) / 2);
        if (p.top) {
          // the angled part of a top that follows the ceiling: one solid cap over the square part
          const sh = new THREE.Shape(); sh.moveTo(x0, y + h); sh.lineTo(x1, y + h); for (const [x, hh] of [...p.top].reverse()) sh.lineTo(x, hh); sh.closePath();
          const cap = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: false }), F);
          cap.quaternion.copy(wallQuat(f)); const o = at(f, 0, 0); cap.position.set(o[0], 0, o[1]);
          cap.castShadow = true; cap.userData.id = id; pickables.push(cap); root.add(cap);
          for (const [x, hh] of p.top) bb.expandByPoint(new THREE.Vector3(at(f, x, 0)[0], hh, at(f, x, 0)[1]));
        }
        bb.expandByPoint(new THREE.Vector3(at(f, x0, 0)[0], y + h, at(f, x0, 0)[1])); bb.expandByPoint(new THREE.Vector3(at(f, x1, d)[0], y, at(f, x1, d)[1]));
        if (it.kind === 'appliance') {
          if (isSel) { const hb = box(f, x0 - 0.4, x1 + 0.4, -0.1, d + 2.6, y - 0.2, y + h + 0.3, selM); root.remove(hb); const ln = new THREE.LineSegments(new THREE.EdgesGeometry(hb.geometry), selLine); ln.position.copy(hb.position); ln.quaternion.copy(hb.quaternion); root.add(ln); }
          appliance(f, p, it, M, D);
          continue;
        }
        if (it.kind === 'filler' || it.kind === 'panel') {
          const t0 = it.kind === 'filler' ? d - S.doorT : 0;
          box(f, x0, x1, t0, d, y + (it.kind === 'filler' && y === 0 ? S.toeH : 0), y + h, F, id);
          if (it.kind === 'filler' && y === 0) box(f, x0, x1, t0 - S.toeD, d - S.toeD, 0, S.toeH, F, id);
          continue;
        }
        if (it.kind === 'closet') {
          const cp = closetParts(it, D), t = S.t, tn = cornerTurn(w, p, D), fn = tn ? frames.get(tn.to.id) : null, Lw = Number(w.length) || x1;
          if (it.style === 'bridge') {
            // shelves across the top on wall cleats; round the corner when it ends in one
            const xa = tn?.hand === 'left' ? 0 : x0, xe = tn && tn.hand !== 'left' ? Lw : x1;
            for (const sh of cp.shelves) {
              box(f, xa, xe, 0, d, y + sh, y + sh + t, F, id); box(f, xa, xe, 0, 0.75, y + sh - 1.5, y + sh, F, id);
              if (tn) { box(fn, tn.s0, tn.s1, 0, d, y + sh, y + sh + t, F, id); box(fn, tn.s0, tn.s1, 0, 0.75, y + sh - 1.5, y + sh, F, id); }
            }
            continue;
          }
          if (cp.cleats) {
            // shelves on wood cleats: a cleat on the wall under each shelf (the leg's butting the first in the corner),
            // and front supports from the floor to the top shelf
            const left = tn?.hand === 'left', ps = pantryPosts(it, p, tn, D), topZ = y + Math.max(...cp.shelves) + t;
            const [a0, a1] = tn ? (left ? [0, x1] : [x0, Lw]) : [x0, x1];
            const Lt = tn ? Number(tn.to.length) || 0 : 0, [c0, c1] = tn ? (left ? [tn.s0, Lt - 0.75] : [0.75, tn.s1]) : [0, 0];
            for (const sh of cp.shelves) {
              box(f, a0, a1, 0, d, y + sh, y + sh + t, F, id); box(f, a0, a1, 0, 0.75, y + sh - 1.5, y + sh, F, id);
              if (tn) { box(fn, tn.s0, tn.s1, 0, d, y + sh, y + sh + t, F, id); box(fn, c0, c1, 0, 0.75, y + sh - 1.5, y + sh, F, id); }
            }
            if (noPosts(it)) for (const sh of cp.shelves) {
              // no front supports: an end cleat under each shelf at each free end
              const z0 = y + sh - 1.5, z1 = y + sh;
              if (!tn || !left) box(f, a0, a0 + 0.75, 0.75, d, z0, z1, F, id);
              if (!tn || left) box(f, a1 - 0.75, a1, 0.75, d, z0, z1, F, id);
              if (tn) { if (left) box(fn, tn.s0, tn.s0 + 0.75, 0.75, d, z0, z1, F, id); else box(fn, tn.s1 - 0.75, tn.s1, 0.75, d, z0, z1, F, id); }
            }
            for (const c of ps.here) box(f, c - POST / 2, c + POST / 2, d - POST, d, y, topZ, F, id);
            for (const c of ps.leg) box(fn, c - POST / 2, c + POST / 2, d - POST, d, y, topZ, F, id);
            continue;
          }
          if (cp.standards) {
            // shelves on wall standards to the floor: no panels, no toe kick; an L runs on round the corner
            const left = tn?.hand === 'left', dark = M.grate;
            const [a0, a1] = tn ? (left ? [0, x1] : [x0, Lw]) : [x0, x1];
            const runs = [[f, a0, a1, a0, a1]]; // shelf from..to, standards over from..to
            if (tn) runs.push([fn, tn.s0, tn.s1, tn.s0, tn.s1]); // the leg, clear of this wall's shelves
            for (const [ff, s0, s1, b0, b1] of runs) {
              for (const sh of cp.shelves) box(ff, s0, s1, 0, d, y + sh, y + sh + t, F, id);
              const xs = (ff === f ? standardXs(x1 - x0).map((v) => x0 + v) : standardXs(b1 - b0).map((v) => b0 + v));
              for (const bx of xs) { box(ff, bx - 0.5, bx + 0.5, 0, 0.6, y, y + h, dark, id); for (const sh of cp.shelves) box(ff, bx - 0.2, bx + 0.2, 0.6, d - 1, y + sh - 1.1, y + sh, dark, id); }
            }
            continue;
          }
          if (it.style === 'corner' && tn) {
            // L-shaped shelves: a side at the open end of each leg, the corner vertical flat to the other wall
            // in the back corner, and the shelves running round the corner, notched round it
            const left = tn.hand === 'left', Lt = Number(tn.to.length) || 0;
            // a right-hand unit that carries on a run stands on the panel of the section before it
            const ownSide = left || runStart.has(it.id);
            const [a0, a1] = left ? [t, x1 - t] : [ownSide ? x0 + t : x0, Lw - t]; // this wall: between its side and the corner vertical
            const [b0, b1] = left ? [tn.s0 + t, tn.s1] : [tn.s0, tn.s1 - t]; // the leg: clear of this run, to its end panel
            if (ownSide) box(f, left ? x1 - t : x0, left ? x1 : x0 + t, 0, d, y, y + h, F, id); // side
            box(fn, left ? tn.s0 : tn.s1 - t, left ? tn.s0 + t : tn.s1, 0, d, y, y + h, F, id); // end of the leg
            box(fn, left ? Lt - d : 0, left ? Lt : d, 0, t, y, y + h, F, id); // the corner vertical
            if (S.nailer > 0) { const nz = y + h - t; box(f, a0, a1, 0, t, nz - S.nailer, nz, carc, id); box(fn, left ? b0 : b0 + d, left ? b1 - d : b1, 0, t, nz - S.nailer, nz, carc, id); } // nailers, the leg's clear of the corner vertical; no back
            if(closetToe(it,D)){box(f, a0, a1, 1, d - 0.2, y, y + S.toeH, F, id); box(fn, b0, b1, 1, d - 0.2, y, y + S.toeH, F, id);}
            for (const sh of cp.shelves) { box(f, a0, a1, 0, d, y + sh, y + sh + t, F, id); box(fn, b0, b1, 0, d, y + sh, y + sh + t, F, id); }
            continue;
          }
          // with shared panels, a section that carries on a run stands on the panel of the one before it
          const own = runStart.has(it.id), xi = own ? x0 + t : x0;
          if (own) box(f, x0, x0 + t, 0, d, y, y + h, F, id);
          box(f, x1 - t, x1, 0, d, y, y + (rightPanels.get(it.id)||h), F, id);
          if (S.nailer > 0) box(f, xi, x1 - t, 0, t, y + h - t - S.nailer, y + h - t, carc, id); // nailer under the top shelf; no back, the wall shows
          if (closetToe(it, D)) box(f, xi, x1 - t, 1, d - 0.2, y, y + S.toeH, F, id); // toe, in the finish (pantry shelves have none: open under the bottom shelf)
          const csl = slides(it) ? closetSlide(it, D, own) : null, shortD = csl ? d - trackDepth(D) - 0.25 : d;
          for (const sh of cp.shelves) box(f, xi, x1 - t, 0, Math.min(csl && csl.inSpan(sh) ? shortD : d, d - (cp.slanted && sh > S.toeH + 1 && sh < h - t - 1 ? 1 : 0)), y + sh, y + sh + t, F, id);
          for (const r of cp.rods) {
            rod(f, xi, x1 - t, d / 2, y + r, L.rod, M.rod);
            if (L.hangers.key !== 'none') hangers(f, xi, x1 - t, d / 2, y + r, M.hanger, L.hangers.key === 'chrome' ? M.hanger : M.hook);
          }
          // drawer fronts overlay the panels as the doors do; the box runs back on its slides between the panels
          const cdep = drawerDepth(it, d);
          for (const dr of cp.drawers) grab('drawer', slideOut(f, cdep * 0.8), () => {
            front(f, x0 + dr.x, x0 + dr.x + dr.w, y + dr.y, y + dr.y + dr.h, d, S.doorT, L.drawer, F, F2, G, id);
            pulls(f, pullSpots(L.pullDrawer, x0 + dr.x, x0 + dr.x + dr.w, y + dr.y, y + dr.y + dr.h), d + S.doorT, M);
            drawerBox(f, xi + S.slideClear / 2, x1 - t - S.slideClear / 2, d, y + dr.y + 0.5, (it.drawerBoxH ? Number(it.drawerBoxH) : Math.max(2.5, dr.h - S.drawerTopClear)), cdep, id);
          }, id);
          if (csl) {
            // sliding doors between the panels, the front ones sliding over the back ones, in a track top and bottom
            for (const dr of csl.doors) {
              const z = d - 0.125 - S.doorT - (dr.track === 'back' ? S.doorT + 0.25 : 0), fx0 = x0 + dr.x, fx1 = fx0 + dr.w, fy0 = y + dr.y, fy1 = fy0 + dr.h;
              const make = () => {
                if (dr.mesh) framedDoor(f, fx0, fx1, fy0, fy1, z, F, 'mesh', id); else front(f, fx0, fx1, fy0, fy1, z, S.doorT, L.door, F, F2, G, id);
                const sp = pullSpots('bar', fx0, fx1, fy0, fy1, { door: true, hinge: dr.hinge, upper: dr.y > 40 })[0], cy = sp ? (sp.a[1] + sp.b[1]) / 2 : (fy0 + fy1) / 2, cx = dr.hinge === 'R' ? fx0 + 1.25 : fx1 - 2;
                box(f, cx, cx + 0.75, z + S.doorT - 0.02, z + S.doorT + 0.02, cy - 1.5, cy + 1.5, cupM, id);
              };
              if (dr.slideBy) grab('door', { dir: new THREE.Vector3(-f.u[0], 0, -f.u[1]), dist: dr.slideBy, angle: 0 }, make, id); else make();
            }
            const tr = csl.track, tx0 = x0 + tr.x, tx1 = tx0 + tr.w, tz = d - trackDepth(D);
            box(f, tx0, tx1, tz, d, y + tr.y0, y + tr.y0 + 0.375, steel, id); box(f, tx0, tx1, tz, d, y + tr.y1 - 0.75, y + tr.y1, steel, id);
          } else for (const dr of closetDoors(it, D)) grab('door', doorSwing(f, x0 + dr.x, x0 + dr.x + dr.w, y + dr.y, y + dr.y + dr.h, d, dr.hinge, false), () => {
            if (dr.mesh) framedDoor(f, x0 + dr.x, x0 + dr.x + dr.w, y + dr.y, y + dr.y + dr.h, d, F, 'mesh', id); else front(f, x0 + dr.x, x0 + dr.x + dr.w, y + dr.y, y + dr.y + dr.h, d, S.doorT, L.door, F, F2, G, id);
            pulls(f, pullSpots(L.pullDoor, x0 + dr.x, x0 + dr.x + dr.w, y + dr.y, y + dr.y + dr.h, { door: true, hinge: dr.hinge, upper: dr.y > 40 }), d + S.doorT, M);
          }, id);
          continue;
        }
        if (it.kind === 'wall' && it.style === 'supports') {
          const sp = supportParts(it), dark = M.grate;
          for (const yy of sp.ys) box(f, x0, x1, 0, d, y + yy, y + yy + sp.T, F, id);
          if (sp.type === 'standards') for (const bx of sp.xs) { box(f, x0 + bx - 0.5, x0 + bx + 0.5, 0, 0.6, y - 1, y + h + 1, dark); for (const yy of sp.ys) box(f, x0 + bx - 0.2, x0 + bx + 0.2, 0.6, d - 1, y + yy - 1.1, y + yy, dark); }
          if (sp.type === 'brackets') for (const bx of sp.xs) for (const yy of sp.ys) {
            const drop = Math.min(8, d * 0.6);
            box(f, x0 + bx - 0.35, x0 + bx + 0.35, 0, 0.5, y + yy - drop, y + yy, dark);
            box(f, x0 + bx - 0.35, x0 + bx + 0.35, 0.5, d - 1, y + yy - 0.5, y + yy, dark);
            tube(P(f, x0 + bx, 0.5, y + yy - drop + 0.5), P(f, x0 + bx, d - 1.5, y + yy - 0.5), 0.3, dark);
          }
          if (sp.type === 'cleats') for (const yy of sp.ys) { box(f, x0, x1, 0, 0.75, y + yy - 1.5, y + yy, F, id); box(f, x0, x0 + 0.75, 0.75, d, y + yy - 1.5, y + yy, F, id); box(f, x1 - 0.75, x1, 0.75, d, y + yy - 1.5, y + yy, F, id); }
          continue;
        }
        const cg = isCornerCab(it) ? cornerGeom(w, p, D, frames) : null;
        if (cg) {
          // a corner cabinet: a back on each wall, a side at the end of each arm, a shaped bottom, top and shelves,
          // and its fronts on each face (two meeting in the corner, or one across it)
          const cons = construction(it, D), t = S.t, ff = cons === 'faceframe';
          const bodyD = d - S.doorT - (ff ? S.ffT : 0), faces = cg.faces(d), FF = cornerFaces(it, D, cg);
          const toe = FF[0].F.toe || 0, z0 = y + toe, z1 = y + h, sinkIn = hasSink(it);
          if (toe) prism(cg.outline(d - S.toeD), y, z0, F, id);
          const { fl, fr: fR, l0, lc, r1 } = cg;
          box(fl, l0, lc, 0, S.backT, z0, z1, carc, id); box(fR, 0, r1, 0, S.backT, z0, z1, carc, id);
          box(fl, l0, l0 + t, S.backT, bodyD, z0, z1, F, id); box(fR, r1 - t, r1, S.backT, bodyD, z0, z1, F, id);
          const inner = (dd) => cg.outline(dd, S.backT, t);
          if (!floorBottom(it)) prism(inner(bodyD), z0, z0 + t, F, id); // none when the floor is its bottom
          if (!sinkIn) prism(inner(bodyD), z1 - t, z1, F, id);
          // shelves: shared out by height between the door openings, or as an open front has them; a lazy susan's trays instead
          const F0 = FF[0].F, susan = it.kind === 'base' && it.style === 'corner' && it.susan === 'yes';
          if (susan) {
            const W0 = Math.min(Number(it.w) || p.w, Number(it.leg) || p.w), c0 = W0 / 2;
            const r = Math.min(Math.max(8, Math.floor((W0 - 8) / 2)) - 0.5, W0 - c0 - t - 0.5), cp = at(fl, lc - cg.reach(c0), c0);
            const bis = [fl.n[0] + fR.n[0], fl.n[1] + fR.n[1]], tb = Math.atan2(bis[0], bis[1]), pie = cornerShape(it) === 'pie';
            const trayM = mat('#e9e4da', { rough: 0.6 });
            for (const zz of [z0 + t + 1, z0 + t + 1 + (z1 - z0 - 2 * t) / 2]) {
              const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.6, 40, 1, false, pie ? tb + Math.PI / 4 : 0, pie ? Math.PI * 1.5 : Math.PI * 2), trayM);
              m.position.set(cp[0], zz + 0.3, cp[1]); m.castShadow = true; m.userData.id = id; pickables.push(m); root.add(m);
            }
            tube(new THREE.Vector3(cp[0], z0 + t, cp[1]), new THREE.Vector3(cp[0], z1 - t, cp[1]), 0.5, M.chrome);
          } else if (!sinkIn) {
            const zs = [], doorsZ = [...new Map(F0.fronts.filter((q) => q.type === 'door').map((q) => [`${q.y}|${q.h}`, q])).values()];
            const nSh = shelfCount(it), zh = doorsZ.reduce((a, q) => a + q.h, 0);
            for (const q of doorsZ) { const k = zh ? Math.round((nSh * q.h) / zh) : 0; for (let i = 1; i <= k; i++) zs.push(y + q.y + (q.h * i) / (k + 1)); }
            for (const q of F0.fronts.filter((q) => q.type === 'open')) { const k = q.shelves ?? Math.max(1, Math.round(q.h / 12) - 1); for (let i = 1; i <= k; i++) zs.push(y + q.y + (q.h * i) / (k + 1)); }
            for (const z of zs) prism(inner(bodyD - 0.5), z, z + t, F, id);
          }
          // each face: its frame and fronts, laid along it with the doors' faces on the front line
          const firstLeaf = new Map();
          faces.forEach((fc, i) => {
            const Fi = FF[i]?.F; if (!Fi) return;
            const sq = fc.w / Math.max(0.01, FF[i].w), fx = (x) => x * sq;
            if (ff) for (const m of Fi.frame) box(fc.f, fx(m.x), fx(m.x + m.w), -S.doorT - S.ffT, -S.doorT, y + m.y, y + m.y + m.h, F, id);
            for (const q of Fi.fronts) {
              const fx0 = fx(q.x), fx1 = fx(q.x + q.w), fy0 = y + q.y, fy1 = fy0 + q.h;
              if (q.type === 'open' || q.type === 'knee' || q.type === 'bar') continue;
              let handles = [];
              const make = () => {
                front(fc.f, fx0, fx1, fy0, fy1, -S.doorT, S.doorT, q.type === 'door' ? L.door : L.drawer, F, F2, G, id);
                const n0 = root.children.length;
                if (q.type === 'door') { pulls(fc.f, pullSpots(L.pullDoor, fx0, fx1, fy0, fy1, { door: true, hinge: q.hinge, upper: p.row !== 'lower' || (it.kind === 'tall' && q.y > 40) }), 0, M); handles = root.children.slice(n0); }
                else if (q.type === 'drawer') pulls(fc.f, pullSpots(L.pullDrawer, fx0, fx1, fy0, fy1), 0, M);
              };
              if (q.type !== 'door') { make(); continue; }
              // a pie-cut pair is one door: the corner hinge joins the second leaf to the first (the cut list's hardware)
              const leaf = `${q.y}|${q.h}`, first = cg.shape === 'pie' && !q.lift && i === 1 ? firstLeaf.get(leaf) : null;
              const m = grab('door', first ? pieFold(first, fc, fx0, fx1, fy0, fy1, -S.doorT) : doorSwing(fc.f, fx0, fx1, fy0, fy1, -S.doorT, q.hinge, !!q.lift), make, id);
              if (i === 0 && m?.plan) firstLeaf.set(leaf, m);
              if (m) m.handles = handles;
              // folded, the two fronts face each other: their pulls are shut inside and would only poke out through the backs
              if (m && first) m.folds = first.folds = true;
            }
          });
          continue;
        }
        // cabinet: toe, carcass, frame, fronts, pulls (a corner cabinet out of its corner: its fronts squeezed to its width)
        let Fr = fronts(it, D); const cons = construction(it, D);
        if (isCornerCab(it) && Fr.zone.x1 > 0) { const k = p.w / Fr.zone.x1; Fr = { ...Fr, fronts: Fr.fronts.map((q) => ({ ...q, x: q.x * k, w: q.w * k })), frame: Fr.frame.map((m) => ({ ...m, x: m.x * k, w: m.w * k })) }; }
        const bodyD = d - (isSpice(it) ? 0 : S.doorT) - (cons === 'faceframe' ? S.ffT : 0);
        const fo = cons === 'faceframe' ? S.ffOverhang : 0, bx0 = x0 + fo, bx1 = x1 - fo, os = openSides(it, D); // a face frame stands past its box sides
        if (Fr.toe) box(f, bx0, bx1, 0, d - S.toeD, y, y + Fr.toe, F, id); // toe kick in the cabinet's finish, its face the setback behind the door face, the box's full width like the rail on the cut list
        for (const g of toeRuns.get(id) || []) box(f, g.s0, g.s1, g.t - S.t, g.t, y, y + S.toeH, F, id); // and on into an inside corner
        const sinkIn = hasSink(it) && it.style !== 'bar', apron = sinkIn && !!((it.sinkType && SINKS.find((x) => x.key === it.sinkType)) || L.sink).apron;
        if (it.style === 'bar') {
          // open to the floor: only the ledger on the wall under the counter shows
          box(f, x0, x1, 0, S.t, y + h - (S.nailer || 3), y + h, F, id);
        } else if (sinkIn) {
          // open at the top, so the basin hangs inside it
          const cut = y + h - 10.5, tk = S.t;
          shell(f, bx0, bx1, bodyD, y + Fr.toe, cut, F, id, false, false, !floorBottom(it), os);
          if (!os.L) box(f, bx0, bx0 + tk, 0, bodyD, cut, y + h, F, id);
          if (!os.R) box(f, bx1 - tk, bx1, 0, bodyD, cut, y + h, F, id);
          box(f, bx0 + (os.L ? 0 : tk), bx1 - (os.R ? 0 : tk), 0, S.backT, cut, y + h, carc, id); if (!apron) box(f, bx0 + (os.L ? 0 : tk), bx1 - (os.R ? 0 : tk), bodyD - tk, bodyD, cut, y + h, F, id);
        } else if (it.style === 'knee') {
          // open underneath: a side at each end, a finished back, the pencil drawer across the top between the sides
          const kn = Fr.fronts.find((q) => q.type === 'knee'), top = kn ? y + kn.y + kn.h : y, tk = S.t;
          box(f, x0, x0 + tk, 0, bodyD, y, y + h, F, id); box(f, x1 - tk, x1, 0, bodyD, y, y + h, F, id);
          box(f, x0 + tk, x1 - tk, 0, tk, y, top, F, id);
          box(f, x0 + tk, x1 - tk, 0, bodyD, top, y + h, F, id);
        } else if (it.style === 'mirror') {
          box(f, x0, x1, 0, 0.5, y, y + h, F, id);
          box(f, x0 + 1.5, x1 - 1.5, 0.5, 0.75, y + 1.5, y + h - 1.5, M.mirror, id);
          continue;
        } else {
          shell(f, bx0, bx1, bodyD, y + Fr.toe, y + h, F, id, true, it.kind === 'base', !floorBottom(it), os);
          // adjustable shelves behind the doors, shared out by height between the door openings
          const zones = [...new Map(Fr.fronts.filter((q) => q.type === 'door').map((q) => [`${q.y}|${q.h}`, q])).values()];
          const nSh = shelfCount(it), zh = zones.reduce((a, q) => a + q.h, 0);
          for (const q of zones) {
            const k = q.zoneShelves ?? (zh ? Math.round((nSh * q.h) / zh) : 0);
            // behind sliding doors they stop short of the track
            const shD = slides(it) ? Math.min(bodyD - 0.5, bodyD + (cons === 'faceframe' ? S.ffT : 0) - trackDepth(D) - 0.25) : bodyD - 0.5;
            for (let i = 1; i <= k; i++) { const z = y + q.y + (q.h * i) / (k + 1); box(f, bx0 + (os.L ? 0 : S.t), bx1 - (os.R ? 0 : S.t), S.backT, shD, z, z + S.t, F, id); }
          }
          if (os.L || os.R) {
            // an open side: a support post at its front behind the stile, the shelves on cleats, a slide rail for each row of drawers
            const t = S.t, xa = bx0 + (os.L ? 0 : t), xb = bx1 - (os.R ? 0 : t), shD = bodyD - 0.5;
            const zb = y + Fr.toe + (floorBottom(it) ? 0 : t), zt = y + h - t;
            if (os.L) box(f, bx0, bx0 + POST, bodyD - POST, bodyD, zb, zt, F, id);
            if (os.R) box(f, bx1 - POST, bx1, bodyD - POST, bodyD, zb, zt, F, id);
            for (const sy of Fr.shelfYs || []) {
              const z = y + sy;
              box(f, xa, xb, S.backT, S.backT + 0.75, z - 1.5, z, F, id);
              if (!os.L) box(f, bx0 + t, bx0 + t + 0.75, S.backT + 0.75, shD, z - 1.5, z, F, id);
              if (!os.R) box(f, bx1 - t - 0.75, bx1 - t, S.backT + 0.75, shD, z - 1.5, z, F, id);
            }
            for (const ry of new Set(Fr.fronts.filter((q) => q.type === 'drawer').map((q) => q.y + q.h / 2))) {
              if (os.L) box(f, bx0, bx0 + t, S.backT, bodyD - POST, y + ry - 2, y + ry + 2, F, id);
              if (os.R) box(f, bx1 - t, bx1, S.backT, bodyD - POST, y + ry - 2, y + ry + 2, F, id);
            }
          }
        }
        for (const m of Fr.frame) box(f, x0 + m.x, x0 + m.x + m.w, bodyD, bodyD + S.ffT, y + m.y, y + m.y + m.h, F, id);
        const faceT = bodyD + (cons === 'faceframe' ? S.ffT : 0);
        for (const fr of Fr.fronts) {
          const fx0 = x0 + fr.x, fx1 = fx0 + fr.w, fy0 = y + fr.y, fy1 = fy0 + fr.h;
          if (fr.type === 'open' || fr.type === 'blind') {
            // the opening's floor: the bottom panel, or nothing at all when the floor is the bottom and nothing is under it
            if (fr.type === 'open') { if (!(floorBottom(it) && !Fr.fronts.some((q) => q !== fr && q.y < fr.y))) box(f, fx0, fx1, 0.5, faceT - 0.2, fy0, fy0 + 0.1, carc); const m2 = fr.shelves ?? Math.max(1, Math.round(fr.h / 12) - 1), sx0 = os.L && fr.x < 3 ? bx0 : fx0, sx1 = os.R && fr.x + fr.w > x1 - x0 - 3 ? bx1 : fx1; for (let i = 1; i <= m2; i++) box(f, sx0, sx1, 0.5, faceT - 0.5, fy0 + (fr.h * i) / (m2 + 1), fy0 + (fr.h * i) / (m2 + 1) + 0.75, F, id); }
            else box(f, fx0, fx1, faceT, faceT + S.doorT, fy0, fy1, F, id);
            continue;
          }
          if (fr.type === 'false' && apron) continue; // the farmhouse sink's apron is the front here
          if (fr.type === 'oven') { builtIn(f, fr.app || 'oven', fx0, fx1, fy0, fy1, faceT, M, id); continue; }
          if (fr.type === 'knee' || fr.type === 'bar') continue;
          if (fr.slide) {
            // a sliding door in its channel of the track, inside the opening; the front ones slide over the back ones
            const z = faceT - 0.125 - S.doorT - (fr.track === 'back' ? S.doorT + 0.25 : 0), up = p.row !== 'lower' || (it.kind === 'tall' && fr.y > 40);
            const make = () => {
              if (fr.glass || fr.mesh) framedDoor(f, fx0, fx1, fy0, fy1, z, F, fr.mesh ? 'mesh' : 'glass', id);
              else front(f, fx0, fx1, fy0, fy1, z, S.doorT, L.door, F, F2, G, id);
              const sp = pullSpots('bar', fx0, fx1, fy0, fy1, { door: true, hinge: fr.hinge, upper: up })[0], cy = sp ? (sp.a[1] + sp.b[1]) / 2 : (fy0 + fy1) / 2, cx = fr.hinge === 'R' ? fx0 + 1.25 : fx1 - 2;
              box(f, cx, cx + 0.75, z + S.doorT - 0.02, z + S.doorT + 0.02, cy - 1.5, cy + 1.5, cupM, id); // the flush cup pull
            };
            if (fr.slideBy) grab('door', { dir: new THREE.Vector3(-f.u[0], 0, -f.u[1]), dist: fr.slideBy, angle: 0 }, make, id); else make();
            continue;
          }
          const ddep = Math.min(bodyD - S.backT, drawerDepth(it, bodyD - S.backT));
          const make = () => {
            if (fr.glass || fr.mesh) framedDoor(f, fx0, fx1, fy0, fy1, faceT, F, fr.mesh ? 'mesh' : 'glass', id);
            else front(f, fx0, fx1, fy0, fy1, faceT, S.doorT, fr.type === 'door' ? L.door : L.drawer, F, F2, G, id);
            const pz = faceT + S.doorT;
            if (fr.type === 'drawer') {
              pulls(f, pullSpots(L.pullDrawer, fx0, fx1, fy0, fy1), pz, M);
              // drawers side by side run on a divider between them, as the cut list builds it
              const sib = Fr.fronts.filter((q) => q.type === 'drawer' && Math.abs(q.y - fr.y) < 0.01).sort((a, b) => a.x - b.x), k = sib.indexOf(fr);
              const mid = (a, b) => x0 + (a.x + a.w + b.x) / 2;
              const s0 = k > 0 ? mid(sib[k - 1], fr) + S.t / 2 : Math.max(bx0 + S.t, fx0), s1 = k < sib.length - 1 ? mid(fr, sib[k + 1]) - S.t / 2 : Math.min(bx1 - S.t, fx1);
              if (k > 0) box(f, s0 - S.t, s0, S.backT, bodyD, fy0 - 0.75, fy1, F, id);
              drawerBox(f, s0 + S.slideClear / 2, s1 - S.slideClear / 2, bodyD, fy0 + 0.5, Math.max(2.5, fr.h - S.drawerTopClear - (cons === 'faceframe' ? 2 * S.overlay : 0)), ddep, id);
            }
            if (fr.type === 'door') {
              const upper = p.row !== 'lower' || (it.kind === 'tall' && fr.y > 40);
              pulls(f, pullSpots(L.pullDoor, fx0, fx1, fy0, fy1, { door: true, hinge: fr.hinge, upper, lift: !!fr.lift }), pz, M);
            }
          };
          if (fr.type === 'door') grab('door', doorSwing(f, fx0, fx1, fy0, fy1, faceT, fr.hinge, !!fr.lift), make, id);
          else if (fr.type === 'drawer') grab('drawer', slideOut(f, ddep * 0.8), make, id);
          else make();
        }
        // a spice rack's dowel rails across the front, and the mesh under them
        const sr = spiceRails(it, D);
        if (sr) sr.rails.forEach((rc, i) => {
          const zc = bodyD - sr.railD / 2 - 0.25, a = x0 + sr.x0, b = x0 + sr.x1;
          if (i) box(f, a, b, S.backT, bodyD, y + sr.tops[i] - S.t, y + sr.tops[i], F, id); // the shelf, in dadoes
          tube(P(f, a, zc, y + rc), P(f, b, zc, y + rc), sr.railD / 2, F, id, 16);
          if (sr.mesh) box(f, a, b, zc - sr.railD / 2 - 0.08, zc - sr.railD / 2 - 0.02, y + sr.tops[i], y + rc, meshMat(b - a, rc - sr.tops[i]));
        });
        // the sliding door track, top and bottom, across each opening
        for (const tr of Fr.tracks || []) {
          const tx0 = x0 + tr.x, tx1 = tx0 + tr.w, z0 = faceT - trackDepth(D);
          box(f, tx0, tx1, z0, faceT, y + tr.y0, y + tr.y0 + 0.375, steel, id); box(f, tx0, tx1, z0, faceT, y + tr.y1 - 0.75, y + tr.y1, steel, id);
        }
      }
    }

    // floor
    if (!bb.isEmpty()) {
      const size = new THREE.Vector3(); bb.getSize(size); const c = new THREE.Vector3(); bb.getCenter(c);
      const fw = size.x + 24, fd = size.z + 24, FM = floorMat(L.floor);
      FM.tex.repeat.set(fw / (FM.tex.userData.su || 60), fd / (FM.tex.userData.sv || 96));
      const fl = new THREE.Mesh(new THREE.PlaneGeometry(fw, fd), FM.m);
      fl.rotation.x = -Math.PI / 2; fl.position.set(c.x, 0, c.z); fl.receiveShadow = true; root.add(fl);
      // look from the diagonal that sees the most cabinet fronts
      const diag = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([a, b]) => [a / Math.SQRT2, b / Math.SQRT2]);
      let dir = diag[0], best = -1;
      for (const g of diag) {
        let score = 0;
        for (const w of D.walls) { const fr = frames.get(w.id); for (const p of layoutWall(w, D)) if (fr.n[0] * g[0] + fr.n[1] * g[1] > 0) score += p.w; }
        if (score > best) { best = score; dir = g; }
      }
      frameInfo = { c, size, dir };
      const r = Math.max(size.x, size.z, 96);
      sun.position.set(c.x - r * 0.4, r * 1.6, c.z + r * 0.9); sun.target.position.set(c.x, 0, c.z);
      const sc = sun.shadow.camera; sc.left = -r; sc.right = r; sc.top = r; sc.bottom = -r; sc.near = 1; sc.far = r * 5; sc.updateProjectionMatrix();
      if (!fitted) { fit(); fitted = true; }
    }
    selected = sel;
    measuredDims=grid?dimensions3d(D,sel):[];
    if(turnOn)fit();
    doorT = Number(S.doorT) || 0.75;
    doorStops(D, frames);
    settleDoors();
    for (const m of movers) { m.k = wanted(m); m.a = m.angle; }
    pose();
    draw();
  }

  /* Look into the room from the open side, slightly above eye level. */
  /* Frame the room from the chosen diagonal, or from dir ([x, z] in plan) when given. */
  function fit(look = null) {
    if (!frameInfo) return;
    const { c, size } = frameInfo, dir = look || frameInfo.dir;
    // back off until the room's bounding sphere fits the narrower of the two fields of view
    const radius = Math.max(48, Math.hypot(size.x, size.y, size.z) / 2);
    const vf = THREE.MathUtils.degToRad(camera.fov), hf = 2 * Math.atan(Math.tan(vf / 2) * camera.aspect);
    const dist = (radius / Math.sin(Math.min(vf, hf) / 2)) * (measurementMode?0.98:0.78);
    const v = new THREE.Vector3(dir[0], 0.8, dir[1]).normalize();
    controls.target.set(c.x, Math.min(40, size.y / 2), c.z);
    camera.position.set(c.x + v.x * dist, controls.target.y + v.y * dist, c.z + v.z * dist);
    controls.maxDistance = dist * 3;
    paint();
  }

  function dropTarget(clientX,clientY){
    if(!dropDesign||!dropFrames)return null;
    const r=renderer.domElement.getBoundingClientRect();if(!r.width||!r.height||clientX<r.left||clientX>r.right||clientY<r.top||clientY>r.bottom)return null;
    scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);
    const ray=new THREE.Raycaster();ray.setFromCamera(new THREE.Vector2((clientX-r.left)/r.width*2-1,1-(clientY-r.top)/r.height*2),camera);
    const valid=w=>w&&!w.doorway&&w.kind!=='open';
    const project=(w,p)=>{const f=dropFrames.get(w.id);if(!f)return null;const dx=p.x-f.p[0],dz=p.z-f.p[1];return {wallId:w.id,x:Math.max(0,Math.min(Number(w.length),dx*f.u[0]+dz*f.u[1])),raw:dx*f.u[0]+dz*f.u[1],dist:Math.abs(dx*f.n[0]+dz*f.n[1])};};
    for(const hit of ray.intersectObjects([...pickables,...wallPickables],false)){
      const ud=hit.object.userData,w=dropDesign.walls.find(x=>x.id===ud.wallId)||dropDesign.walls.find(x=>x.items.some(it=>it.id===ud.id));
      if(valid(w)){const t=project(w,hit.point);if(t)return t;}
    }
    const floor=ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0,1,0),0),new THREE.Vector3());
    if(!floor)return null;
    return dropDesign.walls.filter(valid).map(w=>project(w,floor)).filter(t=>t&&Math.abs(t.raw-t.x)<0.05&&t.dist<=42).sort((a,b)=>a.dist-b.dist)[0]||null;
  }
  return {
    dropTarget, build, fit: (look) => { fit(look); }, setOpen, frontsOf,
    png: () => { paint(); return renderer.domElement.toDataURL('image/png'); },
    size: (w, h) => { fixedSize = true; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); },
    dispose: () => { ro.disconnect(); controls.dispose(); for (const t of texCache.values()) t.dispose(); for (const m of matCache.values()) m.dispose(); renderer.dispose(); host.innerHTML = '';  },
    get selected() { return selected; },
  };
}
