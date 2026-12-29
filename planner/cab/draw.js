/* The pictures: floor plan, wall elevations and the 3D view, as SVG strings.
   Every drawing is in model inches; k is model inches per paper inch (24 for
   1/2" = 1'-0"), so text and tags come out the same size on paper at any
   scale. Line weights don't scale (vector-effect), so they print crisp. */
import { openPantry, noPosts, standardXs, pantryPosts, POST, closetSlide, slides, spiceRails, cornerToes, hasSink, sinkWidth, layoutWall, numberItems, wallFrames, at, planRect, fronts, closetParts, closetDoors, counterRuns, rowOf, frac, feet, code, APPLIANCES, cornerLeg, cornerIn, cornerInEnd, cornerTurn, closetRunStarts, closetRightPanels, nextWall, BUILT_IN, supportParts, trimRuns, planQuad, cornerAngle, cornerReach, closingCorner, clearances, ceilingAt, ceilingLine, ceilingSpec, ceilingTop, isCornerCab, cornerGeom, cornerFaces, legsOn, takesCounter, closetToe, toeHeight } from './engine.js';
import { wallMeasurements, dimensions3d, cornerClearances, opposingClearances, inchLabel } from './measure-grid.js';
import { resolveLook, pullSpots, counterOf } from './looks.js';
/* A countertop of its own in wood (butcher block): drawn in a wood tone, its strips along the run in plan. */
const woodTop = (mat) => !!(mat && counterOf(mat).wood);

const OB_ABBR = { switch: 'SW', outlet: 'OUTLET', thermostat: 'T-STAT', access: 'ACCESS', vent: 'VENT', plumbing: 'PLUMBING', soffit: 'SOFFIT', chase: 'CHASE', fireplace: 'FIREPLACE', other: 'OBSTACLE' };

const e = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const n = (v) => (Math.round(v * 100) / 100).toString();
const pts = (a) => a.map(([x, y]) => `${n(x)},${n(y)}`).join(' ');

export const SVG_STYLE = `
  .cab-svg{background:#fff;font-family:'IBM Plex Sans','Helvetica Neue',Arial,sans-serif}
  .cab-svg *{vector-effect:non-scaling-stroke}
  .cab-svg .wl{fill:#f7f5f1;stroke:#9a938a;stroke-width:.8}
  .cab-svg .wallcut{fill:#3b342d;stroke:#1f1a16;stroke-width:1}
  .cab-svg .floor{stroke:#1f1a16;stroke-width:2.2}
  .cab-svg .ob{fill:#fff;stroke:#1f1a16;stroke-width:1.4}
  .cab-svg .ob.sel,.cab-svg g.sel .ob{fill:#fbf1e4;stroke:#b9865a;stroke-width:2.2}
  .cab-svg .fr{fill:#fff;stroke:#1f1a16;stroke-width:.9}
  .cab-svg .ff{fill:#efe9df;stroke:#1f1a16;stroke-width:.7}
  .cab-svg .toe{fill:#e4ded4;stroke:#1f1a16;stroke-width:.7}
  .cab-svg .sw{fill:none;stroke:#8c847b;stroke-width:.7;stroke-dasharray:5 3}
  .cab-svg .clr{fill:#b9865a;fill-opacity:.07;stroke:#8a5a2b;stroke-width:1.4;stroke-dasharray:.1 2.6;stroke-linecap:round}
  .cab-svg .clrt{fill:#7a5b3e;font-weight:600}
  .cab-svg .pull{stroke:#1f1a16;stroke-width:1.6;stroke-linecap:round;fill:none}
  .cab-svg .pull.cup{fill:#3b3530;stroke-width:.5}
  .cab-svg .trk{fill:#b9bec3;stroke:#1f1a16;stroke-width:.5}
  .cab-svg .knob{fill:#1f1a16}
  .cab-svg .obs{fill:#fdf3e3;stroke:#b0712f;stroke-width:.9;stroke-dasharray:3 2}
  .cab-svg .obt{fill:#8a531d;text-anchor:middle;dominant-baseline:middle;font-weight:700}
  .cab-svg .thin{fill:none;stroke:#1f1a16;stroke-width:.7}
  .cab-svg .hid{fill:none;stroke:#6b6158;stroke-width:.8;stroke-dasharray:6 4}
  .cab-svg .app{fill:#f4f2ee;stroke:#1f1a16;stroke-width:1.1;stroke-dasharray:7 3}
  .cab-svg .glass{fill:#e8eef2;stroke:#1f1a16;stroke-width:.6}
  .cab-svg .dwl{fill:#e6d3b3;stroke:#1f1a16;stroke-width:.6}
  .cab-svg .mesh{fill:#f3efe6;stroke:#1f1a16;stroke-width:.6}
  .cab-svg .msh{stroke:#8a7a5c;stroke-width:.35;fill:none}
  .cab-svg .ctop{fill:#d8d0c3;stroke:#1f1a16;stroke-width:1.2}
  .cab-svg .ctop.bb{fill:#dcc19b}
  .cab-svg .open{fill:#faf8f4;stroke:#1f1a16;stroke-width:.9}
  .cab-svg .win{fill:#eef3f6;stroke:#1f1a16;stroke-width:1}
  .cab-svg .dor{fill:#f7f5f1;stroke:#1f1a16;stroke-width:1}
  .cab-svg .rod{stroke:#1f1a16;stroke-width:1.8;stroke-linecap:round}
  .cab-svg .dim{stroke:#4a3223;stroke-width:.6;fill:none}
  .cab-svg .tick{stroke:#4a3223;stroke-width:1.2}
  .cab-svg .dt{fill:#2c1e15;text-anchor:middle;dominant-baseline:alphabetic}
  .cab-svg .ang{fill:#fff;stroke:#8a5a36;stroke-width:.8}
  .cab-svg .angt{fill:#6b4428;text-anchor:middle;dominant-baseline:central;font-weight:700}
  .cab-svg .angarc{fill:none;stroke:#8a5a36;stroke-width:.7}
  .cab-svg [data-corner]{cursor:pointer}
  .cab-svg [data-wall]{cursor:grab;touch-action:none}
  .cab-svg [data-wall]:hover .wallcut{fill:#6b5a4a}
  .cab-svg .whit{stroke:transparent;fill:none;pointer-events:stroke}
  .cab-svg [data-corner]:hover .ang{fill:#f6e7d6}
  .cab-svg .lab{fill:#4a3223;text-anchor:middle;dominant-baseline:middle;font-weight:700;letter-spacing:.04em}
  .cab-svg .tagc{fill:#fff;stroke:#1f1a16;stroke-width:1}
  .cab-svg g.sel .tagc{fill:#b9865a;stroke:#7f5a38}
  .cab-svg .tagt{fill:#1f1a16;text-anchor:middle;dominant-baseline:central;font-weight:800}
  .cab-svg g.sel .tagt{fill:#fff}
  .cab-svg .sink{fill:#fff;stroke:#1f1a16;stroke-width:.9}
  .cab-svg .trim{fill:#f1ece3;stroke:#1f1a16;stroke-width:.7}
  .cab-svg .brk{fill:#1f1a16;stroke:none}
  .cab-svg [data-id]{cursor:pointer}
  .cab-svg .measurement-grid{pointer-events:none}
  .cab-svg .mg-line{stroke:#628e83;stroke-width:.65;opacity:.27;fill:none}
  .cab-svg .mg-dim{stroke:#176b60;stroke-width:1.15;fill:none}
  .cab-svg .mg-txt{fill:#13594f;font-weight:700;text-anchor:middle;dominant-baseline:central;stroke:#fff;stroke-width:3px;paint-order:stroke;stroke-linejoin:round}

  .cab-svg .f-top{fill:#f3efe8;stroke:#3b342d;stroke-width:.8;stroke-linejoin:round}
  .cab-svg .f-a{fill:#e3dccf;stroke:#3b342d;stroke-width:.8;stroke-linejoin:round}
  .cab-svg .f-b{fill:#cfc5b4;stroke:#3b342d;stroke-width:.8;stroke-linejoin:round}
  .cab-svg .f-ct{fill:#bfb3a1;stroke:#3b342d;stroke-width:.8;stroke-linejoin:round}
  .cab-svg .f-ctt{fill:#d9d0c1;stroke:#3b342d;stroke-width:.8;stroke-linejoin:round}
  .cab-svg .f-wall{fill:#faf8f4;stroke:#b3aa9d;stroke-width:.8}
  .cab-svg .f-win{fill:#e3ebf0;stroke:#8b949a;stroke-width:.7}
  .cab-svg .f-fr{fill:none;stroke:#3b342d;stroke-width:.6}
  .cab-svg .f-app{fill:#dcdcd8;stroke:#3b342d;stroke-width:.8;stroke-linejoin:round}
  .cab-svg g.sel .f-a,.cab-svg g.sel .f-b,.cab-svg g.sel .f-top{fill:#f0dcc3;stroke:#7f5a38}
`;

/* ---- dimensions -------------------------------------------------------------- */
/* A horizontal dimension from x1 to x2 on line y; ext lines drop from ey (object edge). */
function dimH(x1, x2, y, ey, k, label, { fs = 0.085 } = {}) {
  const t = 0.05 * k, g = 0.04 * k;
  const dir = ey > y ? 1 : -1;
  let s = `<line class="dim" x1="${n(x1)}" y1="${n(y)}" x2="${n(x2)}" y2="${n(y)}"/>`;
  for (const x of [x1, x2]) {
    if (ey !== null) s += `<line class="dim" x1="${n(x)}" y1="${n(ey - dir * g)}" x2="${n(x)}" y2="${n(y - dir * t * 1.2)}"/>`;
    s += `<line class="tick" x1="${n(x - t / 2)}" y1="${n(y + t / 2)}" x2="${n(x + t / 2)}" y2="${n(y - t / 2)}"/>`;
  }
  const w = Math.abs(x2 - x1), size = Math.min(fs * k, Math.max(w / Math.max(2.2, label.length * 0.62), 0.055 * k));
  s += `<text class="dt" x="${n((x1 + x2) / 2)}" y="${n(y - 0.03 * k)}" font-size="${n(size)}">${e(label)}</text>`;
  return s;
}
function dimV(y1, y2, x, ex, k, label, { fs = 0.085 } = {}) {
  const t = 0.05 * k, g = 0.04 * k;
  const dir = ex > x ? 1 : -1;
  let s = `<line class="dim" x1="${n(x)}" y1="${n(y1)}" x2="${n(x)}" y2="${n(y2)}"/>`;
  for (const y of [y1, y2]) {
    if (ex !== null) s += `<line class="dim" x1="${n(ex - dir * g)}" y1="${n(y)}" x2="${n(x - dir * t * 1.2)}" y2="${n(y)}"/>`;
    s += `<line class="tick" x1="${n(x - t / 2)}" y1="${n(y + t / 2)}" x2="${n(x + t / 2)}" y2="${n(y - t / 2)}"/>`;
  }
  const h = Math.abs(y2 - y1), size = Math.min(fs * k, Math.max(h / Math.max(2.2, label.length * 0.62), 0.055 * k));
  const cx = x - 0.03 * k, cy = (y1 + y2) / 2;
  s += `<text class="dt" x="${n(cx)}" y="${n(cy)}" font-size="${n(size)}" transform="rotate(-90 ${n(cx)} ${n(cy)})">${e(label)}</text>`;
  return s;
}
const tag = (x, y, num, k) => (num ? `<circle class="tagc" cx="${n(x)}" cy="${n(y)}" r="${n(0.075 * k)}"/><text class="tagt" x="${n(x)}" y="${n(y)}" font-size="${n(0.085 * k)}">${num}</text>` : '');

// Overlay is kept outside the cabinet hit targets. Text is exact to 1/16 inch.
const mgLine=(a,b,cl='mg-line')=>`<line class="${cl}" x1="${n(a[0])}" y1="${n(a[1])}" x2="${n(b[0])}" y2="${n(b[1])}"/>`;
function mgDim(a,b,label,k,offset=0){
  const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy);if(len<.01)return '';
  const nx=-dy/len,ny=dx/len;const c=[(a[0]+b[0])/2+nx*offset,(a[1]+b[1])/2+ny*offset],tk=.035*k;
  return mgLine(a,b,'mg-dim')+mgLine([a[0]-nx*tk,a[1]-ny*tk],[a[0]+nx*tk,a[1]+ny*tk],'mg-dim')+mgLine([b[0]-nx*tk,b[1]-ny*tk],[b[0]+nx*tk,b[1]+ny*tk],'mg-dim')+`<text class="mg-txt" x="${n(c[0])}" y="${n(c[1])}" font-size="${n(.105*k)}">${e(label)}</text>`;
}
const mgWrap=(lines,labels)=>`<g class="measurement-grid" aria-label="Measured dimensions in inches">${lines}${labels}</g>`;
function gridElevation(D,w,C,k,sel){
  const Y=z=>C-z,f=wallFrames(D).get(w.id),{units,returns,gaps,length}=wallMeasurements(w,D);
  if(!f)return '';
  const project=v=>[(v[0]-f.p[0])*f.u[0]+(v[2]-f.p[1])*f.u[1],Y(v[1])];
  let lines='',labels='';
  for(const p of units){
    const mid=p.x+p.w/2,y=Y(p.top),bottom=Y(p.bottom);
    labels+=mgDim([p.x,y+1.3],[p.x+p.w,y+1.3],inchLabel(p.w)+(p.turn?' main':' W')+' × '+inchLabel(p.d)+' D',k,2);
    if(p.bridge){labels+=`<text class="mg-txt" x="${n(mid)}" y="${n(y-2)}" font-size="${n(.105*k)}">Top ${e(inchLabel(p.top))}</text>`;continue;}
    labels+=mgDim([p.x+Math.min(2,p.w/4),y],[p.x+Math.min(2,p.w/4),bottom],inchLabel(p.h)+' H',k,4);
    if(p.clearAbove>0.01&&w.kind!=='island')labels+=mgDim([mid,Y(p.aboveBoundary)],[mid,y],inchLabel(p.clearAbove)+(Math.abs(p.aboveBoundary-p.ceiling)<.01?' to ceiling':' above'),k,0);
    if(p.clearBelow>0.01)labels+=mgDim([mid,bottom],[mid,Y(p.belowBoundary)],inchLabel(p.clearBelow)+(p.belowBoundary<.01?' from floor':' below'),k,0);
  }
  for(const r of returns){const y=Y(r.top);labels+=mgDim([r.from,y-2],[r.to,y-2],inchLabel(r.width)+' return × '+inchLabel(r.d)+' D',k,-2);if(r.exposedWidth>0.01&&r.exposedWidth<r.width-.01)labels+=mgDim([r.exposedFrom,y+2],[r.exposedTo,y+2],inchLabel(r.exposedWidth)+' exposed',k,2);}
  if(units.length||returns.length)for(const g of gaps)labels+=mgDim([g.from,C-2],[g.to,C-2],inchLabel(g.width)+(g.wallEnd?' to wall':' gap'),k,g.width<3?-4:-2);
  return mgWrap(lines,labels);
}
function gridPlan(D,k,sel){
  const frames=wallFrames(D);
  let lines='',labels='';
  for(const w of D.walls){
    if(w.kind==='open'||w.doorway)continue;const f=frames.get(w.id);if(!f)continue;
    const {units,returns,gaps}=wallMeasurements(w,D),depth=Math.max(4,...units.filter(p=>!p.bridge).map(p=>p.d),...returns.map(p=>p.d)), q=(x,t)=>at(f,x,t);
    for(const p of units){const mid=p.x+p.w/2;
      labels+=mgDim(q(p.x,p.d+.6),q(p.x+p.w,p.d+.6),inchLabel(p.w)+(p.turn?' main':' W'),k,2);
      if(!p.bridge)labels+=mgDim(q(mid,0),q(mid,p.d),inchLabel(p.d)+' D',k,-3);
    }
    for(const r of returns){labels+=mgDim(q(r.from,r.d+.6),q(r.to,r.d+.6),inchLabel(r.width)+' return',k,2);if(r.exposedWidth>0.01&&r.exposedWidth<r.width-.01)labels+=mgDim(q(r.exposedFrom,r.d+3.5),q(r.exposedTo,r.d+3.5),inchLabel(r.exposedWidth)+' exposed',k,2);}
    if(units.length||returns.length)for(const g of gaps)labels+=mgDim(q(g.from,depth+4),q(g.to,depth+4),inchLabel(g.width)+(g.wallEnd?' to wall':' gap'),k,2);
  }
  for(const c of cornerClearances(D)){const f=frames.get(c.wall.id);labels+=mgDim(at(f,c.from,c.depth),at(f,c.to,c.depth),inchLabel(c.width)+' clear',k,2);}
  for(const c of opposingClearances(D))labels+=mgDim(c.from,c.to,inchLabel(c.width)+' aisle',k,2);
  return mgWrap(lines,labels);
}
/* ---- elevation ----------------------------------------------------------------- */
/* One wall, facing it. opts: { k, sel, dims: 'full'|'client' }. Returns { svg, w, h } in model inches. */
export function elevation(D, wall, { k = 24, sel = null, dims = 'full', grid = false } = {}) {
  const lay = layoutWall(wall, D), tags = numberItems(D), S = D.shop;
  const len = Number(wall.length) || Math.max(24, ...lay.map((p) => p.x + p.w));
  const C = wall.kind === 'island' ? Math.max(40, ...lay.map((p) => p.y + p.h)) + 6 : ceilingTop(wall, D);
  const cl = wall.kind === 'island' ? [] : ceilingLine(wall, D), cs = ceilingSpec(wall, D), cR = wall.kind === 'island' ? C : ceilingAt(wall, D, len);
  const Y = (y) => C - y;
  const hasOpen = (wall.openings || []).length > 0;
  const mL = 0.35 * k, mR = 0.8 * k, mT = (hasOpen && dims === 'full' ? 0.75 : 0.5) * k, mB = 0.8 * k;
  const vb = [-mL, -mT, len + mL + mR, C + mT + mB];
  let s = '';
  // wall
  if (wall.kind !== 'island') {
    s += `<polygon class="wl" points="${pts([[0, Y(0)], [len, Y(0)], ...[...cl].reverse().map(([x, h]) => [x, Y(h)])])}"/>`;
    // a sloped ceiling: its line, and its height where it changes
    if (cs.sloped) {
      s += `<polyline class="floor" style="fill:none" points="${pts(cl.map(([x, h]) => [x, Y(h)]))}"/>`;
      cl.forEach(([x, h], i) => { if (i && i < cl.length - 1 && Math.abs(h - cl[i - 1][1]) < 0.01) return; s += `<text class="dt" x="${n(Math.min(len - 0.3 * k, Math.max(0.3 * k, x)))}" y="${n(Y(h) - 0.06 * k)}" font-size="${n(0.07 * k)}">clg ${e(frac(h, { mark: true }))}</text>`; });
      if (Math.abs(cs.pitch) > 0.001) s += `<text class="dt" x="${n(len / 2)}" y="${n(Y(Math.min(...cl.map((q) => q[1]))) + 0.14 * k)}" font-size="${n(0.065 * k)}">ceiling ${cs.pitch > 0 ? 'rises' : 'drops'} ${e(frac(Math.abs(cs.pitch), { mark: true }))} per foot out from this wall</text>`;
    }
  }
  s += `<line class="floor" x1="${n(-0.2 * k)}" y1="${n(C)}" x2="${n(len + 0.2 * k)}" y2="${n(C)}"/>`;
  // openings
  for (const o of wall.openings || []) {
    const x0 = Number(o.from) || 0, w = Number(o.width) || 0, hh = Number(o.height) || 0;
    if (o.type === 'window') {
      const y0 = Number(o.sill) || 0, c = Math.min(2, w / 6);
      s += `<rect class="win" x="${n(x0)}" y="${n(Y(y0 + hh))}" width="${n(w)}" height="${n(hh)}"/><rect class="thin" x="${n(x0 + c)}" y="${n(Y(y0 + hh) + c)}" width="${n(w - 2 * c)}" height="${n(hh - 2 * c)}"/><line class="thin" x1="${n(x0 + w / 2)}" y1="${n(Y(y0 + hh) + c)}" x2="${n(x0 + w / 2)}" y2="${n(Y(y0) - c)}"/>`;
      s += `<text class="lab" x="${n(x0 + w / 2)}" y="${n(Y(y0 + hh) - 0.08 * k)}" font-size="${n(0.07 * k)}">WINDOW</text>`;
      s += `<text class="dt" x="${n(x0 + w / 2)}" y="${n(Y(y0) + 0.11 * k)}" font-size="${n(0.07 * k)}">sill ${e(frac(y0, { mark: true }))} · ${e(frac(w, { mark: true }))} × ${e(frac(hh, { mark: true }))}</text>`;
    } else {
      const c = 3;
      s += `<rect class="${o.type === 'door' ? 'dor' : 'hid'}" x="${n(x0)}" y="${n(Y(hh))}" width="${n(w)}" height="${n(hh)}"/>`;
      if (o.type === 'door') s += `<rect class="thin" x="${n(x0 + c)}" y="${n(Y(hh) + c)}" width="${n(w - 2 * c)}" height="${n(hh - c)}"/>`;
      s += `<text class="lab" x="${n(x0 + w / 2)}" y="${n(Y(hh / 2))}" font-size="${n(0.075 * k)}">${o.type === 'door' ? 'DOOR' : 'OPENING'}</text>`;
    }
  }
  // obstacles: switches, outlets, access panels, soffits
  for (const o of wall.obstacles || []) {
    const x0 = Number(o.from) || 0, w = Number(o.width) || 0, hh = Number(o.height) || 0, y0 = Number(o.elev) || 0;
    const small = w < 6 && hh < 6, fs = Math.min(0.06 * k, small ? 0.06 * k : Math.max(w / 5, 0.045 * k));
    s += `<rect class="obs" x="${n(x0)}" y="${n(Y(y0 + hh))}" width="${n(w)}" height="${n(hh)}"/>`;
    const ly = small ? Y(y0 + hh) - 0.07 * k : Y(y0 + hh / 2);
    s += `<text class="obt" x="${n(x0 + w / 2)}" y="${n(ly)}" font-size="${n(fs)}">${OB_ABBR[o.type] || 'OBSTACLE'}</text>`;
    if (dims === 'full') s += `<text class="obt" x="${n(x0 + w / 2)}" y="${n(small ? Y(y0) + 0.07 * k : Y(y0 + hh / 2) + fs * 1.2)}" font-size="${n(0.05 * k)}">${e(`${frac(x0, { mark: true })} from left · ${frac(y0, { mark: true })} up`)}</text>`;
  }
  // baseboard and crown
  const tr = trimRuns(wall, D);
  for (const b of tr.base) s += `<rect class="trim" x="${n(b.x0)}" y="${n(Y(b.h))}" width="${n(b.x1 - b.x0)}" height="${n(b.h)}"/><line class="thin" x1="${n(b.x0)}" y1="${n(Y(b.h - 0.75))}" x2="${n(b.x1)}" y2="${n(Y(b.h - 0.75))}"/>`;
  for (const c of tr.crown) {
    const q = ceilingLine(wall, D, c.x0, c.x1);
    s += `<polygon class="trim" points="${pts([...q.map(([x, h]) => [x, Y(h)]), ...[...q].reverse().map(([x, h]) => [x, Y(h - c.h)])])}"/><polyline class="thin" style="fill:none" points="${pts(q.map(([x, h]) => [x, Y(h - c.h * 0.4)]))}"/>`;
  }
  // counters behind the tags, over the cabinets
  const counters = counterRuns(lay, D, wall, { seen: true });
  const body = [], frames = wallFrames(D), fv = frames.get(wall.id);
  const look = resolveLook(D);
  for (const p of lay) p.clg = wall.kind === 'island' ? Number(D.ceiling) : ceilingAt(wall, D, p.x + p.w / 2);
  const runStart = closetRunStarts(wall, D, lay), rightPanels=closetRightPanels(wall,D,lay,runStart);
  for (const p of lay) body.push(isCornerCab(p.it) ? cornerElevation(p, cornerGeom(wall, p, D, frames), fv, D, { Y, k, look, sel: sel === p.it.id }) : itemElevation(p, D, { Y, k, num: tags.get(p.it.id), sel: sel === p.it.id, lay, look, turn: cornerTurn(wall, p, D), ownLeft: runStart.has(p.it.id), rightPanelH:rightPanels.get(p.it.id) }));
  // the legs of corner pieces turning onto this wall, from the wall before (at its start) or the wall after (at its end)
  for (const c of legsOn(wall, D)) body.push(isCornerCab(c.p.it) ? cornerElevation(c.p, cornerGeom(c.wall, c.p, D, frames), fv, D, { Y, k, look, sel: sel === c.p.it.id }) : legElevation(c, D, { Y, sel: sel === c.p.it.id }));
  s += body.join('');
  for(const b of tr.cabBase)s+=`<rect class="trim" x="${n(b.x0)}" y="${n(Y(b.h))}" width="${n(b.x1-b.x0)}" height="${n(b.h)}"/><line class="thin" x1="${n(b.x0)}" y1="${n(Y(b.h-.5))}" x2="${n(b.x1)}" y2="${n(Y(b.h-.5))}"/>`;
  for (const p of lay.filter((q) => q.top)) {
    const lo = p.y + p.h;
    s += `<g data-id="${p.it.id}"${sel === p.it.id ? ' class="sel"' : ''}><polygon class="ob" points="${pts([[p.x, Y(lo)], [p.x + p.w, Y(lo)], ...[...p.top].reverse().map(([x, h]) => [x, Y(h)])])}"/><line class="thin" x1="${n(p.x + 1)}" y1="${n(Y(lo) - 0.6)}" x2="${n(p.x + p.w - 1)}" y2="${n(Y(lo) - 0.6)}"/></g>`;
  }
  for (const c of counters) s += `<rect class="ctop${woodTop(c.mat) ? ' bb' : ''}" x="${n(c.x0)}" y="${n(Y(c.top + c.t))}" width="${n(c.x1 - c.x0)}" height="${n(c.t)}"/>`;
  for (const c of tr.cabCrown) s += `<polygon class="trim" points="${pts([[Math.max(0,c.x0 - 1), Y(c.top + c.h)], [Math.min(len,c.x1 + 1), Y(c.top + c.h)], [c.x1, Y(c.top)], [c.x0, Y(c.top)]])}"/><line class="thin" x1="${n(c.x0 - 0.5)}" y1="${n(Y(c.top + c.h * 0.55))}" x2="${n(c.x1 + 0.5)}" y2="${n(Y(c.top + c.h * 0.55))}"/>`;
  s += lay.filter((p) => p.it.kind !== 'gap').map((p) => {
    const num = tags.get(p.it.id); if (!num) return '';
    const cy = p.it.kind === 'appliance' ? p.y + p.h - 0.16 * k : p.row !== 'lower' ? p.y + p.h / 2 : p.it.kind === 'closet' ? p.y + p.h - 0.35 * k : p.y + Math.min(p.h, 36) * 0.55;
    return `<g data-id="${p.it.id}"${sel === p.it.id ? ' class="sel"' : ''}>${tag(p.x + p.w / 2, Y(cy), num, k)}</g>`;
  }).join('');

  // dimensions
  const lowers = lay.filter((p) => p.row === 'lower').sort((a, b) => a.x - b.x);
  const uppers = lay.filter((p) => p.row === 'upper').sort((a, b) => a.x - b.x);
  const stacks = lay.filter((p) => p.row === 'stack').sort((a, b) => a.x - b.x);
  const chain = (ps, y, ey) => ps.filter((p) => p.w > 0).map((p) => dimH(p.x, p.x + p.w, y, ey, k, frac(p.w, { mark: true }))).join('');
  s += chain(lowers, C + 0.3 * k, C);
  s += dimH(0, len, C + 0.6 * k, C + 0.3 * k, k, `${frac(len, { mark: true })}${len >= 36 ? ` (${feet(len)})` : ''}`, { fs: 0.1 });
  if (uppers.length && !stacks.length) s += chain(uppers, Math.min(...uppers.map((p) => Y(p.y + p.h))) - 0.22 * k, Math.min(...uppers.map((p) => Y(p.y + p.h))));
  if (stacks.length) s += chain([...stacks, ...uppers.filter((u) => !stacks.some((q) => q.x < u.x + u.w - 0.5 && q.x + q.w > u.x + 0.5))], -0.22 * k, 0);
  // heights, right side
  const xr = len + 0.3 * k, xr2 = len + 0.6 * k, xr3 = len + 0.9 * k;
  const levels = new Set([0]);
  const base = lowers.find((p) => p.it.kind === 'base');
  if (base) { if (lowers.some((q) => q.it.kind === 'base' && toeHeight(q.it, D))) levels.add(S.toeH); levels.add(base.h); }
  for (const c of counters) levels.add(c.top + c.t);
  for (const p of [...uppers, ...stacks].filter((q) => q.it.kind === 'wall')) { levels.add(p.y); levels.add(p.y + p.h); }
  for (const p of lowers.filter((q) => q.it.kind === 'tall' || q.it.kind === 'closet')) { if(p.y>0)levels.add(p.y); levels.add(p.y + p.h); }
  if (wall.kind !== 'island') levels.add(cR);
  const lv = [...levels].filter((v) => v <= cR + 0.01).sort((a, b) => a - b).filter((v, i, a) => !i || v - a[i - 1] > 0.05);
  for (let i = 1; i < lv.length; i++) s += dimV(Y(lv[i - 1]), Y(lv[i]), xr, len, k, frac(lv[i] - lv[i - 1], { mark: true }));
  if (wall.kind !== 'island') s += dimV(Y(0), Y(cR), xr2, len, k, `${frac(cR, { mark: true })} clg`);
  void xr3;
  // openings located from the left
  // openings located from the left end, on a line above the wall
  if (dims === 'full' && wall.kind !== 'island') {
    const yo = -0.5 * k;
    for (const o of wall.openings || []) {
      const x0 = Number(o.from) || 0, w = Number(o.width) || 0;
      if (x0 > 0.5) s += dimH(0, x0, yo, null, k, frac(x0, { mark: true }));
      s += dimH(x0, x0 + w, yo, null, k, `${o.type === 'window' ? 'window' : o.type} ${frac(w, { mark: true })}`);
    }
  }
  if(grid)s+=gridElevation(D,wall,C,k,sel);
  return { svg: wrap(vb, s, k), w: vb[2], h: vb[3] };
}

/* The leg of an L corner unit or bridge shelf, where it turns onto this wall: at its start from the
   wall before, or at its end from the wall after. */
function legElevation({ p, leg, turn }, D, { Y, sel }) {
  const it = p.it, S = D.shop, t = S.t, h = p.h, y = p.y, d = p.d;
  const R = (cls, rx, ry, rw, rh) => `<rect class="${cls}" x="${n(rx)}" y="${n(Y(ry + rh))}" width="${n(Math.max(0, rw))}" height="${n(Math.max(0, rh))}"/>`;
  const cp = closetParts(it, D), atEnd = turn.into === 'end';
  // a, b: the leg from the corner out; c: the corner itself; o: out along the wall (+1 at its start, −1 at its end)
  const c = atEnd ? turn.s0 + leg : 0, o = atEnd ? -1 : 1, X = (u, wdt) => (o > 0 ? c + u : c - u - wdt);
  let s = '';
  if (cp.bridge) { for (const sh of cp.shelves) s += R('ff ob', X(0, leg), y + sh, leg, t); }
  else if (cp.standards) {
    // shelves on standards: the leg's shelves from the corner out, the standards clear of the other wall's shelves
    s += R('open ob', X(0, leg), y, leg, h);
    for (const bx of standardXs(leg - d)) s += R('brk', X(d + bx - 0.5, 1), y, 1, h);
    for (const sh of cp.shelves) s += R('ff', X(0, leg), y + sh, leg, t);
  } else if (cp.cleats) {
    // shelves on cleats: the cleat under each shelf, the front supports to the floor (the inside-corner one too)
    const ps = pantryPosts(it, p, turn, D), top = Math.max(...cp.shelves) + t, gc = (v) => (atEnd ? turn.s0 + leg - v : v); // wall position → distance from the corner
    s += R('open ob', X(0, leg), y, leg, h);
    for (const sh of cp.shelves) s += R('thin', X(0, leg), y + sh - 1.5, leg, 1.5) + R('ff', X(0, leg), y + sh, leg, t);
    if (noPosts(it)) for (const sh of cp.shelves) s += R('ff', X(leg - 0.75, 0.75), y + sh - 1.5, 0.75, 1.5); // the end cleat at the leg's free end
    else for (const c of [d - POST / 2, ...ps.leg.map(gc)]) s += R('ff', X(c - POST / 2, POST), y, POST, top);
  } else {
    s += R('open ob', X(0, leg), y, leg, h) + (closetToe(it,D)?R('toe', X(0, leg), y, leg, S.toeH):'') + R('ff', X(leg - t, t), y, t, h);
    // the corner vertical, flat to this wall in the back corner: the shelves wrap round it, so their ends show across it
    s += R('ff', X(0, d), y, d, h);
    for (const sh of cp.shelves) s += R('ff', X(d, leg - t - d), y + sh, leg - t - d, t) + `<line class="thin" x1="${n(X(0, d))}" y1="${n(Y(y + sh + t))}" x2="${n(X(0, d) + d)}" y2="${n(Y(y + sh + t))}"/>`;
  }
  return `<g data-id="${it.id}"${sel ? ' class="sel"' : ''}>${s}</g>`;
}
/* A door or drawer front's panel lines, by the chosen style. */
function frontStyle(style, fx, fy, fw, fh, R, Y) {
  if (!style.rail || fh <= 5) return '';
  const r = Math.min(style.rail, fw / 5, fh / 5);
  let s = R('thin', fx + r, fy + r, fw - 2 * r, fh - 2 * r);
  if (style.raised) { const b = Math.min(1.5, (fw - 2 * r) / 4, (fh - 2 * r) / 4); s += R('thin', fx + r + b, fy + r + b, fw - 2 * (r + b), fh - 2 * (r + b)); }
  if (style.bead) for (let x = fx + r + 1.75; x < fx + fw - r - 0.8; x += 1.75) s += `<line class="thin" x1="${n(x)}" y1="${n(Y(fy + r))}" x2="${n(x)}" y2="${n(Y(fy + fh - r))}"/>`;
  return s;
}
/* The pulls of one front, as drawn. */
function pullsSvg(spots, Y) {
  return spots.map((q) => {
    if (q.type === 'knob') return `<circle class="knob" cx="${n(q.c[0])}" cy="${n(Y(q.c[1]))}" r="0.65"/>`;
    if (q.type === 'cup') return `<path class="pull" d="M${n(q.c[0] - q.len / 2)} ${n(Y(q.c[1]))} a${n(q.len / 2)} ${n(q.len / 3)} 0 0 0 ${n(q.len)} 0"/>`;
    if (q.type === 'edge') return `<line class="pull" style="stroke-width:2.6" x1="${n(q.a[0])}" y1="${n(Y(q.a[1]))}" x2="${n(q.b[0])}" y2="${n(Y(q.b[1]))}"/>`;
    return `<line class="pull" x1="${n(q.a[0])}" y1="${n(Y(q.a[1]))}" x2="${n(q.b[0])}" y2="${n(Y(q.b[1]))}"/>`;
  }).join('');
}
function itemElevation(p, D, { Y, k, num, sel, look, turn = null, ownLeft = true, rightPanelH = null }) {
  const it = p.it, S = D.shop, x = p.x, y = p.y, w = p.w, h = p.h;
  const R = (cls, rx, ry, rw, rh) => `<rect class="${cls}" x="${n(rx)}" y="${n(Y(ry + rh))}" width="${n(Math.max(0, rw))}" height="${n(Math.max(0, rh))}"/>`;
  let s = '';
  const door = (f, fx, fy, upper) => doorSvg(f, fx, fy, upper, { look, R, Y });
  if (it.kind === 'gap') return '';
  if (it.kind === 'appliance') {
    const short = { micro: 'MICROWAVE', fridge: 'REFRIGERATOR', fridgecol: 'REF. COLUMN', freezer: 'FREEZER', beverage: 'BEVERAGE', compactor: 'COMPACTOR', ice: 'ICE MAKER', dw: 'DW', washertop: 'WASHER', dryertop: 'DRYER', stack: 'WASHER / DRYER', laundrycenter: 'LAUNDRY CENTER' };
    const lbl = `${short[it.appliance] || (APPLIANCES[it.appliance] || 'Appliance').toUpperCase()} ${frac(w)}"`;
    if (it.appliance === 'hood') {
      const top = Math.min(p.clg ?? D.ceiling, y + h + 30);
      s += `<polygon class="app" points="${pts([[x, Y(y)], [x + w, Y(y)], [x + w * 0.66, Y(y + h)], [x + w * 0.34, Y(y + h)]])}"/>`;
      s += R('app', x + w * 0.34, y + h, w * 0.32, top - y - h);
    } else {
      s += R('app', x, y, w, h);
      if (it.appliance === 'range') s += R('thin', x + 2, y + h - 5, w - 4, 3) + R('glass', x + w * 0.2, y + 8, w * 0.6, h * 0.35);
      else if (it.appliance === 'fridge') s += `<line class="thin" x1="${n(x + w / 2)}" y1="${n(Y(y + h))}" x2="${n(x + w / 2)}" y2="${n(Y(y + h * 0.3))}"/>` + `<line class="thin" x1="${n(x)}" y1="${n(Y(y + h * 0.3))}" x2="${n(x + w)}" y2="${n(Y(y + h * 0.3))}"/>`;
      else if (it.appliance === 'dw') s += `<line class="thin" x1="${n(x)}" y1="${n(Y(y + h - 4))}" x2="${n(x + w)}" y2="${n(Y(y + h - 4))}"/>`;
      else if (it.appliance === 'micro') s += R('glass', x + 2, y + 2, w * 0.65, h - 4);
      else if (it.appliance === 'washer' || it.appliance === 'dryer') s += `<circle class="thin" cx="${n(x + w / 2)}" cy="${n(Y(y + (h - 6) / 2 + 1))}" r="${n(Math.min(w, h - 8) * 0.34)}"/>` + `<line class="thin" x1="${n(x)}" y1="${n(Y(y + h - 6))}" x2="${n(x + w)}" y2="${n(Y(y + h - 6))}"/>`;
      else if (it.appliance === 'wine' || it.appliance === 'beverage') s += R('glass', x + 1.5, y + 5.5, w - 3, h - 7.5);
      else if (it.appliance === 'washertop' || it.appliance === 'dryertop') {
        // controls on a backsplash; a lid (washer) or a door (dryer)
        s += R('thin', x, y + h - 6, w, 6);
        s += it.appliance === 'washertop' ? `<line class="thin" x1="${n(x + 1)}" y1="${n(Y(y + h - 8))}" x2="${n(x + w - 1)}" y2="${n(Y(y + h - 8))}"/>` : R('thin', x + 3, y + 6, w - 6, h - 16);
      } else if (it.appliance === 'stack' || it.appliance === 'laundrycenter') {
        const mid = y + h * (it.appliance === 'stack' ? 0.5 : 0.52);
        s += `<line class="thin" x1="${n(x)}" y1="${n(Y(mid))}" x2="${n(x + w)}" y2="${n(Y(mid))}"/>`;
        if (it.appliance === 'stack') for (const cy of [y + (mid - y) / 2, mid + (y + h - mid) / 2]) s += `<circle class="thin" cx="${n(x + w / 2)}" cy="${n(Y(cy))}" r="${n(Math.min(w, h / 2) * 0.32)}"/>`;
        else s += R('thin', x + 3, mid + 3, w - 6, (y + h - mid) - 10) + `<line class="thin" x1="${n(x + 1)}" y1="${n(Y(mid - 4))}" x2="${n(x + w - 1)}" y2="${n(Y(mid - 4))}"/>`;
      }
    }
    s += `<text class="lab" x="${n(x + w / 2)}" y="${n(Y(y + h / 2))}" font-size="${n(Math.min(0.075 * k, w / 7))}">${e(lbl)}</text>`;
    return `<g data-id="${it.id}"${sel ? ' class="sel"' : ''}>${s}</g>`;
  }
  if (it.kind === 'filler' || it.kind === 'panel') {
    s += R('ff ob', x, y, w, h);
    return `<g data-id="${it.id}"${sel ? ' class="sel"' : ''}>${s}</g>`;
  }
  if (it.kind === 'closet' && it.style === 'bridge') {
    const cp = closetParts(it, D), t = S.t;
    for (const sh of cp.shelves) s += R('ff ob', x, y + sh, w, t);
    return `<g data-id="${it.id}"${sel ? ' class="sel"' : ''}>${s}</g>`;
  }
  if (it.kind === 'closet') {
    const cp = closetParts(it, D), t = S.t;
    if (cp.cleats) {
      // shelves on wood cleats: a cleat under each shelf (behind it), the front supports from the floor to the top shelf
      const tn = turn && it.style === 'corner' ? turn : null, ps = pantryPosts(it, p, tn, D), top = Math.max(...cp.shelves) + t;
      s += R('open ob', x, y, w, h);
      for (const sh of cp.shelves) s += R('thin', x, y + sh - 1.5, w, 1.5) + R('ff', x, y + sh, w, t);
      for (const c of ps.here) s += R('ff', c - POST / 2, y, POST, top);
      // no front supports: an end cleat under each shelf at each free end (an L's corner end has the leg's shelf)
      if (noPosts(it)) for (const sh of cp.shelves) { if (!tn || tn.hand === 'right') s += R('ff', x, y + sh - 1.5, 0.75, 1.5); if (!tn || tn.hand === 'left') s += R('ff', x + w - 0.75, y + sh - 1.5, 0.75, 1.5); }
      return `<g data-id="${it.id}"${sel ? ' class="sel"' : ''}>${s}</g>`;
    }
    if (cp.standards) {
      // shelves on wall standards: the standards from the floor, a bracket under each shelf, no panels or toe kick
      const xs = standardXs(w);
      s += R('open ob', x, y, w, h);
      for (const bx of xs) s += R('brk', x + bx - 0.5, y, 1, h);
      for (const sh of cp.shelves) { s += R('ff', x, y + sh, w, t); for (const bx of xs) s += `<polygon class="brk" points="${pts([[x + bx - 0.4, Y(y + sh)], [x + bx + 0.4, Y(y + sh)], [x + bx + 0.4, Y(y + sh - Math.min(6, it.d * 0.4))], [x + bx - 0.4, Y(y + sh - Math.min(6, it.d * 0.4))]])}"/>`; }
      return `<g data-id="${it.id}"${sel ? ' class="sel"' : ''}>${s}</g>`;
    }
    if (turn && it.style === 'corner') {
      // an L corner unit: the corner vertical at its corner end (seen on edge), its side at the other,
      // and the shelves between, turning along the wall round the corner
      const left = turn.hand === 'left';
      s += R('open ob', x, y, w, h) + (closetToe(it,D)?R('toe', x, y, w, S.toeH):'') + R('ff', x + w - t, y, t, h);
      if (left || ownLeft) s += R('ff', x, y, t, h);
      for (const sh of cp.shelves) s += R('ff', x + t, y + sh, w - 2 * t, t);
      return `<g data-id="${it.id}"${sel ? ' class="sel"' : ''}>${s}</g>`;
    }
    s += R('open ob', x, y, w, h);
    if (closetToe(it, D)) s += R('toe', x, y, w, S.toeH);
    // with shared panels, a section that carries on a run uses the panel of the one before it
    s += (ownLeft ? R('ff', x, y, t, h) : '') + R('ff', x + w - t, y, t, rightPanelH||h);
    for (const sh of cp.shelves) s += cp.slanted && sh > S.toeH + 1 && sh < h - t - 1
      ? `<polygon class="ff" points="${pts([[x + (ownLeft?t:0), Y(y + sh + 2.5)], [x + w - t, Y(y + sh + 2.5)], [x + w - t, Y(y + sh)], [x + (ownLeft?t:0), Y(y + sh)]])}"/>` + `<line class="thin" x1="${n(x + (ownLeft?t:0))}" y1="${n(Y(y + sh + 2.5))}" x2="${n(x + w - t)}" y2="${n(Y(y + sh + 2.5))}"/>`
      : R('ff', x + (ownLeft ? t : 0), y + sh, w - (ownLeft ? 2 * t : t), t);
    for (const r of cp.rods) s += `<line class="rod" x1="${n(x + (ownLeft?t:0) + 0.5)}" y1="${n(Y(y + r))}" x2="${n(x + w - t - 0.5)}" y2="${n(Y(y + r))}"/>` + hangers(x + (ownLeft?t:0), x + w - t, y+r, Math.max(0,Math.min(r - closetToe(it,D) - 2, it.style === 'long-hang' ? 50 : 36)), Y);
    for (const d of cp.drawers) s += R('fr', x + d.x, y + d.y, d.w, d.h) + frontStyle(look.drawer, x + d.x, y + d.y, d.w, d.h, R, Y) + pullsSvg(pullSpots(look.pullDrawer, x + d.x, x + d.x + d.w, y + d.y, y + d.y + d.h), Y);
    if (slides(it)) {
      // sliding doors between the panels, in their track on the shelf under them and under the one over them
      const sl = closetSlide(it, D, ownLeft), tr = sl.track;
      for (const d of sl.doors) s += slideSvg(d, x + d.x, y + d.y, d.y > 40, { look, R, Y });
      s += R('trk', x + tr.x, y + tr.y0, tr.w, 0.375) + R('trk', x + tr.x, y + tr.y1 - 0.75, tr.w, 0.75);
    } else for (const d of closetDoors(it, D)) s += door(d, x + d.x, y + d.y, d.y > 40);
    return `<g data-id="${it.id}"${sel ? ' class="sel"' : ''}>${s}</g>`;
  }
  if (it.style === 'supports') {
    const sp = supportParts(it);
    for (const yy of sp.ys) s += R('ff ob', x, y + yy, w, sp.T);
    if (sp.type === 'standards') for (const bx of sp.xs) s += R('brk', x + bx - 0.5, y - 1, 1, h + 2);
    if (sp.type === 'brackets') for (const bx of sp.xs) for (const yy of sp.ys) s += `<polygon class="brk" points="${pts([[x + bx - 0.4, Y(y + yy)], [x + bx + 0.4, Y(y + yy)], [x + bx + 0.4, Y(y + yy - Math.min(8, it.d * 0.6))], [x + bx - 0.4, Y(y + yy - Math.min(8, it.d * 0.6))]])}"/>`;
    if (sp.type === 'cleats') for (const yy of sp.ys) s += R('thin', x, y + yy - 1.5, w, 1.5);
    return `<g data-id="${it.id}"${sel ? ' class="sel"' : ''}>${s}</g>`;
  }
  if (it.style === 'mirror') {
    s += R('glass ob', x, y, w, h);
    for (let i = 1; i < 4; i++) s += `<line class="thin" x1="${n(x + (w * i) / 4 - 3)}" y1="${n(Y(y + h * 0.3))}" x2="${n(x + (w * i) / 4 + 3)}" y2="${n(Y(y + h * 0.7))}"/>`;
    s += `<text class="lab" x="${n(x + w / 2)}" y="${n(Y(y + h / 2))}" font-size="${n(Math.min(0.07 * k, w / 7))}">MIRROR</text>`;
    return `<g data-id="${it.id}"${sel ? ' class="sel"' : ''}>${s}</g>`;
  }
  const F = fronts(it, D);
  if (F.toe) s += R('toe', x + 0, y, w, F.toe);
  s += R(it.style === 'bar' && it.kind === 'base' ? 'open' : 'ob', x, y + F.toe, w, h - F.toe);
  s += frontsSvg(F, p, D, x, 1, { Y, k, look, R });
  // a spice rack: mesh (if any) from each shelf up to its rail, then the dowel rail across the front
  const sr = spiceRails(it, D);
  if (sr) sr.rails.forEach((rc, i) => { if (i) s += R('ff', x + sr.x0, y + sr.tops[i] - S.t, sr.x1 - sr.x0, S.t); if (sr.mesh) s += meshSvg(x + sr.x0, y + sr.tops[i], sr.x1 - sr.x0, rc - sr.tops[i], Y, look.mesh, R); s += R('dwl', x + sr.x0, y + rc - sr.railD / 2, sr.x1 - sr.x0, sr.railD); });
  return `<g data-id="${it.id}"${sel ? ' class="sel"' : ''}>${s}</g>`;
}
/* Decorative mesh in a rectangle (elevation inches): its weave as lines, cut to the rectangle, so it prints and
   goes into the CAD file as it is drawn. Diamond: both diagonals; square: across and up. */
export function meshSvg(x, y, w, h, Y, mesh, R) {
  let q = R('mesh', x, y, w, h);
  const st = mesh?.step || 1.5, seg = (a, b) => `<line class="msh" x1="${n(a[0])}" y1="${n(Y(a[1]))}" x2="${n(b[0])}" y2="${n(Y(b[1]))}"/>`;
  if (w <= 0 || h <= 0) return q;
  if (mesh?.key === 'square') {
    for (let u = x + st; u < x + w - 0.01; u += st) q += seg([u, y], [u, y + h]);
    for (let v = y + st; v < y + h - 0.01; v += st) q += seg([x, v], [x + w, v]);
    return q;
  }
  // lines x - y = c and x + y = c, each cut to the rectangle
  for (let c = x - (y + h) + st; c < x + w - y; c += st) { const a = [Math.max(x, y + c), Math.max(x, y + c) - c], b = [Math.min(x + w, y + h + c), Math.min(x + w, y + h + c) - c]; if (b[0] > a[0]) q += seg(a, b); }
  for (let c = x + y + st; c < x + w + y + h; c += st) { const a = [Math.max(x, c - (y + h)), c - Math.max(x, c - (y + h))], b = [Math.min(x + w, c - y), c - Math.min(x + w, c - y)]; if (b[0] > a[0]) q += seg(a, b); }
  return q;
}
/* A door's center: glass, mesh or its style's panel. */
function doorCenter(f, fx, fy, { look, R, Y }) {
  const gr = Math.min(look.door.rail || 2.25, f.w / 5, f.h / 5);
  if (f.glass) return R('glass', fx + gr, fy + gr, f.w - 2 * gr, f.h - 2 * gr);
  if (f.mesh) return R('thin', fx + gr - 0.25, fy + gr - 0.25, f.w - 2 * gr + 0.5, f.h - 2 * gr + 0.5) + meshSvg(fx + gr, fy + gr, f.w - 2 * gr, f.h - 2 * gr, Y, look.mesh, R);
  return frontStyle(look.door, fx, fy, f.w, f.h, R, Y);
}
/* One door: its front, style or glass, the swing and the pull. */
function doorSvg(f, fx, fy, upper, { look, R, Y }) {
  let q = R('fr', fx, fy, f.w, f.h);
  q += doorCenter(f, fx, fy, { look, R, Y });
  if (f.lift) return q + `<polyline class="sw" points="${pts([[fx, Y(fy)], [fx + f.w / 2, Y(fy + f.h)], [fx + f.w, Y(fy)]])}"/>` + pullsSvg(pullSpots(look.pullDoor, fx, fx + f.w, fy, fy + f.h, { lift: true }), Y);
  const hx = f.hinge === 'R' ? fx + f.w : fx, lx = f.hinge === 'R' ? fx : fx + f.w;
  return q + `<polyline class="sw" points="${pts([[lx, Y(fy + f.h)], [hx, Y(fy + f.h / 2)], [lx, Y(fy)]])}"/>` + pullsSvg(pullSpots(look.pullDoor, fx, fx + f.w, fy, fy + f.h, { door: true, hinge: f.hinge, upper }), Y);
}
/* A sliding door: no swing lines, a flush cup pull near its outer edge at the height a pull would sit, and arrows
   the way it slides. */
function slideSvg(f, fx, fy, upper, { look, R, Y }) {
  let q = R('fr', fx, fy, f.w, f.h);
  q += doorCenter(f, fx, fy, { look, R, Y });
  const sp = pullSpots('bar', fx, fx + f.w, fy, fy + f.h, { door: true, hinge: f.hinge, upper })[0];
  const cy = sp ? (sp.a[1] + sp.b[1]) / 2 : fy + f.h / 2, cx = f.hinge === 'R' ? fx + 1.25 : fx + f.w - 2;
  q += `<rect class="pull cup" x="${n(cx)}" y="${n(Y(cy + 1.5))}" width="0.75" height="3" rx="0.35"/>`;
  const ay = fy + f.h / 2, a0 = fx + f.w * 0.35, a1 = fx + f.w * 0.65, hd = Math.min(1.5, f.w / 12);
  return q + `<polyline class="sw" points="${pts([[a0 + hd, Y(ay + hd)], [a0, Y(ay)], [a0 + hd, Y(ay - hd)]])}"/><line class="sw" x1="${n(a0)}" y1="${n(Y(ay))}" x2="${n(a1)}" y2="${n(Y(ay))}"/><polyline class="sw" points="${pts([[a1 - hd, Y(ay + hd)], [a1, Y(ay)], [a1 - hd, Y(ay - hd)]])}"/>`;
}
/* A cabinet's face frame and fronts, from x; sx squeezes them sideways (a corner cabinet's front seen at an angle). */
function frontsSvg(F, p, D, x, sx, { Y, k, look, R }) {
  const it = p.it, S = D.shop, y = p.y, w = (F.zone.x1 - F.zone.x0) * sx;
  let s = '';
  for (const m of F.frame) s += R('ff', x + m.x * sx, y + m.y, m.w * sx, m.h);
  for (const f0 of F.fronts) {
    const f = { ...f0, w: f0.w * sx }, fx = x + f0.x * sx, fy = y + f.y;
    if (f.type === 'open') {
      s += R('open', fx, fy, f.w, f.h);
      const m = f.shelves ?? Math.max(1, Math.round(f.h / 12) - 1);
      for (let i = 1; i <= m; i++) { const yy = fy + (f.h * i) / (m + 1); s += `<line class="thin" x1="${n(fx)}" y1="${n(Y(yy))}" x2="${n(fx + f.w)}" y2="${n(Y(yy))}"/>`; }
      continue;
    }
    if (f.type === 'oven') { s += R('app', fx, fy, f.w, f.h) + `<text class="lab" x="${n(fx + f.w / 2)}" y="${n(Y(fy + f.h / 2))}" font-size="${n(Math.min(0.07 * k, f.w / 9))}">${e((BUILT_IN[f.app || 'oven'] || 'Oven').toUpperCase())}</text>`; continue; }
    if (f.type === 'knee') { s += R('open', fx, fy, f.w, f.h) + (F.frame.length ? '' : R('ff', x, fy, S.t, f.h) + R('ff', x + w - S.t, fy, S.t, f.h)) + `<text class="lab" x="${n(fx + f.w / 2)}" y="${n(Y(fy + f.h / 2))}" font-size="${n(Math.min(0.06 * k, f.w / 8))}">KNEE SPACE</text>`; continue; }
    if (f.type === 'bar') { s += `<text class="lab" x="${n(fx + f.w / 2)}" y="${n(Y(fy + f.h / 2))}" font-size="${n(Math.min(0.06 * k, f.w / 8))}">OPEN BAR</text>`; continue; }
    if (f.type === 'blind') { s += R('hid', fx, fy, f.w, f.h) + `<text class="lab" x="${n(fx + f.w / 2)}" y="${n(Y(fy + f.h / 2))}" font-size="${n(0.06 * k)}">BLIND</text>`; continue; }
    // swing: dashed lines from the latch-side corners meet at the hinge side
    if (f.type === 'door' && f.slide) { s += slideSvg(f, fx, fy, p.row !== 'lower' || (it.kind === 'tall' && f.y > 40), { look, R, Y }); continue; }
    if (f.type === 'door') { s += doorSvg(f, fx, fy, p.row !== 'lower' || (it.kind === 'tall' && f.y > 40), { look, R, Y }); continue; }
    s += R('fr', fx, fy, f.w, f.h);
    if (f.type === 'drawer') s += frontStyle(look.drawer, fx, fy, f.w, f.h, R, Y) + pullsSvg(pullSpots(look.pullDrawer, fx, fx + f.w, fy, fy + f.h), Y);
  }
  // a sliding door track, top and bottom: its front lip hides the doors' edges
  for (const tr of F.tracks || []) s += R('trk', x + tr.x * sx, y + tr.y0, tr.w * sx, 0.375) + R('trk', x + tr.x * sx, y + tr.y1 - 0.75, tr.w * sx, 0.75);
  return s;
}
/* A corner cabinet as one wall's elevation sees it, its own or the one its leg runs along: the box as wide as
   it stands along that wall, and the fronts that face this way, squeezed by the angle they are seen at. */
function cornerElevation(p, g, fv, D, { Y, k, look, sel }) {
  const it = p.it, S = D.shop, y = p.y, h = p.h;
  const R = (cls, rx, ry, rw, rh) => `<rect class="${cls}" x="${n(rx)}" y="${n(Y(ry + rh))}" width="${n(Math.max(0, rw))}" height="${n(Math.max(0, rh))}"/>`;
  const toe = toeHeight(it, D);
  let s = '';
  if (!g) {
    // not in a corner: its fronts side by side across its width
    const F = fronts(it, D), sx = F.zone.x1 > 0 ? p.w / F.zone.x1 : 1;
    s += (toe ? R('toe', p.x, y, p.w, toe) : '') + R('ob', p.x, y + toe, p.w, h - toe) + frontsSvg(F, p, D, p.x, sx, { Y, k, look, R });
    return `<g data-id="${it.id}"${sel ? ' class="sel"' : ''}>${s}</g>`;
  }
  const pr = (q) => (q[0] - fv.p[0]) * fv.u[0] + (q[1] - fv.p[1]) * fv.u[1];
  const xs = g.outline().map(pr), x0 = Math.min(...xs), x1 = Math.max(...xs);
  s += (toe ? R('toe', x0, y, x1 - x0, toe) : '') + R('ob', x0, y + toe, x1 - x0, h - toe);
  const faces = g.faces(), Fs = cornerFaces(it, D, g);
  faces.forEach((fc, i) => {
    if (fc.f.n[0] * fv.n[0] + fc.f.n[1] * fv.n[1] < 0.05) return; // seen on edge, or from behind
    const a = pr(fc.a), b = pr(fc.b);
    s += frontsSvg(Fs[i].F, p, D, a, (b - a) / fc.w, { Y, k, look, R });
  });
  return `<g data-id="${it.id}"${sel ? ' class="sel"' : ''}>${s}</g>`;
}
function hangers(x0, x1, rod, drop, Y) {
  let s = ''; const step = 4.5;
  for (let x = x0 + 3; x < x1 - 2; x += step) s += `<path class="thin" d="M${n(x - 0.6)} ${n(Y(rod) - 0.9)} a0.6 0.6 0 1 1 0.6 0.9 v1.6 M${n(x - 0.9)} ${n(Y(rod - 2.5))} h1.8"/><path class="sw" d="M${n(x)} ${n(Y(rod - 2.5))} v${n(drop - 2.5)}"/>`;
  return s;
}

/* ---- plan ------------------------------------------------------------------------ */
/* The plan is drawn from wall A; D.planRot turns the whole drawing on the page (so a
   room keeps its look after wall A itself is turned). pre is an extra transform inside
   that turn (the editor holds the view still with it while a wall is dragged). */
export function plan(D, { k = 24, sel = null, corners = false, corner = null, pre = '', clear = true, grid = false } = {}) {
  const rotD = Number(D.planRot) || 0, rc = Math.cos((rotD * Math.PI) / 180), rs = Math.sin((rotD * Math.PI) / 180);
  const frames = wallFrames(D), tags = numberItems(D);
  const pieces = []; let s = '';
  const bb = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
  const grow = ([x0, y0]) => { const x = x0 * rc - y0 * rs, y = x0 * rs + y0 * rc; bb.x0 = Math.min(bb.x0, x); bb.y0 = Math.min(bb.y0, y); bb.x1 = Math.max(bb.x1, x); bb.y1 = Math.max(bb.y1, y); };
  // a rectangle in wall terms (s along, t out), turned with the wall
  const quad = (cls, f, s0, s1, t0, t1, extra = '') => { const q = planQuad(f, s0, s1, t0, t1); q.forEach(grow); return `<polygon class="${cls}" points="${pts(q)}"${extra}/>`; };
  const onWallRect = (cls, f, s0, s1, t0, t1, rx) => `<rect class="${cls}" x="${n(Math.min(s0, s1))}" y="${n(Math.min(t0, t1))}" width="${n(Math.abs(s1 - s0))}" height="${n(Math.abs(t1 - t0))}" rx="${n(rx)}" transform="matrix(${[f.u[0], f.u[1], f.n[0], f.n[1], f.p[0], f.p[1]].map((v) => +v.toFixed(6)).join(' ')})"/>`;
  const tanHalf = (deg) => Math.tan(((deg || 0) * Math.PI) / 360);
  const chained = D.walls.filter((w) => w.kind !== 'island');
  // walls
  chained.forEach((w, i) => {
    const f = frames.get(w.id), T = Number(w.thickness) || 4.5, L = Number(w.length) || 0;
    const last = i === chained.length - 1;
    // the outside face runs past the corner by T·tan(turn / 2): T at a square corner
    const ext0 = f.prevCorner ? T * tanHalf(f.prevTurn) : 0;
    const ext1 = last ? 0 : T * tanHalf(f.turn);
    [at(f, 0, 0), at(f, L, 0), at(f, L + ext1, -T), at(f, -ext0, -T)].forEach(grow);
    if (w.kind === 'open') { s += `<line class="hid" x1="${n(at(f, 0, 0)[0])}" y1="${n(at(f, 0, 0)[1])}" x2="${n(at(f, L, 0)[0])}" y2="${n(at(f, L, 0)[1])}"/>`; return; }
    // the wall, broken at doors and openings
    const cuts = (w.openings || []).filter((o) => o.type !== 'window').map((o) => [Number(o.from) || 0, (Number(o.from) || 0) + (Number(o.width) || 0)]).sort((a, b) => a[0] - b[0]);
    let s0 = -ext0; const segs = [];
    for (const [a, b] of cuts) { if (a > s0) segs.push([s0, a]); s0 = Math.max(s0, b); }
    if (L + ext1 > s0) segs.push([s0, L + ext1]);
    // in the editor a wall can be grabbed and dragged round a corner; the wide invisible line makes it easy to catch
    if (corners) s += `<g data-wall="${w.id}"><title>Drag to change the angle</title><line class="whit" x1="${n(at(f, 0, -T / 2)[0])}" y1="${n(at(f, 0, -T / 2)[1])}" x2="${n(at(f, L, -T / 2)[0])}" y2="${n(at(f, L, -T / 2)[1])}" style="stroke-width:${n(Math.max(T, 0.22 * k))}"/>`;
    for (const [a, b] of segs) {
      const a0 = Math.max(a, 0), b0 = Math.min(b, L);
      s += `<polygon class="wallcut" points="${pts([at(f, a0, 0), at(f, b0, 0), at(f, b, -T), at(f, a, -T)])}"/>`;
      if (a < 0 || b > L) s += `<polygon class="wallcut" points="${pts([at(f, a, 0 - T), at(f, b, -T), at(f, b0, -T), at(f, a0, -T)])}"/>`;
    }
    if (corners) s += '</g>';
    for (const o of w.openings || []) {
      const a = Number(o.from) || 0, b = a + (Number(o.width) || 0);
      if (o.type === 'window') {
        s += `<polygon class="wl" points="${pts([at(f, a, 0), at(f, b, 0), at(f, b, -T), at(f, a, -T)])}"/>`;
        s += `<line class="thin" x1="${n(at(f, a, -T / 2)[0])}" y1="${n(at(f, a, -T / 2)[1])}" x2="${n(at(f, b, -T / 2)[0])}" y2="${n(at(f, b, -T / 2)[1])}"/>`;
      } else if (o.type === 'door') {
        const hingeR = o.hinge === 'R', r = b - a;
        const hp = at(f, hingeR ? b : a, 0), tip = at(f, hingeR ? b : a, r), end = at(f, hingeR ? a : b, 0);
        s += `<line class="thin" x1="${n(hp[0])}" y1="${n(hp[1])}" x2="${n(tip[0])}" y2="${n(tip[1])}"/>`;
        const sweep = hingeR ? 0 : 1;
        s += `<path class="sw" d="M${n(tip[0])} ${n(tip[1])} A${n(r)} ${n(r)} 0 0 ${sweep} ${n(end[0])} ${n(end[1])}"/>`;
      }
    }
    // soffits overhead and chases on the floor
    for (const o of w.obstacles || []) {
      if (!['soffit', 'chase', 'other'].includes(o.type) || !(Number(o.depth) > 1)) continue;
      const a = Number(o.from) || 0, b = a + (Number(o.width) || 0);
      s += quad(o.type === 'soffit' ? 'hid' : 'wallcut', f, a, b, 0, Number(o.depth));
      if (o.type === 'soffit') { const c = at(f, (a + b) / 2, Number(o.depth) / 2); s += `<text class="lab" x="${n(c[0])}" y="${n(c[1])}" font-size="${n(0.06 * k)}">SOFFIT ABOVE</text>`; }
    }
    // wall name and length outside
    const mid = at(f, L / 2, -T - 0.55 * k);
    const dh = w.doorway ? Number((w.openings || [])[0]?.height) || 80 : 0; // a doorway reads width × height
    s += dimLine(f, 0, L, -T - 0.4 * k, -T, k, w.doorway ? `${frac(L, { mark: true })} × ${frac(dh, { mark: true })}` : `${frac(L, { mark: true })}${L >= 36 ? ` (${feet(L)})` : ''}`);
    s += `<text class="lab" x="${n(at(f, L / 2, -T - 0.72 * k)[0])}" y="${n(at(f, L / 2, -T - 0.72 * k)[1])}" font-size="${n(0.1 * k)}">${w.doorway ? "DOORWAY" : `WALL ${e(w.name)}`}</text>`;
    void mid;
  });
  // cabinets
  for (const w of D.walls) {
    const f = frames.get(w.id), lay = layoutWall(w, D);
    if (w.kind === 'island') {
      const L = Number(w.length) || Math.max(24, ...lay.map((p) => p.x + p.w));
      const deep = Math.max(24, ...lay.map((p) => p.d));
      planQuad(f, 0, L, 0, deep).forEach(grow);
      s += `<text class="lab" x="${n(at(f, L / 2, deep + 0.3 * k)[0])}" y="${n(at(f, L / 2, deep + 0.3 * k)[1])}" font-size="${n(0.09 * k)}">${e((w.name || 'ISLAND').toUpperCase())}</text>`;
    }
    // counter outline
    for (const c of counterRuns(lay, D, w)) {
      const wood = woodTop(c.mat);
      let g = quad(wood ? 'ctop bb' : 'ctop', f, c.x0, c.x1, 0, c.d, wood ? ' style="fill:#ecdcc4"' : ' style="fill:#efe9df"');
      // butcher block: its strips run the length of the top, about 1 3/4" apart
      if (wood) for (let tt = 1.75; tt < c.d - 0.5; tt += 1.75) { const a = at(f, c.x0, tt), b = at(f, c.x1, tt); g += `<line class="thin" style="stroke:#a2805a;stroke-width:.4" x1="${n(a[0])}" y1="${n(a[1])}" x2="${n(b[0])}" y2="${n(b[1])}"/>`; }
      pieces.push({ z: 0, s: g });
    }
    for (const p of lay) {
      const it = p.it; if (it.kind === 'gap' || p.w <= 0) continue;
      const d = it.kind === 'filler' ? Math.max(p.d, 0.75) : p.d;
      const q = planQuad(f, p.x, p.x + p.w, 0, d);
      const up = p.row !== 'lower' || it.style === 'bridge';
      const cls = up ? 'hid' : it.kind === 'appliance' ? 'app' : 'ob';
      const cg = isCornerCab(it) ? cornerGeom(w, p, D, frames) : null;
      if (cg) {
        // a corner cabinet: its outline round the corner, L-shaped or cut across, its sink on the diagonal
        const o = cg.outline(); o.forEach(grow);
        // its counter follows it round the corner, across a diagonal front too
        if (!up && it.kind === 'base' && takesCounter(it)) pieces.push({ z: 0, s: `<polygon class="ctop" style="fill:#efe9df" points="${pts(cg.outline(Math.max(d, 12) + D.shop.counterOverhang))}"/>` });
        let g = `<polygon class="${cls}" points="${pts(o)}"/>`;
        if (it.kind === 'tall') { const fc = cg.faces(); g += `<line class="thin" x1="${n(o[1][0])}" y1="${n(o[1][1])}" x2="${n(fc[0].a[0])}" y2="${n(fc[0].a[1])}"/><line class="thin" x1="${n(o[1][0])}" y1="${n(o[1][1])}" x2="${n(fc.at(-1).b[0])}" y2="${n(fc.at(-1).b[1])}"/>`; }
        const sw = sinkWidth(it), sk = hasSink(it) ? cg.sink(sw, sw < 20 ? 14 : 17) : null;
        if (sk) g += onWallRect('sink', sk.f, sk.s0, sk.s1, sk.t0, sk.t1, 2.5);
        const num = tags.get(it.id), cx = o.reduce((a, q) => a + q[0], 0) / o.length, cy = o.reduce((a, q) => a + q[1], 0) / o.length;
        const fc0 = cg.faces(), mid = [(fc0[0].a[0] + fc0.at(-1).b[0]) / 2, (fc0[0].a[1] + fc0.at(-1).b[1]) / 2];
        // the tag between the middle of the outline and the middle of its front; behind the sink when it has one;
        // an upper one close in to the corner, clear of the tag of the base below it
        const tp = up ? [o[1][0] + (mid[0] - o[1][0]) * 0.3, o[1][1] + (mid[1] - o[1][1]) * 0.3] : sk ? at(sk.f, (sk.s0 + sk.s1) / 2, sk.t0 - 0.2 * k) : [(cx + mid[0]) / 2, (cy + mid[1]) / 2];
        if (num) g += tag(tp[0], tp[1], num, k);
        pieces.push({ z: up ? 2 : 1, s: `<g data-id="${it.id}"${sel === it.id ? ' class="sel"' : ''}>${g}</g>` });
        continue;
      }
      let g = quad(cls, f, p.x, p.x + p.w, 0, d);
      const tn = cornerTurn(w, p, D);
      if (tn) g += quad(cls, frames.get(tn.to.id), tn.s0, tn.s1, 0, d);
      if (it.kind === 'tall' || it.appliance === 'fridge') g += `<line class="thin" x1="${n(q[0][0])}" y1="${n(q[0][1])}" x2="${n(q[2][0])}" y2="${n(q[2][1])}"/><line class="thin" x1="${n(q[1][0])}" y1="${n(q[1][1])}" x2="${n(q[3][0])}" y2="${n(q[3][1])}"/>`;
      if (it.appliance === 'range') for (const [a, b] of [[0.28, 0.3], [0.72, 0.3], [0.28, 0.7], [0.72, 0.7]]) { const c = at(f, p.x + p.w * a, d * b); g += `<circle class="thin" cx="${n(c[0])}" cy="${n(c[1])}" r="${n(Math.min(p.w, d) * 0.14)}"/>`; }
      if (hasSink(it)) { const sw = Number(it.sinkW) > 0 ? sinkWidth(it) : p.w - 8, mx = p.x + p.w / 2; g += onWallRect('sink', f, mx - sw / 2, mx + sw / 2, 3, d - 3.5, 2.5); }
      if (it.kind === 'closet' && (it.style === 'double-hang' || it.style === 'long-hang')) { const a = at(f, p.x + 1, d / 2), b = at(f, p.x + p.w - 1, d / 2); g += `<line class="rod" x1="${n(a[0])}" y1="${n(a[1])}" x2="${n(b[0])}" y2="${n(b[1])}"/>`; }
      if (it.kind === 'appliance') { const c = at(f, p.x + p.w / 2, d / 2); g += `<text class="lab" x="${n(c[0])}" y="${n(c[1] + (it.appliance === 'range' ? 0 : 0))}" font-size="${n(Math.min(0.065 * k, p.w / 6))}">${e(code(it) === 'REFRIGERATOR' ? 'REF' : code(it) === 'DISHWASHER' ? 'DW' : code(it))}</text>`; }
      const num = tags.get(it.id);
      const tp = at(f, p.x + p.w / 2, up ? Math.min(d, 12) * 0.45 : Math.max(d * 0.68, 14));
      if (num && it.kind !== 'filler' && it.kind !== 'panel') g += tag(tp[0], tp[1], num, k);
      pieces.push({ z: up ? 2 : 1, s: `<g data-id="${it.id}"${sel === it.id ? ' class="sel"' : ''}>${g}</g>` });
    }
  }
  // dotted: the floor that has to stay open — door swings, drawers pulled out, clothes on the rods
  let clr = '';
  const zs = clear ? clearances(D) : [];
  for (const z of zs) {
    const f = frames.get(z.wall.id);
    if (z.type === 'door') {
      const hs = z.hinge === 'R' ? z.s1 : z.s0, os = z.hinge === 'R' ? z.s0 : z.s1, r = z.t1 - z.t0;
      const hp = at(f, hs, z.t0), tip = at(f, hs, z.t1), end = at(f, os, z.t0);
      [tip, end].forEach(grow);
      clr += `<path class="clr" d="M${n(hp[0])} ${n(hp[1])} L${n(tip[0])} ${n(tip[1])} A${n(r)} ${n(r)} 0 0 ${z.hinge === 'R' ? 0 : 1} ${n(end[0])} ${n(end[1])}"/>`;
    } else clr += quad('clr', f, z.s0, z.s1, z.type === 'hang' ? z.p.d : z.t0, z.t1);
  }
  // the corners: every one in the editor (click to change it), the ones that aren't square on paper
  let ang = '';
  const cc = closingCorner(D);
  chained.forEach((w, i) => {
    const last = i === chained.length - 1, nx = last ? chained[0] : chained[i + 1];
    if (last && !cc) return; // the last wall of an open room: no corner after it
    const a = last ? cc.angle : cornerAngle(w), side = last ? cc.side : w.corner, square = Math.abs(a - 90) < 0.01;
    if (square && !corners) return;
    if (a >= 179.9 && (!corners || w.doorway || nx.doorway)) return; // a straight run: a doorway, or a split wall on paper
    const f = frames.get(w.id), f2 = frames.get(nx.id), c = at(f, Number(w.length) || 0, 0);
    let bis = [f.n[0] + f2.n[0], f.n[1] + f2.n[1]]; const bl = Math.hypot(...bis);
    bis = bl < 1e-6 ? [f.n[0], f.n[1]] : [bis[0] / bl, bis[1] / bl];
    const rr = 0.3 * k, lp = [c[0] + bis[0] * 0.5 * k, c[1] + bis[1] * 0.5 * k], back = [-f.u[0], -f.u[1]];
    let g = '';
    if (!square && side !== 'left' && a < 179.5) {
      const p0 = [c[0] + back[0] * rr, c[1] + back[1] * rr], p1 = [c[0] + f2.u[0] * rr, c[1] + f2.u[1] * rr];
      g += `<path class="angarc" d="M${n(p0[0])} ${n(p0[1])} A${n(rr)} ${n(rr)} 0 0 ${back[0] * bis[1] - back[1] * bis[0] > 0 ? 1 : 0} ${n(p1[0])} ${n(p1[1])}"/>`;
    }
    const label = `${+a.toFixed(1)}°`, bw = Math.max(0.3 * k, label.length * 0.055 * k);
    g += `<rect class="ang" x="${n(lp[0] - bw / 2)}" y="${n(lp[1] - 0.075 * k)}" width="${n(bw)}" height="${n(0.15 * k)}" rx="${n(0.075 * k)}"${corner === w.id ? ' style="fill:#f6e7d6;stroke-width:1.4"' : ''}/><text class="angt" x="${n(lp[0])}" y="${n(lp[1])}" font-size="${n(0.085 * k)}">${e(label)}</text>`;
    ang += corners ? `<g data-corner="${w.id}"><title>Corner of ${w.doorway ? 'the doorway' : `wall ${e(w.name)}`} and ${nx.doorway ? 'the doorway' : `wall ${e(nx.name)}`}. Click to change the angle.</title>${g}</g>` : g;
  });
  s = pieces.filter((q) => q.z === 0).map((q) => q.s).join('') + s + clr + pieces.filter((q) => q.z === 1).map((q) => q.s).join('') + pieces.filter((q) => q.z === 2).map((q) => q.s).join('') + ang;
  if(grid)s+=gridPlan(D,k,sel);
  // Preserve legible labels after rotating the plan. Dimension numbers stay
  // parallel to their wall and never upside down; names/tags stay upright.
  if (Math.abs(rotD) > 0.001) s=s.replace(/<text\b([^>]*)>/g,(whole,attrs)=>{
    const px=attrs.match(/\bx="([^"]+)"/),py=attrs.match(/\by="([^"]+)"/);if(!px||!py)return whole;
    const rotation=attrs.match(/\btransform="rotate\(([-+\d.]+)[^)]*\)"/);if(attrs.includes('transform=')&&!rotation)return whole;
    const isDimension=/class="dt"/.test(attrs);let absolute=isDimension?rotD+Number(rotation?.[1]||0):0;
    if(isDimension){while(absolute>=90)absolute-=180;while(absolute< -90)absolute+=180;}
    const local=absolute-rotD,clean=attrs.replace(/\s+transform="rotate\([^)]*\)"/,'');
    return `<text${clean}${Math.abs(local)>0.001?` transform="rotate(${+local.toFixed(4)} ${px[1]} ${py[1]})"`:''}>`;
  });
  s = `<g class="plan-rot"${rotD ? ` transform="rotate(${+rotD.toFixed(4)})"` : ''}><g${pre ? ` transform="${pre}"` : ''}>${s}</g></g>`;
  if (!Number.isFinite(bb.x0)) { bb.x0 = 0; bb.y0 = 0; bb.x1 = 120; bb.y1 = 120; }
  const m = 0.95 * k;
  const vb = [bb.x0 - m, bb.y0 - m, bb.x1 - bb.x0 + 2 * m, bb.y1 - bb.y0 + 2 * m];
  if (zs.length) {
    // the key, under the plan
    const fs = 0.085 * k, y = vb[1] + vb[3] + 0.1 * k, x = vb[0] + 0.3 * k;
    s += `<line class="clr" x1="${n(x)}" y1="${n(y)}" x2="${n(x + 0.5 * k)}" y2="${n(y)}"/><text class="clrt" x="${n(x + 0.6 * k)}" y="${n(y)}" font-size="${n(fs)}" style="text-anchor:start;dominant-baseline:central">KEEP CLEAR (DOORS, DRAWERS, HANGING)</text>`;
    vb[3] += 0.3 * k;
  }
  return { svg: wrap(vb, s, k), w: vb[2], h: vb[3] };
}
/* A dimension parallel to a wall, t out from its inside face (negative = outside). */
function dimLine(f, s0, s1, t, et, k, label) {
  const a = at(f, s0, t), b = at(f, s1, t), ea = at(f, s0, et), eb = at(f, s1, et);
  const tk = 0.05 * k;
  let s = `<line class="dim" x1="${n(a[0])}" y1="${n(a[1])}" x2="${n(b[0])}" y2="${n(b[1])}"/>`;
  s += `<line class="dim" x1="${n(ea[0])}" y1="${n(ea[1])}" x2="${n(at(f, s0, t - 0.05 * k * Math.sign(t - et))[0])}" y2="${n(at(f, s0, t - 0.05 * k * Math.sign(t - et))[1])}"/>`;
  s += `<line class="dim" x1="${n(eb[0])}" y1="${n(eb[1])}" x2="${n(at(f, s1, t - 0.05 * k * Math.sign(t - et))[0])}" y2="${n(at(f, s1, t - 0.05 * k * Math.sign(t - et))[1])}"/>`;
  for (const p of [a, b]) s += `<line class="tick" x1="${n(p[0] - tk / 2)}" y1="${n(p[1] + tk / 2)}" x2="${n(p[0] + tk / 2)}" y2="${n(p[1] - tk / 2)}"/>`;
  const c = at(f, (s0 + s1) / 2, t);
  // the figure sits on the far side of the line from the wall, turned to read along it
  let deg = (Math.atan2(f.u[1], f.u[0]) * 180) / Math.PI;
  while (deg >= 90) deg -= 180;
  while (deg < -90) deg += 180;
  const side = Math.sign(t - et) || 1, tp = at(f, (s0 + s1) / 2, t + side * 0.08 * k), cx = tp[0], cy = tp[1];
  void c;
  s += `<text class="dt" style="dominant-baseline:central" x="${n(cx)}" y="${n(cy)}" font-size="${n(0.1 * k)}"${Math.abs(deg) > 0.01 ? ` transform="rotate(${+deg.toFixed(3)} ${n(cx)} ${n(cy)})"` : ''}>${e(label)}</text>`;
  return s;
}

/* ---- 3D ---------------------------------------------------------------------------- */
/* An axonometric view from above one of the room's four diagonals — the one
   that shows the most cabinet fronts. Boxes are painted far to near. */
export function view3d(D, { k = 24, sel = null, turn = null, grid = false } = {}) {
  const frames = wallFrames(D), S = D.shop;
  const boxes = [], walls = [];
  // each box keeps its outline (q) and its bounds (the rest of r)
  const Q = (f, s0, s1, t0, t1) => ({ ...planRect(f, s0, s1, t0, t1), q: planQuad(f, s0, s1, t0, t1) });
  const B = (q) => ({ x0: Math.min(...q.map((c) => c[0])), y0: Math.min(...q.map((c) => c[1])), x1: Math.max(...q.map((c) => c[0])), y1: Math.max(...q.map((c) => c[1])), q });
  const toeRuns = cornerToes(D);
  for (const w of D.walls) {
    const f = frames.get(w.id), lay = layoutWall(w, D);
    if (w.kind === 'wall') walls.push({ w, f });
    for (const c of counterRuns(lay, D, w)) boxes.push({ r: Q(f, c.x0, c.x1, 0, c.d), z0: c.top, z1: c.top + c.t, cls: 'ct', f });
    for (const o of w.obstacles || []) if (['soffit', 'chase', 'other'].includes(o.type) && Number(o.depth) > 1) boxes.push({ r: Q(f, Number(o.from) || 0, (Number(o.from) || 0) + (Number(o.width) || 0), 0, Number(o.depth)), z0: Number(o.elev) || 0, z1: (Number(o.elev) || 0) + (Number(o.height) || 0), cls: 'app', f });
    for (const p of lay) {
      const it = p.it; if (it.kind === 'gap' || p.w <= 0) continue;
      const d = Math.max(p.d, 0.75);
      if (it.style === 'bridge') {
        const cp = closetParts(it, D), z0 = p.y + Math.min(...cp.shelves), tn = cornerTurn(w, p, D);
        boxes.push({ r: Q(f, p.x, p.x + p.w, 0, d), z0, z1: z0 + (cp.shelves.length > 1 ? Math.max(...cp.shelves) - Math.min(...cp.shelves) : 0) + S.t, cls: 'toe', f, id: it.id });
        if (tn) boxes.push({ r: Q(frames.get(tn.to.id), tn.s0, tn.s1, 0, d), z0, z1: z0 + (cp.shelves.length > 1 ? Math.max(...cp.shelves) - Math.min(...cp.shelves) : 0) + S.t, cls: 'toe', f: frames.get(tn.to.id), id: it.id });
        continue;
      }
      if (openPantry(it)) {
        const cp = closetParts(it, D), tn = cornerTurn(w, p, D), fn = tn ? frames.get(tn.to.id) : null, Lw = Number(w.length) || 0, left = tn?.hand === 'left';
        const [a0, a1] = tn ? (left ? [0, p.x + p.w] : [p.x, Lw]) : [p.x, p.x + p.w];
        for (const sh of cp.shelves) {
          boxes.push({ r: Q(f, a0, a1, 0, d), z0: p.y + sh, z1: p.y + sh + S.t, cls: 'toe', f, id: it.id });
          if (tn) boxes.push({ r: Q(fn, tn.s0, tn.s1, 0, d), z0: p.y + sh, z1: p.y + sh + S.t, cls: 'toe', f: fn, id: it.id });
        }
        // front supports, floor to the top shelf
        const ps = pantryPosts(it, p, tn, D), topZ = p.y + Math.max(...cp.shelves) + S.t;
        for (const c of ps.here) boxes.push({ r: Q(f, c - POST / 2, c + POST / 2, d - POST, d), z0: p.y, z1: topZ, cls: 'toe', f, id: it.id });
        for (const c of ps.leg) boxes.push({ r: Q(fn, c - POST / 2, c + POST / 2, d - POST, d), z0: p.y, z1: topZ, cls: 'toe', f: fn, id: it.id });
        continue;
      }
      if (it.style === 'supports') { const sp = supportParts(it); for (const yy of sp.ys) boxes.push({ r: Q(f, p.x, p.x + p.w, 0, d), z0: p.y + yy, z1: p.y + yy + sp.T, cls: 'toe', f, id: it.id }); continue; }
      const toe = toeHeight(it, D);
      const cg = isCornerCab(it) ? cornerGeom(w, p, D, frames) : null;
      if (cg) {
        // a corner cabinet: one box, its outline round the corner
        if (toe) boxes.push({ r: B(cg.outline(d - S.toeD)), z0: p.y, z1: p.y + toe, cls: 'toe', f, id: it.id });
        boxes.push({ r: B(cg.outline()), z0: p.y + toe, z1: p.y + p.h, cls: 'cab', f, p, id: it.id, toe, corner: cg });
        continue;
      }
      const tn = cornerTurn(w, p, D);
      if (tn) { const fn = frames.get(tn.to.id); boxes.push({ r: Q(fn, tn.s0, tn.s1, 0, d), z0: p.y, z1: p.y + p.h, cls: 'cab', f: fn, id: it.id }); }
      if (toe) boxes.push({ r: Q(f, p.x, p.x + p.w, 0, d - S.toeD), z0: p.y, z1: p.y + toe, cls: 'toe', f, id: it.id });
      for (const g of toeRuns.get(it.id) || []) boxes.push({ r: Q(f, g.s0, g.s1, g.t - S.t, g.t), z0: p.y, z1: p.y + S.toeH, cls: 'toe', f, id: it.id });
      boxes.push({ r: Q(f, p.x, p.x + p.w, 0, d), z0: p.y + toe, z1: p.y + p.h, cls: it.kind === 'appliance' ? 'app' : 'cab', f, p, id: it.id, toe });
    }
  }
  // camera: pick the diagonal seeing most fronts (weighted by width)
  const diag = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([a, b]) => [a / Math.SQRT2, b / Math.SQRT2]);
  let cam = diag[0];
  if (turn !== null && turn !== undefined) cam = diag[((turn % 4) + 4) % 4];
  else {
    let best = -1;
    for (const c of diag) {
      const score = boxes.filter((b) => b.p).reduce((a, b) => a + (b.f.n[0] * c[0] + b.f.n[1] * c[1] > 0 ? b.p.w : 0), 0);
      if (score > best) { best = score; cam = c; }
    }
  }
  const rv = [cam[1], -cam[0]]; // screen right
  const cosE = Math.cos(Math.PI / 6), sinE = Math.sin(Math.PI / 6);
  const P = (x, y, z) => { const dep = x * cam[0] + y * cam[1]; return [x * rv[0] + y * rv[1], -z * cosE + dep * sinE]; };
  const depth = (x, y) => x * cam[0] + y * cam[1];
  let s = '';
  const allPts = [];
  const poly = (cls, ps) => { const q = ps.map((p) => P(...p)); allPts.push(...q); return `<polygon class="${cls}" points="${pts(q)}"/>`; };
  // walls that face the camera are behind everything
  for (const { w, f } of walls) {
    if (f.n[0] * cam[0] + f.n[1] * cam[1] <= 0) continue;
    const L = Number(w.length) || 0;
    const A = at(f, 0, 0), B = at(f, L, 0);
    s += poly('f-wall', [[A[0], A[1], 0], [B[0], B[1], 0], ...ceilingLine(w, D).reverse().map(([x, h]) => { const q = at(f, x, 0); return [q[0], q[1], h]; })]);
    for (const o of w.openings || []) {
      const a = at(f, Number(o.from) || 0, 0.1), b = at(f, (Number(o.from) || 0) + (Number(o.width) || 0), 0.1);
      const z0 = o.type === 'window' ? Number(o.sill) || 0 : 0, z1 = z0 + (Number(o.height) || 0);
      s += poly(o.type === 'window' ? 'f-win' : 'f-wall', [[a[0], a[1], z0], [b[0], b[1], z0], [b[0], b[1], z1], [a[0], a[1], z1]]);
    }
  }
  // floor footprint outline of the chained walls
  const chain = D.walls.filter((w) => w.kind !== 'island');
  if (chain.length) {
    const fl = chain.map((w) => at(frames.get(w.id), 0, 0));
    const lastW = chain[chain.length - 1]; fl.push(at(frames.get(lastW.id), Number(lastW.length) || 0, 0));
    s += `<polyline class="hid" points="${pts(fl.map(([x, y]) => P(x, y, 0)))}"/>`;
  }
  // paint far to near. Which of two boxes goes first only means something where they overlap on screen, so this
  // has to be an order over the whole set, not a sort: a sort's comparison isn't transitive and left a toe on top
  // of its cabinet and a cabinet on top of its counter. Two boxes are ordered by a plane between them: a side of
  // either outline that has the other wholly beyond it, or else one sitting wholly above the other.
  const zone = (b) => { const c = b.r.q.flatMap(([x, y]) => [P(x, y, b.z0), P(x, y, b.z1)]); return { x0: Math.min(...c.map((q) => q[0])), x1: Math.max(...c.map((q) => q[0])), y0: Math.min(...c.map((q) => q[1])), y1: Math.max(...c.map((q) => q[1])) }; };
  const firstOf = (a, b) => { // -1: a before b; 1: b before a; 0: no plane between them
    for (const q of [a.r.q, b.r.q]) for (let i = 0; i < q.length; i++) {
      const u = q[i], v = q[(i + 1) % q.length], L = Math.hypot(v[0] - u[0], v[1] - u[1]); if (L < 1e-6) continue;
      const nx = (v[1] - u[1]) / L, ny = -(v[0] - u[0]) / L, c = nx * cam[0] + ny * cam[1]; if (Math.abs(c) < 1e-6) continue;
      const on = (r) => r.q.map((g) => g[0] * nx + g[1] * ny), A = on(a.r), Bb = on(b.r);
      if (Math.max(...A) <= Math.min(...Bb) + 0.01) return c > 0 ? -1 : 1;
      if (Math.max(...Bb) <= Math.min(...A) + 0.01) return c > 0 ? 1 : -1;
    }
    if (a.z1 <= b.z0 + 0.01) return -1;
    if (b.z1 <= a.z0 + 0.01) return 1;
    return 0;
  };
  const keyed = boxes.map((b) => ({ b, k: depth((b.r.x0 + b.r.x1) / 2, (b.r.y0 + b.r.y1) / 2), z: zone(b), after: new Set(), holds: 0 }));
  keyed.forEach((m, i) => { for (const n of keyed.slice(i + 1)) {
    if (Math.min(m.z.x1, n.z.x1) - Math.max(m.z.x0, n.z.x0) <= 0.01 || Math.min(m.z.y1, n.z.y1) - Math.max(m.z.y0, n.z.y0) <= 0.01) continue;
    const o = firstOf(m.b, n.b);
    if (o < 0) { m.after.add(n); n.holds++; } else if (o > 0) { n.after.add(m); m.holds++; }
  } });
  // among those free to go, far first; a loop (three boxes each hiding the next) gives way at its farthest
  const byDepth = (a, b) => a.k - b.k || a.b.z0 - b.b.z0, left = new Set(keyed), order = [];
  while (left.size) {
    const all = [...left], free = all.filter((m) => m.holds === 0), m = (free.length ? free : all).sort(byDepth)[0];
    left.delete(m); order.push(m.b);
    for (const n of m.after) if (left.has(n)) n.holds--;
  }
  boxes.splice(0, boxes.length, ...order);
  for (const b of boxes) {
    const q = b.r.q, z0 = b.z0, z1 = b.z1;
    const tone = b.cls === 'ct' ? ['f-ctt', 'f-ct', 'f-ct'] : b.cls === 'app' ? ['f-app', 'f-app', 'f-app'] : b.cls === 'toe' ? ['f-b', 'f-b', 'f-b'] : ['f-top', 'f-a', 'f-b'];
    let g = '';
    // the vertical faces toward the camera, shaded by the way they face, far ones first (an L-shaped outline
    // hides part of itself); outward is found from the way the outline runs round
    const area = q.reduce((a, p, i) => { const c = q[(i + 1) % q.length]; return a + p[0] * c[1] - c[0] * p[1]; }, 0), sgn = area >= 0 ? 1 : -1;
    const sides = [];
    for (let i = 0; i < q.length; i++) {
      const a = q[i], c = q[(i + 1) % q.length], L = Math.hypot(c[0] - a[0], c[1] - a[1]); if (L < 1e-6) continue;
      const nx = (sgn * (c[1] - a[1])) / L, ny = (-sgn * (c[0] - a[0])) / L;
      if (nx * cam[0] + ny * cam[1] <= 1e-6) continue;
      sides.push({ k: depth((a[0] + c[0]) / 2, (a[1] + c[1]) / 2), s: poly(Math.abs(nx) >= Math.abs(ny) ? tone[1] : tone[2], [[a[0], a[1], z0], [c[0], c[1], z0], [c[0], c[1], z1], [a[0], a[1], z1]]) });
    }
    g += sides.sort((a, b) => a.k - b.k).map((x) => x.s).join('');
    g += poly(tone[0], q.map(([x, y]) => [x, y, z1]));
    // a corner cabinet's fronts, each on its own face, when the camera sees it
    if (b.corner) {
      const Fs = cornerFaces(b.p.it, D, b.corner);
      b.corner.faces(b.corner.d + 0.05).forEach((fc, i) => {
        if (fc.f.n[0] * cam[0] + fc.f.n[1] * cam[1] <= 1e-6) return;
        const onFace = (sx, sz) => { const c = at(fc.f, sx, 0); return P(c[0], c[1], b.p.y + sz); };
        const rect = (cls, x, y, w, h) => `<polygon class="${cls}" points="${pts([onFace(x, y), onFace(x + w, y), onFace(x + w, y + h), onFace(x, y + h)])}"/>`;
        const F = Fs[i].F;
        for (const m of F.frame) g += rect('f-fr', m.x, m.y, m.w, m.h);
        for (const fr of F.fronts) {
          if (fr.type === 'open') { g += rect('f-b', fr.x, fr.y, fr.w, fr.h); continue; }
          g += rect(fr.glass || fr.mesh ? 'f-win' : 'f-fr', fr.x, fr.y, fr.w, fr.h);
          const inset = Math.min(2.25, fr.w / 5, fr.h / 5);
          if (fr.type === 'door' && fr.h > 8 && !fr.glass && !fr.mesh) g += rect('f-fr', fr.x + inset, fr.y + inset, fr.w - 2 * inset, fr.h - 2 * inset);
        }
      });
    }
    // fronts on the face toward the room, when the camera sees it
    else if (b.p && b.cls === 'cab' && b.f.n[0] * cam[0] + b.f.n[1] * cam[1] > 0) {
      const it = b.p.it, f = b.f, d = Math.max(b.p.d, 0.75) + 0.05;
      const onFace = (sx, sz) => { const q = at(f, b.p.x + sx, d); return P(q[0], q[1], b.p.y + sz); };
      const rect = (cls, x, y, w, h) => `<polygon class="${cls}" points="${pts([onFace(x, y), onFace(x + w, y), onFace(x + w, y + h), onFace(x, y + h)])}"/>`;
      if (it.kind === 'closet') {
        const cp = closetParts(it, D);
        for (const sh of cp.shelves) g += `<polyline class="f-fr" points="${pts([onFace(S.t, sh), onFace(b.p.w - S.t, sh)])}"/>`;
        for (const r of cp.rods) g += `<polyline class="f-fr" style="stroke-width:1.6" points="${pts([onFace(S.t, r), onFace(b.p.w - S.t, r)])}"/>`;
        for (const dr of cp.drawers) g += rect('f-fr', dr.x, dr.y, dr.w, dr.h);
      } else if (it.kind !== 'filler' && it.kind !== 'panel') {
        const F = fronts(it, D);
        for (const m of F.frame) g += rect('f-fr', m.x, m.y, m.w, m.h);
        for (const fr of F.fronts) {
          if (fr.type === 'open') { g += rect('f-b', fr.x, fr.y, fr.w, fr.h); continue; }
          g += rect(fr.glass || fr.mesh ? 'f-win' : 'f-fr', fr.x, fr.y, fr.w, fr.h);
          const inset = Math.min(2.25, fr.w / 5, fr.h / 5);
          if (fr.type === 'door' && fr.h > 8 && !fr.glass && !fr.mesh) g += rect('f-fr', fr.x + inset, fr.y + inset, fr.w - 2 * inset, fr.h - 2 * inset);
          if (fr.type === 'drawer') g += `<polyline class="f-fr" style="stroke-width:1.4" points="${pts([onFace(fr.x + fr.w / 2 - Math.min(3, fr.w / 6), fr.y + fr.h / 2), onFace(fr.x + fr.w / 2 + Math.min(3, fr.w / 6), fr.y + fr.h / 2)])}"/>`;
        }
      }
    }
    s += b.id ? `<g data-id="${b.id}"${sel === b.id ? ' class="sel"' : ''}>${g}</g>` : g;
  }
  if(grid){
    const project=v=>P(v[0],v[2],v[1]);
    const lines='';
    const labels=dimensions3d(D,sel).map(d=>mgDim(project(d.a),project(d.b),d.label,k,1.5)).join('');
    s+=mgWrap(lines,labels);
  }
  if (!allPts.length) allPts.push([0, 0], [100, 100]);
  const xs = allPts.map((p) => p[0]), ys = allPts.map((p) => p[1]);
  const m = 0.4 * k;
  const vb = [Math.min(...xs) - m, Math.min(...ys) - m, Math.max(...xs) - Math.min(...xs) + 2 * m, Math.max(...ys) - Math.min(...ys) + 2 * m];
  return { svg: wrap(vb, s, k), w: vb[2], h: vb[3] };
}

function wrap(vb, body, k) {
  return `<svg class="cab-svg" xmlns="http://www.w3.org/2000/svg" viewBox="${vb.map(n).join(' ')}" data-k="${n(k)}" preserveAspectRatio="xMidYMid meet"><style>${SVG_STYLE}</style>${body}</svg>`;
}
