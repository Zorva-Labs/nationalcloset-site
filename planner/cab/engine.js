/* The drawing engine: one room's walls, openings and cabinets, in inches.
   Everything the pictures and the lists need is computed here, so the editor,
   the print sheets and the 3D view can never disagree about a size.

   Conventions
   - Walls are entered clockwise, standing in the room: each wall is measured
     left to right as you face it, and "corner after" is the turn to the next
     wall (right = an inside corner, left = an outside corner / jog), and
     "angle" is that corner as an angle finder reads it (90 = square; 135 =
     a 45° wedge wall between two square walls; 180 = straight on).
   - Plan coordinates: x right, y down, origin at the inside face of the start
     of the first wall. The room is on the right-hand side of travel.
   - An item's x is its left edge from the wall's left end; blank = packed
     after the item before it in the same row.
   - Depth (d) is overall, doors included. Height (h) includes the toe kick. */
import { lookOf, resolveLook, pullSpots, DOOR_PULLS, DRAWER_PULLS, SINKS, FAUCETS } from './looks.js';

export const uid = () => Math.random().toString(36).slice(2, 9);

/* ---- numbers ------------------------------------------------------------ */
/* "34 1/2", "34-1/2", "34.5", "2' 10 1/2\"", "12'", "36in" → inches. */
export function parseDim(v) {
  if (v === null || v === undefined) return null;
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  let s = String(v).trim().toLowerCase().replace(/[”″]/g, '"').replace(/[’′]/g, "'").replace(/inches|inch|in\b/g, '"').replace(/feet|foot|ft\b/g, "'");
  // a fraction typed as one character (a phone keyboard's ½) reads as the words
  s = s.replace(/[½¼¾⅛⅜⅝⅞⅓⅔]/g, (c) => ` ${{ '½': '1/2', '¼': '1/4', '¾': '3/4', '⅛': '1/8', '⅜': '3/8', '⅝': '5/8', '⅞': '7/8', '⅓': '1/3', '⅔': '2/3' }[c]}`).replace(/\s+/g, ' ').trim();
  if (!s) return null;
  let total = 0, m;
  const fin = (n) => (Number.isFinite(n) ? n : null);
  if ((m = s.match(/^(-?\d+(?:\.\d+)?)\s*'\s*-?\s*(.*)$/))) { total += Number(m[1]) * 12; s = m[2].trim(); if (!s) return total; }
  s = s.replace(/"$/, '').trim();
  if ((m = s.match(/^(\d+)\s*[- ]\s*(\d+)\s*\/\s*(\d+)$/))) return Number(m[3]) ? fin(total + Number(m[1]) + Number(m[2]) / Number(m[3])) : null;
  if ((m = s.match(/^(\d+)\s*\/\s*(\d+)$/))) return Number(m[2]) ? fin(total + Number(m[1]) / Number(m[2])) : null;
  if ((m = s.match(/^-?(?:\d+\.?\d*|\.\d+)$/))) return fin(total + Number(s));
  return null;
}

/* 34.5 → 34 1/2, to the nearest 1/16. */
export function frac(v, { mark = false } = {}) {
  if (v === null || v === undefined || !Number.isFinite(v)) return '';
  const neg = v < 0; let n = Math.round(Math.abs(v) * 16);
  let whole = Math.floor(n / 16), rem = n % 16, den = 16;
  while (rem && rem % 2 === 0) { rem /= 2; den /= 2; }
  const s = `${neg ? '-' : ''}${whole || !rem ? whole : ''}${rem ? `${whole ? ' ' : ''}${rem}/${den}` : ''}`;
  return mark ? `${s}"` : s;
}
/* 144 → 12'-0"  (walls and ceilings). */
export function feet(v) {
  if (!Number.isFinite(v)) return '';
  const ft = Math.floor((v + 1 / 32) / 12), inch = v - ft * 12;
  return `${ft}'-${frac(Math.max(0, inch))}"`;
}
const r16 = (v) => Math.round(v * 16) / 16;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* ---- the catalog of things you can put on a wall -------------------------- */
/* kind decides the row and the drawing; style decides the fronts. Sizes are
   the usual US standards and every one of them can be changed per item. */
export const MAX_UNIT_WIDTH = 36;
export const AUTO_MIN_WIDTH = 12;
export const CLOSET_DRAWER_WIDTHS = [24, 28, 30];
export const CLOSET_DRAWER_HEIGHTS = [3.5, 5, 7, 10, 12];
export const storageUnit = it => ['base','wall','tall','closet'].includes(it.kind);
export const standardDrawer = it => it.kind === 'closet' && it.style === 'drawers';
export const maxUnitWidth = it => storageUnit(it) ? MAX_UNIT_WIDTH : 96;
export const standardWidth = (it, width) => standardDrawer(it)
  ? CLOSET_DRAWER_WIDTHS.filter(n => n <= Number(width)+0.0001).at(-1) ?? null
  : Math.min(Number(width), maxUnitWidth(it));
export const drawerBoxHeight = (it,D) => CLOSET_DRAWER_HEIGHTS.includes(Number(it.drawerBoxH)) ? Number(it.drawerBoxH) : Math.max(3,Math.floor((Math.max(4,Math.min(18,Number(it.drawerH)||10))-Number(D.shop.gap)-Number(D.shop.drawerTopClear))*2)/2);
function manufacturingIssues(it,D) {
  const out=[];
  if(storageUnit(it) && Number(it.w)>MAX_UNIT_WIDTH+0.01)out.push(['width',Number(it.w)-MAX_UNIT_WIDTH,'A storage unit may be at most 36″ wide. Split it into supported sections.']);
  if(storageUnit(it)&&(it.style==='corner'||isCornerCab(it))&&Number(it.leg??it.w)>MAX_UNIT_WIDTH+0.01)out.push(['return',Number(it.leg??it.w)-MAX_UNIT_WIDTH,'A corner return may be at most 36″.']);
  if(standardDrawer(it)){
    if(!CLOSET_DRAWER_WIDTHS.includes(Number(it.w)))out.push(['drawer-width',1+Math.min(...CLOSET_DRAWER_WIDTHS.map(n=>Math.abs(n-Number(it.w)))),'Closet drawer sections are available only in 24″, 28″ or 30″ widths.']);
    if((it.drawerBoxH!=null&&!CLOSET_DRAWER_HEIGHTS.includes(Number(it.drawerBoxH)))||!CLOSET_DRAWER_HEIGHTS.includes(drawerBoxHeight(it,D)))out.push(['drawer-height',1,'Choose a standard drawer box depth: 3½″, 5″, 7″, 10″ or 12″.']);
    const bankEnd=closetBottom(it,D)+closetBank(it,D)+Number(D.shop.t);
    if(bankEnd>Number(it.h)+0.01)out.push(['drawer-bank-height',bankEnd-Number(it.h),'These drawers do not fit vertically. Reduce the number or choose shallower drawers.']);
  }
  return out;
}
// Automatic closets prioritize usable hanging and shoe storage. A large
// closet has at least 16 feet of usable frontage and, if opposing runs exist,
// at least seven feet between those walls. Explicit manual choices stay free.
export function largeAutoCloset(D){
 const walls=D.walls.filter(w=>w.kind==='wall'&&!w.doorway&&!w.photoReturn&&Number(w.length)>=48);
 let frontage=0;
 for(const w of walls){
   const b=closetRunBounds(w,D,14),lo=b.start,hi=b.end;
   const spans=[...(w.openings||[]),...(w.obstacles||[])].map(o=>[Math.max(lo,Number(o.from)),Math.min(hi,Number(o.from)+Number(o.width))]).filter(q=>q[1]>q[0]).sort((a,b)=>a[0]-b[0]);
   let end=lo,blocked=0;for(const [a,b] of spans){blocked+=Math.max(0,b-Math.max(a,end));end=Math.max(end,b);}
   frontage+=Math.max(0,hi-lo-blocked);
 }
 // Reserve the perpendicular section depth plus the 10-inch corner gap.
 for(const w of walls){const next=roundNext(D,w),c=cornerAfter(D,w);if(walls.includes(next)&&c.side!=='left'&&c.angle<=150)frontage-=24;}
 if(frontage<192)return false;
 const f=wallFrames(D);
 for(let i=0;i<walls.length;i++)for(let j=i+1;j<walls.length;j++){
   const A=walls[i],B=walls[j],a=f.get(A.id),b=f.get(B.id);if(!a||!b||Math.min(A.length,B.length)<48)continue;
   const dot=a.n[0]*b.n[0]+a.n[1]*b.n[1];if(dot>-.99)continue;
   const dx=b.p[0]-a.p[0],dy=b.p[1]-a.p[1],distance=dx*a.n[0]+dy*a.n[1];
   if(distance>0&&distance<84)return false;
 }
 return true;
}
const OPEN_AUTO=['cl-double','cl-shoes','cl-long'];
const LARGE_AUTO=['cl-double','cl-shoes','cl-long','cl-double','cl-drawers','cl-long','cl-shoes','cl-tower-doors'];
// Split exact available frontage into practical widths, with narrower shoe
// towers between hanging sections. No sub-12-inch shelf or custom drawer.
export function autoClosetBays(span,{large=false,offset=0,face=false}={}){
 const width=Math.floor((Number(span)||0)*16+1e-8)/16;if(width<AUTO_MIN_WIDTH)return [];
 const pattern=large?LARGE_AUTO:OPEN_AUTO;
 let n=Math.max(Math.ceil(width/MAX_UNIT_WIDTH),width>=96?Math.ceil(width/32):width>=60?3:1);
 let keys=Array.from({length:n},(_,i)=>face?'cl-shoes':pattern[(offset+i)%pattern.length]);
 const limits=k=>k==='cl-drawers'?[24,24,30]:k==='cl-shoes'?[12,18,36]:k==='cl-tower-doors'?[18,24,36]:[18,30,36];
 if(keys.reduce((v,k)=>v+limits(k)[2],0)<width){keys.push(face?'cl-shoes':'cl-double');n++;}
 // In a tight span replace any oversized minimum with a useful shoe bay.
 let min=keys.reduce((v,k)=>v+limits(k)[0],0);
 for(let i=keys.length-1;i>=0&&min>width;i--){const old=limits(keys[i])[0];keys[i]='cl-shoes';min+=12-old;}
 while(keys.length&&min>width){min-=limits(keys.pop())[0];}
 const bays=keys.map(k=>({key:k,width:limits(k)[0]}));
 let left=r16(width-bays.reduce((v,b)=>v+b.width,0));
 for(const maxIndex of [1,2])for(const b of (maxIndex===1?bays:[...bays].sort((a,b)=>Number(a.key==='cl-shoes')-Number(b.key==='cl-shoes')))){
   if(b.key==='cl-drawers'){const next=CLOSET_DRAWER_WIDTHS.filter(n=>n<=Math.min(limits(b.key)[maxIndex],b.width+left)).at(-1)||b.width;left=r16(left-(next-b.width));b.width=next;}
   else{const add=Math.min(left,Math.max(0,limits(b.key)[maxIndex]-b.width));b.width=r16(b.width+add);left=r16(left-add);}
 }
 return bays.map(b=>[b.key,b.width]);
}
export const PRESETS = [
  { group: 'Base cabinets', items: [
    { key: 'base-door', label: 'Base, door(s) + drawer', kind: 'base', style: 'drawer-door', w: 18, h: 34.5, d: 24 },
    { key: 'base-doors', label: 'Base, full-height doors', kind: 'base', style: 'doors', w: 24, h: 34.5, d: 24 },
    { key: 'base-floor', label: 'Base, doors, the floor is the bottom (no toe kick)', kind: 'base', style: 'doors', w: 24, h: 34.5, d: 24, bottom: 'floor', construction: 'faceframe' },
    { key: 'base-slide', label: 'Base, sliding doors (on a track)', kind: 'base', style: 'doors', w: 36, h: 34.5, d: 24, doorType: 'slide' },
    { key: 'base-drawers', label: 'Drawer base', kind: 'base', style: 'drawers', w: 18, h: 34.5, d: 24, drawers: 3 },
    { key: 'sink', label: 'Sink base', kind: 'base', style: 'sink', w: 36, h: 34.5, d: 24 },
    { key: 'bar-sink', label: 'Bar sink base', kind: 'base', style: 'sink', w: 18, h: 34.5, d: 24, sinkW: 15 },
    { key: 'bar-open', label: 'Open bar (counter, open below)', kind: 'base', style: 'bar', w: 48, h: 34.5, d: 24 },
    { key: 'blind', label: 'Blind corner base', kind: 'base', style: 'blind', w: 42, h: 34.5, d: 24, blind: 24, blindSide: 'L' },
    { key: 'base-open', label: 'Open base (shelves)', kind: 'base', style: 'open', w: 18, h: 34.5, d: 24 },
  ] },
  { group: 'Wall cabinets', items: [
    { key: 'wall-30', label: 'Wall, 30" high', kind: 'wall', style: 'doors', w: 30, h: 30, d: 12 },
    { key: 'wall-36', label: 'Wall, 36" high', kind: 'wall', style: 'doors', w: 30, h: 36, d: 12 },
    { key: 'wall-slide', label: 'Wall, sliding glass doors', kind: 'wall', style: 'glass', w: 36, h: 30, d: 12, doorType: 'slide' },
    { key: 'wall-42', label: 'Wall, 42" high', kind: 'wall', style: 'doors', w: 30, h: 42, d: 12 },
    { key: 'wall-glass', label: 'Wall, glass doors', kind: 'wall', style: 'glass', w: 30, h: 36, d: 12 },
    { key: 'wall-spice', label: 'Spice rack, dowel rails', kind: 'wall', style: 'spice', w: 24, h: 30, d: 4 },
    { key: 'wall-open', label: 'Wall, open shelves', kind: 'wall', style: 'open', w: 30, h: 36, d: 12 },
    { key: 'wall-fridge', label: 'Over-the-fridge wall', kind: 'wall', style: 'doors', w: 36, h: 15, d: 24, elev: 72 },
    { key: 'shelf-supports', label: 'Shelves on supports (no box)', kind: 'wall', style: 'supports', w: 36, h: 30, d: 12, shelves: 3, support: 'brackets' },
  ] },
  { group: 'Upper cabinets (above the top, to the ceiling)', items: [
    { key: 'stack-doors', label: 'Upper, doors', kind: 'wall', stack: true, style: 'doors', w: 30, h: 12, d: 12 },
    { key: 'stack-glass', label: 'Upper, glass doors', kind: 'wall', stack: true, style: 'glass', w: 30, h: 12, d: 12 },
    { key: 'stack-open', label: 'Upper, open', kind: 'wall', stack: true, style: 'open', w: 30, h: 12, d: 12 },
    { key: 'stack-lift', label: 'Upper, lift-up door', kind: 'wall', stack: true, style: 'lift', w: 30, h: 12, d: 12 },
    { key: 'gap-stack', label: 'Open space (upper)', kind: 'gap', w: 12, h: 0, d: 0, row: 'stack' },
  ] },
  { group: 'Tall cabinets', items: [
    { key: 'pantry', label: 'Tall pantry', kind: 'tall', style: 'pantry', w: 24, h: 90, d: 24 },
    { key: 'oven', label: 'Tall oven cabinet', kind: 'tall', style: 'oven', w: 30, h: 90, d: 24 },
    { key: 'tall-open', label: 'Bookcase (open, full height)', kind: 'tall', style: 'open', w: 30, h: 90, d: 14 },
    { key: 'tall-lib', label: 'Bookcase, doors below', kind: 'tall', style: 'open', w: 30, h: 90, d: 14, fronts: 'lower' },
    { key: 'tall-hutch', label: 'Hutch (glass over doors)', kind: 'tall', style: 'hutch', w: 36, h: 90, d: 16 },
  ] },
  /* Each sits in an inside corner (the right one, or the left: Corner in its details) and runs W along its
     own wall and Leg along the wall round the corner. */
  { group: 'Corner cabinets (left or right corner)', items: [
    { key: 'corner-base', label: 'Corner base, L-shaped (pie-cut doors)', kind: 'base', style: 'corner', shape: 'pie', w: 36, leg: 36, h: 34.5, d: 24 },
    { key: 'corner-susan', label: 'Lazy susan corner base', kind: 'base', style: 'corner', shape: 'pie', susan: 'yes', w: 36, leg: 36, h: 34.5, d: 24 },
    { key: 'corner-diag', label: 'Corner base, diagonal door', kind: 'base', style: 'corner', shape: 'diagonal', w: 36, leg: 36, h: 34.5, d: 24 },
    { key: 'corner-sink', label: 'Corner sink base (diagonal)', kind: 'base', style: 'corner-sink', shape: 'diagonal', w: 42, leg: 42, h: 34.5, d: 24 },
    { key: 'corner-base-open', label: 'Corner open shelves (base)', kind: 'base', style: 'corner-open', shape: 'diagonal', w: 36, leg: 36, h: 34.5, d: 24 },
    { key: 'corner-floor', label: 'Corner base, L-shaped, the floor is the bottom (no toe kick)', kind: 'base', style: 'corner', shape: 'pie', w: 36, leg: 36, h: 34.5, d: 24, bottom: 'floor', construction: 'faceframe' },
    { key: 'corner-wall', label: 'Corner wall cabinet, diagonal door', kind: 'wall', style: 'corner', shape: 'diagonal', w: 24, leg: 24, h: 30, d: 12 },
    { key: 'corner-wall-pie', label: 'Corner wall cabinet, L-shaped (pie-cut doors)', kind: 'wall', style: 'corner', shape: 'pie', w: 24, leg: 24, h: 30, d: 12 },
    { key: 'corner-wall-open', label: 'Corner open shelves (wall)', kind: 'wall', style: 'corner-open', shape: 'diagonal', w: 24, leg: 24, h: 30, d: 12 },
    { key: 'corner-stack', label: 'Corner upper (above the top, diagonal)', kind: 'wall', stack: true, style: 'corner', shape: 'diagonal', w: 24, leg: 24, h: 12, d: 12 },
    { key: 'corner-tower', label: 'Corner tower (tall, diagonal doors)', kind: 'tall', style: 'corner', shape: 'diagonal', w: 36, leg: 36, h: 90, d: 24 },
    { key: 'corner-tower-open', label: 'Corner open tower (tall shelves)', kind: 'tall', style: 'corner-open', shape: 'diagonal', w: 24, leg: 24, h: 90, d: 14 },
  ] },
  { group: 'Desk, vanity & built-ins', items: [
    { key: 'desk-drawers', label: 'Desk drawer bank', kind: 'base', style: 'drawers', w: 18, h: 28.5, d: 24, drawers: 3 },
    { key: 'desk-file', label: 'File drawer base', kind: 'base', style: 'drawers', w: 18, h: 28.5, d: 24, drawers: 2 },
    { key: 'desk-knee', label: 'Knee space (pencil drawer)', kind: 'base', style: 'knee', w: 30, h: 28.5, d: 24 },
    { key: 'desk-hutch', label: 'Hutch over the desk (doors)', kind: 'wall', style: 'doors', w: 30, h: 30, d: 12, elev: 48 },
    { key: 'desk-shelf', label: 'Open shelves over the desk', kind: 'wall', style: 'open', w: 30, h: 30, d: 12, elev: 48 },
    { key: 'vanity-drawers', label: 'Vanity drawer bank', kind: 'base', style: 'drawers', w: 18, h: 28.5, d: 21, drawers: 4 },
    { key: 'bath-drawers', label: 'Bathroom vanity drawer bank', kind: 'base', style: 'drawers', w: 18, h: 34.5, d: 21, drawers: 4 },
    { key: 'bath-sink', label: 'Bathroom vanity sink base', kind: 'base', style: 'sink', w: 30, h: 34.5, d: 21, sinkW: 20 },
    { key: 'vanity-mirror', label: 'Vanity mirror', kind: 'wall', style: 'mirror', w: 30, h: 36, d: 1, elev: 40 },
    { key: 'fp-base', label: 'Fireplace side base (doors)', kind: 'base', style: 'doors', w: 36, h: 30, d: 16 },
    { key: 'fp-shelves', label: 'Fireplace side shelves (to the ceiling)', kind: 'wall', style: 'open', w: 36, h: 60, d: 12, elev: 31.5 },
    { key: 'bench', label: 'Bench / window seat (drawers)', kind: 'base', style: 'drawers', w: 36, h: 17, d: 18, drawers: 1 },
    { key: 'media-base', label: 'Media base (doors)', kind: 'base', style: 'doors', w: 30, h: 24.5, d: 20 },
    { key: 'media-tower', label: 'Shelf tower on a base (doors optional)', kind: 'wall', style: 'open', w: 24, h: 58, d: 14, elev: 26 },
    { key: 'media-shelf', label: 'Shelf across the top (on cleats)', kind: 'wall', style: 'supports', support: 'cleats', w: 60, h: 1, d: 14, elev: 83, shelves: 1 },
  ] },
  { group: 'Appliances', items: [
    { key: 'range', label: 'Range', kind: 'appliance', appliance: 'range', w: 30, h: 36, d: 25 },
    { key: 'fridge', label: 'Refrigerator', kind: 'appliance', appliance: 'fridge', w: 36, h: 70, d: 30 },
    { key: 'dw', label: 'Dishwasher', kind: 'appliance', appliance: 'dw', w: 24, h: 34.5, d: 24 },
    { key: 'hood', label: 'Hood', kind: 'appliance', appliance: 'hood', w: 30, h: 18, d: 20, elev: 66 },
    { key: 'micro', label: 'Over-the-range microwave', kind: 'appliance', appliance: 'micro', w: 30, h: 16, d: 15, elev: 66 },
    { key: 'cooktop', label: 'Cooktop (on a base)', kind: 'appliance', appliance: 'cooktop', w: 36, h: 34.5, d: 24 },
    { key: 'fridgecol', label: 'Refrigerator column', kind: 'appliance', appliance: 'fridgecol', w: 30, h: 84, d: 25 },
    { key: 'freezer', label: 'Freezer column', kind: 'appliance', appliance: 'freezer', w: 24, h: 84, d: 25 },
    { key: 'wine', label: 'Wine fridge', kind: 'appliance', appliance: 'wine', w: 24, h: 34.5, d: 24 },
    { key: 'beverage', label: 'Beverage center', kind: 'appliance', appliance: 'beverage', w: 24, h: 34.5, d: 24 },
    { key: 'ice', label: 'Ice maker', kind: 'appliance', appliance: 'ice', w: 15, h: 34.5, d: 24 },
    { key: 'compactor', label: 'Trash compactor', kind: 'appliance', appliance: 'compactor', w: 15, h: 34.5, d: 24 },
    { key: 'app-microdrawer', label: 'Microwave drawer (in a base)', kind: 'base', style: 'micro-drawer', w: 30, h: 34.5, d: 24 },
    { key: 'app-oven', label: 'Wall oven (in a tall cabinet)', kind: 'tall', style: 'oven', w: 30, h: 90, d: 24 },
    { key: 'app-double', label: 'Double wall oven (tall cabinet)', kind: 'tall', style: 'double-oven', w: 30, h: 90, d: 24 },
    { key: 'app-combo', label: 'Oven + microwave combo (tall cabinet)', kind: 'tall', style: 'oven-micro', w: 30, h: 90, d: 24 },
    { key: 'app-coffee', label: 'Oven + built-in coffee maker (tall)', kind: 'tall', style: 'oven-coffee', w: 30, h: 90, d: 24 },
    { key: 'app-warming', label: 'Oven + warming drawer (tall cabinet)', kind: 'tall', style: 'oven-warming', w: 30, h: 90, d: 24 },
    { key: 'app-micro-wall', label: 'Built-in microwave (in a wall cabinet)', kind: 'wall', style: 'micro', w: 30, h: 30, d: 15 },
    { key: 'washer', label: 'Washer (front load)', kind: 'appliance', appliance: 'washer', w: 27, h: 39, d: 32 },
    { key: 'dryer', label: 'Dryer (front load)', kind: 'appliance', appliance: 'dryer', w: 27, h: 39, d: 32 },
    { key: 'washer-top', label: 'Washer (top load)', kind: 'appliance', appliance: 'washertop', w: 27, h: 42, d: 28 },
    { key: 'dryer-top', label: 'Dryer (to pair with a top-load washer)', kind: 'appliance', appliance: 'dryertop', w: 27, h: 42, d: 28 },
    { key: 'stack-front', label: 'Stacked washer & dryer (front load)', kind: 'appliance', appliance: 'stack', w: 27, h: 77, d: 32 },
    { key: 'stack-top', label: 'Stacked laundry center (top-load washer)', kind: 'appliance', appliance: 'laundrycenter', w: 27, h: 75, d: 31 },
    { key: 'app-other', label: 'Other appliance', kind: 'appliance', appliance: 'other', w: 24, h: 34.5, d: 24 },
  ] },
  { group: 'Closet sections', items: [
    { key: 'cl-double', label: 'Double hang', kind: 'closet', style: 'double-hang', w: 36, h: 84, d: 14 },
    { key: 'cl-long', label: 'Long hang', kind: 'closet', style: 'long-hang', w: 30, h: 84, d: 14 },
    { key: 'cl-shelves', label: 'Shelf tower', kind: 'closet', style: 'shelves', w: 24, h: 84, d: 14, shelves: 5 },
    { key: 'cl-drawers', label: 'Drawers + shelves', kind: 'closet', style: 'drawers', w: 24, h: 84, d: 14, drawers: 4 },
    { key: 'cl-tower-doors', label: 'Shelf tower with doors', kind: 'closet', style: 'shelves', w: 24, h: 84, d: 14, shelves: 5, fronts: 'full' },
    { key: 'cl-tower-drawers', label: 'Drawer tower, doors above', kind: 'closet', style: 'drawers', w: 24, h: 84, d: 14, drawers: 4, fronts: 'upper' },
    { key: 'cl-shoes', label: 'Shoe shelves', kind: 'closet', style: 'shoes', w: 24, h: 84, d: 14, shelves: 6 },
    { key: 'cl-corner', label: 'L corner shelves', kind: 'closet', style: 'corner', w: 24, h: 84, d: 14, shelves: 5 },
    { key: 'cl-bridge', label: 'Bridge shelf (corner or gap)', kind: 'closet', style: 'bridge', w: 24, h: 84, d: 14, shelves: 1 },
  ] },
  /* Pantry: shelving whose panels stand on the floor, no toe kick (open under the bottom shelf), shelves on pins at
     heights you can type in; the counter-height one carries its own top, butcher block unless changed. A base whose
     floor is its bottom, and shelves on cleats or standards with no box, for a walk-in. */
  { group: 'Pantry', items: [
    { key: 'pan-tall', label: 'Pantry shelves, floor to top, sides to the floor', kind: 'closet', style: 'pantry', w: 30, h: 84, d: 16, shelves: 5, toe: 'none' },
    { key: 'pan-deep', label: 'Pantry shelves, deep (bulk storage)', kind: 'closet', style: 'pantry', w: 36, h: 84, d: 24, shelves: 4, toe: 'none' },
    { key: 'pan-counter', label: 'Pantry counter, shelves below, butcher block top', kind: 'closet', style: 'pantry', w: 48, h: 34.5, d: 20, shelves: 1, toe: 'none', counter: 'yes', ctop: 'butcher', ctopT: 2 },
    { key: 'pan-base', label: 'Pantry base, doors, the floor is the bottom', kind: 'base', style: 'doors', w: 30, h: 34.5, d: 24, bottom: 'floor', construction: 'faceframe' },
    { key: 'pan-cleat', label: 'Pantry shelves on wood cleats, supports down the front to the floor', kind: 'closet', style: 'pantry', support: 'cleats', w: 48, h: 84, d: 16, shelves: 5 },
    { key: 'pan-cleat-l', label: 'L pantry shelves on wood cleats (corner), supports down the front', kind: 'closet', style: 'corner', support: 'cleats', w: 48, leg: 48, h: 84, d: 16, shelves: 5 },
    { key: 'pan-cleat-free', label: 'Pantry shelves on wood cleats, no front supports (between walls)', kind: 'closet', style: 'pantry', support: 'cleats', posts: 'none', w: 36, h: 84, d: 16, shelves: 5 },
    { key: 'pan-cleat-free-l', label: 'L pantry shelves on wood cleats, no front supports (corner, walls at the ends)', kind: 'closet', style: 'corner', support: 'cleats', posts: 'none', w: 48, leg: 36, h: 84, d: 16, shelves: 5 },
    { key: 'pan-std', label: 'Pantry shelves on wall standards to the floor (no box, no toe kick)', kind: 'closet', style: 'pantry', support: 'standards', w: 48, h: 84, d: 16, shelves: 5 },
    { key: 'pan-std-l', label: 'L pantry shelves on wall standards (corner, to the floor)', kind: 'closet', style: 'corner', support: 'standards', w: 48, leg: 48, h: 84, d: 16, shelves: 5 },
    { key: 'pan-cleats', label: 'Wall-hung shelves on wood cleats (no front supports)', kind: 'wall', style: 'supports', support: 'cleats', w: 48, h: 54, d: 16, elev: 18, shelves: 5 },
    { key: 'pan-standards', label: 'Wall-hung shelves on wall standards (off the floor)', kind: 'wall', style: 'supports', support: 'standards', w: 48, h: 54, d: 16, elev: 18, shelves: 5 },
  ] },
  { group: 'Open wall shelving', items: [
    { key: 'wall-cleat', label: 'Open shelving on wood cleats, supports down the front to the floor', kind: 'closet', style: 'pantry', support: 'cleats', shelving: 'wall', w: 48, h: 84, d: 12, shelves: 5 },
    { key: 'wall-cleat-deep', label: 'Open shelving on wood cleats, 16" deep (laundry, garage)', kind: 'closet', style: 'pantry', support: 'cleats', shelving: 'wall', w: 48, h: 84, d: 16, shelves: 5 },
    { key: 'wall-cleat-l', label: 'L open shelving on wood cleats (corner), supports down the front', kind: 'closet', style: 'corner', support: 'cleats', shelving: 'wall', w: 48, leg: 48, h: 84, d: 12, shelves: 5 },
    { key: 'wall-cleat-free', label: 'Open shelving on wood cleats, no front supports (between walls)', kind: 'closet', style: 'pantry', support: 'cleats', posts: 'none', shelving: 'wall', w: 36, h: 84, d: 12, shelves: 5 },
    { key: 'wall-cleat-free-l', label: 'L open shelving on wood cleats, no front supports (corner, walls at the ends)', kind: 'closet', style: 'corner', support: 'cleats', posts: 'none', shelving: 'wall', w: 48, leg: 36, h: 84, d: 12, shelves: 5 },
  ] },
  { group: 'Fillers & space', items: [
    { key: 'filler', label: 'Filler', kind: 'filler', w: 3, h: 34.5, d: 0.75, row: 'lower' },
    { key: 'filler-up', label: 'Filler (top)', kind: 'filler', w: 3, h: 30, d: 0.75, row: 'upper', elev: 54 },
    { key: 'panel', label: 'End panel', kind: 'panel', w: 0.75, h: 34.5, d: 24.75, row: 'lower' },
    { key: 'panel-tall', label: 'Tall end panel (fridge, pantry)', kind: 'panel', w: 0.75, h: 90, d: 25.5, row: 'lower' },
    { key: 'gap', label: 'Open space', kind: 'gap', w: 12, h: 0, d: 0, row: 'lower' },
    { key: 'gap-up', label: 'Open space (top)', kind: 'gap', w: 12, h: 0, d: 0, row: 'upper' },
  ] },
];
for(const p of PRESETS.flatMap(g=>g.items)){if(storageUnit(p)){p.w=Math.min(p.w,MAX_UNIT_WIDTH);if(p.leg!=null)p.leg=Math.min(p.leg,MAX_UNIT_WIDTH);}if(standardDrawer(p))p.drawerBoxH=7;}
export const PRESET = Object.fromEntries(PRESETS.flatMap((g) => g.items.map((p) => [p.key, p])));

export const STYLES = {
  base: [['drawer-door', 'Drawer over doors'], ['doors', 'Full-height doors'], ['drawers', 'Drawers'], ['sink', 'Sink (false front)'], ['blind', 'Blind corner'], ['open', 'Open shelves'], ['micro-drawer', 'Microwave drawer'], ['bar', 'Open bar (counter, open below)'], ['knee', 'Knee space (pencil drawer)'], ['corner', 'Corner cabinet'], ['corner-sink', 'Corner sink base'], ['corner-open', 'Corner open shelves']],
  wall: [['doors', 'Doors'], ['glass', 'Glass doors'], ['open', 'Open shelves'], ['spice', 'Spice rack (dowel rails)'], ['lift', 'Lift-up door'], ['micro', 'Built-in microwave'], ['mirror', 'Mirror'], ['supports', 'Shelves on supports (no box)'], ['corner', 'Corner cabinet'], ['corner-open', 'Corner open shelves']],
  tall: [['pantry', 'Pantry (doors)'], ['oven', 'Wall oven'], ['double-oven', 'Double wall oven'], ['oven-micro', 'Oven + microwave'], ['oven-coffee', 'Oven + coffee maker'], ['oven-warming', 'Oven + warming drawer'], ['doors', 'Full-height doors'], ['open', 'Bookcase (open)'], ['hutch', 'Hutch (glass over doors)'], ['corner', 'Corner tower'], ['corner-open', 'Corner open tower']],
  closet: [['double-hang', 'Double hang'], ['long-hang', 'Long hang'], ['shelves', 'Shelves'], ['drawers', 'Drawers + shelves'], ['shoes', 'Shoe shelves'], ['corner', 'L corner shelves'], ['bridge', 'Bridge shelf'], ['pantry', 'Pantry shelves (sides to the floor)']],
};
export const APPLIANCES = { range: 'Range', cooktop: 'Cooktop', fridge: 'Refrigerator', fridgecol: 'Refrigerator column', freezer: 'Freezer column', wine: 'Wine fridge', beverage: 'Beverage center', dw: 'Dishwasher', ice: 'Ice maker', compactor: 'Trash compactor', hood: 'Hood', micro: 'Microwave (over the range)', washer: 'Washer', dryer: 'Dryer', washertop: 'Washer (top load)', dryertop: 'Dryer', stack: 'Stacked washer & dryer', laundrycenter: 'Stacked laundry center', other: 'Appliance' };
/* How shelves on supports hang. */
export const SUPPORTS = [['brackets', 'Brackets'], ['standards', 'Wall standards & brackets'], ['floating', 'Floating (hidden brackets)'], ['cleats', 'Wood cleats']];
/* Shelves on supports: each shelf's bottom (item coordinates) and where the brackets or standards go. */
export function supportParts(it) {
  const W = Number(it.w) || 0, H = Number(it.h) || 0, type = it.support || 'brackets';
  const n = clamp(Number(it.shelves) || 3, 1, 12), T = type === 'floating' ? 1.75 : 1;
  const ys = n === 1 ? [0] : Array.from({ length: n }, (_, i) => (i * Math.max(0, H - T)) / (n - 1));
  const k = type === 'floating' || type === 'cleats' ? 0 : Math.max(2, Math.ceil((W - 6) / 32) + 1);
  const xs = k ? Array.from({ length: k }, (_, i) => 3 + (i * (W - 6)) / (k - 1)) : [];
  return { ys, xs, T, n, type };
}
/* Open pantry shelving with no box (closet style 'pantry', or 'corner' for an L, with support 'standards' or 'cleats'):
   no panels, no toe kick and nothing on the floor. 'standards': twin-slot standards screwed to the studs from the floor
   up, a bracket under each shelf at each one. 'cleats': each shelf on a wood cleat screwed to the wall and on front
   supports (posts) from the floor to the top shelf, at each end, in the inside corner of an L, and between at most
   postGap apart. The shelves: at the heights typed in (shelfAt), or n of them shelfGap apart down from the top, or
   spaced evenly up to the top (h is the top shelf's top). */
export const openPantry = (it) => !!it && it.kind === 'closet' && ['pantry', 'corner'].includes(it.style) && ['standards', 'cleats'].includes(it.support);
export const POST = 1.5; // a front support's section, square
/* Cleat shelving with no front supports (posts 'none'): the shelves sit on the wall cleat and on an end cleat at each
   end of the run (an L: at the free end of each leg), so it goes between walls, as in a walk-in pantry. */
export const noPosts = (it) => openPantry(it) && it.support === 'cleats' && it.posts === 'none';
export const POSTS = [['', 'Down the front to the floor'], ['none', 'None: cleats on the wall and at each end (between walls)']];
export const postGap = (it) => clamp(Number(it.postGap) || 32, 12, 60);
/* Front supports on a run of the shelves' front edge from a to b (wall coordinates): their centers, one flush with
   each end and the rest spread between, at most postGap apart. */
export function postXs(a, b, gap) {
  const span = b - a - POST;
  if (span < 0) return [];
  const k = Math.max(1, Math.ceil(span / gap));
  return Array.from({ length: k + 1 }, (_, i) => r16(a + POST / 2 + (i * span) / k));
}
/* An open pantry unit's front supports, wall by wall: { here: [centers on this wall], leg: [centers on the leg's wall] }.
   An L's inside-corner post belongs to this wall; the leg's list leaves it out. */
export function pantryPosts(it, p, tn, D) {
  if (!openPantry(it) || it.support !== 'cleats' || noPosts(it)) return { here: [], leg: [] };
  const d = Number(p.d) || Number(it.d) || 0, g = postGap(it), x0 = p.x, x1 = p.x + p.w;
  if (!tn) return { here: postXs(x0, x1, g), leg: [] };
  const L2 = Number(tn.to.length) || 0;
  if (tn.hand === 'left') return { here: postXs(d - POST, x1, g), leg: postXs(tn.s0, tn.s1 + POST, g).slice(0, -1) };
  return { here: postXs(x0, x1 - d + POST, g), leg: postXs(tn.s0 - POST, tn.s1, g).slice(1) };
}
/* Where the standards go along a run of shelf span long, from its start: 3" in from each end, at most 32" apart;
   one in the middle of a short run (an L's leg clear of the other wall's shelves). */
export function standardXs(span) {
  if (span < 4) return [];
  if (span <= 14) return [span / 2];
  const k = Math.max(2, Math.ceil((span - 6) / 32) + 1);
  return Array.from({ length: k }, (_, i) => r16(3 + (i * (span - 6)) / (k - 1)));
}
/* Baseboard and crown. Heights are the trim's face. */
export const TRIM_DEFAULTS = { baseboard: false, cabBase:false, baseH: 5.25, crown: 'none', crownH: 4.5, cabCrownH: 3 };
export const CROWNS = [['none', 'None'], ['ceiling', 'At the ceiling'], ['cabinets', 'On top of the cabinets'], ['both', 'Ceiling and cabinets']];
/* Appliances built into a cabinet: the opening's label on the drawings. */
export const BUILT_IN = { oven: 'Oven', micro: 'Microwave', coffee: 'Coffee maker', warming: 'Warming drawer', microdrawer: 'Microwave drawer' };
export const KIND_LABEL = { base: 'Base', wall: 'Wall', tall: 'Tall', appliance: 'Appliance', filler: 'Filler', panel: 'Panel', gap: 'Space', closet: 'Closet' };
/* What an item is called: pantry shelves are built as closet sections but read as Pantry. */
export const kindLabel = (it) => (openPantry(it) && it.shelving === 'wall' ? 'Shelving' : it?.kind === 'closet' && (it.style === 'pantry' || openPantry(it)) ? 'Pantry' : KIND_LABEL[it?.kind]);

export const SHOP_DEFAULTS = {
  t: 0.75,            // box sides, bottoms, tops, shelves
  backT: 0.5,         // back, captured between the sides
  doorT: 0.75,        // doors and drawer fronts
  toeH: 4, toeD: 3,   // toe kick: height, and how far its face sits behind the door face
  toe: 'base',        // 'base' = separate toe platform · 'notch' = sides run to the floor, notched
  stretcher: 4,       // base cabinet top stretchers (front and back)
  brace: 3.5,         // base cabinet corner braces: triangles cut from a square this size, one in each top corner (0 = none)
  nailer: 3,          // hanging rails behind a back thinner than 1/2", and the nailer under a closet section's top shelf
  reveal: 0.0625,     // frameless: fronts inset from the cabinet edge
  gap: 0.125,         // between two fronts
  ffStile: 1.5, ffRail: 1.5, ffT: 0.75, overlay: 0.5, ffOverhang: 0.25,
  slideClear: 1,      // total width lost to the drawer slides (side mount ½" a side)
  drawerTopClear: 1,  // drawer box is at least this much shorter than its front (face frame: than its opening)
  dbSide: 0.5,        // drawer box sides, fronts and backs (0 = boxes bought in, no parts listed)
  dbBottom: 0.25,     // drawer box bottom, in a 1/4" deep groove all round
  topDrawer: 6,       // top drawer front on a drawer-over-door base
  counterT: 1.5, counterOverhang: 1,
  floorGap: 0.5,
  slideLap: 1, trackGap: 0.5, // sliding doors: how far two overlap where they pass, and their clearance in the track      // frameless base with the floor as its bottom: its doors stop this far above the floor
  wallElev: 54,       // bottom of the wall (top) cabinets above the floor
  wallPlayOn: true,   // leave wiggle room at each wall end of a run, for out-of-square walls (off = runs go wall to wall)
  wallPlay: 0.5,      // how much
  closetPanels: 'shared', // closet sections side by side: 'shared' = one panel between two · 'double' = each has its own two
  closetD: 14,        // closet sections' depth, new ones and any still at the old setting
  rodHi: 80, rodLo: 40, // double hang: the upper and lower rods, from the floor
  rodLong: 68,        // long hang (single rod): shirts, jackets and folded trousers; 66–72" is the usual range
  hangD: 24,          // clothes on a rod need this much from the wall
  fixedSpan: 30,      // closet shelves: a fixed shelf at least this often, to hold the panels
};
/* A design is a cabinet job or a closet job. Older saves have no project: closet
   sections with no kitchen cabinets count as a closet, everything else as cabinets. */
export const PROJECTS = [['cabinet', 'Cabinet'], ['closet', 'Closet']];
export function inferProject(d) {
  if (d?.project === 'closet' || d?.project === 'cabinet') return d.project;
  const items = (d?.walls || []).flatMap((w) => w.items || []);
  const closetN = items.filter((it) => it.kind === 'closet' && it.style !== 'pantry' && it.shelving !== 'wall').length;
  const cabN = items.filter((it) => ['base', 'wall', 'tall', 'appliance'].includes(it.kind)).length;
  return closetN > 0 && closetN >= cabN ? 'closet' : 'cabinet';
}
export const projectOf = (D) => (D?.project === 'closet' ? 'closet' : 'cabinet');
export const projectLabel = (D) => (projectOf(D) === 'closet' ? 'Closet' : 'Cabinet');
export const listLabel = (D) => (projectOf(D) === 'closet' ? 'Closet list' : 'Cabinet list');
/* Palette groups a homeowner sees for each kind of job. Pantry and fillers stay on both. */
export const CABINET_GROUPS = ['Base cabinets', 'Wall cabinets', 'Upper cabinets (above the top, to the ceiling)', 'Tall cabinets', 'Corner cabinets (left or right corner)', 'Desk, vanity & built-ins', 'Appliances', 'Pantry', 'Open wall shelving', 'Fillers & space'];
export const CLOSET_GROUPS = ['Closet sections', 'Pantry', 'Open wall shelving', 'Fillers & space'];
export const presetsFor = (D) => PRESETS.filter((g) => (projectOf(D) === 'closet' ? CLOSET_GROUPS : CABINET_GROUPS).includes(g.group));
/* The room a run leaves at each end of a wall (none on an island or an open side). */
export const playOf = (wall, D) => (wall.kind === 'wall' && D.shop?.wallPlayOn !== false ? Number(D.shop?.wallPlay ?? SHOP_DEFAULTS.wallPlay) || 0 : 0);

export function blankDesign() {
  return {
    v: 2,
    project: 'cabinet',
    construction: 'frameless',
    ceiling: 96,
    finish: '', notes: '', sheet: 'letter',
    shop: { ...SHOP_DEFAULTS },
    walls: [newWall('A', 144), newWall('B', 120, { corner: 'right' })],
    trim: { ...TRIM_DEFAULTS },
  };
}
/* A new closet starts as a reach-in: 24" returns, a 96" back wall, sections that
   fit inside the wiggle room. Double hang 35 1/2" + shelves 24" + double hang 35 1/2" = 95". */
export function closetStarter() {
  const D = blankDesign();
  D.project = 'closet';
  D.walls = [newWall('A', 24), newWall('B', 96), newWall('C', 24)];
  fillReachIn(D);
  return D;
}
export function fillReachIn(D) {
  const wall = D.walls.find((w) => w.name === 'B') || D.walls[1] || D.walls[0];
  if (!wall) return D;
  const usable=Math.max(0,Number(wall.length)-2*playOf(wall,D));
  wall.items=autoClosetBays(usable,{large:largeAutoCloset(D)}).map(([key,w])=>newItem(key,{w},D));
  return D;
}
export function starterDesign(project) {
  if (project === 'closet') return closetStarter();
  const D = blankDesign();
  D.project = 'cabinet';
  return D;
}
export function newWall(name, length = 120, extra = {}) {
  return { id: uid(), name, kind: 'wall', length, corner: 'right', thickness: 4.5, x: 0, y: 0, rot: 0, openings: [], obstacles: [], items: [], ...extra };
}
export function newItem(key, over = {}, D = null) {
  const p = PRESET[key] || PRESET['base-door'];
  const { group, label, key: _k, ...rest } = p;
  // a closet section takes the shop's closet depth
  if (rest.kind === 'closet' && rest.style !== 'pantry' && rest.support !== 'standards' && D?.shop && Number(D.shop.closetD) > 0) rest.d = Number(D.shop.closetD);
  const it={ id: uid(), preset: key, x: null, ...rest, ...over };
  if(storageUnit(it)){it.w=standardWidth(it,it.w)??CLOSET_DRAWER_WIDTHS[0];if(it.leg!=null)it.leg=Math.min(it.leg,MAX_UNIT_WIDTH);}
  if(standardDrawer(it)&&over.drawerBoxH===undefined)it.drawerBoxH=7;
  if(closetTopEligible(it,D)&&over.h==null)it.h=closetTopHeightOf(D)-elevOf(it,D);
  return it;
}

/* Fill in anything missing so older saves keep opening as the engine grows. */
export function normalize(d) {
  const out = { ...blankDesign(), ...(d || {}) };
  out.shop = { ...SHOP_DEFAULTS, ...(d?.shop || {}) };
  if (!Array.isArray(d?.walls) || !d.walls.length) out.walls = blankDesign().walls;
  out.trim = { ...TRIM_DEFAULTS, ...(d?.trim || {}) };
  out.project = inferProject({ ...out, project: d?.project });
  out.walls = out.walls.map((w, i) => ({ ...newWall(String.fromCharCode(65 + i)), ...w, openings: (w.openings || []).map((o) => ({ id: uid(), ...o })), obstacles: (w.obstacles || []).map((o) => ({ id: uid(), ...o })), items: (w.items || []).map((it) => ({ id: uid(), x: null, ...it })) }));
  // v2: a closet section's shelves count its adjustable shelves (it counted the spaces between them)
  if ((Number(d?.v) || 1) < 2) for (const w of out.walls) for (const it of w.items) if (it.kind === 'closet' && it.style !== 'bridge' && Number.isFinite(parseFloat(it.shelves))) it.shelves = Math.max(0, Number(it.shelves) - 1);
  // a size that isn't a number (a hand-edited file, an old bug) falls back to a plain default rather than reaching the drawings and the cut list
  const FALL_H = { base: 34.5, wall: 30, tall: 84, closet: 84 }, FALL_D = { base: 24, wall: 12, tall: 24, closet: 14 };
  const unset = (v) => v === null || v === undefined || v === '';
  for (const w of out.walls) for (const it of w.items) {
    if (!unset(it.w) && !Number.isFinite(Number(it.w))) it.w = 24;
    if (!unset(it.h) && !Number.isFinite(Number(it.h))) it.h = FALL_H[it.kind] ?? 30;
    if (!unset(it.d) && !Number.isFinite(Number(it.d))) it.d = FALL_D[it.kind] ?? 24;
    for (const k of ['x', 'elev', 'leg', 'drawerTop', 'split', 'drawerH', 'drawerBoxH', 'blind', 'sinkW', 'drawerD', 'shelves', 'drawers', 'bottomAt', 'ctopT', 'railH', 'railD', 'shelfGap', 'postGap']) if (!unset(it[k]) && !Number.isFinite(Number(it[k]))) delete it[k];
  }
  out.v = 2;
  for (const w of out.walls) layoutWall(w, out); // sizes the uppers that fit to the ceiling
  return out;
}

/* ---- rows and positions --------------------------------------------------- */
/* Three rows: 'lower' (base, on the floor), 'upper' (the wall cabinets) and 'stack' (the stacked cabinets above the wall cabinets, to the ceiling). */
export const ROWS = [['lower', 'Base'], ['upper', 'Wall'], ['stack', 'Stacked']];
export const rowOf = (it) => {
  if (it.kind === 'wall') return it.stack ? 'stack' : 'upper';
  if (it.kind === 'appliance') return it.appliance === 'hood' || it.appliance === 'micro' ? 'upper' : 'lower';
  if (it.kind === 'filler' || it.kind === 'gap' || it.kind === 'panel') return it.row === 'upper' || it.row === 'stack' ? it.row : 'lower';
  return 'lower';
};
/* Tall cabinets, closet sections and a stacked washer and dryer fill the wall floor to top, so the rows above flow around them.
   Pantry shelves 60" or lower are a counter-height unit: the rows above hang over them. */
const fullHeight = (it) => it.kind === 'tall' || (it.kind === 'closet' && it.style!=='bridge' && !(it.style === 'pantry' && (Number(it.h) || 0) <= 60)) || (it.kind === 'panel' && it.h > 60) || (it.kind === 'appliance' && ['stack', 'laundrycenter'].includes(it.appliance));
export const construction = (it, D) => it.construction || D.construction || 'frameless';
// Closet mounting is design-wide. Legacy designs retain their original elevations
// until a mount is explicitly selected. Changing mounting clearance preserves the measured top elevation.
export const closetMountOf = D => D?.closetMount === 'wall' && projectOf(D)==='closet' ? 'wall' : 'floor';
export const closetClearanceOf = D => Number.isFinite(Number(D?.closetClearance)) && Number(D.closetClearance)>=1 && Number(D.closetClearance)<=48 ? r16(Number(D.closetClearance)) : 12;
export const mountedCloset = (it,D) => !!it && it.kind==='closet' && !openPantry(it) && projectOf(D)==='closet' && closetMountOf(D)==='wall';
// Standard full-height closet sections share an absolute top elevation, not
// a panel length. Specialty counter-height, open-standard and sloped units
// keep their measured independent construction.
export const closetTopEligible = (it,D) => projectOf(D)==='closet'&&it?.kind==='closet'&&!openPantry(it)&&!it.slope&&!(it.style==='pantry'&&Number(it.h)<=60);
export const closetTopHeightOf = D => Number.isFinite(Number(D?.closetTopHeight))&&Number(D.closetTopHeight)>=1&&Number(D.closetTopHeight)<=240?r16(Number(D.closetTopHeight)):84;
export const closetTopOf = (it,D) => r16(elevOf(it,D)+Number(it.h));
function exactClosetTop(raw,lift){
  const n=typeof raw==='number'?raw:parseDim(raw);
  if(!Number.isFinite(n)||n>240||n<lift+1||Math.abs(n*16-Math.round(n*16))>1e-8)throw Error('Enter a top shelf height at least 1 inch above the section bottom, up to 240 inches, in 1/16-inch increments.');
  return n;
}
export function setClosetItemTop(it,D,raw){
  if(!closetTopEligible(it,D))throw Error('Select a standard closet section.');
  it.h=r16(exactClosetTop(raw,elevOf(it,D))-elevOf(it,D));
}
export function setClosetTopHeight(D,raw,{apply=true}={}){
  if(projectOf(D)!=='closet')throw Error('Choose a closet design first.');
  const lift=closetMountOf(D)==='wall'?closetClearanceOf(D):0, top=exactClosetTop(raw,lift);
  const items=D.walls.flatMap(w=>w.items).filter(it=>closetTopEligible(it,D));
  if(apply){for(const it of items)exactClosetTop(top,elevOf(it,D));for(const it of items)setClosetItemTop(it,D,top);}
  D.closetTopHeight=top;
}
export function setClosetMount(D,mount,clearance=closetClearanceOf(D)){
  if(projectOf(D)!=='closet'||!['floor','wall'].includes(mount))throw Error('Choose floor mount or wall mount for a closet.');
  const c=typeof clearance==='number'?clearance:parseDim(clearance);
  if(mount==='wall'&&(!Number.isFinite(c)||c<1||c>48||Math.abs(c*16-Math.round(c*16))>1e-8))throw Error('Enter floor clearance between 1 and 48 inches, in 1/16-inch increments.');
  const next={...D,closetMount:mount,...(mount==='wall'?{closetClearance:c}:{})};
  exactClosetTop(closetTopHeightOf(D),mount==='wall'?c:0);
  const changes=[];
  for(const w of D.walls)for(const it of w.items){
    if(it.kind!=='closet'||openPantry(it))continue;
    const top=closetTopOf(it,D),y=elevOf(it,next);
    if(top-y<1)throw Error('Clearance is too high for an existing section. Lower the clearance or raise its top shelf first.');
    changes.push([it,r16(top-y)]);
  }
  D.closetMount=mount;
  if(mount==='wall')D.closetClearance=c;
  for(const [it,h] of changes)it.h=h;
}
export function elevOf(it, D) {
  if(mountedCloset(it,D))return closetClearanceOf(D);
  if(D?.closetMount==='floor' && projectOf(D)==='closet' && it.kind==='closet' && !openPantry(it))return 0;
  if (it.elev !== null && it.elev !== undefined && it.elev !== '') return Number(it.elev);
  if (rowOf(it) === 'upper') return it.kind === 'wall' ? D.shop.wallElev : 54;
  if (rowOf(it) === 'stack') return D.shop.wallElev + 36;
  return 0;
}

/* Every item of a wall with its resolved x, row, bottom and a running number. */
export function layoutWall(wall, D) {
  const out = [];
  const len = Number(wall.length) || 0, play = playOf(wall, D), ins = legsInto(wall, D, 'start');
  // corner pieces sit in their corner (L corner shelves inside the wiggle room, corner cabinets tight to it);
  // the rest pack from the left, after one in the left corner
  // (a corner cabinet with no corner to turn keeps the wiggle room like the rest)
  const tight = (it, pin, w) => isCornerCab(it) && !!cornerTurn(wall, { it, x: pin === 'left' ? 0 : len - w, w, d: Number(it.d) || 0 }, D);
  const pinAt = (it, pin, w, xl) => (tight(it, pin, w) ? (pin === 'left' ? 0 : len - w) : pin === 'left' ? xl : len - play - w);
  const place = (row, start, blockers = []) => {
    const items = wall.items.filter((it) => rowOf(it) === row), got = [];
    let cur = start, xl = play;
    const lefts = items.filter((it) => pinnedCorner(it, wall) === 'left');
    if (lefts.length) { xl = tight(lefts[0], 'left', Number(lefts[0].w) || 0) ? 0 : play; cur = Math.max(cur, xl + lefts.reduce((a, it) => a + (Number(it.w) || 0), 0)); }
    for (const it of items) {
      const pin = pinnedCorner(it, wall), w = Number(it.w) || 0;
      let x;
      if (pin) { x = pinAt(it, pin, w, xl); if (pin === 'left') xl = x + w; }
      else if (it.x === null || it.x === undefined || it.x === '') {
        x = cur;
        for (const [a, b] of blockers) if (x < b - 0.01 && x + w > a + 0.01) x = b;
      } else x = Number(it.x);
      if (!pin && !it.cornerBridge) cur = x + w;
      got.push({ it, x, w });
    }
    return got;
  };
  // the rows above start past a full-height piece turning the corner onto this wall, and past one of their own
  const tallIn = ins.lower && fullHeight(ins.lower.p.it) ? ins.lower.leg : 0;
  for (const { it, x, w } of place('lower', ins.lower?.leg || play)) out.push({ it, row: 'lower', x, w, y: elevOf(it, D), h: Number(it.h) || 0, d: Number(it.d) || 0 });
  const blockers = out.filter((p) => fullHeight(p.it)).map((p) => [p.x, p.x + p.w]).sort((a, b) => a[0] - b[0]);
  for (const row of ['upper', 'stack']) {
    for (const { it, x, w } of place(row, Math.max(play, tallIn, ins[row]?.leg || 0), blockers)) {
      // an upper fits itself between the top cabinet under it and the ceiling, unless its size was typed in
      if (row === 'stack' && it.kind === 'wall' && it.auto !== false) {
        const under = out.filter((q) => q.row === 'upper' && q.it.kind !== 'gap' && q.x < x + w - 0.5 && q.x + q.w > x + 0.5);
        if (under.length) {
          const y = Math.max(...under.map((q) => q.y + q.h));
          it.elev = y; it.h = Math.max(3, Math.round((ceilingOver(wall, D, x, x + w, Number(it.d) || 0) - crownDrop(D) - y) * 16) / 16);
        }
      }
      out.push({ it, row, x, w, y: elevOf(it, D), h: Number(it.h) || 0, d: Number(it.d) || 0 });
    }
  }
  // a top that follows a sloped ceiling: the square part is h (to the lowest point), the cap above follows the slope
  if (wall.kind !== 'island') for (const p of out) {
    if (!p.it.slope || !canSlope(p.it) || p.w <= 0) continue;
    const drop = crownDrop(D), c = ceilingSpec(wall, D), tt = c.pitch < 0 ? p.d : 0;
    const top = ceilingLine(wall, D, p.x, p.x + p.w).map(([x]) => [x, ceilingAt(wall, D, x, tt) - drop]);
    const low = Math.min(...top.map((q) => q[1]));
    p.it.h = p.h = Math.max(3, Math.round((low - p.y) * 16) / 16);
    if (Math.max(...top.map((q) => q[1])) - low > 0.1) p.top = top;
  }
  return out;
}

/* Walls in the chain (islands stand apart), and the ones either side of a wall. */
const chain = (D) => D.walls.filter((w) => w.kind !== 'island');
export const nextWall = (D, wall) => { const c = chain(D), i = c.indexOf(wall); return i >= 0 && i < c.length - 1 ? c[i + 1] : null; };
export const prevWall = (D, wall) => { const c = chain(D), i = c.indexOf(wall); return i > 0 ? c[i - 1] : null; };
/* The walls either side of a wall going round the room: past the last wall to wall A when the room closes. */
export const roundNext = (D, wall) => { const c = chain(D); return nextWall(D, wall) || (c.length > 2 && c.at(-1) === wall && roomClosed(D) ? c[0] : null); };
export const roundPrev = (D, wall) => { const c = chain(D); return prevWall(D, wall) || (c.length > 2 && c[0] === wall && roomClosed(D) ? c.at(-1) : null); };
/* The corner after a wall as the plan has it (the last one, round to wall A, from where the walls run). */
const cornerAfter = (D, wall) => { const cc = chain(D).at(-1) === wall ? closingCorner(D) : null; return cc ? { angle: cc.angle, side: cc.side } : { angle: cornerAngle(wall), side: wall.corner === 'left' ? 'left' : 'right' }; };
const reachAt = (a, d) => (a >= 179.9 ? 0 : a === 90 ? d : d / Math.tan((a * Math.PI) / 360));
/* Which corner an L corner unit, a corner bridge shelf or a corner cabinet turns: 'right' (onto the next wall, the default) or 'left' (onto the wall before). */
export const cornerHand = (it) => (it.hand === 'left' ? 'left' : 'right');
/* Corner cabinets: a base, wall or tall cabinet that fills an inside corner, W along its own wall and its
   leg along the wall round the corner. shape 'pie' is L-shaped with two fronts that meet in the corner
   (pie-cut doors); 'diagonal' has one front across the corner. */
export const CORNER_STYLES = ['corner', 'corner-sink', 'corner-open'];
export const isCornerCab = (it) => ['base', 'wall', 'tall'].includes(it?.kind) && CORNER_STYLES.includes(it.style);
export const cornerShape = (it) => (it.shape === 'pie' || it.shape === 'diagonal' ? it.shape : it.kind === 'base' && it.style === 'corner' ? 'pie' : 'diagonal');
export const CORNER_SHAPES = [['diagonal', 'Diagonal (one front across the corner)'], ['pie', 'L-shaped (pie-cut doors)']];
/* L corner shelves and corner cabinets sit in their corner unless a From left is typed. */
const pinnedCorner = (it, wall) => (wall.kind !== 'island' && ((it.kind === 'closet' && it.style === 'corner') || isCornerCab(it)) && (it.x === null || it.x === undefined || it.x === '') ? cornerHand(it) : null);
/* An L corner unit, a corner cabinet, or a bridge shelf that runs into an inside corner, turns it: its leg runs along
   the wall round the corner. Returns { hand, leg, to, s0, s1, into } — to, that wall; s0..s1, the
   leg's span along it from its left end, clear of this wall's run; into, 'start' when the leg sits at
   the start of that wall (a right-hand unit) or 'end' (a left-hand one) — or null. */
export function cornerTurn(wall, p, D) {
  const it = p.it;
  if (it.cornerBridge || (!(it.kind === 'closet' && ['corner', 'bridge'].includes(it.style)) && !isCornerCab(it))) return null;
  if (wall.kind === 'island') return null;
  const hand = cornerHand(it), len = Number(wall.length) || 0, play = playOf(wall, D), d = Math.max(Number(p.d) || 0, 0.75);
  const leg = Number(it.leg) || Number(it.w) || 24;
  if (hand === 'right') {
    if (Math.abs(p.x + p.w - len) > play + 0.5) return null;
    const to = roundNext(D, wall), c = cornerAfter(D, wall);
    if (!to || to.doorway || c.side === 'left' || c.angle > 150) return null;
    return { hand, leg, to, s0: reachAt(c.angle, d), s1: leg, into: 'start', angle: c.angle };
  }
  if (p.x > play + 0.5) return null;
  const to = roundPrev(D, wall); if (!to || to.doorway) return null;
  const c = cornerAfter(D, to); if (c.side === 'left' || c.angle > 150) return null;
  const L2 = Number(to.length) || 0;
  return { hand, leg, to, s0: L2 - leg, s1: L2 - reachAt(c.angle, d), into: 'end', angle: c.angle };
}
export const cornerLeg = (wall, p, D) => cornerTurn(wall, p, D)?.leg || 0;
/* The corner pieces a neighbor turns onto this wall, a row at a time: at its start (from the wall before,
   right-hand ones) or at its end (from the wall after, left-hand ones). { lower, upper, stack }, each
   { p, leg, wall, turn } or missing. */
const legBusy = new Set(); // round a closed room, each wall asks the one before it: stop when it comes back
function legsInto(wall, D, into) {
  const from = into === 'start' ? roundPrev(D, wall) : roundNext(D, wall), out = {};
  if (!from || legBusy.has(from.id)) return out;
  legBusy.add(wall.id);
  try {
    for (const q of layoutWall(from, D)) { if (out[q.row]) continue; const t = cornerTurn(from, q, D); if (t && t.to === wall && t.into === into) out[q.row] = { p: q, leg: t.leg, wall: from, turn: t }; }
    return out;
  } finally { legBusy.delete(wall.id); }
}
export const cornerIn = (wall, D, row = 'lower') => legsInto(wall, D, 'start')[row] || null;
export const cornerInEnd = (wall, D, row = 'lower') => legsInto(wall, D, 'end')[row] || null;
/* Every leg turning onto this wall, any row, from either end. */
export const legsOn = (wall, D) => [legsInto(wall, D, 'start'), legsInto(wall, D, 'end')].flatMap((m) => Object.values(m));
/* Where a corner cabinet sits in the plan. fl / fr: the frames of the wall on its left and on its right as you
   face the corner, l0: where it starts along the left wall, lc: the corner on it, r1: where it ends along the
   right wall (from that wall's start). outline(dd, t0, e): its plan outline with the front dd out from the
   walls, the back t0 out, the ends e in. faces(dd): its fronts left to right, each { a, b, w, f } with f a
   frame along it (u from a to b, n out into the room). Null when it doesn't turn a corner. */
export function cornerGeom(wall, p, D, frames = wallFrames(D)) {
  if (!isCornerCab(p.it)) return null;
  const tn = cornerTurn(wall, p, D); if (!tn) return null;
  const right = tn.hand === 'right', fo = frames.get(wall.id), ft = frames.get(tn.to.id);
  const lenO = Number(wall.length) || 0, L2 = Number(tn.to.length) || 0, d = Math.max(Number(p.d) || 0, 0.75);
  const [fl, fr] = right ? [fo, ft] : [ft, fo];
  const l0 = right ? p.x : L2 - tn.leg, lc = right ? lenO : L2, r1 = right ? tn.leg : p.x + p.w;
  const reach = (dd) => reachAt(tn.angle, dd), shape = cornerShape(p.it);
  const outline = (dd = d, t0 = 0, e = 0) => [at(fl, l0 + e, t0), at(fl, lc - reach(t0), t0), at(fr, r1 - e, t0), at(fr, r1 - e, dd), ...(shape === 'pie' ? [at(fr, reach(dd), dd)] : []), at(fl, l0 + e, dd)];
  const face = (a, b) => { const w = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, u = [(b[0] - a[0]) / w, (b[1] - a[1]) / w]; return { a, b, w, f: { p: a, u, n: [-u[1], u[0]] } }; };
  const faces = (dd = d) => (shape === 'pie' ? [face(at(fl, l0, dd), at(fl, lc - reach(dd), dd)), face(at(fr, reach(dd), dd), at(fr, r1, dd))] : [face(at(fl, l0, dd), at(fr, r1, dd))]);
  // a sink sits on the line across the front corners, back past the inside corner of an L-shaped front, no wider
  // than the box between its end sides where the sink's front edge crosses it
  const sink = (w, depth) => {
    const ch = face(at(fl, l0, d), at(fr, r1, d)), I = at(fr, reach(d), d), u = ch.f.u, n = ch.f.n;
    const dot = (q, v) => (q[0] - ch.a[0]) * v[0] + (q[1] - ch.a[1]) * v[1];
    const off = shape === 'pie' ? Math.max(0, -dot(I, n)) : 0, t1 = -(off + 3);
    const cross = (f0, s) => { const A = at(f0, s, 0), B = at(f0, s, d), da = dot(A, n), db = dot(B, n), k = Math.abs(db - da) < 1e-6 ? 1 : (t1 - da) / (db - da); return dot([A[0] + (B[0] - A[0]) * k, A[1] + (B[1] - A[1]) * k], u); };
    const sL = cross(fl, l0), sR = cross(fr, r1), m = (sL + sR) / 2, ww = Math.max(6, Math.min(w, sR - sL - 3));
    return { f: ch.f, s0: m - ww / 2, s1: m + ww / 2, t0: t1 - depth, t1, w: ww };
  };
  return { tn, right, shape, fl, fr, l0, lc, r1, d, reach, outline, faces, sink, own: fo, other: ft };
}
/* Closet sections side by side share a panel ('shared', the shop's usual) or each has its own two
   ('double'). A section owns the panel on its right, and the first of a run also its left; returns
   the ids that start a run (with double panels, every one). */
export const doublePanels = (D) => D.shop?.closetPanels === 'double';
/* Add a support to a shelving section: it becomes two sections side by side, the panel between them the support,
   standing on the floor like its sides (and carrying the shelves, which now span half as far). The two bays come out
   the same inside: a section that starts a run carries both its own panels, so its half is wider by one. */
export const canSupport = (it) => it?.kind === 'closet' && ['pantry', 'shelves', 'shoes'].includes(it.style) && !openPantry(it);
export function addSupport(wall, D, id) {
  const i = wall.items.findIndex((x) => x.id === id), it = wall.items[i];
  if (!canSupport(it)) return null;
  const t = Number(D.shop.t) || 0.75, W = Number(it.w) || 0;
  const own = !doublePanels(D) && closetRunStarts(wall, D).has(id);
  const a = r16(own ? (W + t) / 2 : W / 2), b = r16(W - a);
  if (b - (doublePanels(D) ? 2 * t : t) < 6) return null; // a bay under 6" inside is no shelf
  const next = { ...JSON.parse(JSON.stringify(it)), id: uid(), x: null, w: b };
  it.w = a;
  wall.items.splice(i + 1, 0, next);
  return next;
}
export function closetRunStarts(wall, D, lay = layoutWall(wall, D)) {
  const cs = lay.filter((q) => q.it.kind === 'closet'&&!q.it.cornerBridge).sort((a, b) => a.x - b.x);
  if (doublePanels(D)) return new Set(cs.map((q) => q.it.id));
  const cin = cornerIn(wall, D), out = new Set();
  let prevEnd = cin && cin.p.it.kind === 'closet' && cin.p.it.style === 'corner' && !openPantry(cin.p.it) ? cin.leg : null, prev = cin?.p || null;
  // a section of another height or depth can't share a panel: it starts a run of its own
  const regular = p => p && p.it.kind==='closet' && !['corner','bridge'].includes(p.it.style) && !openPantry(p.it) && !p.top && !p.it.slope;
  // A shallow/deep join always needs two complete panels. Straight sections of
  // equal depth and equal floor level may share a taller panel when snap mode
  // was deliberately enabled. Older measured designs retain their original
  // different-height construction until their owner opts into the new mode.
  const differs = (a, b) => !a || Math.abs(a.d-b.d)>0.01 || Math.abs(a.y-b.y)>0.01 || (Math.abs(a.h-b.h)>0.01 && !(D.snapClosetRuns===true&&regular(a)&&regular(b)));
  for (const p of cs) {
    // a bridge shelf, or shelves on wall standards, has no panels: the section after it stands on its own
    if (p.it.style === 'bridge' || openPantry(p.it)) { prevEnd = null; prev = null; continue; }
    if (prevEnd === null || Math.abs(p.x - prevEnd) > 0.01 || differs(prev, p)) out.add(p.it.id);
    prevEnd = p.x + p.w; prev = p;
  }
  return out;
}

/* A shared panel belongs to the previous section. If a straight same-depth
   neighbor is taller, that right panel reaches the taller section's top. */
export function closetRightPanels(wall,D,lay=layoutWall(wall,D),starts=closetRunStarts(wall,D,lay)) {
  const ordered=lay.filter(p=>p.it.kind==='closet'&&!p.it.cornerBridge).sort((a,b)=>a.x-b.x),result=new Map();
  for(let i=0;i<ordered.length;i++){
    const p=ordered[i],n=ordered[i+1];
    if(n&&!starts.has(n.it.id)&&!['corner','bridge'].includes(p.it.style)&&!['corner','bridge'].includes(n.it.style)&&!openPantry(p.it)&&!openPantry(n.it)&&!p.top&&!n.top&&Math.abs(p.x+p.w-n.x)<0.01&&Math.abs(p.d-n.d)<0.01&&Math.abs(p.y-n.y)<0.01)result.set(p.it.id,Math.max(p.h,n.h));
  }
  return result;
}
/* Auto-pack standard closet/pantry runs in the lower row. The measured left
   clearance in shop settings (plus an incoming corner leg) remains respected.
   A dropped section is inserted by its position, then the real widths pack
   left without changing any size. Explicit Open space/filler pieces remain.
   Kitchen cabinet runs, manually opted-out designs and pinned corners keep
   their existing behavior. No existing design is mutated simply by loading. */
export function closetSnapAvailable(wall,D,item=null){
  if(!wall||(item&&rowOf(item)!=='lower'))return false;
  const low=wall.items.filter(it=>rowOf(it)==='lower');
  return projectOf(D)==='closet'||(low.some(it=>it.kind==='closet')&&low.every(it=>['closet','gap','filler','panel'].includes(it.kind)));
}
export function snapClosetRun(wall,D,{item=null,at=null,enable=false}={}){
  if(!closetSnapAvailable(wall,D,item)||(!enable&&D.snapClosetRuns===false))return false;
  if(D.snapClosetRuns!==true||enable){D.snapClosetRuns=true;D.shop.closetPanels='shared';}
  const slots=wall.items.map((it,i)=>rowOf(it)==='lower'&&!cornerPiece(it)&&!it.cornerBridge?i:-1).filter(i=>i>=0);
  const items=slots.map(i=>wall.items[i]);
  if(item&&items.includes(item)&&Number.isFinite(at)){
    const sizes=layoutWall(wall,D),others=items.filter(it=>it!==item).sort((a,b)=>(sizes.find(p=>p.it===a)?.x||0)-(sizes.find(p=>p.it===b)?.x||0));
    const ix=others.findIndex(it=>{const p=sizes.find(p=>p.it===it);return p&&at<p.x+p.w/2;});
    others.splice(ix<0?others.length:ix,0,item);slots.forEach((slot,i)=>wall.items[slot]=others[i]);
  }
  for(const slot of slots)wall.items[slot].x=null;
  // A straight unit on the preceding wall may already occupy this inside
  // corner. Pack at the first physically available point, not through it.
  if(projectOf(D)==='closet'&&wall.kind==='wall'&&slots.length){
    const depth=Math.max(0,...slots.map(i=>Number(wall.items[i].d)||0));
    const start=Math.ceil((rowBounds(wall,'lower',D,depth).start-1e-8)*16)/16;
    const first=wall.items[slots[0]],p=layoutWall(wall,D).find(q=>q.it===first);
    if(p&&start>p.x+0.01)first.x=start;
  }
  return true;
}

/* ---- sizing a row to its space ------------------------------------------------
   Fill widens one item into the empty space beside it; Close the gaps pushes a row back
   together. Both stop where the row has to: the wall end (less the wiggle room), a leg
   turning onto the wall, and the cabinets round an inside corner with their door. */
const typedX = (it) => !(it.x === null || it.x === undefined || it.x === '');
const cornerPiece = (it) => (it.kind === 'closet' && it.style === 'corner') || isCornerCab(it);
const rowRun = (wall, row, D) => layoutWall(wall, D).filter((p) => p.row === row&&!p.it.cornerBridge&&!p.it.upperFor).sort((a, b) => a.x - b.x);
const tallSpans = (wall, row, D) => (row === 'lower' ? [] : layoutWall(wall, D).filter((p) => p.row === 'lower' && fullHeight(p.it)).map((p) => [p.x, p.x + p.w]));
/* Where a row can start and end. packed: where a blank From left starts; taken: another wall's run is in the left corner. d: the depth of what's being fitted. */
function rowBounds(wall, row, D, d = 0) {
  if (wall.kind === 'island') return { start: 0, end: Infinity, packed: 0, taken: false };
  const len = Number(wall.length) || 0, play = playOf(wall, D), door = Number(D.shop?.doorT) || 0;
  const inS = legsInto(wall, D, 'start'), inE = legsInto(wall, D, 'end');
  const tallIn = row !== 'lower' && inS.lower && fullHeight(inS.lower.p.it) ? inS.lower.leg : 0;
  const packed = row === 'lower' ? inS.lower?.leg || play : Math.max(play, tallIn, inS[row]?.leg || 0);
  let start = packed, end = inE[row] ? inE[row].turn.s0 : len - play, taken = false;
  const solid = (w) => layoutWall(w, D).filter((q) => q.row === row && q.it.kind !== 'gap' && q.it.style !== 'bridge');
  const clearance = q => projectOf(D)==='closet'&&row==='lower'&&q.it.kind==='closet'&&!cornerPiece(q.it)?CLOSET_CORNER_CLEARANCE:0;
  const faceOf = (it) => (['base', 'wall', 'tall'].includes(it.kind) && it.style !== 'open' ? door : 0);
  const pw = roundPrev(D, wall), nw = roundNext(D, wall), pc=pw?cornerAfter(D,pw):null,nc=cornerAfter(D,wall);
  if (pw && !inS[row] && pc.side !== 'left' && pc.angle <= 150) {
    const a = solid(pw).sort((x, y) => x.x + x.w - (y.x + y.w)).at(-1), L = Number(pw.length) || 0;
    if (a && a.x + a.w > L - reachAt(pc.angle, Math.max(d, 1)) - clearance(a)) { start = Math.max(start, reachAt(pc.angle, a.d) + faceOf(a.it) + clearance(a)); taken = true; }
  }
  if (nw && !inE[row] && nc.side !== 'left' && nc.angle <= 150) {
    const b = solid(nw).sort((x, y) => x.x - y.x)[0];
    if (b && b.x < reachAt(nc.angle, Math.max(d, 1)) + clearance(b)) end = Math.min(end, len - reachAt(nc.angle, b.d) - faceOf(b.it) - clearance(b));
  }
  // A structural chase on the neighboring wall that reaches the corner
  // also shortens the usable run on THIS wall; snap begins after its front
  // face rather than repeatedly trying to place storage into the projection.
  if(projectOf(D)==='closet'&&row==='lower'&&d>0){
    const top=closetTopHeightOf(D),physical=o=>Number(o.depth)>0&&Number(o.height)>0&&(Number(o.elev)||0)<top;
    if(pw&&pc.side!=='left'&&pc.angle<=150){
      const L=Number(pw.length)||0;
      for(const o of (pw.obstacles||[]).filter(physical)){
        if(Number(o.from)+Number(o.width)>L-reachAt(pc.angle,d)-0.01){
          start=Math.max(start,reachAt(pc.angle,Number(o.depth))+play);taken=true;
        }
      }
    }
    if(nw&&nc.side!=='left'&&nc.angle<=150){
      for(const o of (nw.obstacles||[]).filter(physical)){
        if(Number(o.from)<reachAt(nc.angle,d)+0.01)end=Math.min(end,len-reachAt(nc.angle,Number(o.depth))-play);
      }
    }
  }
  return { start, end, packed, taken };
}
// Measured photo concepts use the same corner-clearance calculation.
export const closetRunBounds = (wall,D,depth=14) => rowBounds(wall,'lower',D,depth);
/* Fill works on anything cut to the space. An appliance keeps its size, an end panel its thickness, and a corner piece its box. */
export const canFill = (it) => ['base', 'wall', 'tall', 'closet', 'filler', 'gap'].includes(it.kind) && !cornerPiece(it)&&!it.cornerBridge;
/* The empty space an item could take: { left, right, total, floor } in inches. The packed items after it move over as it grows. */
export function fillRoom(wall, it, D) {
  const none = { left: 0, right: 0, total: 0, floor: 0 };
  if (!canFill(it)) return none;
  const row = rowOf(it), run = rowRun(wall, row, D), i = run.findIndex((q) => q.it === it), p = run[i];
  if (!p) return none;
  const { start, end } = rowBounds(wall, row, D, p.d), spans = tallSpans(wall, row, D);
  let stop = end, movers = 0;
  for (const [a] of spans) if (a >= p.x + p.w - 0.01) stop = Math.min(stop, a);
  for (const q of run.slice(i + 1)) {
    if (q.x >= stop - 0.01) break;
    if (typedX(q.it) || cornerPiece(q.it)) { stop = q.x; break; }
    movers += q.w;
  }
  const right = Number.isFinite(stop) ? Math.max(0, stop - p.x - p.w - movers) : 0;
  let left = 0, floor = p.x;
  if (typedX(it)) {
    floor = Math.max(start, i > 0 ? run[i - 1].x + run[i - 1].w : start, ...spans.map(([, b]) => (b <= p.x + 0.01 ? b : start)));
    left = Math.max(0, p.x - floor);
  }
  return { left, right, total: left + right, floor };
}
/* Widen an item into the empty space beside it. Returns the inches it grew, 0 when there's none to take. */
export function fillSpace(wall, it, D) {
  const room = fillRoom(wall, it, D), w0 = Number(it.w) || 0, x0 = it.x, row = rowOf(it);
  const w1 = standardWidth(it,Math.floor((w0 + room.total + 1e-6) * 16) / 16)??w0;
  if (w1 - w0 < 0.03) return 0;
  const lapped = () => { const r = rowRun(wall, row, D); return r.filter((q, i) => i && q.x < r[i - 1].x + r[i - 1].w - 0.01).length; };
  const before = lapped();
  if (room.left > 0) {
    it.x = null; // blank when that lands in the same place, so it stays packed
    const q = layoutWall(wall, D).find((z) => z.it === it);
    if (Math.abs(q.x - room.floor) > 0.01) it.x = room.floor;
  }
  it.w = w1;
  if (lapped() > before) { it.x = x0; it.w = w0; return 0; }
  return w1 - w0;
}
/* Is there a gap Close the gaps would take out? An Open space is one. */
export function rowHasGaps(wall, row, D) {
  const run = rowRun(wall, row, D), { packed, taken } = rowBounds(wall, row, D, Math.max(0,...rowRun(wall,row,D).map(p=>p.d))), spans = tallSpans(wall, row, D);
  if (run.some((q) => q.it.kind === 'gap')) return true;
  const first = run.find((q) => !cornerPiece(q.it));
  let cur = packed;
  for (const q of run) {
    if (cornerPiece(q.it)) { cur = q.x + q.w; continue; }
    for (const [a, b] of spans) if (cur < b - 0.01 && cur + q.w > a + 0.01) cur = b;
    if (typedX(q.it) && !(q === first && taken) && Math.abs(q.x - cur) > 0.01) return true;
    cur = q.x + q.w;
  }
  return false;
}
/* Push a row back together, keeping the order it's drawn in: Open space items come out and every
   From left is cleared, so each item butts the one before it. The first stays where it is when
   another wall's run is in the corner, and a corner piece given a From left keeps it (cleared, it
   would jump to its corner). Returns { moved, removed }, how many items moved and how many Open spaces went. */
export function closeGaps(wall, row, D) {
  const run = rowRun(wall, row, D), { taken } = rowBounds(wall, row, D, Math.max(0,...rowRun(wall,row,D).map(p=>p.d))), before = new Map(run.map((q) => [q.it, q.x]));
  const stays = run.filter((q) => q.it.kind !== 'gap'), removed = run.length - stays.length;
  const order = stays.filter((q) => !cornerPiece(q.it));
  wall.items = wall.items.filter((it) => !(it.kind === 'gap' && rowOf(it) === row));
  const slots = wall.items.map((it, i) => (rowOf(it) === row && !cornerPiece(it) && !it.cornerBridge && !it.upperFor ? i : -1)).filter((i) => i >= 0);
  slots.forEach((i, k) => { wall.items[i] = order[k].it; });
  order.forEach((q, k) => { if (k === 0 && taken) q.it.x = q.x; else q.it.x = null; });
  const moved = rowRun(wall, row, D).filter((q) => Math.abs(q.x - before.get(q.it)) > 0.01).length;
  return { moved, removed };
}

/* ---- the ceiling -------------------------------------------------------------
   Flat at the room's height unless a wall says otherwise: ceilL / ceilR are the
   ceiling at its left and right ends, the slope runs from slopeFrom to slopeTo
   along the wall (flat before and after), and pitch is how much the ceiling
   rises per foot moving out from the wall (a knee wall under a roof: positive;
   the high wall of a shed roof: negative). */
const numOr = (v, d) => (v === null || v === undefined || v === '' || !Number.isFinite(Number(v)) ? d : Number(v));
export function ceilingSpec(wall, D) {
  const C = Number(D.ceiling) || 96, L = Number(wall?.length) || 0;
  if (!wall || wall.kind === 'island') return { hl: C, hr: C, a: 0, b: L, pitch: 0, L, sloped: false };
  const hl = numOr(wall.ceilL, C), hr = numOr(wall.ceilR, C), a = Math.min(L, Math.max(0, numOr(wall.slopeFrom, 0))), b = Math.min(L, Math.max(a, numOr(wall.slopeTo, L))), pitch = numOr(wall.pitch, 0);
  return { hl, hr, a, b, pitch, L, sloped: Math.abs(hl - C) > 0.01 || Math.abs(hr - C) > 0.01 || Math.abs(pitch) > 0.001 };
}
/* The ceiling height over a wall at s along it, t out from it. */
export function ceilingAt(wall, D, s, t = 0) {
  const c = ceilingSpec(wall, D);
  const h = s <= c.a ? c.hl : s >= c.b ? c.hr : c.hl + ((c.hr - c.hl) * (s - c.a)) / Math.max(1e-6, c.b - c.a);
  return h + (c.pitch * t) / 12;
}
/* The ceiling along the wall face as [s, height] points, left to right. */
export function ceilingLine(wall, D, s0 = 0, s1 = null) {
  const c = ceilingSpec(wall, D), e = s1 === null ? c.L : s1;
  const xs = [...new Set([s0, e, ...[c.a, c.b].filter((x) => x > s0 && x < e)])].sort((x, y) => x - y);
  return xs.map((x) => [x, ceilingAt(wall, D, x)]);
}
/* The lowest ceiling over s0..s1 of a wall, from its face out to depth d. */
export function ceilingOver(wall, D, s0, s1, d = 0) {
  return Math.min(...ceilingLine(wall, D, s0, s1).flatMap(([x]) => [ceilingAt(wall, D, x, 0), ceilingAt(wall, D, x, d)]));
}
export const ceilingTop = (wall, D) => Math.max(Number(D.ceiling) || 96, ...ceilingLine(wall, D).map((q) => q[1]));
/* How far cabinets that run to the ceiling stop short of it, so the crown molding fits above them. */
export function crownDrop(D) {
  const T = trimOf(D);
  return { none: 0, ceiling: T.crownH, cabinets: T.cabCrownH, both: Math.max(T.crownH, T.cabCrownH) }[T.crown] || 0;
}
/* Can this item's top follow a sloped ceiling? */
export const canSlope = (it) => ['tall', 'closet', 'wall', 'panel', 'filler'].includes(it.kind) && !['bridge', 'corner', 'mirror', 'supports'].includes(it.style);

/* Things on a wall that cabinets must not cover (or must be planned around). elev is the bottom above the floor. */
export const OBSTACLES = {
  switch: { label: 'Light switch', width: 3, height: 4.5, elev: 45.75, depth: 0.25 },
  outlet: { label: 'Outlet', width: 3, height: 4.5, elev: 14, depth: 0.25 },
  thermostat: { label: 'Thermostat', width: 3.5, height: 4.5, elev: 58, depth: 1 },
  access: { label: 'Access panel', width: 14, height: 14, elev: 12, depth: 0.5 },
  vent: { label: 'Vent / register', width: 10, height: 4, elev: 0, depth: 0.5 },
  plumbing: { label: 'Plumbing stub-outs', width: 8, height: 6, elev: 18, depth: 2 },
  soffit: { label: 'Soffit / bulkhead', width: 48, height: 12, elev: null, depth: 14 },
  chase: { label: 'Pipe chase / bump-out', width: 12, height: null, elev: 0, depth: 6 },
  fireplace: { label: 'Fireplace', width: 60, height: 54, elev: 0, depth: 16 },
  other: { label: 'Other obstacle', width: 12, height: 12, elev: 36, depth: 2 },
};
export function newObstacle(type, wall, D) {
  const o = OBSTACLES[type] || OBSTACLES.other;
  const width = type === 'soffit' ? Number(wall.length) || o.width : o.width;
  const height = o.height ?? D.ceiling;
  const elev = o.elev ?? D.ceiling - height;
  return { id: uid(), type, from: type === 'soffit' ? 0 : Math.max(0, (Number(wall.length) || 0) / 2 - width / 2), width, height, elev, depth: o.depth };
}

/* Cabinet numbers run through the room: wall by wall, lowers then uppers, left to right. */
export function numberItems(D) {
  const tags = new Map(); let n = 0;
  for (const w of D.walls) {
    const lay = layoutWall(w, D);
    for (const row of ['lower', 'upper', 'stack']) for (const p of lay.filter((q) => q.row === row).sort((a, b) => a.x - b.x)) {
      if (p.it.kind === 'gap') continue;
      tags.set(p.it.id, ++n);
    }
  }
  return tags;
}

/* The industry-style code a builder recognizes: B18, SB36, DB18, W3030, T2490. */
export function code(it) {
  // whole inches run together (W3030); a fraction keeps its hyphen and an x between width and height (W35-7/8x30)
  const dim = (v) => (Number.isInteger(Number(v)) ? String(Number(v)) : frac(Number(v)).replace(' ', '-'));
  const w = dim(it.w), h = Number.isInteger(Number(it.w)) && Number.isInteger(Number(it.h)) ? dim(it.h) : `x${dim(it.h)}`;
  if (isCornerCab(it)) {
    const pie = cornerShape(it) === 'pie';
    if (it.kind === 'base') return ({ corner: pie ? (it.susan === 'yes' ? 'LS' : 'BEC') : 'DCB', 'corner-sink': 'CSB', 'corner-open': 'CBO' }[it.style]) + w;
    if (it.kind === 'wall') return (it.stack ? 'U' : '') + (it.style === 'corner-open' ? 'WOC' : pie ? 'WEC' : 'DCW') + w + h;
    return (it.style === 'corner-open' ? 'TOC' : pie ? 'TEC' : 'DCT') + w + h;
  }
  switch (it.kind) {
    case 'base': return ({ 'drawer-door': 'B', doors: 'BFD', drawers: `DB${hasRows(it) ? it.rows.filter((r) => r.type === 'drawer').reduce((a, r) => a + (Number(r.n) || 1), 0) : it.drawers || 3}-`, sink: 'SB', blind: 'BBC', open: 'BOS', 'micro-drawer': 'BMD', knee: 'KD', bar: 'OB' }[it.style] || 'B') + w;
    case 'wall': return it.style === 'mirror' ? `MIR${w}${h}` : it.style === 'supports' ? `SS${w}` : (it.stack ? 'U' : '') + ({ glass: 'WG', open: 'WOS', lift: 'WL', micro: 'WMC', spice: 'SR' }[it.style] || 'W') + w + h;
    case 'tall': return ({ oven: 'OV', 'double-oven': 'ODV', 'oven-micro': 'OVM', 'oven-coffee': 'OVC', 'oven-warming': 'OVW', pantry: 'T', doors: 'T', open: 'TOS', hutch: 'TH' }[it.style] || 'T') + w + h;
    case 'closet': return ({ 'double-hang': 'CDH', 'long-hang': 'CLH', shelves: 'CSH', drawers: 'CDR', shoes: 'CSS', corner: 'CLC', bridge: 'CBS', pantry: 'PS' }[it.style] || 'C') + (openPantry(it) ? (it.support === 'cleats' ? 'CL' : 'W') : '') + w + (it.style === 'pantry' ? h : '');
    case 'filler': return `F${w}`;
    case 'panel': return `EP${h}`;
    case 'appliance': return (APPLIANCES[it.appliance] || 'Appliance').toUpperCase();
    default: return '';
  }
}
/* Fronts laid out by hand, top to bottom in words: like rows run together ("3 drawers over 2 doors"). */
export function rowsText(it) {
  const word = { drawer: ['drawer', 'drawers'], door: ['door', 'doors'], false: ['false front', 'false fronts'] };
  const runs = [];
  for (const r of it.rows) { const last = runs[runs.length - 1]; if (last && last.type === r.type) last.n += Number(r.n) || 1; else runs.push({ type: r.type, n: Number(r.n) || 1 }); }
  return runs.map((r) => (r.type === 'open' ? 'open' : `${r.n} ${word[r.type][r.n > 1 ? 1 : 0]}`)).join(' over ');
}
export function describe(it) {
  if (it.label) return it.label;
  if (it.kind === 'appliance') return `${APPLIANCES[it.appliance] || 'Appliance'} (by others)`;
  if (it.kind === 'panel' && it.frameFor) return 'Solid vertical';
  const os = openSides(it), fl = (floorBottom(it) ? ', floor is the bottom' : '') + (os.L && os.R ? ', no sides' : os.L ? ', no left side' : os.R ? ', no right side' : '');
  if (hasRows(it)) return `${it.kind === 'wall' ? (it.stack ? 'Stacked' : 'Wall') : KIND_LABEL[it.kind]} — ${rowsText(it)}${fl}`;
  const st = (STYLES[it.kind] || []).find(([k]) => k === it.style);
  if (isCornerCab(it)) return `${it.kind === 'wall' ? (it.stack ? 'Stacked' : 'Wall') : KIND_LABEL[it.kind]} — ${st[1].toLowerCase()}, ${cornerShape(it) === 'pie' ? 'L-shaped' : 'diagonal'}${it.kind === 'base' && it.style === 'corner' && it.susan === 'yes' ? ', lazy susan' : ''}${fl}`;
  if (it.kind === 'wall' && it.style === 'supports') return `Shelves on ${(SUPPORTS.find(([k]) => k === (it.support || 'brackets')) || SUPPORTS[0])[1].toLowerCase()}`;
  if (openPantry(it)) return `${it.shelving === 'wall' ? (it.style === 'corner' ? 'L open shelving' : 'Open shelving') : it.style === 'corner' ? 'L pantry shelves' : 'Pantry shelves'} ${it.support === 'cleats' ? (noPosts(it) ? 'on wood cleats on the wall and at the ends, no front supports' : 'on wood cleats, supports down the front to the floor') : 'on wall standards, to the floor'}`;
  if (it.kind === 'closet' && it.style === 'pantry') return `Pantry shelves${(Number(it.h) || 0) <= 60 ? ', counter height' : ''}, sides to the floor`;
  return `${it.kind === 'wall' ? (it.stack ? 'Stacked' : 'Wall') : KIND_LABEL[it.kind] || ''}${st ? ` — ${st[1].toLowerCase()}` : ''}${fl}`;
}

/* ---- the plan ------------------------------------------------------------- */
const rotR = ([x, y]) => [-y, x];
/* u turned by deg (positive = to the right, clockwise in the plan); a square turn stays exact. */
const snap = (v) => (Math.abs(v) < 1e-12 ? 0 : Math.abs(Math.abs(v) - 1) < 1e-12 ? Math.sign(v) : v);
const turnBy = ([x, y], deg) => { const r = (deg * Math.PI) / 180, c = snap(Math.cos(r)), si = snap(Math.sin(r)); return [snap(x * c - y * si), snap(x * si + y * c)]; };
/* The corner after a wall, in degrees between the two wall faces (90 = square), and the turn it makes. */
export const cornerAngle = (w) => { const a = Number(w?.angle); return Number.isFinite(a) && a > 0 ? Math.min(180, Math.max(20, a)) : 90; };
export const turnAfter = (w) => (180 - cornerAngle(w)) * (w.corner === 'left' ? -1 : 1);
/* How far from an inside corner a run of depth d must start so it clears the run of depth d on the other wall: d at a square corner, less when the corner opens up. */
export const cornerReach = (w, d) => { const a = cornerAngle(w); return a >= 179.9 ? 0 : a === 90 ? d : d / Math.tan((a * Math.PI) / 360); };

/* Each wall's start point, direction u (left → right as you face it) and n
   (into the room). Islands are placed by their own x, y and rotation. */
export function wallFrames(D) {
  let p = [0, 0], u = [1, 0];
  const frames = new Map();
  let prevCorner = null, prevTurn = 0;
  for (const w of D.walls) {
    if (w.kind === 'island') {
      const uu = turnBy([1, 0], Number(w.rot) || 0);
      frames.set(w.id, { p: [Number(w.x) || 0, Number(w.y) || 0], u: uu, n: rotR(uu), prevCorner: null, prevTurn: 0, turn: 0, island: true });
      continue;
    }
    frames.set(w.id, { p: [...p], u: [...u], n: rotR(u), prevCorner, prevTurn, turn: turnAfter(w) });
    p = [p[0] + u[0] * w.length, p[1] + u[1] * w.length];
    u = turnBy(u, turnAfter(w));
    prevCorner = w.corner === 'left' ? 'left' : 'right'; prevTurn = turnAfter(w);
  }
  // the corner after the last chained wall only matters if something follows it
  return frames;
}
/* ---- changing the room ------------------------------------------------------ */
const turnOf = (u0, u1) => (Math.atan2(u0[0] * u1[1] - u0[1] * u1[0], u0[0] * u1[0] + u0[1] * u1[1]) * 180) / Math.PI;
const r3 = (v) => Math.round(v * 1000) / 1000;
const hyp = (v) => Math.hypot(v[0], v[1]);
/* Is the room closed: does the last wall end where the first one starts? */
export function roomClosed(D, tol = 1.5) {
  const ch = chain(D); if (ch.length < 3) return false;
  const f = wallFrames(D), L = ch[ch.length - 1], e = at(f.get(L.id), Number(L.length) || 0, 0);
  return hyp(e) < tol;
}
/* Set one corner's angle (and which way it turns). In a closed room only the walls
   at that corner move: the side after it swings round the corner (keeping its length)
   and the side after that stretches or shrinks to meet the rest of the room, which
   stays where it is. A side is a straight run of walls (a wall with a doorway in it
   moves as one piece; a doorway never changes width). If that would move wall A, the
   side before the corner swings instead and the one before it stretches (prefer
   'before' asks for that way first, as when that side is the one being dragged). Returns
   { closed, ok }: ok is false when the walls can't meet at that angle. */
export function setCornerAngle(D, w, a, side = null, prefer = 'after', strict = false) {
  const ch = chain(D), n = ch.length, k = ch.indexOf(w);
  const f0 = wallFrames(D), U = ch.map((x) => f0.get(x.id).u), Ln = ch.map((x) => Number(x.length) || 0);
  const P = ch.map((x) => f0.get(x.id).p);
  const closed = n >= 3 && k >= 0 && roomClosed(D);
  const before = turnOf(U[k], U[(k + 1) % n]), oldAngle = w.angle, oldSide = w.corner;
  w.angle = r3(clamp(a, 20, 180)); if (side) w.corner = side;
  if (!closed) return { closed: false, ok: true };
  const delta = turnAfter(w) - before;
  if (Math.abs(delta) < 1e-9) return { closed, ok: true };
  const md = (i) => ((i % n) + n) % n;
  // the sides: straight runs of walls between real corners (this corner always counts)
  const ends = ch.map((_, c) => c === k || Math.abs(turnOf(U[c], U[md(c + 1)])) > 0.1).map((v, c) => (v ? c : -1)).filter((c) => c >= 0);
  if (ends.length < 3) { w.angle = oldAngle; w.corner = oldSide; return { closed, ok: false }; }
  const sideOf = (i) => { const out = []; let s0 = i; while (!ends.includes(md(s0 - 1))) s0 = md(s0 - 1); for (let j = s0; ; j = md(j + 1)) { out.push(j); if (ends.includes(j)) break; } return out; };
  const add = (p, u, l) => [p[0] + u[0] * l, p[1] + u[1] * l];
  // one way of doing it: swing = the side that turns about the corner, fit = the side that stretches
  const attempt = (forward) => {
    const dirs = U.map((u) => [...u]), lens = [...Ln];
    let swing, fit, from, to;
    if (forward) {
      swing = sideOf(md(k + 1)); fit = sideOf(md(swing[swing.length - 1] + 1));
      for (const i of swing) dirs[i] = turnBy(dirs[i], delta);
      from = swing.reduce((q, i) => add(q, dirs[i], lens[i]), P[md(k + 1)]); to = P[md(fit[fit.length - 1] + 1)];
    } else {
      swing = sideOf(k); fit = sideOf(md(swing[0] - 1));
      for (const i of swing) dirs[i] = turnBy(dirs[i], -delta);
      to = [...swing].reverse().reduce((q, i) => add(q, dirs[i], -lens[i]), P[md(k + 1)]); from = P[fit[0]];
    }
    if (fit.includes(k) || swing.some((i) => fit.includes(i))) return null;
    const V = [to[0] - from[0], to[1] - from[1]], tot = hyp(V); if (tot < 1) return null;
    const d = [V[0] / tot, V[1] / tot], give = fit.filter((i) => !ch[i].doorway);
    if (!give.length) return null;
    const g = give.reduce((x, y) => (lens[y] > lens[x] ? y : x)), rest = fit.filter((i) => i !== g).reduce((t, i) => t + lens[i], 0);
    if (tot - rest < 1) return null;
    lens[g] = r3(tot - rest);
    for (const i of fit) dirs[i] = [...d];
    // the corners that changed: either side of the swinging side and of the stretching one
    const cs = [...new Set([md(swing[0] - 1), swing[swing.length - 1], md(fit[0] - 1), fit[fit.length - 1]])].filter((c) => c !== k);
    const next = cs.map((c) => { const t = turnOf(dirs[c], dirs[md(c + 1)]); return { c, side: t < -1e-9 ? 'left' : 'right', angle: r3(180 - Math.abs(t)) }; });
    if (next.some((q) => q.angle < 20)) return null;
    const movesA = swing.includes(0) || fit.includes(0);
    return { dirs, lens, next, g, movesA, forward };
  };
  // strict (a drag): only the side being dragged swings, even when that moves wall A
  const tries = (strict ? [attempt(prefer !== 'before')] : prefer === 'before' ? [attempt(false), attempt(true)] : [attempt(true), attempt(false)]).filter(Boolean);
  const r = strict ? tries[0] : tries.find((t) => !t.movesA) || tries[0];
  if (!r) { w.angle = oldAngle; w.corner = oldSide; return { closed, ok: false }; }
  ch[r.g].length = r.lens[r.g];
  for (const q of r.next) { ch[q.c].corner = q.side; ch[q.c].angle = q.angle; }
  if (r.movesA) {
    // walk round from the corner, which never moves, to find wall A's new start
    const Pn = [];
    let q = P[md(k + 1)];
    for (let j = 0, i = md(k + 1); j < n; j++, i = md(i + 1)) { Pn[i] = q; q = add(q, r.dirs[i], i === r.g ? r.lens[i] : Ln[i]); }
    moveOrigin(D, Pn[0], r.dirs[0]);
  }
  return { closed, ok: true };
}
/* Wall A now starts at O running along u0 (both in the old plan's terms). The plan is drawn
   from wall A, so the islands are moved to stay where they were in the room, and the drawing
   turns the other way on the page, so the room looks as it did. */
function moveOrigin(D, O, u0) {
  const th = (Math.atan2(u0[1], u0[0]) * 180) / Math.PI, nn = [-u0[1], u0[0]];
  for (const isl of D.walls.filter((x) => x.kind === 'island')) {
    const rel = [(Number(isl.x) || 0) - O[0], (Number(isl.y) || 0) - O[1]];
    isl.x = r16(rel[0] * u0[0] + rel[1] * u0[1]); isl.y = r16(rel[0] * nn[0] + rel[1] * nn[1]);
    isl.rot = r3((((Number(isl.rot) || 0) - th) % 360 + 360) % 360);
  }
  D.planRot = r3(((((Number(D.planRot) || 0) + th) % 360) + 540) % 360 - 180);
}
/* Take a wall out of the room. The walls after it keep running the way they did (the corner
   before the gap is set to the turn between its neighbors), so they move up by the wall's
   length and the room is left open there; closeRoom joins it again. Taking out wall A makes
   the next wall wall A, where it was. When its neighbors run opposite ways (wall B of a box)
   they can't meet, so the corner before it stays and the walls after it swing round instead.
   A doorway goes with removeDoorway, an island just goes. */
export function removeWall(D, w) {
  if (w.kind === 'island') { D.walls = D.walls.filter((x) => x !== w); return true; }
  const ch = chain(D), k = ch.indexOf(w); if (k < 0) return false;
  const f = wallFrames(D), prev = ch[k - 1], next = ch[k + 1];
  if (prev && next) {
    const t = turnOf(f.get(prev.id).u, f.get(next.id).u);
    if (180 - Math.abs(t) >= 20) { prev.corner = t < -1e-9 ? 'left' : 'right'; prev.angle = r3(180 - Math.abs(t)); }
  }
  if (!prev && next) moveOrigin(D, f.get(next.id).p, f.get(next.id).u);
  D.walls = D.walls.filter((x) => x !== w);
  reletter(D);
  return true;
}
/* Join the room up: make the last wall end where wall A starts. Every corner keeps its angle and
   the gap is taken up in the lengths of two walls that run different ways (the smallest change;
   the walls nearest the end when it's a tie), never a doorway's. When the lengths can't do it,
   the last wall turns at its start to run straight to wall A. Returns { ok, changed: [{ w, from, to }],
   turned: { w, from, to } | null }. */
export function closeRoom(D) {
  const ch = chain(D), n = ch.length; if (n < 3) return { ok: false, changed: [], turned: null };
  const f = wallFrames(D), Lw = ch[n - 1], Ln = ch.map((x) => Number(x.length) || 0), U = ch.map((x) => f.get(x.id).u);
  const e = at(f.get(Lw.id), Ln[n - 1], 0), g = [-e[0], -e[1]];
  if (hyp(g) < 1 / 32) return { ok: true, changed: [], turned: null };
  const MIN = 6, free = ch.map((_, i) => i).filter((i) => !ch[i].doorway);
  let best = null;
  for (const i of free) for (const j of free) {
    if (j <= i) continue;
    const cr = U[i][0] * U[j][1] - U[i][1] * U[j][0]; if (Math.abs(cr) < 0.2) continue;
    const a = (g[0] * U[j][1] - g[1] * U[j][0]) / cr, b = (U[i][0] * g[1] - U[i][1] * g[0]) / cr;
    if (Ln[i] + a < MIN || Ln[j] + b < MIN) continue;
    const cost = Math.abs(a) + Math.abs(b) - (i + j) * 1e-6;
    if (!best || cost < best.cost - 1e-9) best = { i, j, a, b, cost };
  }
  if (best) {
    const changed = [];
    for (const [i, d] of [[best.i, best.a], [best.j, best.b]]) {
      const to = r16(Ln[i] + d); if (Math.abs(to - Ln[i]) < 1 / 32) continue;
      changed.push({ w: ch[i], from: Ln[i], to }); ch[i].length = to;
    }
    if (roomClosed(D)) return { ok: true, changed, turned: null };
    for (const c of changed) c.w.length = c.from;
  }
  // the lengths can't close it: the last wall runs from where it starts straight to wall A
  const prev = ch[n - 2], S = f.get(Lw.id).p, len = hyp(S);
  if (Lw.doorway || prev.doorway || len < MIN) return { ok: false, changed: [], turned: null };
  const t = turnOf(f.get(prev.id).u, [-S[0] / len, -S[1] / len]);
  if (180 - Math.abs(t) < 20) return { ok: false, changed: [], turned: null };
  const from = cornerAngle(prev);
  prev.corner = t < -1e-9 ? 'left' : 'right'; prev.angle = r3(180 - Math.abs(t));
  const changed = [{ w: Lw, from: Ln[n - 1], to: r16(len) }]; Lw.length = r16(len);
  return { ok: roomClosed(D), changed, turned: { w: prev, from, to: prev.angle } };
}
/* The corner after the last wall, round to the first: from where the walls run when the room is closed. */
export function closingCorner(D) {
  const ch = chain(D); if (ch.length < 3 || !roomClosed(D)) return null;
  const f = wallFrames(D), t = turnOf(f.get(ch[ch.length - 1].id).u, f.get(ch[0].id).u);
  return { wall: ch[ch.length - 1], side: t < -1e-9 ? 'left' : 'right', angle: r3(180 - Math.abs(t)) };
}
/* Dragging a wall on the plan turns its straight run (a wall with a doorway in it is one
   run) about a corner. In a closed room that is the end of the run farther from where it
   was grabbed, and the run past the other end stretches to meet it; in an open room it is
   the start of the run, and everything after follows (the first run of an open room holds
   the plan in place, so it doesn't drag). In a closed room wall A's run drags too: the plan
   is then drawn from wall A's new place. s is how far along w it was grabbed. Returns
   { corner, pivot, prefer, t, still } (t, the corner's turn now; still, a wall that doesn't
   move, to hold the view on while dragging) or null. */
export function wallPivot(D, w, s) {
  const ch = chain(D), n = ch.length, i = ch.indexOf(w); if (i < 0 || n < 2) return null;
  const f = wallFrames(D), U = ch.map((x) => f.get(x.id).u), closed = roomClosed(D), md = (j) => ((j % n) + n) % n;
  const straight = (c) => (closed || c < n - 1) && Math.abs(turnOf(U[c], U[md(c + 1)])) <= 0.1;
  const runAt = (j) => {
    let a = j, b = j;
    for (let g = 0; g < n && (closed || a > 0) && straight(md(a - 1)) && md(a - 1) !== b; g++) a = md(a - 1);
    for (let g = 0; g < n && (closed || b < n - 1) && straight(b) && md(b + 1) !== a; g++) b = md(b + 1);
    const out = []; for (let x = a; ; x = md(x + 1)) { out.push(x); if (x === b) break; }
    return out;
  };
  const run = runAt(i), a = run[0], b = run[run.length - 1];
  if (!closed && a === 0) return null;
  if (closed && runAt(md(b + 1)).includes(i)) return null; // the whole room is one run
  const tot = run.reduce((t, j) => t + (Number(ch[j].length) || 0), 0), at0 = run.slice(0, run.indexOf(i)).reduce((t, j) => t + (Number(ch[j].length) || 0), 0) + s;
  const fromStart = !closed || at0 > tot / 2;
  const c = fromStart ? md(a - 1) : b;
  const fc = f.get(ch[c].id), pivot = at(fc, Number(ch[c].length) || 0, 0);
  return { corner: ch[c], pivot, prefer: fromStart ? 'after' : 'before', t: turnOf(U[c], U[md(c + 1)]), still: ch[fromStart ? c : md(c + 1)] };
}
/* A doorway's width: the opening and the doorway change together, and the walls beside
   it on the same line give or take the difference, so nothing else moves (and a closed
   room stays closed): the wall before it first (the doorway is at its far end, so nothing
   on it moves), then the wall after it (whose things are moved to stay where they are).
   A doorway never runs into the wall past them: each keeps at least DOOR_RETURN, and a
   width past that is cut back to the most there is room for. With no wall beside it on
   its line, it just gets wider. Returns { ok, width, max, clamped }. */
export const DOOR_RETURN = 1;
export function doorwayMax(D, w) {
  if (!w.doorway) return Infinity;
  const { prev, next } = doorSides(D, w);
  if (!prev && !next) return Infinity;
  const give = (x) => (x ? Math.max(0, (Number(x.length) || 0) - DOOR_RETURN) : 0);
  return (Number(w.length) || 0) + give(prev) + give(next);
}
export function setDoorwayWidth(D, w, width) {
  if (!w.doorway || chain(D).indexOf(w) < 0) return { ok: false };
  const { prev, next } = doorSides(D, w), max = doorwayMax(D, w);
  let want = r16(Math.max(12, width)), clamped = false;
  if (want > max) { want = Math.floor(max * 16) / 16; clamped = true; }
  const dl = want - (Number(w.length) || 0), o = (w.openings || [])[0];
  if (Math.abs(dl) > 1e-6 && (prev || next)) {
    // narrower: the wall before it grows (or the one after, when there is none before)
    const fromPrev = prev ? (dl < 0 ? dl : Math.min(dl, Math.max(0, (Number(prev.length) || 0) - DOOR_RETURN))) : 0;
    const fromNext = dl - fromPrev;
    if (fromPrev) prev.length = r16((Number(prev.length) || 0) - fromPrev);
    if (fromNext) { shiftContents(D, next, -fromNext); next.length = r16((Number(next.length) || 0) - fromNext); }
  }
  w.length = want; if (o) { o.width = want; o.from = 0; }
  return { ok: true, width: want, max, clamped };
}
/* Keep a door inside its wall with a return of at least DOOR_RETURN each side; false if the wall is too short for a 12" door. */
export function fitDoor(w, o) {
  const L = Number(w.length) || 0, wd = Math.min(Number(o.width) || 0, L - 2 * DOOR_RETURN);
  if (wd < 12) return false;
  o.width = r16(wd); o.from = r16(clamp(Number(o.from) || 0, DOOR_RETURN, L - DOOR_RETURN - wd));
  return true;
}
/* Put a door or opening in a wall as a doorway of its own: the wall splits at it into the
   piece before, the doorway and the piece after, in place (the pieces take the next letters). */
export function splitAtDoor(D, w, o) {
  if (w.doorway || w.kind === 'island' || chain(D).indexOf(w) < 0 || !fitDoor(w, o)) return null;
  const a = Number(o.from), b = a + Number(o.width);
  const [before, after] = cutWall(D, { ...w, openings: (w.openings || []).filter((x) => x !== o) }, a, b);
  after.corner = w.corner; if (w.angle !== undefined) after.angle = w.angle; else delete after.angle;
  before.corner = 'right'; before.angle = 180; after.name = '';
  const door = { ...newWall('Doorway', r16(b - a)), doorway: true, thickness: w.thickness, corner: 'right', angle: 180, openings: [{ ...o, from: 0 }] };
  if (ceilingSpec(w, D).sloped) { door.ceilL = r16(ceilingAt(w, D, a)); door.ceilR = r16(ceilingAt(w, D, b)); }
  D.walls.splice(D.walls.indexOf(w), 1, before, door, after);
  reletter(D);
  return { before, door, after };
}
/* The walls either side of a doorway on the same line (null where there is none). */
function doorSides(D, w) {
  const ch = chain(D), n = ch.length, i = ch.indexOf(w), closed = roomClosed(D);
  const prev = closed || i > 0 ? ch[md0(i - 1, n)] : null, next = closed || i < n - 1 ? ch[md0(i + 1, n)] : null;
  return {
    ch, i,
    prev: prev && !prev.doorway && prev.kind !== 'open' && cornerAngle(prev) >= 179.9 ? prev : null,
    next: next && next !== prev && !next.doorway && next.kind !== 'open' && cornerAngle(w) >= 179.9 ? next : null,
  };
}
/* Move what is on a wall along it by dx (things placed by the run are pinned where they were first). */
function shiftContents(D, w, dx) {
  const pos = new Map(layoutWall(w, D).map((p) => [p.it, p.x]));
  for (const it of w.items) if (w.kind !== 'island') it.x = r16(Math.max(0, (it.x !== undefined && it.x !== null && it.x !== '' ? Number(it.x) : pos.get(it) ?? 0) + dx));
  for (const q of w.openings || []) q.from = r16(Math.max(0, (Number(q.from) || 0) + dx));
  for (const q of w.obstacles || []) q.from = r16(Math.max(0, (Number(q.from) || 0) + dx));
}
/* Slide a doorway along its wall: left is the new length of the wall before it; the wall
   after it gives or takes the same, so nothing else moves. */
export function moveDoorway(D, w, left) {
  const { prev, next } = doorSides(D, w);
  if (!w.doorway || !prev || !next) return { ok: false };
  const P = Number(prev.length) || 0, N = Number(next.length) || 0;
  const nl = r16(clamp(left, DOOR_RETURN, P + N - DOOR_RETURN)), d = nl - P;
  if (Math.abs(d) < 1e-6) return { ok: true, left: nl, clamped: Math.abs(nl - left) > 1e-6 };
  shiftContents(D, next, -d);
  prev.length = nl; next.length = r16(N - d);
  return { ok: true, left: nl, clamped: Math.abs(nl - left) > 1e-6 };
}
/* Take a doorway out: the walls either side join back into one (wall A keeps its place
   when it is one of them), or the one beside it grows across the gap. */
export function removeDoorway(D, w) {
  const { ch, i, prev, next } = doorSides(D, w);
  if (!w.doorway || i < 0) return false;
  const dw = Number(w.length) || 0, islands = D.walls.filter((x) => x.kind === 'island');
  const drop = (...xs) => { D.walls = D.walls.filter((x) => !xs.includes(x)); };
  // wall A's start moving back along +x: the islands, drawn from it, move the other way to stay put
  const aMovesBack = (dx) => { for (const isl of islands) isl.x = r16((Number(isl.x) || 0) + dx); };
  if (prev && next) {
    const P = Number(prev.length) || 0, off = P + dw;
    shiftContents(D, next, off);
    if (next === ch[0]) {
      next.items = [...prev.items, ...next.items]; next.openings = [...(prev.openings || []), ...(next.openings || [])]; next.obstacles = [...(prev.obstacles || []), ...(next.obstacles || [])];
      next.length = r16(P + dw + (Number(next.length) || 0));
      aMovesBack(off); drop(prev, w);
    } else {
      prev.items = [...prev.items, ...next.items]; prev.openings = [...(prev.openings || []), ...(next.openings || [])]; prev.obstacles = [...(prev.obstacles || []), ...(next.obstacles || [])];
      prev.length = r16(off + (Number(next.length) || 0));
      prev.corner = next.corner; if (next.angle !== undefined) prev.angle = next.angle; else delete prev.angle;
      drop(w, next);
    }
  } else if (prev) {
    prev.length = r16((Number(prev.length) || 0) + dw);
    prev.corner = w.corner; if (w.angle !== undefined) prev.angle = w.angle; else delete prev.angle;
    drop(w);
  } else if (next) {
    shiftContents(D, next, dw);
    next.length = r16((Number(next.length) || 0) + dw);
    if (next === ch[0]) aMovesBack(dw);
    drop(w);
  } else { w.doorway = false; w.name = ''; w.openings = []; }
  reletter(D);
  return true;
}
const md0 = (j, n) => ((j % n) + n) % n;
/* Give the walls letters in order round the room (only the ones named with a single letter; a doorway has none). */
export function reletter(D) {
  let i = 0;
  for (const w of chain(D)) { if (w.doorway) continue; if (/^[A-Z]?$/.test(String(w.name || '').trim())) w.name = String.fromCharCode(65 + Math.min(25, i)); i++; }
}
/* Cut a wall into the piece before a and the piece after b (b ≥ a), sharing out what is on it. */
function cutWall(D, w, a, b) {
  const L = Number(w.length) || 0, lay = layoutWall(w, D), cs = ceilingSpec(w, D), sloped = cs.sloped;
  const base = { ...w }; delete base.id;
  const A = { ...newWall(w.name, r16(a)), ...base, id: uid(), length: r16(a), items: [], openings: [], obstacles: [], corner: 'right', angle: 180 };
  const B = { ...newWall('', r16(L - b)), ...base, id: uid(), name: '', length: r16(L - b), items: [], openings: [], obstacles: [] };
  for (const p of lay) {
    const mid = p.x + p.w / 2;
    if (mid <= (a + b) / 2) A.items.push(p.it); else B.items.push({ ...p.it, x: r16(Math.max(0, p.x - b)) });
  }
  for (const o of w.openings || []) { const f = Number(o.from) || 0; if (f + (Number(o.width) || 0) / 2 <= (a + b) / 2) A.openings.push(o); else B.openings.push({ ...o, from: r16(Math.max(0, f - b)) }); }
  for (const o of w.obstacles || []) { const f = Number(o.from) || 0; if (f + (Number(o.width) || 0) / 2 <= (a + b) / 2) A.obstacles.push(o); else B.obstacles.push({ ...o, from: r16(Math.max(0, f - b)) }); }
  for (const X of [A, B]) for (const k of ['ceilL', 'ceilR', 'slopeFrom', 'slopeTo']) delete X[k];
  if (sloped) {
    A.ceilL = cs.hl; A.ceilR = r16(ceilingAt(w, D, a)); A.slopeFrom = r16(Math.min(cs.a, a)); A.slopeTo = r16(Math.min(cs.b, a));
    B.ceilL = r16(ceilingAt(w, D, b)); B.ceilR = cs.hr; B.slopeFrom = r16(clamp(cs.a - b, 0, L - b)); B.slopeTo = r16(clamp(cs.b - b, 0, L - b));
  }
  return [A, B];
}
/* Split a wall in two at s from its left end: a straight joint the angle of which can then be changed, for a jog or a bend. */
export function splitWall(D, w, sAt) {
  const L = Number(w.length) || 0; if (!(sAt > 1 && sAt < L - 1)) return null;
  const [A, B] = cutWall(D, w, sAt, sAt);
  B.corner = w.corner; if (w.angle !== undefined) B.angle = w.angle; else delete B.angle;
  D.walls.splice(D.walls.indexOf(w), 1, A, B);
  reletter(D);
  return [A, B];
}
/* A new wall after this one (or at the end of the room). */
export function insertWall(D, after = null, length = 48) {
  const ch = chain(D), i = after ? D.walls.indexOf(after) : D.walls.indexOf(ch[ch.length - 1]);
  const nw = newWall('', length, after ? { corner: 'right' } : {});
  D.walls.splice(i + 1, 0, nw);
  reletter(D);
  return nw;
}
/* Make a door the way into the room: the wall it is on splits at it, the piece to the
   left as you walk in becomes wall A and the room runs clockwise from there, ending with
   the piece on the other side and then the doorway itself. Islands keep their places. */
export function startAtDoor(D, w, o) {
  const ch = chain(D), n = ch.length, k = ch.indexOf(w); if (k < 0) return false;
  const a = Number(o.from) || 0, b = a + (Number(o.width) || 0), L = Number(w.length) || 0;
  if (b <= a || a < 0 || b > L) return false;
  const f = wallFrames(D), closed = roomClosed(D), fw = f.get(w.id);
  // the corner from the last wall round to the first becomes an ordinary corner: set it from where the walls actually run
  const last = ch[n - 1], lt = turnOf(f.get(last.id).u, f.get(ch[0].id).u);
  if (closed && last !== w) { last.corner = lt < -1e-9 ? 'left' : 'right'; last.angle = r3(180 - Math.abs(lt)); }
  const [before, after] = cutWall(D, { ...w, openings: (w.openings || []).filter((x) => x !== o) }, a, b);
  after.corner = w.corner; if (w.angle !== undefined) after.angle = w.angle; else delete after.angle;
  if (last === w && closed) { after.corner = lt < -1e-9 ? 'left' : 'right'; after.angle = r3(180 - Math.abs(lt)); }
  before.name = ''; before.corner = 'right'; before.angle = 180;
  const door = { ...newWall('Doorway', r16(b - a)), doorway: true, thickness: w.thickness, corner: 'right', angle: 180, openings: [{ ...o, from: 0 }] };
  if (ceilingSpec(w, D).sloped) { door.ceilL = r16(ceilingAt(w, D, a)); door.ceilR = r16(ceilingAt(w, D, b)); }
  const order = [after, ...ch.slice(k + 1), ...ch.slice(0, k), before, door];
  // islands: measured from the new wall A's start, along it
  const O = at(fw, b, 0), u = fw.u, nn = [-u[1], u[0]], th = (Math.atan2(u[1], u[0]) * 180) / Math.PI;
  const islands = D.walls.filter((x) => x.kind === 'island');
  for (const isl of islands) {
    const rel = [(Number(isl.x) || 0) - O[0], (Number(isl.y) || 0) - O[1]];
    isl.x = r16(rel[0] * u[0] + rel[1] * u[1]); isl.y = r16(rel[0] * nn[0] + rel[1] * nn[1]);
    isl.rot = r3((((Number(isl.rot) || 0) - th) % 360 + 360) % 360);
  }
  D.walls = [...order, ...islands];
  D.planRot = 0; // the door wall across the top
  reletter(D);
  return true;
}
export const at = (f, s, t) => [f.p[0] + f.u[0] * s + f.n[0] * t, f.p[1] + f.u[1] * s + f.n[1] * t];

/* The four plan corners of an item (s along the wall, t out from it), in order round it. */
export const planQuad = (f, s0, s1, t0, t1) => [at(f, s0, t0), at(f, s1, t0), at(f, s1, t1), at(f, s0, t1)];
/* How far two convex plan outlines push into each other (0 = apart or only touching). */
export function quadHit(A, B) {
  let depth = Infinity;
  for (const Q of [A, B]) for (let i = 0; i < Q.length; i++) {
    const a = Q[i], b = Q[(i + 1) % Q.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 1e-9) continue;
    const ax = [-(b[1] - a[1]) / L, (b[0] - a[0]) / L];
    const pr = (P) => P.map((q) => q[0] * ax[0] + q[1] * ax[1]);
    const pa = pr(A), pb = pr(B);
    const o = Math.min(Math.max(...pa), Math.max(...pb)) - Math.max(Math.min(...pa), Math.min(...pb));
    if (o <= 0) return 0;
    depth = Math.min(depth, o);
  }
  return Number.isFinite(depth) ? depth : 0;
}
/* Axis-aligned bounds of an item's plan outline: s along the wall, t out from it. */
export function planRect(f, s0, s1, t0, t1) {
  const q = planQuad(f, s0, s1, t0, t1), xs = q.map((c) => c[0]), ys = q.map((c) => c[1]);
  return { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) };
}

/* ---- the counter ------------------------------------------------------------ */
/* Counter sits on base cabinets and over the dishwasher; not over ranges, tall or closets. */
/* Each item may override it: counter 'yes' puts a top on anything on the floor (a closet drawer bank, a washer and dryer), 'no' leaves it off. */
export const counterByDefault = (it) => it.kind === 'base' || (it.kind === 'closet' && it.style === 'pantry' && !openPantry(it) && (Number(it.h) || 0) <= 42) || (it.kind === 'appliance' && ['dw', 'wine', 'beverage', 'ice', 'compactor'].includes(it.appliance)) || (it.kind === 'filler' && rowOf(it) === 'lower' && it.h <= 36);
export const takesCounter = (it) => (it.counter === 'no' ? false : it.counter === 'yes' ? rowOf(it) === 'lower' && it.kind !== 'gap' : counterByDefault(it));
/* An item's own countertop thickness (ctopT: butcher block comes 2, 2½, 3 or 3½ thick), else the shop's. */
export const COUNTER_THICK = [2, 2.5, 3, 3.5];
export const counterThick = (it, D) => Number(it && it.ctopT) || Number(D.shop.counterT) || 0;
export function counterRuns(lay, D, wall = null, { seen = false } = {}) {
  const runs = [];
  const parts = lay.filter((p) => p.row === 'lower' && takesCounter(p.it));
  // the leg of a corner cabinet turning onto this wall: the counter carries on round the corner over it, from the
  // front of the counter on the wall it comes from (seen: from the corner, as an elevation of this wall shows it)
  if (wall && wall.kind !== 'island') for (const into of ['start', 'end']) {
    const c = into === 'start' ? cornerIn(wall, D) : cornerInEnd(wall, D);
    if (!c || !isCornerCab(c.p.it) || !takesCounter(c.p.it)) continue;
    const L = Number(wall.length) || 0, r = seen ? 0 : reachAt(c.turn.angle, Math.max(c.p.d, 12) + D.shop.counterOverhang);
    const [a, b] = into === 'start' ? [r, c.leg] : [L - c.leg, L - r];
    if (b - a > 0.1) parts.push({ ...c.p, x: a, w: b - a, leg: true });
  }
  parts.sort((a, b) => a.x - b.x);
  for (const p of parts) {
    const top = p.it.kind === 'appliance' && p.it.counter !== 'yes' ? 34.5 : p.h;
    const last = runs[runs.length - 1];
    const d = Math.max(p.it.kind === 'filler' ? 0 : p.d, 12), mat = p.it.ctop || '', t = counterThick(p.it, D);
    // a top of its own (butcher block on the pantry unit, or one thicker than the shop's) is a run of its own
    if (last && Math.abs(last.x1 - p.x) < 0.3 && Math.abs(last.top - top) < 0.01 && last.mat === mat && Math.abs(last.t - t) < 0.01) { last.x1 = p.x + p.w; last.d = Math.max(last.d, d); }
    else runs.push({ x0: p.x, x1: p.x + p.w, top, d, mat, t });
  }
  return runs.map((r) => ({ ...r, d: r.d + D.shop.counterOverhang }));
}

/* ---- fronts ---------------------------------------------------------------- */
/* Doors, drawer fronts and false fronts of one item, in its own elevation
   coordinates: x 0..w left → right, y 0..h from its bottom up. Also the face
   frame members when it has one. Used by the elevations, the 3D view and the
   cut list, so the three always agree. */
/* Doors over part or all of an item, or none, in place of what its style gives:
   none: every door comes off (open, shelves showing); full: one row of doors over
   the door and open parts; lower / upper: doors below or above the split (its height
   from the bottom of the item) and open on the other side. Drawers and appliances stay. */
export const FRONTS = [['', 'As the style'], ['none', 'No doors (open)'], ['full', 'Doors over all of it'], ['lower', 'Doors below, open above'], ['upper', 'Doors above, open below']];
const DOORLESS = ['drawers', 'mirror', 'supports', 'knee', 'micro-drawer', 'bar', 'spice'];
/* Styles open to the floor: no toe kick. */
const OPEN_BELOW = ['knee', 'bar'];
/* A base cabinet whose floor is its bottom (bottom 'floor'): no bottom panel and no toe kick; its sides, back, face
   frame and doors come down to the floor. A corner base too: its arms' sides and both backs stand on the floor. */
export const floorBottom = (it) => !!it && it.kind === 'base' && it.bottom === 'floor' && !OPEN_BELOW.includes(it.style);
/* Side panels left off (openSide 'L', 'R' or 'both') so a face-frame cabinet opens into the one beside it: the face
   frame stays, and the bottom, back, stretchers, top and shelves run out to where the side would have been. With no
   side to drill for pins, its shelves are fixed: on a cleat across the back, a cleat on a side that is there, and a
   support post (POST square) at the front of each open side, behind the stile. A drawer's slide on an open side
   screws to a slide rail where the side would have been, from the face frame to the back. */
export const canOpenSide = (it, D) => !!it && ['base', 'wall', 'tall'].includes(it.kind) && !isCornerCab(it) && !['bar', 'knee', 'mirror', 'supports', 'blind', 'spice'].includes(it.style)
  && (D ? construction(it, D) : it.construction || 'faceframe') === 'faceframe';
export const openSides = (it, D) => { const o = canOpenSide(it, D) ? it.openSide : ''; return { L: o === 'L' || o === 'both', R: o === 'R' || o === 'both' }; };
export const OPEN_SIDES = [['', 'Both sides'], ['L', 'No left side, open to the cabinet beside it'], ['R', 'No right side, open to the cabinet beside it'], ['both', 'No sides, open both ways']];
/* How high an item's toe kick is: base and tall on the shop's, none under a knee space, a bar or a floor-bottom base. */
/* Where an item's fronts start from the floor: on its toe kick, or a frameless floor-bottom base's doors lifted off
   the floor by the shop's floorGap (a face frame's bottom rail sits on the floor and the doors overlay it). */
export const frontBase = (it, D) => toeHeight(it, D) + (floorBottom(it) && construction(it, D) !== 'faceframe' ? Math.max(0, Number(D.shop.floorGap ?? SHOP_DEFAULTS.floorGap) || 0) : 0);
export const toeHeight = (it, D) => (it.kind === 'closet' ? closetToe(it, D) : (it.kind === 'base' && !OPEN_BELOW.includes(it.style) && !floorBottom(it)) || it.kind === 'tall' ? Number(D.shop.toeH) || 0 : 0);
/* A sink and faucet: always in a sink base; on an open bar, a door base or an open-shelf base when asked for.
   sinkW is the sink's width (blank: the cabinet less 6", 12" to 33"); sinkType and faucet override the room's. */
export const canSink = (it) => it.kind === 'base' && ['bar', 'doors', 'open'].includes(it.style);
export const hasSink = (it) => it.kind === 'base' && (it.style === 'sink' || it.style === 'corner-sink' || (canSink(it) && it.sink === 'yes'));
export const sinkWidth = (it) => {
  const W = Number(it.w) || 0, v = Number(it.sinkW);
  // a corner sink sits back in the corner, wider than the front under it
  if (isCornerCab(it)) { const fw = cornerFaceWidths(it)[0] || W; return v > 0 ? Math.min(v, 40) : Math.max(12, Math.min(Math.round(fw + 4), 33)); }
  return v > 0 ? Math.min(v, Math.max(8, W - 3)) : Math.max(12, Math.min(W - 6, 33));
};
export const canFront = (it) => !hasRows(it) && (it.kind === 'closet' ? !['bridge', 'corner'].includes(it.style) && !openPantry(it) : ['base', 'wall', 'tall'].includes(it.kind) && !DOORLESS.includes(it.style) && !isCornerCab(it));
// Quick homeowner/pro controls retain the section, its shelves and drawers;
// only its door fronts change. Custom cabinet row layouts remain in the
// detailed front editor, rather than silently rewriting their composition.
export function quickDoorModes(it,D){
 if(!it||!canFront(it))return [];
 if(it.kind==='closet'){
   if(it.style==='drawers')return [['none','No doors'],...(Number(it.h)-closetBottom(it,D)-closetBank(it,D)>=6?[['upper','Doors above drawers']]:[])];
   return [['none','No doors'],['full','Full height'],['lower','Lower only'],['upper','Upper only']];
 }
 if(!['doors','drawer-door','open','pantry','glass','hutch','sink','lift'].includes(it.style))return [];
 return [['none','No doors'],['full','Full coverage'],...(Number(it.h)>=18&&it.style!=='lift'?[['lower','Lower only'],['upper','Upper only']]:[])];
}
export function quickDoorMode(it,D){
 const modes=quickDoorModes(it,D);if(!modes.length)return null;
 if(it.fronts==='none')return 'none';
 if(it.kind==='closet')return it.fronts&&it.fronts!=='none'?(it.style==='drawers'?'upper':it.fronts):'none';
 if(it.fronts&&modes.some(([k])=>k===it.fronts))return it.fronts;
 return fronts(it,D).fronts.some(f=>f.type==='door')?'full':'none';
}
export function setQuickDoorMode(it,D,mode){
 const modes=quickDoorModes(it,D);if(!modes.some(([k])=>k===mode))throw Error('Doors do not fit on this section in that configuration.');
 if(mode==='none'){
   const old=quickDoorMode(it,D);if(old&&old!=='none')it.lastDoorMode=old;
   it.fronts='none';return;
 }
 if(it.kind==='closet'&&it.style==='drawers'&&mode==='upper'){
   // Never cover the drawer bank, including a previously customized split.
   const bank=closetBottom(it,D)+closetBank(it,D);
   if(Number(it.h)-bank<6)throw Error('Allow at least 6″ of open space above the drawers.');
   if(Number(it.split)<bank)delete it.split;
 }
 // Preserve the lift/glass/appliance style when enabling its ordinary doors;
 // an open shelf cabinet receives a full front.
 if(it.kind!=='closet'&&mode==='full'&&['doors','drawer-door','pantry','glass','hutch','sink','lift'].includes(it.style))delete it.fronts;
 else it.fronts=mode;
 it.lastDoorMode=mode;
}
export function toggleQuickDoors(it,D){
 const old=quickDoorMode(it,D),modes=quickDoorModes(it,D);
 if(old===null||modes.length<2)throw Error('No doors fit on this storage section.');
 if(old!=='none')return setQuickDoorMode(it,D,'none');
 const pick=modes.some(([k])=>k===it.lastDoorMode&&k!=='none')?it.lastDoorMode:modes[1][0];
 return setQuickDoorMode(it,D,pick);
}
const closetDrawerH = (it,D) => CLOSET_DRAWER_HEIGHTS.includes(Number(it.drawerBoxH)) ? r16(Number(it.drawerBoxH)+Number(D.shop.drawerTopClear)+Number(D.shop.gap)) : clamp(Number(it.drawerH) || 10, 4, 18);
const closetBank = (it,D) => clamp(Number(it.drawers) || 4, 1, 8) * closetDrawerH(it,D);
/* Where lower / upper doors change to open, from the bottom of the item. */
export function frontSplit(it, D) {
  if (Number(it.split) > 0) return Number(it.split);
  const h = Number(it.h) || 0, toe = it.kind === 'closet' ? closetBottom(it, D) : toeHeight(it, D);
  if (it.kind === 'closet' && it.style === 'drawers' && it.fronts === 'upper') return toe + closetBank(it,D);
  if ((it.kind === 'tall' || it.kind === 'closet') && it.fronts === 'lower') return Math.min(h - 12, 30);
  return Math.round(((toe + h) / 2) * 2) / 2;
}
function overrideDoors(rows, it, D, zoneH, doors) {
  const f = it.fronts; if (!f || !canFront(it)) return rows;
  if (f === 'none') return rows.map((r) => (r.type === 'door' ? { type: 'open', n: 1, h: r.h } : r));
  const body = (r) => r.type === 'door' || r.type === 'open';
  const i = rows.findIndex(body); if (i < 0) return rows;
  const glass = !!rows.find((r) => r.type === 'door' && r.glass);
  const toe = frontBase(it, D);
  const low = clamp(frontSplit(it, D) - toe, 4, Math.max(4, zoneH - 4));
  const group = f === 'full' ? [{ ...doors(null), glass }]
    : f === 'lower' ? [{ type: 'open', n: 1, h: null }, doors(low)]
      : [{ ...doors(null), glass }, { type: 'open', n: 1, h: low }];
  const out = rows.filter((r) => !body(r)); out.splice(i, 0, ...group);
  return out;
}
function rowsFor(it, D, zoneH) {
  const S = D.shop, n2 = (w) => (it.doors ? Number(it.doors) : w > 24 ? 2 : 1);
  const doors = (h = null) => ({ type: 'door', n: n2(it.w), h, hinge: it.hinge || 'L' });
  if (hasRows(it)) return cleanRows(it.rows, it);
  return overrideDoors(styleRows(it, D, zoneH, S, n2, doors), it, D, zoneH, doors);
}
function styleRows(it, D, zoneH, S, n2, doors) {
  switch (it.kind) {
    case 'base':
      switch (it.style) {
        case 'doors': return [doors()];
        case 'drawers': {
          const n = clamp(Number(it.drawers) || 3, 1, 6);
          if (n === 1) return [{ type: 'drawer', n: 1, h: null }];
          const top = Number(it.drawerTop) || S.topDrawer;
          return [{ type: 'drawer', n: 1, h: top }, ...Array.from({ length: n - 1 }, () => ({ type: 'drawer', n: 1, h: null }))];
        }
        case 'sink': return [{ type: 'false', n: 1, h: Number(it.drawerTop) || S.topDrawer }, doors()];
        case 'blind': return [{ type: 'drawer', n: 1, h: Number(it.drawerTop) || S.topDrawer }, { ...doors(), n: it.doors ? Number(it.doors) : 1 }];
        case 'open': return [{ type: 'open', n: 1, h: null }];
        case 'micro-drawer': return [{ type: 'oven', app: 'microdrawer', n: 1, h: 15.5 }, { type: 'drawer', n: 1, h: null }];
        case 'knee': return [{ type: 'drawer', n: 1, h: Number(it.drawerTop) || 4.5 }, { type: 'knee', n: 1, h: null }];
        case 'bar': return [{ type: 'bar', n: 1, h: null }];
        default: return [{ type: 'drawer', n: n2(it.w), h: Number(it.drawerTop) || S.topDrawer }, doors()];
      }
    case 'wall':
      if (it.style === 'open' || it.style === 'spice') return [{ type: 'open', n: 1, h: null }];
      if (it.style === 'lift') return [{ type: 'door', n: 1, h: null, lift: true }];
      if (it.style === 'mirror' || it.style === 'supports') return [];
      if (it.style === 'micro') return [{ ...doors(), h: null }, { type: 'oven', app: 'micro', n: 1, h: 18 }];
      return [{ ...doors(), glass: it.style === 'glass' }];
    case 'tall': {
      const ov = (app, h) => ({ type: 'oven', app, n: 1, h });
      if (it.style === 'oven') return [{ ...doors(), h: null }, ov('oven', 30), { type: 'drawer', n: 1, h: 10 }];
      if (it.style === 'double-oven') return [{ ...doors(), h: null }, ov('oven', 29), ov('oven', 29), { type: 'drawer', n: 1, h: 8 }];
      if (it.style === 'oven-micro') return [{ ...doors(), h: null }, ov('micro', 20), ov('oven', 29), { type: 'drawer', n: 1, h: 10 }];
      if (it.style === 'oven-coffee') return [{ ...doors(), h: null }, ov('coffee', 18), ov('oven', 29), { type: 'drawer', n: 1, h: 10 }];
      if (it.style === 'oven-warming') return [{ ...doors(), h: null }, ov('oven', 30), ov('warming', 10), { type: 'drawer', n: 1, h: null }];
      if (it.style === 'doors') return [doors()];
      if (it.style === 'open') return [{ type: 'open', n: 1, h: null }];
      if (it.style === 'hutch') return [{ ...doors(null), glass: true }, { type: 'open', n: 1, h: 12 }, doors(Math.round(zoneH * 0.36 * 2) / 2)];
      const lower = Math.round((zoneH * 0.58) * 2) / 2;
      return [doors(null), doors(lower)];
    }
    default: return [];
  }
}

/* Fronts laid out by hand: a cabinet of doors, drawers and open parts can list its fronts top to bottom,
   each { type: drawer | door | open | false, n: how many across, h: front height (blank = share what is left) }. */
export const ROW_STYLES = { base: ['doors', 'drawer-door', 'drawers', 'open'], wall: ['doors', 'glass', 'open'], tall: ['pantry', 'doors', 'open', 'hutch'] };
export const ROW_TYPES = [['drawer', 'Drawer'], ['door', 'Doors'], ['open', 'Open'], ['false', 'False front']];
export const canRows = (it) => (ROW_STYLES[it.kind] || []).includes(it.style);
export const hasRows = (it) => canRows(it) && Array.isArray(it.rows) && it.rows.length > 0;
function cleanRows(rows, it) {
  return rows.filter((r) => r && ROW_TYPES.some(([k]) => k === r.type)).map((r) => {
    const n = clamp(Math.round(Number(r.n) || 1), 1, r.type === 'door' ? 2 : r.type === 'drawer' ? 3 : 1), h = Number(r.h) > 0 ? Number(r.h) : null;
    return { type: r.type, n, h, ...(r.type === 'door' ? { hinge: it.hinge || 'L', glass: it.style === 'glass' || !!r.glass } : {}) };
  });
}
/* The rows a cabinet has now, to start editing from. */
export function frontRows(it, D) {
  const zoneH = (Number(it.h) || 0) - frontBase(it, D);
  return rowsFor(it, D, zoneH).map((r) => ({ type: r.type === 'oven' || r.type === 'knee' ? 'open' : r.type, n: r.n || 1, h: r.h || null, ...(r.glass ? { glass: true } : {}) }));
}
/* The style that names a cabinet with these rows (its code: DB3-, B, BFD, BOS…). */
export function styleForRows(it, rows) {
  const has = (t) => rows.some((r) => r.type === t), only = (t) => rows.length > 0 && rows.every((r) => r.type === t);
  if (it.kind === 'base') return only('drawer') ? 'drawers' : only('door') ? 'doors' : only('open') ? 'open' : has('drawer') || has('false') ? 'drawer-door' : 'doors';
  if (it.kind === 'wall') return only('open') ? 'open' : it.style === 'glass' ? 'glass' : 'doors';
  return only('open') ? 'open' : it.style === 'open' ? 'doors' : it.style;
}
/* A drawer box's depth, which is its slide's length: the depth asked for (no deeper than the inside less 1/2"), else the longest slide that fits. */
export const drawerDepth = (it, inside) => { const v = Number(it.drawerD); return v > 0 ? r16(Math.max(6, Math.min(v, inside - 0.5))) : slideLen(inside); };

/* A solid vertical (a full-height panel) framing out a refrigerator or a washer and dryer, on its left, its right or both.
   The panels are ordinary panel items tagged frameFor, so they can be changed or deleted like any other. */
export const FRAMEABLE = ['fridge', 'fridgecol', 'freezer', 'washer', 'dryer', 'washertop', 'dryertop', 'stack', 'laundrycenter'];
export const canFrame = (it) => it.kind === 'appliance' && FRAMEABLE.includes(it.appliance);
export function frameSide(wall, it) {
  const i = wall.items.indexOf(it), at = (j) => wall.items[j]?.frameFor === it.id;
  const l = at(i - 1), r = at(i + 1);
  return l && r ? 'both' : l ? 'left' : r ? 'right' : '';
}
export function setFrame(D, wall, it, side) {
  wall.items = wall.items.filter((q) => q.frameFor !== it.id);
  if (!side || !wall.items.includes(it)) return;
  const lay = layoutWall(wall, D), p = lay.find((q) => q.it === it), x = Number(it.x), t = Number(D.shop.doorT) || 0.75;
  // as tall as what is over it (the cabinet over the fridge or the machines), else the 84" line; as deep as the cabinets for a fridge
  const over = p ? lay.filter((q) => q.row !== 'lower' && q.x < p.x + p.w - 0.1 && q.x + q.w > p.x + 0.1 && q.it.kind !== 'gap') : [];
  const top = over.length ? Math.max(...over.map((q) => q.y + q.h)) : Math.min(84, (Number(D.ceiling) || 96) - crownDrop(D));
  const h = Math.max(Number(it.h) || 0, top), d = ['fridge', 'fridgecol', 'freezer'].includes(it.appliance) ? Math.min(25.5, Math.max(24.75, Number(it.d) || 0)) : Math.max(24, Number(it.d) || 0);
  const panel = (px) => newItem('panel-tall', { frameFor: it.id, w: t, h: r16(h), d: r16(d), ...(Number.isFinite(px) ? { x: r16(px) } : {}) });
  const explicit = it.x !== null && it.x !== undefined && it.x !== '' && Number.isFinite(x);
  let i = wall.items.indexOf(it);
  if (side === 'left' || side === 'both') { wall.items.splice(i, 0, panel(explicit ? x - t : NaN)); i++; }
  if (side === 'right' || side === 'both') wall.items.splice(i + 1, 0, panel(explicit ? x + (Number(it.w) || 0) : NaN));
}

/* The room a drawer's slides have front to back, as the cut list figures it. */
export function drawerRoom(it, D) {
  const S = D.shop, Dp = Number(it.d) || 0;
  if (it.kind === 'closet') return Dp;
  if (it.style === 'knee') return Dp - S.doorT;
  return Dp - S.doorT - (construction(it, D) === 'faceframe' ? S.ffT : 0) - S.backT;
}
/* Does it have drawers to size? */
export const hasDrawers = (it, D) => (it.kind === 'closet' ? it.style === 'drawers' : ['base', 'wall', 'tall'].includes(it.kind) && fronts(it, D).fronts.some((f) => f.type === 'drawer'));

/* Adjustable shelves in a cabinet: the number asked for (0 is none), else the usual for its kind and size. */
export function shelfCount(it) {
  const H = Number(it.h) || 0;
  if (isCornerCab(it) && (it.susan === 'yes' && it.kind === 'base' && it.style === 'corner')) return 0;
  if (isCornerCab(it) && !(it.shelves !== undefined && it.shelves !== null && it.shelves !== '')) return shelfCount(faceItem(it, Number(it.w) || 0, 0, false));
  if (it.shelves !== undefined && it.shelves !== null && it.shelves !== '' && Number.isFinite(Number(it.shelves))) return Math.max(0, Math.round(Number(it.shelves)));
  if (it.kind === 'wall' && it.style === 'spice') return Math.max(1, Math.round(H / 7) - 1); // spice shelves about 7" apart
  if (it.kind === 'wall') return it.style === 'micro' ? 0 : H >= 40 ? 3 : H >= 24 ? 2 : H >= 18 ? 1 : 0;
  if (it.kind === 'tall') return it.style.startsWith('oven') || it.style === 'double-oven' ? 1 : Math.max(1, Math.round(H / 18));
  return ['drawers', 'sink', 'micro-drawer', 'knee', 'bar'].includes(it.style) ? 0 : 1;
}
/* A corner cabinet's fronts, one front of it at a time: each laid out as a cabinet of its own as wide as that front. */
function faceItem(it, w, i, pie) {
  const style = it.style === 'corner-open' ? 'open' : it.style === 'corner-sink' ? 'sink' : it.kind === 'tall' ? 'pantry' : 'doors';
  return { ...it, style, w, rows: undefined, fronts: '', ...(pie ? { doors: 1, hinge: i === 0 ? 'L' : 'R' } : {}) };
}
/* The widths of a corner cabinet's fronts, left to right: from its geometry, else as if the corner were square. */
export function cornerFaceWidths(it, g = null) {
  if (g) return g.faces().map((f) => f.w);
  const W = Number(it.w) || 0, L = Number(it.leg) || W, d = Number(it.d) || 0, left = cornerHand(it) === 'left';
  if (cornerShape(it) === 'pie') return left ? [L - d, W - d] : [W - d, L - d];
  return [Math.hypot(W - d, L - d)];
}
/* Each front of a corner cabinet: { w, F } with F as fronts() gives it for a cabinet that wide. */
export function cornerFaces(it, D, g = null) {
  const pie = cornerShape(it) === 'pie';
  return cornerFaceWidths(it, g).map((w, i) => ({ w, F: fronts(faceItem(it, Math.max(1, w), i, pie), D) }));
}
export function fronts(it, D) {
  // a corner cabinet: its fronts side by side, as if unfolded flat; face says which front each is on
  if (isCornerCab(it)) {
    const fs = cornerFaces(it, D), out = { toe: fs[0].F.toe, cons: fs[0].F.cons, fronts: [], frame: [], zone: { x0: 0, x1: 0, y0: fs[0].F.zone.y0, y1: fs[0].F.zone.y1 } };
    let x = 0;
    fs.forEach((f, i) => { for (const q of f.F.fronts) out.fronts.push({ ...q, x: q.x + x, face: i, pieJoin: cornerShape(it) === 'pie' && i === 1 && q.type === 'door' }); for (const m of f.F.frame) out.frame.push({ ...m, x: m.x + x, face: i }); x += f.w; });
    out.zone.x1 = x;
    return meshFronts(out, it);
  }
  // an open bar is a counter with nothing under it: no box, no frame, no fronts
  if (it.kind === 'base' && it.style === 'bar') { const w = Number(it.w) || 0, h = Number(it.h) || 0; return { toe: 0, cons: construction(it, D), fronts: [{ type: 'bar', x: 0, y: 0, w, h, opening: true }], frame: [], zone: { x0: 0, x1: w, y0: 0, y1: h } }; }
  const out = layFronts(it, D);
  if (slides(it) && it.kind !== 'closet') slideFronts(out, it, D);
  meshFronts(out, it);
  if (isSpice(it)) for (const q of out.fronts) if (q.type === 'open') q.shelves = 0; // its shelves are its own (spiceRails)
  // the shelves, shared by height between the door and open parts; the open parts show theirs
  const segs = [];
  for (const q of out.fronts) {
    if (q.type === 'open') segs.push({ q, h: q.h });
    else if (q.type === 'door' && !segs.some((g) => !g.q && Math.abs(g.y - q.y) < 0.01)) segs.push({ y: q.y, h: q.h });
  }
  const n = shelfCount(it), tot = segs.reduce((a, g) => a + g.h, 0);
  if (segs.length && tot > 0) {
    const raw = segs.map((g) => (n * g.h) / tot), got = raw.map(Math.floor);
    let left = n - got.reduce((a, v) => a + v, 0);
    raw.map((v, i) => [v - got[i], i]).sort((a, b) => b[0] - a[0]).forEach(([, i]) => { if (left > 0) { got[i]++; left--; } });
    segs.forEach((g, i) => { if (g.q) g.q.shelves = got[i]; else for (const q of out.fronts) if (q.type === 'door' && Math.abs(q.y - g.y) < 0.01) q.zoneShelves = got[i]; });
    // each shelf's bottom, from the item's bottom: spread evenly in its part, as the drawings place them
    out.shelfYs = segs.flatMap((g, i) => Array.from({ length: got[i] }, (_, k) => r16((g.q ? g.q.y : g.y) + (g.h * (k + 1)) / (got[i] + 1))));
  }
  return out;
}
/* Decorative mesh in the door centers (insert 'mesh'): every door on the item becomes a frame (the door style's
   stiles and rails) with the mesh in a rabbet behind it, in place of its panel or its glass. */
export const meshDoors = (it) => !!it && it.insert === 'mesh';
function meshFronts(out, it) {
  if (meshDoors(it)) for (const q of out.fronts) if (q.type === 'door') { q.mesh = true; q.glass = false; }
  return out;
}
/* A spice rack (wall style 'spice'): an open box, as deep as it says (no doors to allow for), with fixed shelves and
   a dowel rail across the front over the bottom and each shelf, railH above it (center), railD thick; with railMesh
   'yes', decorative mesh fills from the shelf up to the rail. tops: each shelf's top, item coordinates. */
export const isSpice = (it) => !!it && it.kind === 'wall' && it.style === 'spice';
export const RAIL_DIAS = [0.375, 0.5, 0.625, 0.75];
export function spiceRails(it, D) {
  if (!isSpice(it)) return null;
  const F = fronts(it, D), o = F.fronts.find((q) => q.type === 'open');
  if (!o) return null;
  const t = Number(D.shop.t) || 0.75, w = Number(it.w) || 0, h = Number(it.h) || 0, m = shelfCount(it), ff = F.cons === 'faceframe';
  // the shelves share the height between the bottom and the top evenly (the face frame's opening when it has one)
  const yb = ff ? o.y : t, yt = ff ? o.y + o.h : h - t, space = (yt - yb - m * t) / (m + 1);
  const tops = [r16(yb), ...Array.from({ length: m }, (_, i) => r16(yb + (i + 1) * (space + t)))], railD = RAIL_DIAS.includes(Number(it.railD)) ? Number(it.railD) : 0.5;
  const railH = r16(clamp(Number(it.railH) || 2, railD / 2 + 0.25, Math.max(railD / 2 + 0.25, space - railD / 2 - 0.5)));
  const [x0, x1] = ff ? [o.x, o.x + o.w] : [t, w - t];
  return { x0, x1, tops, railH, railD, rails: tops.map((y) => r16(y + railH)), mesh: it.railMesh === 'yes' };
}
/* Sliding doors (doorType 'slide'): bypass doors inside the opening, in a double-channel track top and bottom, no
   hinges. Each row of doors becomes at least two, overlapping slideLap where they pass, the even ones in the back
   channel and the odd ones in the front; they clear the track by trackGap in all (they lift into the deeper top
   channel to come out). Pulls are flush cups, so a door can pass the one behind it. */
export const canSlide = (it) => !!it && (it.kind === 'closet'
  ? canFront(it) && (it.style !== 'drawers' || it.fronts === 'upper') // a closet section: not over its drawers
  : ['base', 'wall', 'tall'].includes(it.kind) && !isCornerCab(it) && !['blind', 'lift', 'micro', 'mirror', 'supports', 'bar', 'knee', 'micro-drawer', 'drawers', 'open', 'spice'].includes(it.style));
export const slides = (it) => canSlide(it) && it.doorType === 'slide' && (it.kind !== 'closet' || (!!it.fronts && it.fronts !== 'none'));
/* How deep a sliding door track is, front lip to back: two channels and three lips. Shelves stop behind it. */
export const trackDepth = (D) => 2 * (Number(D.shop.doorT) || 0.75) + 0.375;
function slideFronts(out, it, D) {
  const S = D.shop, t = Number(S.t) || 0.75, lap = Number(S.slideLap ?? SHOP_DEFAULTS.slideLap) || 0, tg = Number(S.trackGap ?? SHOP_DEFAULTS.trackGap) || 0;
  const groups = new Map();
  for (const f of out.fronts) if (f.type === 'door') { const k = `${r16(f.y)}|${r16(f.h)}`; (groups.get(k) || groups.set(k, []).get(k)).push(f); }
  if (!groups.size) return out;
  const ff = out.cons === 'faceframe', ov = Number(S.overlay) || 0, rv = Number(S.reveal) || 0, w = out.zone.x1;
  out.fronts = out.fronts.filter((f) => f.type !== 'door'); out.frame = out.frame.filter((m) => !m.center); out.tracks = [];
  for (const g of groups.values()) {
    g.sort((a, b) => a.x - b.x);
    const a = g[0], z = g[g.length - 1];
    let x0, x1, y0, y1;
    if (ff) { x0 = a.x + ov; x1 = z.x + z.w - ov; y0 = a.y + ov; y1 = a.y + a.h - ov; } // the face frame's opening
    else {
      // frameless: between the sides, and on the bottom (or the floor) and under the top where the row meets them
      x0 = t; x1 = w - t;
      const bot = Math.abs(a.y - (out.zone.y0 + rv)) < 0.05, top = Math.abs(a.y + a.h - (out.zone.y1 - rv)) < 0.05;
      y0 = bot ? toeHeight(it, D) + (floorBottom(it) ? 0 : t) : a.y; y1 = top ? out.zone.y1 - t : a.y + a.h;
    }
    const n = Math.max(2, g.length), W = x1 - x0, H = y1 - y0, each = r16((W + (n - 1) * lap) / n);
    for (let k = 0; k < n; k++) {
      out.fronts.push({ type: 'door', x: r16(x0 + k * (each - lap)), y: r16(y0 + tg / 4), w: each, h: r16(H - tg), slide: true, track: k % 2 ? 'front' : 'back', slideBy: k % 2 ? each - lap : 0, hinge: k === 0 ? 'R' : 'L', glass: a.glass });
    }
    out.tracks.push({ x: r16(x0), w: r16(W), y0: r16(y0), y1: r16(y1) });
  }
  return out;
}
function layFronts(it, D) {
  const S = D.shop, w = Number(it.w) || 0, h = Number(it.h) || 0;
  const cons = construction(it, D);
  const toe = toeHeight(it, D);
  const y0 = frontBase(it, D), y1 = h, zoneH = y1 - y0;
  const rows = rowsFor(it, D, zoneH);
  const out = { toe, cons, fronts: [], frame: [], zone: { x0: 0, x1: w, y0, y1 } };
  if (!rows.length) return out;

  // flex rows share what the fixed rows leave
  const flexN = rows.filter((r) => !r.h).length;
  if (cons === 'faceframe') {
    const st = S.ffStile, ra = S.ffRail, ov = S.overlay;
    // a blind corner's blind part is one wide stile on that side
    const blindF = it.style === 'blind' ? Math.max(st, Number(it.blind) || 24) : 0;
    const stL = blindF && (it.blindSide || 'L') === 'L' ? blindF : st;
    const stR = blindF && it.blindSide === 'R' ? blindF : st;
    const ox = stL, ow = w - stL - stR;
    const mids = rows.length - 1;
    const knee = it.style === 'knee'; // open underneath: no bottom rail across the floor
    const openH = zoneH - (knee ? 1 : 2) * ra - mids * ra;
    const fixed = rows.filter((r) => r.h).reduce((a, r) => a + (r.h - 2 * ov), 0); // r.h is the front height; its opening is 2 overlays smaller
    const flexH = flexN ? (openH - fixed) / flexN : 0;
    out.frame.push({ part: 'stile', x: 0, y: y0, w: stL, h: zoneH, blind: stL > st }, { part: 'stile', x: w - stR, y: y0, w: stR, h: zoneH, blind: stR > st });
    out.frame.push({ part: 'rail', x: ox, y: y1 - ra, w: ow, h: ra });
    if (!knee) out.frame.push({ part: 'rail', x: ox, y: y0, w: ow, h: ra });
    let top = y1 - ra;
    rows.forEach((r, i) => {
      const oh = r.h ? r.h - 2 * ov : flexH;
      const oy = top - oh;
      // two doors in one opening share it; a center stile only when asked for
      const centre = r.n === 2 && it.centerStile;
      const cx = ox + ow / 2;
      if (centre) out.frame.push({ part: 'stile', x: cx - st / 2, y: oy, w: st, h: oh, center: true });
      if (r.type === 'open' || r.type === 'oven' || r.type === 'knee') out.fronts.push({ type: r.type, app: r.app, x: ox, y: oy, w: ow, h: oh, opening: true });
      else {
        const fw = ow + 2 * ov, fh = oh + 2 * ov;
        const each = centre ? (ow - st) / 2 + 2 * ov : (fw - (r.n - 1) * S.gap) / r.n;
        for (let k = 0; k < r.n; k++) {
          const fx = centre ? (k === 0 ? ox - ov : cx + st / 2 - ov) : ox - ov + k * (each + S.gap);
          out.fronts.push({ type: r.type, x: r16(fx), y: r16(oy - ov), w: r16(each), h: r16(fh), hinge: r.n === 2 ? (k === 0 ? 'L' : 'R') : r.hinge, glass: r.glass, lift: r.lift, ow, oh });
        }
      }
      top = oy;
      if (i < rows.length - 1) { out.frame.push({ part: 'rail', x: ox, y: top - ra, w: ow, h: ra }); top -= ra; }
    });
    return out;
  }

  // frameless, full overlay
  const rv = S.reveal, g = S.gap;
  const usable = zoneH - 2 * rv - (rows.length - 1) * g;
  const fixed = rows.filter((r) => r.h).reduce((a, r) => a + r.h, 0);
  const flexH = flexN ? (usable - fixed) / flexN : 0;
  let top = y1 - rv;
  const blindW = it.style === 'blind' ? Number(it.blind) || 24 : 0;
  for (const r of rows) {
    const fh = r.h || flexH, fy = top - fh;
    if (r.type === 'open' || r.type === 'oven' || r.type === 'knee') out.fronts.push({ type: r.type, app: r.app, x: rv, y: fy, w: w - 2 * rv, h: fh, opening: true });
    else {
      let x0 = rv, span = w - 2 * rv;
      if (blindW) { span -= blindW + g; if ((it.blindSide || 'L') === 'L') x0 += blindW + g; }
      const each = (span - (r.n - 1) * g) / r.n;
      for (let k = 0; k < r.n; k++) out.fronts.push({ type: r.type, x: r16(x0 + k * (each + g)), y: r16(fy), w: r16(each), h: r16(fh), hinge: r.n === 2 ? (k === 0 ? 'L' : 'R') : r.hinge, glass: r.glass, lift: r.lift });
    }
    top = fy - g;
  }
  // the blind part: behind the next run's cabinets, no front, full height
  if (blindW) out.fronts.push({ type: 'blind', x: (it.blindSide || 'L') === 'L' ? rv : w - rv - blindW, y: y0 + rv, w: blindW, h: zoneH - 2 * rv, opening: true });
  return out;
}

/* A closet section's toe kick: a kick board between its panels, the shop's height, unless it has none
   (toe 'none'; pantry shelves have none unless toe is 'kick'): then it is open under its bottom shelf, whose top is
   bottomAt from the floor. */
export const noToe = (it,D) => it.kind === 'closet' && (mountedCloset(it,D) || it.toe === 'none' || openPantry(it) || (it.style === 'pantry' && it.toe !== 'kick'));
export const closetToe = (it, D) => (noToe(it,D) ? 0 : Number(D.shop.toeH) || 0);
export function closetBottom(it, D) {
  const S = D.shop, t = Number(S.t) || 0.75;
  if(mountedCloset(it,D))return 0;
  if (!noToe(it,D)) return Number(S.toeH) || 0;
  const v = it.bottomAt === null || it.bottomAt === undefined || it.bottomAt === '' ? NaN : Number(it.bottomAt);
  return Number.isFinite(v) ? Math.max(0, v - t) : Number(S.toeH) || 0;
}
/* Shelf heights typed in ("16, 30 1/2, 45"): the top of each shelf from the floor, lowest first. */
export function shelfHeights(it) {
  if (!it.shelfAt) return null;
  const vs = String(it.shelfAt).split(/[,;]+/).map((x) => parseDim(x)).filter((v) => Number.isFinite(v) && v > 0);
  return vs.length ? [...new Set(vs.map(r16))].sort((a, b) => a - b) : null;
}
/* Closet section internals, in elevation coordinates (x 0..w, y from the floor). */
export function closetParts(it, D) {
  const S = D.shop, w = Number(it.w) || 0, h = Number(it.h) || 0, t = S.t;
  const base = closetBottom(it, D), top = h, lift = elevOf(it,D);
  const shelves = [], rods = [], drawers = [];
  if (openPantry(it)) {
    // open shelving (standards or cleats): only the shelves; none on the floor (a height under 4" is left out)
    const at = shelfHeights(it), ask = Number(it.shelves), n = clamp(Number.isFinite(ask) && ask > 0 ? Math.round(ask) : 5, 1, 15), gap = Number(it.shelfGap) || 0;
    const tops = at ? at.filter((v) => v >= 4 && v <= top)
      : gap > 0 ? Array.from({ length: n }, (_, k) => r16(top - (n - 1 - k) * gap)).filter((v) => v >= 4)
      : Array.from({ length: n }, (_, k) => r16((top * (k + 1)) / n));
    for (const v of tops) shelves.push(r16(v - t));
    return { shelves, fixed: [], rods, drawers, slanted: false, open: true, standards: it.support === 'standards', cleats: it.support === 'cleats' };
  }
  if (it.style === 'bridge') {
    // shelves only, across the top, resting on the neighbors' panels and a wall cleat
    const n = clamp(Number(it.shelves) || 1, 1, 4);
    for (let k = 0; k < n; k++) shelves.push(top - t - k * 12);
    return { shelves: shelves.sort((a, b) => a - b), fixed: [], rods, drawers, slanted: false, bridge: true };
  }
  shelves.push(base, top - t); // fixed bottom and top
  // fixed shelves tie the panels together: the bottom, the top, a shelf with a rod under it, the top of a drawer bank
  const fixed = [base, top - t];
  switch (it.style) {
    case 'double-hang': {
      // the upper rod at the shop's height (80") and the lower at its (40"), each under a fixed shelf; a short section brings them down
      const hi = Math.max(0,Math.min((Number(S.rodHi) || 80)-lift, top - t - 2.5)), lo = Math.max(0,Math.min((Number(S.rodLo) || 40)-lift, hi - 34));
      const mid = lo + 2.5;
      shelves.push(mid); fixed.push(mid); rods.push(hi, lo);
      break;
    }
    case 'long-hang': {
      // a single rod at the shop's long-hang height (68" by default), with a fixed shelf 2 1/2" above it
      const rod = Math.max(0,Math.min((Number(S.rodLong) || 68)-lift, top - t - 2.5));
      const sh = rod + 2.5;
      shelves.push(sh); fixed.push(sh); rods.push(rod);
      break;
    }
    case 'drawers': {
      const n = clamp(Number(it.drawers) || 4, 1, 8), dh = closetDrawerH(it,D), bank = n * dh;
      let y = base;
      // fronts stop half a gap short of the section's edges, as its doors do (closetDoors), so a run reads as one
      for (let k = 0; k < n; k++) { drawers.push({ x: S.gap / 2, y: y + S.gap / 2, w: w - S.gap, h: dh - S.gap }); y += dh; }
      shelves.push(base + bank); fixed.push(base + bank);
      const room = top - t - (base + bank), m = Math.max(1, Math.round(room / 12) - 1);
      for (let k = 1; k <= m; k++) shelves.push(base + bank + (room * k) / (m + 1));
      break;
    }
    default: {
      // heights typed in: each shelf's top from the floor; ones that miss the space between the bottom and the top are left out
      const at = ['shelves', 'shoes', 'pantry'].includes(it.style) ? shelfHeights(it) : null;
      if (at) { for (const abs of at) { const v=abs-lift; if (v - t > base + t + 0.5 && v < top - t - 0.5) shelves.push(r16(v - t)); } break; }
      const ask = it.shelves === undefined || it.shelves === null || it.shelves === '' ? NaN : Number(it.shelves);
      const n = Number.isFinite(ask) ? clamp(Math.round(ask) + 1, 1, 15) : it.style === 'shoes' ? 7 : 5; // n spaces, n - 1 adjustable shelves
      const room = top - t - base;
      for (let k = 1; k <= n - 1; k++) shelves.push(base + (room * k) / n);
    }
  }
  // sliding doors on part of a section run in a track on a fixed shelf where they stop (a drawer bank's top is one already)
  let trackShelf = null;
  if (slides(it) && (it.fronts === 'lower' || it.fronts === 'upper')) {
    const sp = clamp(frontSplit(it, D), base + 6, top - 6);
    trackShelf = fixed.find((y) => y > base + 0.01 && y < top - t - 0.01 && Math.abs(y - (sp - t)) <= t + 0.01);
    if (trackShelf === undefined) {
      trackShelf = r16(sp - t);
      for (let i = shelves.length - 1; i >= 0; i--) if (!fixed.includes(shelves[i]) && Math.abs(shelves[i] - trackShelf) < t + 1) shelves.splice(i, 1);
      shelves.push(trackShelf); fixed.push(trackShelf);
    }
  }
  // shelving holds its panels with a fixed shelf at least every fixedSpan: the farthest shelf within reach is fixed, or one is added
  // (a counter-height pantry unit is held by its bottom and its top under the counter: its shelves all stay adjustable)
  if (['shelves', 'shoes', 'corner', 'drawers'].includes(it.style) || (it.style === 'pantry' && h > 60)) {
    const span = Math.max(12, Number(S.fixedSpan) || 30), sh = [...new Set(shelves)].sort((a, b) => a - b);
    let last = it.style === 'drawers' ? Math.max(...fixed.filter((y) => y < top - t)) : base;
    while (top - t - last > span + 0.01) {
      const cand = sh.filter((y) => y > last + 0.01 && y <= last + span + 0.01 && !fixed.includes(y));
      const pick = cand.length ? Math.max(...cand) : last + span;
      if (!cand.length) shelves.push(pick);
      fixed.push(pick); last = pick;
    }
  }
  return { shelves: [...new Set(shelves)].sort((a, b) => a - b), fixed, rods, drawers, slanted: it.style === 'shoes', trackShelf };
}
/* Doors on a closet section (it.fronts), in its own coordinates. Each section's doors
   stop half a gap short of its edges, so side-by-side sections read as one run. */
export function closetDoors(it, D, own = true) {
  const f = it.style==='drawers'&&it.fronts&&it.fronts!=='none'?'upper':it.fronts;
  if (it.kind !== 'closet' || !f || f === 'none' || !canFront(it)) return [];
  if (slides(it)) return closetSlide(it, D, own).doors;
  const mesh = meshDoors(it);
  const S = D.shop, w = Number(it.w) || 0, h = Number(it.h) || 0, y0 = closetBottom(it, D), g = S.gap;
  const bank=it.style==='drawers'?y0+closetBank(it,D):y0;
  if(it.style==='drawers'&&h-bank<6)return [];
  const split = clamp(it.style==='drawers'?Math.max(bank,Number(it.split)||bank):frontSplit(it, D), y0 + 6, h - 6);
  const [a, b] = f === 'full' ? [y0, h] : f === 'lower' ? [y0, split] : [split, h];
  const n = it.doors ? Number(it.doors) : w > 24 ? 2 : 1, each = (w - g - (n - 1) * g) / n;
  return Array.from({ length: n }, (_, k) => ({ type: 'door', x: r16(g / 2 + k * (each + g)), y: r16(a + g / 2), w: r16(each), h: r16(b - a - g), hinge: n === 2 ? (k === 0 ? 'L' : 'R') : it.hinge || 'L', ...(mesh ? { mesh: true } : {}) }));
}
/* Sliding doors on a closet section: bypass doors between its panels (own: it has its left panel, not the one
   before it's), in a double-channel track on the fixed shelf under them and under the one over them. Shelves
   between those stop short of the track (inSpan). */
export function closetSlide(it, D, own = true) {
  const S = D.shop, t = Number(S.t) || 0.75, w = Number(it.w) || 0, h = Number(it.h) || 0, cp = closetParts(it, D);
  const lap = Number(S.slideLap ?? SHOP_DEFAULTS.slideLap) || 0, tg = Number(S.trackGap ?? SHOP_DEFAULTS.trackGap) || 0;
  const bot = cp.shelves[0] + t, ts = cp.trackShelf;
  const [y0, y1] = it.fronts === 'lower' && ts !== null ? [bot, ts] : it.fronts === 'upper' && ts !== null ? [ts + t, h - t] : [bot, h - t];
  const x0 = own ? t : 0, x1 = w - t, W = x1 - x0, H = y1 - y0;
  const n = Number(it.doors) === 3 ? 3 : 2, each = r16((W + (n - 1) * lap) / n);
  const doors = Array.from({ length: n }, (_, k) => ({ type: 'door', x: r16(x0 + k * (each - lap)), y: r16(y0 + tg / 4), w: each, h: r16(H - tg), slide: true, track: k % 2 ? 'front' : 'back', slideBy: k % 2 ? each - lap : 0, hinge: k === 0 ? 'R' : 'L', ...(meshDoors(it) ? { mesh: true } : {}) }));
  return { doors, track: { x: r16(x0), w: r16(W), y0: r16(y0), y1: r16(y1) }, inSpan: (y) => y > y0 - 0.01 && y + t < y1 + 0.01 };
}

/* ---- clearances ------------------------------------------------------------ */
/* The floor in front of what stands on it that has to stay open: where its doors
   swing (a quarter circle as wide as the door), its drawers pull out (the box's
   depth past the front) and clothes on its rods hang (hangD from the wall).
   In wall terms: s along the wall, t out from it; z0–z1 the height it happens at.
   Things hung on the wall (top and upper rows) and lift-up doors are left out. */
export function clearances(D) {
  const S = D.shop, out = [], hangD = Number(S.hangD) || 24;
  const seen = new Map();
  const push = (z) => {
    // doors stacked in one column swing through the same floor; drawers stacked pull into it — keep one, the deepest, the full height
    const k = `${z.wall.id}|${z.it.id}|${z.type}|${r16(z.s0)}|${r16(z.s1)}|${z.hinge || ''}`, o = seen.get(k);
    if (o) { o.t1 = Math.max(o.t1, z.t1); o.z0 = Math.min(o.z0, z.z0); o.z1 = Math.max(o.z1, z.z1); return; }
    seen.set(k, z); out.push(z);
  };
  for (const w of D.walls) for (const p of layoutWall(w, D)) {
    const it = p.it;
    if (p.row !== 'lower' || ['gap', 'filler', 'panel', 'appliance'].includes(it.kind) || p.w <= 0) continue;
    const d = p.d, inside = Math.max(6, d - S.doorT - S.backT - 0.25), base = { wall: w, it, p };
    if (it.kind === 'closet') {
      const cp = closetParts(it, D);
      if (cp.rods.length) push({ ...base, type: 'hang', s0: p.x + S.t, s1: p.x + p.w - S.t, t0: 0, t1: Math.max(d, hangD), z0: p.y + Math.max(S.toeH, Math.min(...cp.rods) - 38), z1: p.y + Math.max(...cp.rods) });
      for (const q of cp.drawers) push({ ...base, type: 'drawer', s0: p.x + q.x, s1: p.x + q.x + q.w, t0: d, t1: d + drawerDepth(it, d - 0.5), z0: p.y + q.y, z1: p.y + q.y + q.h });
      for (const q of closetDoors(it, D)) if (!q.slide) push({ ...base, type: 'door', s0: p.x + q.x, s1: p.x + q.x + q.w, t0: d, t1: d + q.w, hinge: q.hinge, z0: p.y + q.y, z1: p.y + q.y + q.h });
      continue;
    }
    if (!['base', 'tall'].includes(it.kind) || isCornerCab(it)) continue; // a corner cabinet's doors open across its corner
    for (const q of fronts(it, D).fronts) {
      if (q.opening || q.lift || q.slide) continue;
      const z0 = p.y + q.y, z1 = z0 + q.h;
      if (q.type === 'drawer') push({ ...base, type: 'drawer', s0: p.x + q.x, s1: p.x + q.x + q.w, t0: d, t1: d + drawerDepth(it, inside), z0, z1 });
      else if (q.type === 'door') push({ ...base, type: 'door', s0: p.x + q.x, s1: p.x + q.x + q.w, t0: d, t1: d + q.w, hinge: q.hinge || 'L', z0, z1 });
    }
  }
  return out;
}

/* ---- checks ---------------------------------------------------------------- */
/* Physical placement conflicts (not subjective aisle/door-swing or fabrication
   advisories). Keys identify the actual pieces, so existing legacy problems can
   be repaired without permitting NEW or worse collisions. All geometry is in
   model inches; touching panels are legal, positive penetration is not. */
export const CLOSET_CORNER_CLEARANCE=10;
const ordinaryCloset=it=>it.kind==='closet'&&!['corner','bridge'].includes(it.style);
// A straight bridge across the clear space between the face of one run and
// the end of the perpendicular run. Only offer a measured, supported square
// corner; odd angles, wide spans, and separated runs need a custom design.
function cornerBridgeCandidates(D){
  if(projectOf(D)!=='closet')return [];
  const out=[];
  for(const a of D.walls){
    const b=roundNext(D,a),c=cornerAfter(D,a),len=Number(a.length);
    if(!b||a.kind!=='wall'||b.kind!=='wall'||a.doorway||b.doorway||c.side==='left'||Math.abs(c.angle-90)>0.01)continue;
    const la=layoutWall(a,D).filter(p=>ordinaryCloset(p.it)&&!p.it.slope&&!openPantry(p.it)).sort((x,y)=>x.x+x.w-y.x-y.w);
    const lb=layoutWall(b,D).filter(p=>ordinaryCloset(p.it)&&!p.it.slope&&!openPantry(p.it)).sort((x,y)=>x.x-y.x);
    const p=la.at(-1),q=lb[0];if(!p||!q)continue;
    const gapA=len-p.x-p.w-q.d,gapB=q.x-p.d,top=Math.min(p.y+p.h,q.y+q.h);
    const options=[];
    if(gapB>=10-0.01&&gapA<=0.01)options.push({wall:b,hand:'left',x:p.d,w:gapB,d:q.d});
    else if(gapA>=10-0.01&&gapB<=0.01)options.push({wall:a,hand:'right',x:p.x+p.w,w:gapA,d:p.d});
    // Both ends can be short of the actual corner. Two measured shelves meet
    // at the front of the first run to form the top-only L, never a lower unit.
    else if(gapA>0.01&&gapB>0.01&&Math.max(gapA,gapB)>=10-0.01){
      options.push({wall:a,hand:'right',x:p.x+p.w,w:len-playOf(a,D)-p.x-p.w,d:p.d},
                   {wall:b,hand:'left',x:p.d,w:gapB,d:q.d});
    }
    const h=r16(top-(closetMountOf(D)==='wall'?closetClearanceOf(D):0));
    if(!options.length||options.some(o=>o.w<3||o.w>MAX_UNIT_WIDTH||h<8||top>ceilingOver(o.wall,D,o.x,o.x+o.w,o.d)+0.01||
      layoutWall(o.wall,D).some(v=>v.it.style!=='bridge'&&v.it.kind!=='gap'&&v.x<o.x+o.w-0.01&&v.x+v.w>o.x+0.01)))continue;
    for(const o of options)out.push({...o,h,top,a,b,paired:options.length===2,w:r16(o.w),x:r16(o.x),d:r16(o.d)});
  }
  return out;
}
/* Upper cabinets, linked to one measured straight section. Width, position,
   depth and available height come from the actual geometry and crown allowance.
   Unlocking this link creates an ordinary, independently editable upper. */
const upperSource=p=>p&&!p.top&&!p.it.slope&&!p.it.upperFor&&!isCornerCab(p.it)&&(
  p.it.kind==='closet'&&!['corner','bridge'].includes(p.it.style)&&!openPantry(p.it)||
  p.it.kind==='tall'||(p.it.kind==='wall'&&p.row==='upper'&&!['mirror','supports','spice'].includes(p.it.style)));
export function quickUpperSpec(w,D,p){
  if(!w||w.kind!=='wall'||w.doorway||!upperSource(p)||p.w<AUTO_MIN_WIDTH||p.w>MAX_UNIT_WIDTH||p.d<4)return null;
  const elev=r16(p.y+p.h),available=ceilingOver(w,D,p.x,p.x+p.w,p.d)-crownDrop(D)-elev;
  const h=Math.floor(Math.min(48,available)*16+1e-8)/16;
  if(h<6)return null;
  return {x:r16(p.x),w:r16(p.w),d:r16(p.d),elev,h,auto:false,upperFor:p.it.id};
}
export function upperSourceCount(w,D,only=null){
  if(!w||w.kind!=='wall')return 0;
  return layoutWall(w,D).filter(p=>upperSource(p)&&(!only||p.it.id===only)&&!w.items.some(it=>it.upperFor===p.it.id)).length;
}
export function syncQuickUppers(D){
  for(const w of D.walls){
    const lay=layoutWall(w,D);
    for(const it of w.items.filter(it=>it.upperFor)){
      const spec=quickUpperSpec(w,D,lay.find(p=>p.it.id===it.upperFor));
      if(spec)Object.assign(it,spec);
    }
  }
}
export function addQuickUppers(w,D,{only=null,style='doors'}={}){
  if(!['doors','open','glass'].includes(style))throw Error('Choose doors, open shelving or glass doors.');
  if(!w||w.kind!=='wall'||w.doorway)throw Error('Choose a solid wall first.');
  const sources=layoutWall(w,D).filter(p=>upperSource(p)&&(!only||p.it.id===only)&&!w.items.some(it=>it.upperFor===p.it.id));
  if(!sources.length)throw Error('Select a straight closet section or wall cabinet without an upper first.');
  const added=[];let skipped=0;
  for(const p of sources){
    const spec=quickUpperSpec(w,D,p);
    if(!spec||w.items.length>=40){skipped++;continue;}
    const trial=cloneFit(D),tw=trial.walls.find(x=>x.id===w.id),it=newItem('stack-'+style,{...spec},D);
    tw.items.push(cloneFit(it));syncQuickUppers(trial);
    if(closetPlacementError(D,trial,{anyProject:true})){skipped++;continue;}
    w.items.push(it);added.push(it);
  }
  if(!added.length)throw Error('No upper fits. Allow at least 6″ between the section top and the ceiling or crown, and check openings and obstructions.');
  return {added,skipped};
}
export function setQuickTrim(D,key,raw){
  let v=raw;
  if(['baseboard','cabBase'].includes(key))v=!!raw;
  else if(key==='crown'){if(!CROWNS.some(([k])=>k===raw))throw Error('Choose a crown location.');}
  else if(['baseH','crownH','cabCrownH'].includes(key)){
    v=typeof raw==='number'?raw:parseDim(raw);
    if(!Number.isFinite(v)||v<1||v>12||Math.abs(v*16-Math.round(v*16))>1e-8)throw Error('Enter a molding height from 1 to 12 inches in exact 1/16-inch increments.');
  }else throw Error('Unknown molding option.');
  const t=cloneFit(D);t.trim={...TRIM_DEFAULTS,...t.trim,[key]:v};syncQuickUppers(t);
  const error=closetPlacementError(D,t,{anyProject:true});if(error)throw Error(error);
  D.trim=t.trim;syncQuickUppers(D);return v;
}
export function syncCornerBridges(D){
  syncQuickUppers(D);
  const choices=cornerBridgeCandidates(D);
  for(const w of D.walls)for(const it of w.items.filter(it=>it.cornerBridge)){
    const c=choices.find(o=>o.wall===w&&o.hand===it.cornerBridge);
    if(c&&!!it.cornerBridgePair===c.paired)Object.assign(it,{w:c.w,x:c.x,d:c.d,h:c.h,shelves:1,style:'bridge',kind:'closet'});
  }
}
function bridgeItem(o,D){return newItem('cl-bridge',{cornerBridge:o.hand,cornerBridgePair:o.paired||undefined,w:o.w,x:o.x,d:o.d,h:o.h,shelves:1},D);}
export function cornerBridgeOptions(D){
  const groups=new Map();
  for(const o of cornerBridgeCandidates(D)){
    const key=o.a.id+':'+o.b.id;
    if(!groups.has(key))groups.set(key,[]);
    groups.get(key).push(o);
  }
  return [...groups.values()].map(pieces=>{
    const o=pieces[0],shelf=pieces.map(p=>p.wall.items.find(it=>it.cornerBridge===p.hand)).find(Boolean);
    return {...o,pieces,shelf};
  }).filter(o=>{
    if(o.shelf)return true;
    const t=cloneFit(D);
    for(const p of o.pieces)t.walls.find(w=>w.id===p.wall.id).items.push(bridgeItem(p,t));
    return !closetPlacementError(D,t);
  });
}
export function removeCornerBridge(D,wallId,hand){
  const w=D.walls.find(w=>w.id===wallId);if(!w)return;
  const paired=w.items.some(it=>it.cornerBridge===hand&&it.cornerBridgePair);
  w.items=w.items.filter(it=>it.cornerBridge!==hand);
  if(paired){const other=hand==='right'?roundNext(D,w):roundPrev(D,w),opposite=hand==='right'?'left':'right';if(other)other.items=other.items.filter(it=>!(it.cornerBridge===opposite&&it.cornerBridgePair));}
}
export function toggleCornerBridge(D,wallId,hand,add){
  const w=D.walls.find(w=>w.id===wallId);if(!w)throw Error('Choose a corner first.');
  if(!add){removeCornerBridge(D,wallId,hand);return null;}
  const c=cornerBridgeOptions(D).find(o=>o.wall===w&&o.hand===hand);
  if(!c)throw Error('This corner cannot accept a bridge shelf. Check its measurements and obstructions.');
  if(c.shelf)return c.shelf;
  let it=null;for(const p of c.pieces){const shelf=bridgeItem(p,D);p.wall.items.push(shelf);if(!it)it=shelf;}return it;
}
// Every occupied inside closet corner gets an explicit question. If the
// geometry isn't suitable for a standard bridge, explain rather than silently
// hiding the question or creating a shelf that cannot be supported.
export function cornerBridgeQuestions(D){
  if(projectOf(D)!=='closet')return [];
  const options=cornerBridgeOptions(D),conflicts=closetPlacementConflicts(D),out=[];
  for(const a of D.walls){
    const b=roundNext(D,a),c=cornerAfter(D,a);
    if(!b||a.kind!=='wall'||b.kind!=='wall'||a.doorway||b.doorway||c.side==='left'||c.angle>150)continue;
    const nearA=layoutWall(a,D).filter(p=>ordinaryCloset(p.it)).sort((x,y)=>x.x+x.w-y.x-y.w).at(-1);
    const nearB=layoutWall(b,D).filter(p=>ordinaryCloset(p.it)).sort((x,y)=>x.x-y.x)[0];
    if(!nearA||!nearB)continue;
    const option=options.find(o=>o.a===a&&o.b===b);
    const shelf=option?.shelf||a.items.find(it=>it.cornerBridge==='right')||b.items.find(it=>it.cornerBridge==='left');
    const needsFit=[...conflicts].some(([k,v])=>k.startsWith('corner-clear:')&&v.wallIds.includes(a.id)&&v.wallIds.includes(b.id));
    out.push({key:a.id+':'+b.id,a,b,option,shelf,needsFit,reason:needsFit?'The saved layout needs 10″ clear first. Pack and fit the second wall to create the opening.':Math.abs(c.angle-90)>0.01?'This angled corner needs a custom measured bridge shelf.':'This gap has no verified standard bridge span. Check the adjacent sections, shelf heights and obstructions.'});
  }
  return out;
}
export function closetPlacementConflicts(D,{anyProject=false,manufacturingOnly=false}={}){
  const out=new Map();
  if(!D)return out;
  for(const w of D.walls)for(const it of w.items)for(const [k,amount,text] of manufacturingIssues(it,D))out.set('manufacturing:'+it.id+':'+k,{amount,wallIds:[w.id],text,ids:[it.id]});
  if(manufacturingOnly||(!anyProject&&projectOf(D)!=='closet'))return out;
  const frames=wallFrames(D),boxes=[],eps=0.01;
  const overlap=(a,b,c,d)=>Math.min(b,d)-Math.max(a,c);
  const add=(key,amount,wallIds,text,ids=[])=>{if(amount>eps&&(out.get(key)?.amount||0)<amount)out.set(key,{amount,wallIds,text,ids});};
  for(const w of D.walls){
    const f=frames.get(w.id);if(!f)continue;
    const len=Number(w.length)||0,play=w.kind==='wall'?playOf(w,D):0;
    for(const p of layoutWall(w,D)){
      const it=p.it,tag=it.label||describe(it),key=it.id;
      const bounds=(on,s0,s1,allowance=0)=>{const l=Number(on.length)||0;add('start:'+key+':'+on.id,allowance-s0,[w.id,on.id],`Wall ${on.name}: ${tag} extends past the available left end.`,[key]);add('end:'+key+':'+on.id,s1-(l-allowance),[w.id,on.id],`Wall ${on.name}: ${tag} extends past the available right end.`,[key]);};
      bounds(w,p.x,p.x+p.w,play);
      if(it.kind==='gap')continue;
      const put=(on,s0,s1,d)=>{const fr=frames.get(on.id);if(!fr||s1<=s0)return;const box={w:on,home:w,it,p,s0,s1,d,r:planQuad(fr,s0,s1,0,Math.max(d,0.0625)),z0:it.style==='bridge'?p.y+Math.min(...closetParts(it,D).shelves)-1.5:p.y,z1:p.y+p.h};boxes.push(box);
        for(const o of on.openings||[]){const oy=o.type==='window'?Number(o.sill)||0:0,hit=overlap(s0,s1,Number(o.from)||0,(Number(o.from)||0)+(Number(o.width)||0));if(overlap(box.z0,box.z1,oy,oy+(Number(o.height)||0))>eps)add('opening:'+key+':'+o.id,hit,[w.id,on.id],`Wall ${on.name}: that section would cover a door or window opening.`,[key]);}
        for(const o of on.obstacles||[]){if(!(Number(o.depth)>0))continue;const oy=Number(o.elev)||0,hit=overlap(s0,s1,Number(o.from)||0,(Number(o.from)||0)+(Number(o.width)||0));if(overlap(box.z0,box.z1,oy,oy+(Number(o.height)||0))>eps)add('obstacle:'+key+':'+o.id,hit,[w.id,on.id],`Wall ${on.name}: that section would collide with an obstruction.`,[key]);}
      };
      put(w,p.x,p.x+p.w,p.d);
      const turn=cornerTurn(w,p,D);
      if(it.kind==='closet'&&it.style==='corner'&&!turn)add('corner:'+key,1,[w.id],`Wall ${w.name}: an L corner section needs an actual inside corner.`,[key]);
      if(turn){
        if(turn.s1-turn.s0<1)add('leg-size:'+key,1+(turn.s0-turn.s1),[w.id,turn.to.id],`Wall ${turn.to.name}: the corner return is too short for its depth.`,[key]);
        bounds(turn.to,turn.s0,turn.s1,0);put(turn.to,turn.s0,turn.s1,p.d);
      }
    }
  }
  for(let i=0;i<boxes.length;i++)for(let j=i+1;j<boxes.length;j++){
    const a=boxes[i],b=boxes[j];if(a.it.id===b.it.id||overlap(a.z0,a.z1,b.z0,b.z1)<=eps)continue;
    const amount=quadHit(a.r,b.r),ids=[a.it.id,b.it.id].sort();
    add('pair:'+ids.join(':'),amount,[a.home.id,b.home.id,a.w.id,b.w.id],`Wall ${a.w.name}${a.w.id===b.w.id?'':' / '+b.w.name}: sections would collide. Make one narrower or choose another spot.`,ids);
  }
  if(projectOf(D)==='closet')for(const w of D.walls){
    const nw=roundNext(D,w),c=cornerAfter(D,w);
    if(!nw||w.kind!=='wall'||nw.kind!=='wall'||w.doorway||nw.doorway||c.side==='left'||c.angle>150)continue;
    const as=boxes.filter(a=>a.home===w&&a.w===w&&ordinaryCloset(a.it)),bs=boxes.filter(b=>b.home===nw&&b.w===nw&&ordinaryCloset(b.it));
    for(const a of as)for(const b of bs){
      const left=Number(w.length)-a.s1-reachAt(c.angle,b.d),right=b.s0-reachAt(c.angle,a.d);
      add('corner-clear:'+a.it.id+':'+b.it.id,CLOSET_CORNER_CLEARANCE-Math.max(left,right),[w.id,nw.id],`Walls ${w.name} and ${nw.name}: leave at least 10″ clear between the perpendicular closet sections.`,[a.it.id,b.it.id]);
    }
  }
  for(const w of D.walls)for(const it of w.items.filter(it=>it.cornerBridge)){
    const match=cornerBridgeCandidates(D).find(o=>o.wall===w&&o.hand===it.cornerBridge);
    if(!match||!!it.cornerBridgePair!==match.paired||(match.paired&&!((it.cornerBridge==='right'?match.b:match.a).items.some(q=>q.cornerBridgePair&&q.cornerBridge===(it.cornerBridge==='right'?'left':'right'))))||['x','w','d','h'].some(k=>Math.abs(Number(it[k])-Number(match[k]))>eps))add('bridge-fit:'+it.id,1,[w.id],`Wall ${w.name}: remove the corner bridge shelf before changing this corner to an unsupported layout.`,[it.id]);
  }
  for(const w of D.walls){
    const lay=layoutWall(w,D);
    for(const it of w.items.filter(it=>it.upperFor)){
      const spec=quickUpperSpec(w,D,lay.find(p=>p.it.id===it.upperFor));
      if(!spec||['w','h','d','elev','x'].some(k=>Math.abs(Number(it[k])-Number(spec[k]))>eps))
        add('upper-fit:'+it.id,1,[w.id],`Wall ${w.name}: an attached upper no longer fits above its section. Remove it or unlock its dimensions first; at least 6″ must remain below the ceiling or crown.`,[it.id]);
    }
  }
  // Structural protrusions on an adjoining wall are also real volumes. A
  // closet section can collide with a bump-out on the OTHER wall at a corner.
  for(const a of boxes)for(const wall of D.walls){
    if(wall.id===a.w.id||wall.kind!=='wall')continue;
    const f=frames.get(wall.id);if(!f)continue;
    for(const o of wall.obstacles||[]){
      const depth=Number(o.depth)||0,z=Number(o.elev)||0,h=Number(o.height)||0;
      if(depth<=eps||h<=eps||overlap(a.z0,a.z1,z,z+h)<=eps)continue;
      const x=Number(o.from)||0,w=Number(o.width)||0;if(w<=eps)continue;
      const block=planQuad(f,x,x+w,0,depth);
      add('cross-obstacle:'+a.it.id+':'+o.id,quadHit(a.r,block),[a.home.id,wall.id],`Wall ${a.home.name}: that section would collide with an obstruction on wall ${wall.name}.`,[a.it.id]);
    }
  }
  // A deep section must not hit a different actual wall (including an opposing
  // wall). The face of the wall is t=0; its material lies outside the room.
  for(const a of boxes)for(const w of D.walls){
    if(w.kind!=='wall'||w.doorway||w.id===a.w.id||w.id===a.home.id)continue;
    const f=frames.get(w.id);if(!f)continue;
    const solid=planQuad(f,0,Number(w.length)||0,-Math.max(Number(w.thickness)||4.5,0.0625),0);
    add('wall:'+a.it.id+':'+w.id,quadHit(a.r,solid),[a.home.id,w.id],`Wall ${a.home.name}: that section would run through wall ${w.name}.`,[a.it.id]);
  }
  return out;
}
export function closetPlacementError(before,after,opts={}){
  const old=before instanceof Map?before:closetPlacementConflicts(before,opts),now=closetPlacementConflicts(after,opts);
  return [...now].find(([k,v])=>v.amount>(old.get(k)?.amount||0)+0.01)?.[1]?.text||'';
}
const cloneFit = D=>JSON.parse(JSON.stringify(D));
const minFitWidth=(it,D)=>standardDrawer(it)?24:it.kind==='closet'?Math.max(8,Math.ceil((6+2*(Number(D.shop.t)||0.75))*16)/16,it.style==='corner'?(Number(it.d)||0)+1:0,it.style==='drawers'?12:0):1;
function applyFit(w,D,tw,trial,newItem=null){
  const old=new Map(w.items.map(it=>[it.id,it]));if(newItem)old.set(newItem.id,newItem);
  w.items=tw.items.map(t=>{const it=old.get(t.id)||t;it.w=t.w;it.x=t.x;if(t.leg!==undefined)it.leg=t.leg;if(t.hand!==undefined)it.hand=t.hand;return it;});
  if(trial.snapClosetRuns!==undefined)D.snapClosetRuns=trial.snapClosetRuns;
  D.shop.closetPanels=trial.shop.closetPanels;
  syncCornerBridges(D);
}
// Try a requested width first, then find the largest exact 1/16-inch size
// that fits, preserving every other width and the selected insertion order.
function bestFit(requested,min,attempt,it){
  if(standardDrawer(it)){for(const n of [...CLOSET_DRAWER_WIDTHS].reverse())if(n<=requested+0.0001&&n>=min-0.0001){const r=attempt(n);if(r)return r;}return null;}
  requested=Math.min(requested,maxUnitWidth(it));
  const hi=Math.floor(requested*16+1e-8),lo=Math.ceil(min*16-1e-8);
  if(hi<lo)return null;
  let result=attempt(hi/16);if(result)return result;
  result=attempt(lo/16);if(!result)return null;
  let a=lo,b=hi;
  while(b-a>1){const m=Math.floor((a+b)/2),r=attempt(m/16);if(r){a=m;result=r;}else b=m;}
  return result;
}
export function placeClosetItem(w,D,it,{at=null}={}){
  if(projectOf(D)!=='closet'){w.items.push(it);return {item:it,adjusted:false};}
  const old=closetPlacementConflicts(D),requested=Number(it.w),physical=canFill(it)||it.kind==='closet'?minFitWidth(it,D):requested;
  // Adding a standard unit is automatic; only an explicitly sized custom
  // section below 12 may retain its already requested smaller dimension.
  const min=storageUnit(it)&&requested>=AUTO_MIN_WIDTH?Math.max(AUTO_MIN_WIDTH,physical):physical;
  const attempt=width=>{
    const trial=cloneFit(D),tw=trial.walls.find(x=>x.id===w.id),ti={...cloneFit(it),w:width};
    if(ti.style==='corner'&&ti.leg==null)ti.leg=requested;
    if(Number.isFinite(at)&&!cornerPiece(ti))ti.x=r16(Math.max(playOf(tw,trial),Math.min(at,Number(tw.length)-playOf(tw,trial)-width)));
    tw.items.push(ti);snapClosetRun(tw,trial,{item:ti,at});syncCornerBridges(trial);
    if(closetPlacementError(old,trial))return null;
    return {trial,tw,ti};
  };
  const result=bestFit(requested,min,attempt,it);
  if(!result)throw Error('There is not enough unobstructed space for this section. Choose a narrower piece or another wall.');
  applyFit(w,D,result.tw,result.trial,it);
  return {item:it,adjusted:it.w<requested-0.01};
}
export function fitClosetWidth(w,D,it,width){
  if(projectOf(D)!=='closet'){const n=standardWidth(it,width);if(n===null)throw Error('Choose a standard drawer width.');it.w=n;return n;}
  const old=closetPlacementConflicts(D),requested=Number(width),physical=Math.min(Number(it.w),minFitWidth(it,D)),min=storageUnit(it)&&requested>=AUTO_MIN_WIDTH?Math.max(AUTO_MIN_WIDTH,physical):physical;
  const attempt=n=>{const trial=cloneFit(D),tw=trial.walls.find(x=>x.id===w.id),ti=tw.items.find(x=>x.id===it.id);ti.w=n;snapClosetRun(tw,trial,{item:ti});syncCornerBridges(trial);return closetPlacementError(old,trial)?null:{trial,tw,ti};};
  const result=bestFit(requested,min,attempt,it);
  if(!result)throw Error('That width does not fit without a collision. Keep the previous dimensions or move the section.');
  applyFit(w,D,result.tw,result.trial);return it.w;
}
// Explicit repair for a previously saved overlong wall. Pack, then resize only
// the last ordinary section if it can clear the entire wall without new conflicts.
export function fitPackedClosetWall(w,D){
  const old=closetPlacementConflicts(D),trial=cloneFit(D),tw=trial.walls.find(x=>x.id===w.id);
  snapClosetRun(tw,trial,{enable:true});syncCornerBridges(trial);
  const clear=t=>!closetPlacementError(old,t)&&![...closetPlacementConflicts(t).values()].some(c=>c.wallIds.includes(w.id));
  if(clear(trial)){applyFit(w,D,tw,trial);return false;}
  const last=layoutWall(tw,trial).filter(p=>p.row==='lower'&&p.it.kind==='closet'&&!cornerPiece(p.it)&&p.it.style!=='bridge').sort((a,b)=>a.x+a.w-b.x-b.w).at(-1)?.it;
  if(!last)throw Error('This wall has a conflict that cannot be automatically fitted. Move or remove the blocking item.');
  const base=cloneFit(trial),requested=Number(last.w),min=requested<AUTO_MIN_WIDTH?requested:Math.max(AUTO_MIN_WIDTH,Math.min(requested,minFitWidth(last,D)));
  const result=bestFit(requested,min,n=>{const t=cloneFit(base),v=t.walls.find(x=>x.id===w.id);v.items.find(x=>x.id===last.id).w=n;snapClosetRun(v,t,{enable:true});syncCornerBridges(t);return clear(t)?{trial:t,tw:v}:null;},last);
  if(!result)throw Error('No room remains for the last section. Remove or narrow a section before packing.');
  applyFit(w,D,result.tw,result.trial);return true;
}

// Quick storage priorities change one useful bay at a time. Preserve the
// measured room, the other units, corner shelves and existing doors whenever
// possible. More Drawers is an explicit homeowner choice, not an automatic
// default for a small closet.
export const STORAGE_MIX_OPTIONS=[
  {key:'double',label:'More Double Hang',style:'double-hang',preset:'cl-double',width:36,plain:'double hanging'},
  {key:'long',label:'More Long Hang',style:'long-hang',preset:'cl-long',width:30,plain:'long hanging'},
  {key:'shoes',label:'More Shoe Storage',style:'shoes',preset:'cl-shoes',width:24,plain:'shoe storage'},
  {key:'drawers',label:'More Drawers',style:'drawers',preset:'cl-drawers',width:30,plain:'drawers'}
];
const mixStraight=it=>it.kind==='closet'&&['double-hang','long-hang','shelves','shoes','drawers'].includes(it.style)&&!openPantry(it)&&!it.cornerBridge&&!it.upperFor&&Number(it.w)>=AUTO_MIN_WIDTH&&Number(it.w)<=MAX_UNIT_WIDTH;
const mixMin=it=>['double-hang','long-hang'].includes(it.style)?18:12;
export function storageMixStats(D){
 const stats={double:0,long:0,shoes:0,drawers:0};
 for(const w of D.walls)for(const it of w.items){
   if(it.kind!=='closet')continue;
   if(it.style==='double-hang')stats.double+=Number(it.w)||0;
   if(it.style==='long-hang')stats.long+=Number(it.w)||0;
   if(it.style==='shoes')stats.shoes+=Number(it.w)||0;
   if(it.style==='drawers')stats.drawers+=clamp(Number(it.drawers)||4,1,8);
 }
 return stats;
}
function mixValidHeight(it,D){
 const p=closetParts(it,D),base=closetBottom(it,D);
 if(it.style==='double-hang')return it.w>=18&&p.rods.length===2&&p.rods[0]-p.rods[1]>=32&&p.rods[1]-base>=24;
 if(it.style==='long-hang')return it.w>=18&&p.rods[0]-base>=42;
 if(it.style==='drawers')return standardDrawer(it)&&CLOSET_DRAWER_WIDTHS.includes(Number(it.w))&&manufacturingIssues(it,D).length===0;
 return Number(it.h)>=12&&it.w>=12;
}
export function increaseStorageMix(D,key,{selected=null}={}){
 if(projectOf(D)!=='closet')throw Error('These storage choices are for closets.');
 const option=STORAGE_MIX_OPTIONS.find(o=>o.key===key);if(!option)throw Error('Choose a storage preference.');
 const baseline=closetPlacementConflicts(D),before=storageMixStats(D),errors=warnings(D).filter(q=>q.level==='err').length;
 const frontage=d=>d.walls.reduce((n,w)=>n+w.items.filter(storageUnit).reduce((a,it)=>a+(Number(it.w)||0),0),0);
 const oldFrontage=frontage(D);let best=null;
 function consider(trial,w,it,rank,message){
   if(!mixValidHeight(it,trial)||closetPlacementError(baseline,trial)||warnings(trial).filter(q=>q.level==='err').length>errors)return;
   const after=storageMixStats(trial);if(after[key]<=before[key]+.01)return;
   const loss=Math.max(0,oldFrontage-frontage(trial)),score=rank+(after[key]-before[key])*(key==='drawers'?2:1)-loss*6;
   if(!best||score>best.score)best={design:trial,wallId:w.id,itemId:it.id,message,score};
 }
 // Add a new usable bay if there is genuine spare room; existing cabinet
 // widths and types should not be sacrificed merely to increase a preference.
 for(const w of D.walls.filter(w=>w.kind==='wall'&&!w.doorway&&!w.photoReturn&&w.items.length<40)){
   const trial=cloneFit(D),tw=trial.walls.find(q=>q.id===w.id);
   const it=newItem(option.preset,{w:option.width},trial);
   try{placeClosetItem(tw,trial,it);consider(trial,tw,it,10000,'Wall '+w.name+': added '+frac(it.w)+'″ of '+option.plain+'.');}catch{}
 }
 if(best)return best;
 // If an existing drawer stack has room for one more standard box, increase
 // its count without taking away an open hanging or shoe bay.
 if(key==='drawers')for(const w of D.walls)for(const old of w.items.filter(it=>mixStraight(it)&&standardDrawer(it)&&CLOSET_DRAWER_WIDTHS.includes(Number(it.w))&&CLOSET_DRAWER_HEIGHTS.includes(drawerBoxHeight(it,D)))){
   const n=clamp(Number(old.drawers)||4,1,8);if(n>=8)continue;
   const trial=cloneFit(D),tw=trial.walls.find(q=>q.id===w.id),it=tw.items.find(q=>q.id===old.id);
   it.drawers=n+1;if(it.fronts==='upper'&&quickDoorModes(it,trial).length<2)continue;
   consider(trial,tw,it,9000+(old.id===selected?5:0),'Wall '+w.name+': increased the drawer tower to '+it.drawers+' drawers.');
 }
 if(best)return best;
 // Convert one fitting ordinary bay. A drawer bank is never silently removed
 // by another preference; the user can edit it manually instead. Try exact
 // widths first, then redistribute a standard drawer width difference across
 // adjacent ordinary sections without making any automatic skinny sections.
 for(const w of D.walls)for(const old of w.items.filter(it=>mixStraight(it)&&it.style!==option.style&&it.style!=='drawers')){
   const widths=key==='drawers'?CLOSET_DRAWER_WIDTHS:[Number(old.w)];
   for(const width of widths)for(const rebalance of width===Number(old.w)?[false]:[false,true]){
     const trial=cloneFit(D),tw=trial.walls.find(q=>q.id===w.id),it=tw.items.find(q=>q.id===old.id);
     const delta=r16(width-Number(old.w));let extraBay=false;it.style=option.style;it.preset=option.preset;it.w=width;
     delete it.shelfAt;delete it.shelfGap;delete it.shelves;
     if(key==='shoes')it.shelves=6;
     if(key==='drawers'){
       it.drawers=4;it.drawerBoxH=7;delete it.drawerH;delete it.drawerD;
       if(it.fronts&&it.fronts!=='none'){it.fronts='upper';delete it.split;if(quickDoorModes(it,trial).length<2)continue;}
     }
     if(rebalance){
       let remaining=Math.abs(delta);const index=tw.items.indexOf(it);
       const neighbors=tw.items.filter(q=>q!==it&&mixStraight(q)&&!standardDrawer(q)&&(!q.fronts||q.fronts==='none')&&!q.shelfAt).sort((a,b)=>Math.abs(tw.items.indexOf(a)-index)-Math.abs(tw.items.indexOf(b)-index));
       for(const q of neighbors){const capacity=delta>0?Math.max(0,q.w-mixMin(q)):Math.max(0,MAX_UNIT_WIDTH-q.w),n=r16(Math.min(remaining,capacity));q.w=r16(q.w+(delta>0?-n:n));remaining=r16(remaining-n);if(remaining<.01)break;}
       if(remaining>.01&&delta>0)continue;
       // A standard drawer width can leave a sliver. If neighboring sections
       // have no room to widen, try a new >=12-inch shoe bay by redistributing
       // that sliver and a little of the nearest compatible section.
       if(remaining>.01&&delta<0){
         const need=r16(Math.max(0,AUTO_MIN_WIDTH-remaining));
         const donor=neighbors.find(q=>Number(q.w)-mixMin(q)>=need-.001);
         if(need===0||donor){
           const backup=donor?.w;
           if(donor)donor.w=r16(Number(donor.w)-need);
           try{snapClosetRun(tw,trial,{item:it});const shoe=newItem('cl-shoes',{w:r16(remaining+need)},trial);placeClosetItem(tw,trial,shoe);extraBay=true;}
           catch{if(donor)donor.w=backup;snapClosetRun(tw,trial,{item:it});}
         }
       }
     }
     if(!mixValidHeight(it,trial))continue;
     snapClosetRun(tw,trial,{item:it});syncCornerBridges(trial);
     // Do not erase the only bay of a different desired type unnecessarily.
     const source=STORAGE_MIX_OPTIONS.find(o=>o.style===old.style);
     const sole=source&&before[source.key]<=Number(old.w)+.01?12:0;
     const closed=old.fronts&&old.fronts!=='none'?14:0;
     const cost=Math.abs(delta)*2+(old.shelfAt?10:0)+closed+sole+(rebalance?2:0);
     consider(trial,tw,it,1000-cost+(old.id===selected?4:0),'Wall '+w.name+': changed '+frac(old.w)+'″ '+(old.style==='shelves'?'shelf tower':old.style.replaceAll('-',' '))+' to '+frac(it.w)+'″ of '+option.plain+'.'+(extraBay?' Added a full-size shoe bay to reuse the remaining space.':rebalance&&delta!==0?' Rebalanced adjoining widths to reuse space.':''));
   }
 }
 if(!best)throw Error('No additional '+option.plain+' fits without compromising the existing units. Try editing a section manually or optimizing the room.');
 return best;
}

export function warnings(D) {
  const out = [];
  const tags = numberItems(D);
  if(closetMountOf(D)==='wall'&&D.walls.some(w=>w.items.some(it=>mountedCloset(it,D))))out.push({wall:D.walls[0]?.id,level:'info',text:'Floating closet: verify wall construction, studs/blocking, rated suspension hardware and the loaded weight with the installer before fabrication. Mounting hardware is not specified by this drawing.'});
  const T = (it) => (tags.get(it.id) ? `#${tags.get(it.id)}` : kindLabel(it) || 'item');
  const frames = wallFrames(D);
  const wname = (w) => (w.kind === 'island' ? (w.name || 'the island') : `wall ${w.name}`);
  const Wname = (w) => (w.kind === 'island' ? (w.name || 'Island') : `Wall ${w.name}`);
  const zHit = (a0, a1, b0, b1) => Math.min(a1, b1) - Math.max(a0, b0) > 0.5;
  const ceil = Number(D.ceiling) || 0;
  if (!(ceil >= 72)) out.push({ wall: D.walls[0]?.id, level: 'err', text: `The ceiling is ${frac(ceil, { mark: true })}. A room needs at least 72" of ceiling height. Type the height from the floor to the ceiling, usually 96" (8').` });
  else if (ceil > 240) out.push({ wall: D.walls[0]?.id, level: 'err', text: `The ceiling is ${frac(ceil, { mark: true })}. Check that measurement: even a tall room is rarely over 20'.` });
  else if (ceil < 84) out.push({ wall: D.walls[0]?.id, level: 'info', text: `The ceiling is ${frac(ceil, { mark: true })}. Most rooms are 96" (8'). Closet sections and tall cabinets may not fit.` });
  for (const w of D.walls) {
    const len = Number(w.length) || 0;
    if (w.kind === 'island') continue;
    if (!(len >= 12)) out.push({ wall: w.id, level: 'err', text: `${Wname(w)} is ${frac(len, { mark: true })} long. A wall has to be at least 12".` });
    else if (len > 600) out.push({ wall: w.id, level: 'err', text: `${Wname(w)} is ${frac(len, { mark: true })} long. Check that measurement: 50' is already a very long wall.` });
  }
  // a room that looks meant to close (it has a doorway, or the last wall ends near the start) but doesn't
  { const ch = chain(D);
    if (ch.length >= 3) {
      const L = ch[ch.length - 1], e = at(frames.get(L.id), Number(L.length) || 0, 0), gap = Math.hypot(e[0], e[1]);
      if (gap > 1.5 && (gap < 24 || ch.some((x) => x.doorway))) out.push({ wall: L.id, level: 'err', fix: 'close', text: `The room doesn’t close: ${L.doorway ? 'the doorway' : `wall ${L.name}`} ends ${frac(gap, { mark: true })} from where wall A starts, so a wall length or a corner angle is off. Check them against the room, or connect the walls to close it.` });
    }
  }
  const hasFronts = (it) => ['base', 'wall', 'tall'].includes(it.kind) && it.style !== 'open';
  // sizes a box can't be built at, fronts taller than their cabinet, a corner with no room for a front, a closet section that doesn't fit its parts
  { const S = D.shop, t = Number(S.t) || 0.75;
    for (const w of D.walls) for (const it of w.items) {
      for(const [,amount,message] of manufacturingIssues(it,D))out.push({wall:w.id,level:'err',text:Wname(w)+': '+message});
      const Wd = Number(it.w) || 0, Hd = Number(it.h) || 0, Dd = Number(it.d) || 0, tag = T(it), name = Wname(w);
      if (['base', 'wall', 'tall', 'closet'].includes(it.kind)) {
        const toe = it.kind === 'closet' ? closetBottom(it, D) : toeHeight(it, D);
        const minW = 2 * t + 1, minH = toe + 2 * t + 1, minD = (Number(S.doorT) || 0) + (Number(S.backT) || 0) + 2;
        if (Wd < minW) out.push({ wall: w.id, level: 'err', text: `${name}: ${tag} is ${frac(Wd, { mark: true })} wide, which leaves no room between its sides. Make it at least ${frac(minW, { mark: true })} wide.` });
        else if (Hd < minH) out.push({ wall: w.id, level: 'err', text: `${name}: ${tag} is ${frac(Hd, { mark: true })} tall, which leaves no room between its top and bottom${toe ? ` over the ${frac(toe, { mark: true })} toe` : ''}. Make it at least ${frac(minH, { mark: true })} tall.` });
        else if (Dd < minD) out.push({ wall: w.id, level: 'err', text: `${name}: ${tag} is ${frac(Dd, { mark: true })} deep, which leaves no room behind its fronts. Make it at least ${frac(minD, { mark: true })} deep.` });
        else if (isCornerCab(it)) {
          const fw = cornerFaceWidths(it), leg = Number(it.leg) || Wd;
          if (fw.some((x) => x < 3)) out.push({ wall: w.id, level: 'err', text: `${name}: ${tag} turns the corner with a ${frac(leg, { mark: true })} leg on a box ${frac(Dd, { mark: true })} deep, which leaves no room for a front. Make its leg and width at least ${frac(Dd + 3, { mark: true })}.` });
        }
        else if (hasFronts(it)) {
          const F = fronts(it, D);
          if (F.fronts.some((f) => f.h < 0.5 || f.w < 0.5)) out.push({ wall: w.id, level: 'err', text: `${name}: the fronts of ${tag} add up to more than the ${frac(Hd, { mark: true })} cabinet has room for. Make a drawer front shorter, or leave one height blank so it takes what is left.` });
        }
        else if (it.kind === 'closet') {
          const cp = closetParts(it, D);
          if(mountedCloset(it,D)&&w.kind!=='wall')out.push({wall:w.id,level:'err',text:`${name}: ${tag} is wall-mounted and needs a solid supporting wall.`});
          if(mountedCloset(it,D)&&it.style==='long-hang'&&cp.rods[0]<closetBottom(it,D)+12)out.push({wall:w.id,level:'err',text:`${name}: ${tag} has too little hanging space. Lower the clearance or adjust the rod height.`});
          if(closetMountOf(D)==='wall'&&openPantry(it))out.push({wall:w.id,level:'info',text:`${name}: ${tag} uses separate floor-reaching standards or cleats; it is not a floating panel system.`});
          if (it.style === 'double-hang' && cp.rods.length >= 2 && Math.min(...cp.rods) < Math.min(...cp.shelves) + 12) out.push({ wall: w.id, level: 'err', text: `${name}: ${tag} is ${frac(Hd, { mark: true })} tall, too short for two rods one above the other. Make it taller or choose a long hang or shelves.` });
          if (it.style === 'drawers' && Math.max(...cp.fixed) > Hd - t + 0.01) out.push({ wall: w.id, level: 'err', text: `${name}: the drawers of ${tag} add up to more than its ${frac(Hd, { mark: true })} height. Use fewer drawers or shorter fronts.` });
          if (['double-hang', 'long-hang'].includes(it.style) && Dd + 0.01 < 12) out.push({ wall: w.id, level: 'err', text: `${name}: ${tag} is ${frac(Dd, { mark: true })} deep. Clothes on a rod need about 24" from the wall, and the section itself should be at least 12" deep.` });
          else if (['double-hang', 'long-hang'].includes(it.style) && Dd + 0.01 < 14) out.push({ wall: w.id, level: 'info', text: `${name}: ${tag} is ${frac(Dd, { mark: true })} deep. Closet sections are usually 14" deep, and hanging clothes still need 24" of floor in front of the wall.` });
          if (it.style === 'long-hang' && cp.rods.length) {
            const rod = cp.rods[0]+elevOf(it,D);
            if (rod < 60 || rod > 78) out.push({ wall: w.id, level: 'info', text: `${name}: the rod on ${tag} is ${frac(rod, { mark: true })} from the floor. A long-hang rod is usually 66" to 72".` });
          }
          if (it.style === 'double-hang' && cp.rods.length >= 2) {
            const [hi, lo] = [Math.max(...cp.rods)+elevOf(it,D), Math.min(...cp.rods)+elevOf(it,D)];
            if (hi < 72 || hi > 86) out.push({ wall: w.id, level: 'info', text: `${name}: the upper rod on ${tag} is ${frac(hi, { mark: true })} from the floor. Double hang usually puts it at 80" to 84".` });
            if (lo < 36 || lo > 48) out.push({ wall: w.id, level: 'info', text: `${name}: the lower rod on ${tag} is ${frac(lo, { mark: true })} from the floor. Double hang usually puts it at 40" to 42".` });
          }
        }
        if (Wd > 96) out.push({ wall: w.id, level: 'err', text: `${name}: ${tag} is ${frac(Wd, { mark: true })} wide. A single cabinet or closet section is rarely over 96". Split it into two.` });
      }
    }
  }
  const rects = [], zones = [];
  for (const w of D.walls) {
    const lay = layoutWall(w, D), f = frames.get(w.id), name = Wname(w);
    const len = Number(w.length) || 0, play = playOf(w, D);
    for (const row of ['lower', 'upper', 'stack']) {
      const ps = lay.filter((p) => p.row === row).sort((a, b) => a.x - b.x);
      if (!ps.length) continue;
      const end = Math.max(...ps.map((p) => p.x + p.w)), room = len - play;
      const closetRun = ps.some((p) => p.it.kind === 'closet');
      const runName = closetRun && row === 'lower' ? 'closet' : { lower: 'base', upper: 'top', stack: 'upper' }[row];
      const legEnd = ps.at(-1) && cornerLeg(w, ps.at(-1), D);
      if (w.kind !== 'island' && end > len + 0.01) out.push({ wall: w.id, level: 'err', text: `${name}: the ${runName} run is ${frac(end - len, { mark: true })} too long. It ends at ${frac(end, { mark: true })} on a ${frac(len, { mark: true })} wall. Shorten the run to fit.` });
      else if (play && !legEnd && end > room + 0.01) out.push({ wall: w.id, level: 'err', text: `${name}: the ${runName} run ends ${frac(len - end, { mark: true })} from the right wall, but Shop settings leave ${frac(play, { mark: true })} of wiggle room. Take ${frac(end - room, { mark: true })} off the run.` });
      else if (w.kind !== 'island' && !legEnd && room - end > 0.01 && len - end < FILLER_MAX && ps.every((p) => p.it.kind !== 'gap')) out.push({ wall: w.id, level: 'info', text: `${name}: the ${runName} run leaves ${frac(len - end, { mark: true })} at the right end${play ? ` (${frac(play, { mark: true })} of it the wiggle room)` : ''}. A filler strip that wide is on the cut list; close it with that or a scribe.` });
      else if (w.kind !== 'island' && !legEnd && len - end >= FILLER_MAX && len - end < 2 * FILLER_MAX && ps.every((p) => p.it.kind !== 'gap')) out.push({ wall: w.id, level: 'info', text: `${name}: the ${runName} run leaves ${frac(len - end, { mark: true })} at the right end, too wide for a filler. Widen a cabinet, add a narrow one or type in an open space.` });
      const first = ps.find((p) => p.it.kind !== 'gap');
      if (play && first && !cornerIn(w, D, row) && !cornerTurn(w, first, D) && first.x > -0.01 && first.x < play - 0.01) out.push({ wall: w.id, level: 'err', text: `${name}: ${T(first.it)} starts ${frac(first.x, { mark: true })} from the left wall, but Shop settings leave ${frac(play, { mark: true })} of wiggle room. Set its From left to at least ${frac(play, { mark: true })}.` });
      for (let i = 1; i < ps.length; i++) if (ps[i].x < ps[i - 1].x + ps[i - 1].w - 0.01 && ps[i].it.kind !== 'gap' && ps[i - 1].it.kind !== 'gap') out.push({ wall: w.id, level: 'err', text: `${name}: ${T(ps[i - 1].it)} and ${T(ps[i].it)} overlap by ${frac(ps[i - 1].x + ps[i - 1].w - ps[i].x, { mark: true })}. Move one of them or make one narrower.` });
      for (const p of ps) if (p.x < -0.01) out.push({ wall: w.id, level: 'err', text: `${name}: ${T(p.it)} starts past the left end of the wall. Check its From left.` });
    }
    for (const row of ['lower', 'upper', 'stack']) {
    const cin = cornerIn(w, D, row), cie = cornerInEnd(w, D, row);
    if (cie) { const last = lay.filter((q) => q.row === row && q.it.kind !== 'gap').sort((a, b) => a.x + a.w - (b.x + b.w)).at(-1); if (last && last.x + last.w > cie.turn.s0 + 0.01) out.push({ wall: w.id, level: 'err', text: `${name}: ${T(last.it)} ends at ${frac(last.x + last.w, { mark: true })}, inside the ${frac(cie.leg, { mark: true })} leg of ${T(cie.p.it)}, which turns the corner from ${wname(cie.wall)} and starts at ${frac(cie.turn.s0, { mark: true })}. Shorten the run so it stops before the leg.` }); }
    if (cin) { const first = lay.filter((q) => q.row === row && q.it.kind !== 'gap').sort((a, b) => a.x - b.x)[0]; if (first && first.x < cin.leg - 0.01) out.push({ wall: w.id, level: 'err', text: `${name}: ${T(first.it)} starts at ${frac(first.x, { mark: true })}, inside the ${frac(cin.leg, { mark: true })} leg of ${T(cin.p.it)}, which turns the corner from ${wname(cin.wall)}. Set its From left to at least ${frac(cin.leg, { mark: true })}.` }); }
    }
    for (const p of lay) {
      const it = p.it;
      if (it.kind === 'gap') continue;
      const cOver = w.kind === 'island' ? Number(D.ceiling) : ceilingOver(w, D, p.x, p.x + p.w, p.d), cs = ceilingSpec(w, D), drop = crownDrop(D);
      if (p.y + p.h > cOver + 0.01) out.push({ wall: w.id, level: 'err', text: cs.sloped
        ? `${name}: ${T(it)} goes ${frac(p.y + p.h - cOver, { mark: true })} above the sloped ceiling over it (${frac(cOver, { mark: true })} at its low side${cs.pitch < 0 && p.d ? ', at the front' : ''}). Lower it${canSlope(it) ? ', or set its top to follow the ceiling' : ''}.`
        : `${name}: ${T(it)} goes ${frac(p.y + p.h - cOver, { mark: true })} above the ${frac(cOver, { mark: true })} ceiling. Make it shorter or lower it.` });
      else if (drop && w.kind === 'wall' && !(it.stack && it.auto !== false) && !['appliance', 'filler', 'gap'].includes(it.kind) && (p.row !== 'lower' || fullHeight(it)) && p.y + p.h > cOver - drop + 0.01)
        out.push({ wall: w.id, level: 'err', text: `${name}: ${T(it)} leaves ${frac(Math.max(0, cOver - p.y - p.h), { mark: true })} below the ceiling, but the crown needs ${frac(drop, { mark: true })}. Make it ${frac(Math.max(0, cOver - drop - p.y), { mark: true })} tall${it.slope ? '' : ` (${frac(p.h - (cOver - drop - p.y), { mark: true })} shorter)`} so the crown fits above it.` });
      for (const o of w.openings || []) {
        const ox0 = Number(o.from) || 0, ox1 = ox0 + (Number(o.width) || 0);
        const oy0 = o.type === 'window' ? Number(o.sill) || 0 : 0, oy1 = oy0 + (Number(o.height) || 0);
        if (p.x < ox1 - 0.01 && p.x + p.w > ox0 + 0.01 && p.y < oy1 - 0.01 && p.y + p.h > oy0 + 0.01) out.push({ wall: w.id, level: 'err', text: `${name}: ${T(it)} runs into the ${o.type === 'window' ? 'window' : o.type === 'door' ? 'door' : 'opening'} at ${frac(ox0, { mark: true })}. Move it or change its size.` });
      }
      for (const o of w.obstacles || []) {
        const ox0 = Number(o.from) || 0, ox1 = ox0 + (Number(o.width) || 0), oy0 = Number(o.elev) || 0, oy1 = oy0 + (Number(o.height) || 0);
        if (!(p.x < ox1 - 0.01 && p.x + p.w > ox0 + 0.01 && p.y < oy1 - 0.01 && p.y + p.h > oy0 + 0.01)) continue;
        const where = `at ${frac(ox0, { mark: true })}`, cab = T(it);
        const behindBase = p.row === 'lower' && p.y + p.h <= 37 && it.kind !== 'closet';
        const msg = {
          switch: ['err', `${cab} covers the light switch ${where}. Move the switch or the cabinet.`],
          thermostat: ['err', `${cab} covers the thermostat ${where}. The thermostat will have to move.`],
          access: ['err', `${cab} blocks the access panel ${where}. Keep it clear, or give the cabinet a removable back.`],
          outlet: behindBase || it.kind === 'appliance' ? ['info', `The outlet ${where} ends up behind ${cab}.${it.kind === 'appliance' ? ' That’s fine for an appliance.' : ' Move it above the counter, or cut the cabinet back for it.'}`] : ['err', `${cab} covers the outlet ${where}. Move the outlet, or cut the cabinet back for it.`],
          vent: ['err', `${cab} covers the vent ${where}. Run the duct through the toe kick, or move the vent.`],
          plumbing: hasSink(it) || it.appliance === 'dw' || it.appliance === 'fridge' ? ['info', `The plumbing ${where} is behind ${cab}, so its back gets cut to suit.`] : ['err', `${cab} sits over the plumbing stub-outs ${where}. Cut the back for them, or move the cabinet.`],
          soffit: ['err', `${cab} runs into the soffit ${where}. Its top is ${frac(p.y + p.h - oy0, { mark: true })} above the bottom of the soffit, so make it that much shorter.`],
          chase: ['err', `${cab} runs into the pipe chase ${where}. Move it or make it narrower.`],
          fireplace: ['err', `${cab} runs into the fireplace ${where}. Keep built-ins clear of the surround and mantel, and check the code clearance to the firebox.`],
          other: ['err', `${cab} runs into the obstacle ${where}. Move it or the obstacle.`],
        }[o.type] || ['err', `${cab} runs into the obstacle ${where}. Move it or the obstacle.`];
        out.push({ wall: w.id, level: msg[0], text: `${name}: ${msg[1]}` });
      }
      if (it.kind === 'filler') continue;
      const d = Math.max(p.d, 0.75);
      rects.push({ wall: w, it, r: planQuad(f, p.x, p.x + p.w, 0, d), z0: it.style==='bridge'?p.y+Math.min(...closetParts(it,D).shelves)-1.5:p.y, z1: p.y + p.h, p });
      const tn = cornerTurn(w, p, D), leg = tn?.leg || 0;
      if (isCornerCab(it) && !tn && w.kind !== 'island') { const hd = cornerHand(it), atEnd = hd === 'right' ? Math.abs(p.x + p.w - len) <= play + 0.5 : p.x <= play + 0.5;
        out.push({ wall: w.id, level: 'err', text: atEnd ? `${name}: corner cabinet ${T(it)} is set to the ${hd} corner, but there’s no inside corner there for its leg. Set it to the ${hd === 'right' ? 'left' : 'right'} corner, add the wall around the corner, or use a straight cabinet instead.` : `${name}: corner cabinet ${T(it)} is set to the ${hd} corner but sits ${frac(hd === 'right' ? len - p.x - p.w : p.x, { mark: true })} away from it. Clear its From left so it moves into the corner.` }); }
      if (tn) rects.push({ wall: tn.to, it, r: planQuad(frames.get(tn.to.id), tn.s0, tn.s1, 0, d), z0: p.y, z1: p.y + p.h, p, legOf: w });
      if (it.kind === 'closet' && it.style === 'bridge' && !leg && p.w > 42) out.push({ wall: w.id, level: 'info', text: `${name}: bridge shelf ${T(it)} spans ${frac(p.w, { mark: true })}. Anything over 42" needs a center support or a thicker shelf.` });
    }
  }
  const adjacent = (a, b) => a.kind !== 'island' && b.kind !== 'island' && (nextWall(D, a) === b || nextWall(D, b) === a);
  const said = new Set();
  const once = (k, o) => { if (!said.has(k)) { said.add(k); out.push(o); } };
  for (let i = 0; i < rects.length; i++) for (let j = i + 1; j < rects.length; j++) {
    const A = rects[i], B = rects[j];
    if (A.it === B.it || (A.wall === B.wall && !A.legOf && !B.legOf)) continue;
    if (quadHit(A.r, B.r) > 0.2 && zHit(A.z0, A.z1, B.z0, B.z1)) {
      const wa = A.legOf || A.wall, wb = B.legOf || B.wall; // a leg is named by the wall its cabinet stands on
      const cw = nextWall(D, wa) === wb ? wa : wb, odd = adjacent(wa, wb) && Math.abs(cornerAngle(cw) - 90) > 0.5;
      once(`c${A.it.id}${B.it.id}`, { wall: B.wall.id, level: 'err', text: adjacent(A.wall, B.wall) || A.legOf || B.legOf
        ? `${T(A.it)} and ${T(B.it)} run into each other in the ${odd ? `${frac(cornerAngle(cw))}° ` : ''}corner of ${wname(wa)} and ${wname(wb)}. Start the second run ${odd ? `${frac(Math.ceil(cornerReach(cw, Math.max(A.p.d, B.p.d)) * 8) / 8, { mark: true })} from the corner (what ${frac(Math.max(A.p.d, B.p.d), { mark: true })} of depth needs at that angle)` : 'past the first one’s depth'}${A.it.kind === 'closet' || B.it.kind === 'closet' ? ', or turn the corner with L corner shelves or a bridge shelf' : ', make one of them a blind corner, or use a corner cabinet'}.`
        : `${T(A.it)} (${wname(A.wall)}) and ${T(B.it)} (${wname(B.wall)}) overlap on the plan. Move one of them.` });
    }
  }
  // the floor doors swing through, drawers pull into and clothes hang in has to stay open (the dotted areas on the plan)
  for (const c of clearances(D)) zones.push({ ...c, r: planQuad(frames.get(c.wall.id), c.s0, c.s1, c.type === 'hang' ? c.p.d : c.t0, c.t1) });
  const what = (Z) => (Z.type === 'hang' ? `Clothes on the rods of ${T(Z.it)} (${wname(Z.wall)}) hang ${frac(Z.t1)}" out from the wall and` : Z.type === 'drawer' ? `The drawers of ${T(Z.it)} (${wname(Z.wall)}) pull out ${frac(Z.t1 - Z.t0)}" and` : `A door of ${T(Z.it)} (${wname(Z.wall)}) swings ${frac(Z.t1 - Z.t0)}" out and`);
  const hits = new Map(); // one line for each open area and the wall it runs into, naming everything it hits there
  for (const Z of zones) for (const R of rects) {
    if (R.it === Z.it || (R.wall === Z.wall && !R.legOf) || said.has(`c${Z.it.id}${R.it.id}`) || said.has(`c${R.it.id}${Z.it.id}`)) continue;
    if (quadHit(Z.r, R.r) > 0.2 && zHit(Z.z0, Z.z1, R.z0, R.z1)) {
      const k = `${Z.it.id}|${Z.type}|${R.wall.id}`;
      if (!hits.has(k)) hits.set(k, { Z, wall: R.wall, its: [] });
      const h = hits.get(k); if (!h.its.includes(R.it)) h.its.push(R.it);
      said.add(`h${Z.it.id}${R.it.id}`);
    }
  }
  for (const { Z, wall, its } of hits.values()) {
    const names = its.map(T), list = names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0];
    out.push({ wall: wall.id, level: 'err', text: `${what(Z)} ${Z.type === 'door' ? 'hits' : 'hit'} ${list} on ${wname(wall)}. ${Z.type === 'hang' && adjacent(Z.wall, wall) ? `Start that run ${frac(Z.t1)}" from the corner, or put L corner shelves or a bridge shelf in the corner` : 'That space has to stay clear, so move one of them'}.` });
  }
  // two open areas from facing runs: both can't be open at once (and clothes facing clothes leave no way between)
  for (let i = 0; i < zones.length; i++) for (let j = i + 1; j < zones.length; j++) {
    const A = zones[i], B = zones[j];
    if (A.it === B.it || A.wall === B.wall || adjacent(A.wall, B.wall) || said.has(`h${A.it.id}${B.it.id}`) || said.has(`h${B.it.id}${A.it.id}`) || !(quadHit(A.r, B.r) > 0.2)) continue;
    const both = A.type === 'hang' && B.type === 'hang';
    once(`z${A.it.id}${B.it.id}`, { wall: B.wall.id, level: both ? 'err' : 'info', text: both
      ? `Clothes on ${T(A.it)} (${wname(A.wall)}) and ${T(B.it)} (${wname(B.wall)}) hang into each other, which leaves no room to walk between them. Each needs ${frac(A.t1)}" from its wall, plus an aisle.`
      : `The dotted areas of ${T(A.it)} (${wname(A.wall)}) and ${T(B.it)} (${wname(B.wall)}) overlap, so they can’t both be open at once.` });
  }
  // two walls that meet must agree about the ceiling in their corner
  for (const w of chain(D)) {
    const nw = nextWall(D, w); if (!nw) continue;
    const a = ceilingAt(w, D, Number(w.length) || 0), b = ceilingAt(nw, D, 0);
    if (Math.abs(a - b) > 0.5) out.push({ wall: nw.id, level: 'info', text: `The ceiling is ${frac(a, { mark: true })} at the right end of wall ${w.name} but ${frac(b, { mark: true })} at the left end of wall ${nw.name}, and that’s the same corner. Check the sloped ceiling on one of the two walls.` });
  }
  // inside corners: fronts that meet with no filler hit each other's pulls
  for (const w of chain(D)) {
    const nw = nextWall(D, w); if (!nw || w.corner === 'left') continue;
    const la = layoutWall(w, D), lb = layoutWall(nw, D), len = Number(w.length) || 0;
    if (cornerAngle(w) > 150) continue; // an open corner: fronts don't meet
    const rch = (d) => cornerReach(w, d);
    for (const row of ['lower', 'upper', 'stack']) {
      const a = la.filter((q) => q.row === row && q.it.kind !== 'gap').sort((x, y) => x.x + x.w - (y.x + y.w)).at(-1);
      const b = lb.filter((q) => q.row === row && q.it.kind !== 'gap').sort((x, y) => x.x - y.x)[0];
      if (!a || !b || !hasFronts(a.it) || !hasFronts(b.it) || !zHit(a.y, a.y + a.h, b.y, b.y + b.h)) continue;
      if (Math.abs(a.x + a.w - len) < 0.5 && b.x >= rch(a.d) - 0.01 && b.x - rch(a.d) < 1.5) once(`f${a.it.id}${b.it.id}`, { wall: nw.id, level: 'info', text: `${T(a.it)} and ${T(b.it)} meet in the corner of wall ${w.name} and wall ${nw.name} with ${frac(b.x - rch(a.d), { mark: true })} between them. Add a 2–3" filler so the doors and pulls clear each other.` });
      if (b.x < 0.5 && a.x + a.w <= len - rch(b.d) + 0.01 && len - rch(b.d) - (a.x + a.w) < 1.5) once(`f${a.it.id}${b.it.id}`, { wall: w.id, level: 'info', text: `${T(a.it)} and ${T(b.it)} meet in the corner of wall ${w.name} and wall ${nw.name} with ${frac(len - rch(b.d) - (a.x + a.w), { mark: true })} between them. Add a 2–3" filler so the doors and pulls clear each other.` });
    }
    // an empty closet corner: offer the bridge
    const ca = la.filter((q) => q.row === 'lower' && q.it.kind !== 'gap').sort((x, y) => x.x + x.w - (y.x + y.w)).at(-1);
    const cb = lb.filter((q) => q.row === 'lower' && q.it.kind !== 'gap').sort((x, y) => x.x - y.x)[0];
    if (projectOf(D)!=='closet' && ca && cb && ca.it.kind === 'closet' && cb.it.kind === 'closet' && !cornerLeg(w, ca, D) && !cornerLeg(nw, cb, D) && ca.x + ca.w < len - 2 && cb.x > 2) once(`e${w.id}`, { wall: w.id, level: 'info', text: `The closet corner of wall ${w.name} and wall ${nw.name} is empty (${frac(len - ca.x - ca.w, { mark: true })} × ${frac(cb.x, { mark: true })}). To use it, add L corner shelves or a bridge shelf across the top to either wall, and pick which corner it turns.` });
  }
  if(projectOf(D)==='closet'||D.walls.some(w=>w.items.some(it=>it.upperFor)))for(const [key,v] of closetPlacementConflicts(D,{anyProject:true}))if(key.startsWith('corner-clear:')||key.startsWith('bridge-fit:')||key.startsWith('upper-fit:'))out.push({wall:v.wallIds[0],level:'err',text:v.text});
  return out;
}
const sq = (a) => a.reduce((s, p) => s + (p.qty * (p.area ?? p.w * p.l * (p.tri ? 0.5 : 1))) / 144, 0);
/* Bought by the 4×8 sheet; face frames, spacers and the like are solid stock, bought by the foot. */
export const SHEET_MATS = ['Box', 'Back', 'Door stock', 'Drawer', 'Drawer bottom'];
/* The drawer slide for a box this deep inside: 9" to 24" in 3" steps, with an inch to spare at the back. */
export const slideLen = (inside) => { const n = Math.min(24, Math.floor((inside - 1) / 3) * 3); return n >= 9 ? n : Math.max(3, Math.floor(inside - 1)); };
/* Drawer box height for a front this tall (frameless and closets), or an opening this tall (face frame): to the 1/2" below. */
// the toe notch in a side: the setback is measured from the door face, so the door (and a face frame) take part of it
const notchD = (S, ff) => Math.max(0, S.toeD - S.doorT - (ff ? S.ffT : 0));
// the box is shorter than its front (face frame: than its opening) by the setting, rounded down to the half inch
const boxHigh = (S, h, faceframe, min = 3) => Math.max(min, Math.floor((h - S.drawerTopClear) * 2) / 2);
/* The parts of one drawer box: sides full depth, front and back between them, the bottom in a groove all round. */
export function drawerBoxParts(b, S) {
  const sT = Number(S.dbSide) || 0, g = 0.25, play = 0.0625;
  if (!sT) return [];
  return [
    { name: 'Drawer box side', qty: 2, w: b.h, l: b.d, mat: 'Drawer', note: `full depth; groove ${frac(g)} deep for the bottom` },
    { name: 'Drawer box front & back', qty: 2, w: b.h, l: r16(b.w - 2 * sT), mat: 'Drawer', note: 'between the sides; grooved for the bottom' },
    { name: 'Drawer box bottom', qty: 1, w: r16(b.w - 2 * sT + 2 * g - play), l: r16(b.d - 2 * sT + 2 * g - play), mat: 'Drawer bottom', note: `in the groove all round, ${frac(play)} play` },
  ].map((p) => ({ ...p, w: r16(Math.min(p.w, p.l)), l: r16(Math.max(p.w, p.l)) }));
}
/* Doors up to 40" hang on two hinges, to 60" three, to 80" four, past that five. */
export const hingeCount = (h) => (h <= 40 ? 2 : h <= 60 ? 3 : h <= 80 ? 4 : 5);
const pullName = (list, key) => (list.find((x) => x.key === key)?.label || 'Pull').replace(/ \(.*\)$/, '');
/* The hardware one cabinet takes: hinges, pulls (as the drawings place them), slides, shelf pins, rod cups. */
function hardwareFor(it, cons, parts, fr, boxes, D, tracks = [], more = []) {
  const S = D.shop, L = lookOf(D), out = [];
  const add = (name, qty, note = '') => { if (qty <= 0) return; const m = out.find((x) => x.name === name && x.note === note); if (m) m.qty += qty; else out.push({ name, qty, note }); };
  const hingeNote = it.kind === 'closet' ? 'concealed, with plates, to suit the overlay on the panel' : cons === 'faceframe' ? `face-frame concealed, ${frac(S.overlay)}" overlay` : 'concealed, full overlay, with plates';
  const pull = (style, list, spots) => {
    for (const q of spots) {
      const len = q.type === 'bar' ? Math.round(Math.hypot(q.b[0] - q.a[0], q.b[1] - q.a[1]) * 4) / 4 : q.type === 'cup' ? q.len : q.type === 'edge' ? Math.round(Math.abs(q.b[0] - q.a[0])) : 0;
      add(pullName(list, style), 1, len ? `${frac(len)}" long` : '');
    }
  };
  for (const f of fr) {
    if (f.type === 'door' && f.mesh) {
      // the mesh, 1/4" into a rabbet all round behind the frame's opening
      const RL = resolveLook(D), rail = Math.min(RL.door.rail || 2.25, f.w / 5, f.h / 5);
      add('Decorative mesh', 1, `${frac(r16(f.w - 2 * rail + 0.5))}" × ${frac(r16(f.h - 2 * rail + 0.5))}", ${RL.meshColor.label.toLowerCase()} ${RL.mesh.label.toLowerCase()}; in a 3/8" rabbet behind the frame`);
      add('Mesh retainer clips', 8, '2 per side, screwed to the back of the frame');
    }
    if (f.type === 'door' && f.slide) {
      // sliding: no hinges; a flush cup pull, so it can pass the door behind it
      add('Flush cup pull', 1, 'recessed, for a sliding door');
      continue;
    }
    if (f.type === 'door') {
      if (f.lift) add('Lift-up stay', 1, 'a pair, sized to the door’s weight');
      else if (f.pieJoin) add('Pie-cut corner hinge', hingeCount(f.h), 'bi-fold, joins the two doors of an L-shaped corner');
      else add('Hinge', hingeCount(f.h), `${hingeNote}${f.glass ? '; glass door' : f.mesh ? '; mesh door' : ''}`);
      pull(L.pullDoor, DOOR_PULLS, pullSpots(L.pullDoor, 0, f.w, 0, f.h, { door: true, hinge: f.hinge, lift: f.lift }));
    } else if (f.type === 'drawer') pull(L.pullDrawer, DRAWER_PULLS, pullSpots(L.pullDrawer, 0, f.w, 0, f.h));
    if (f.type === 'door' || f.type === 'drawer') add('Bumpers', 2, 'clear rubber stops, 2 per door or drawer front');
  }
  // the track, top and bottom, the width of each opening
  if (slides(it)) for (const tr of it.kind === 'closet' ? tracks : fronts(it, D).tracks || []) { add('Sliding door track', 1, `top, double channel, ${frac(tr.w)}" long; the deep one, so the doors lift out`); add('Sliding door track', 1, `bottom, double channel, ${frac(tr.w)}" long`); }
  for (const x of more) add(x.name, x.qty, x.note);
  for (const b of boxes) add(`Drawer slides, ${frac(b.d)}"`, 1, `a pair; side mount, ${frac(S.slideClear / 2)}" per side, full extension`);
  // adjustable shelves sit on four pins; an L shelf on six (its side, the leg's end and both faces of the corner vertical)
  const pins = parts.reduce((a, p) => a + p.qty * (/^adjustable\b/.test(p.note) || p.name === 'Shoe shelf' || p.name === 'Bridge shelf' ? 4 : p.name === 'L shelf' || p.name === 'Corner shelf' ? 6 : 0), 0);
  add('Shelf pins', pins, '5 mm, 4 per shelf (6 per L or corner shelf)');
  if (isCornerCab(it) && it.kind === 'base' && it.style === 'corner' && it.susan === 'yes') {
    const pie = cornerShape(it) === 'pie', dia = Math.max(16, Math.floor((Math.min(Number(it.w) || 0, Number(it.leg) || Number(it.w) || 0) - 8) / 2) * 2);
    add('Lazy susan', 1, `2 trays, ${dia}" ${pie ? 'pie-cut (kidney), the doors fixed to it or to the box' : 'full round'}, on a center pole`);
  }
  for (const p of parts) if (p.name === 'Closet rod') { add('Rod cups', p.qty, 'a pair per rod'); if (p.l > 48) add('Rod center support', p.qty, 'past 48" a rod sags'); }
  if (it.kind === 'base' && it.style === 'bar') add('Counter support bracket', Math.max(2, Math.ceil((Number(it.w) || 0) / 24)), 'hidden steel, into the studs');
  if (hasSink(it)) {
    const sk = SINKS.find((x) => x.key === (it.sinkType || L.sink)) || SINKS[0], fc = FAUCETS.find((x) => x.key === (it.faucet || L.faucet)) || FAUCETS[0];
    add('Sink', 1, `${frac(sinkWidth(it))}" ${sk.label.toLowerCase()}; counter cut to suit`);
    add('Faucet', 1, fc.label.toLowerCase());
  }
  return out;
}
/* The toe kick round an inside corner. One run goes into the corner and the other stops short of its doors, so
   the short one's toe kick has to carry on until it meets the first's, or the floor runs back in a notch between
   them. A map of item id to [{ s0, s1, t, cut }]: on that item's wall, s0..s1 with its face t out from the wall, cut
   long. Past FILLER_MAX the corner is a space of its own, and an Open space there is meant, so neither gets one. */
export function cornerToes(D) {
  const out = new Map(), S = D.shop, th = Number(S.t) || 0.75, toeD = Number(S.toeD) || 0;
  const hasToe = (q) => q.y < 0.01 && ['base', 'tall'].includes(q.it.kind) && toeHeight(q.it, D) > 0 && !isCornerCab(q.it);
  const put = (q, g) => (out.get(q.it.id) || out.set(q.it.id, []).get(q.it.id)).push(g);
  for (const w of chain(D)) {
    const nw = roundNext(D, w), c = cornerAfter(D, w);
    if (!nw || w.doorway || nw.doorway || c.side === 'left' || c.angle > 150 || cornerInEnd(w, D) || cornerIn(nw, D)) continue;
    const lowA = layoutWall(w, D).filter((q) => q.row === 'lower'), lowB = layoutWall(nw, D).filter((q) => q.row === 'lower');
    // a filler strip stands against the wall with no toe face of its own: it only counts toward reaching the corner
    const solid = (low) => low.filter((q) => q.it.kind !== 'gap' && q.it.kind !== 'filler');
    const a = solid(lowA).sort((x, y) => x.x + x.w - (y.x + y.w)).at(-1), b = solid(lowB).sort((x, y) => x.x - y.x)[0];
    if (!a || !b || !hasToe(a) || !hasToe(b)) continue;
    const len = Number(w.length) || 0, end = a.x + a.w, ta = a.d - toeD, tb = b.d - toeD;
    const reach = Math.max(...lowA.filter((q) => q.it.kind !== 'gap').map((q) => q.x + q.w));
    // where the two toe faces cross: s along the next wall, from the corner along this one
    const ang = (c.angle * Math.PI) / 180, sin = Math.sin(ang), cos = Math.cos(ang);
    const s = (ta + tb * cos) / sin, back = (tb + ta * cos) / sin, x = len - back;
    if (len - reach < 1 && b.x > s + 0.01 && b.x - s - toeD < FILLER_MAX && !lowB.some((q) => q.it.kind === 'gap' && q.x < b.x)) put(b, { s0: s - th, s1: b.x, t: tb, cut: r16(b.x - s) });
    else if (b.x < 1 && x > end + 0.01 && x - end - toeD < FILLER_MAX && !lowA.some((q) => q.it.kind === 'gap' && q.x >= end - 0.01)) put(a, { s0: end, s1: x + th, t: ta, cut: r16(x - end) });
  }
  return out;
}
/* Filler strips, as wide as the gap they fill: where a run stops short of a wall (the wiggle room, and more
   when stock sizes don't add up), where a run stops short of the cabinets round an inside corner, and between
   two cabinets that don't meet. Wider than FILLER_MAX is a space for a cabinet, not a filler. */
export const FILLER_MAX = 6;
export function fillerGaps(D) {
  const out = new Map(), boxy = (it) => ['base', 'wall', 'tall'].includes(it.kind) && it.style !== 'bar';
  const mark = (q, side, gap, at) => { if (boxy(q.it) && gap > 0.01 && gap < FILLER_MAX) (out.get(q.it.id) || out.set(q.it.id, []).get(q.it.id)).push({ side, gap: r16(gap), at }); };
  const rowOf_ = (lay, row) => lay.filter((q) => q.row === row).sort((a, b) => a.x - b.x);
  for (const w of chain(D)) {
    const lay = layoutWall(w, D), len = Number(w.length) || 0, pw = roundPrev(D, w), nw = roundNext(D, w);
    for (const row of ['lower', 'upper', 'stack']) {
      const all = rowOf_(lay, row), ps = all.filter((q) => q.it.kind !== 'gap');
      if (!ps.length) continue;
      // a Space typed into the run is meant: no filler across it
      const open = (x0, x1) => all.some((q) => q.it.kind === 'gap' && q.x < x1 - 0.01 && q.x + q.w > x0 + 0.01);
      const a = ps[0], z = ps.reduce((m, q) => (q.x + q.w > m.x + m.w ? q : m));
      const cornerL = pw && pw.corner !== 'left' && cornerAngle(pw) <= 150 && rowOf_(layoutWall(pw, D), row).some((q) => q.it.kind !== 'gap');
      const cornerR = nw && w.corner !== 'left' && cornerAngle(w) <= 150 && rowOf_(layoutWall(nw, D), row).some((q) => q.it.kind !== 'gap');
      // an outside corner or an open one leaves a finished end, not a wall
      const openL = pw && (pw.corner === 'left' || cornerAngle(pw) > 150), openR = nw && (w.corner === 'left' || cornerAngle(w) > 150);
      if (!cornerL && !openL && !cornerIn(w, D, row) && !open(0, a.x)) mark(a, 'left', a.x, 'against the left wall');
      if (!cornerR && !openR && !cornerInEnd(w, D, row) && !open(z.x + z.w, len)) mark(z, 'right', len - z.x - z.w, 'against the right wall');
      for (let i = 1; i < ps.length; i++) {
        const l = ps[i - 1], r = ps[i], g = r.x - l.x - l.w;
        if (!open(l.x + l.w, r.x) && l.it.kind !== 'appliance' && r.it.kind !== 'appliance' && boxy(r.it)) mark(r, 'left', g, 'short of the cabinet on its left');
      }
      // inside corner: the run that reaches the corner sets the line, the other run stops short of its face
      // (a corner cabinet or L corner shelves filling the corner make their own line)
      if (cornerR && !cornerIn(nw, D, row) && !cornerInEnd(w, D, row)) {
        const b = rowOf_(layoutWall(nw, D), row).filter((q) => q.it.kind !== 'gap')[0], rch = (d) => cornerReach(w, d);
        if (len - z.x - z.w < 1 && b.x > rch(z.d)) mark(b, 'left', b.x - rch(z.d), 'in the inside corner');
        else if (b.x < 1) mark(z, 'right', len - rch(b.d) - z.x - z.w, 'in the inside corner');
      }
    }
  }
  return out;
}

export function cutList(D) {
  const S = D.shop, tags = numberItems(D), cabinets = [];
  const t = S.t, fillers = fillerGaps(D), toeRuns = cornerToes(D);
  for (const wall of D.walls) {
  const lay = layoutWall(wall, D);
  // closet sections share their panels: each owns the one on its right, and the first of a run also its left
  // a bridge shelf has no panels of its own; an L corner unit brings its end panel round onto this wall
  // with double panels every section has its own two
  const runStart = closetRunStarts(wall, D, lay), rightPanels=closetRightPanels(wall,D,lay,runStart), dbl = doublePanels(D);
  const ends = fillers;
  for (const p of lay) {
    const it = p.it; if (['gap', 'appliance'].includes(it.kind)) continue;
    const parts = [], fr = [], boxes = [], tracks = [], more = [];
    // a part with no size (a cabinet too small to build, which the warnings flag) stays off the list rather than printing a negative
    const add = (name, qty, w, l, mat, note = '', more = {}) => { if (qty > 0 && Number.isFinite(w) && Number.isFinite(l) && w > 0 && l > 0) parts.push({ name, qty, w: r16(Math.min(w, l)), l: r16(Math.max(w, l)), mat, note, ...more }); };
    // corner braces square the top of a base box: triangles, two cut corner to corner from each square
    const braces = () => { if (Number(S.brace) > 0) add('Corner brace', 4, S.brace, S.brace, 'Box', `triangles, 2 from each square; top corners`, { tri: true }); };
    const W = Number(it.w), H = Number(it.h), Dp = Number(it.d);
    const cons = construction(it, D);
    if (it.kind === 'filler') add('Filler', 1, W, H, 'Door stock', 'rip a little wide and scribe to the wall');
    else if (it.kind === 'wall' && it.style === 'supports') {
      const sp = supportParts(it), n = sp.n;
      add('Shelf', n, W, Dp, 'Box', sp.type === 'floating' ? `${frac(sp.T)} thick, bored for the hidden brackets` : 'edge-banded front');
      if (sp.type === 'brackets') parts.push({ name: 'Shelf bracket', qty: n * sp.xs.length, w: 0, l: 0, mat: 'Hardware', note: `${sp.xs.length} per shelf, into studs, max 32" apart` });
      if (sp.type === 'standards') {
        parts.push({ name: 'Wall standard', qty: sp.xs.length, w: 0, l: r16(H + 2), mat: 'Hardware', note: 'twin-slot, into studs, max 32" apart' });
        parts.push({ name: 'Standard bracket', qty: n * sp.xs.length, w: 0, l: r16(Dp), mat: 'Hardware', note: `${frac(Dp)} to suit the shelf` });
      }
      if (sp.type === 'floating') parts.push({ name: 'Floating shelf bracket', qty: n * Math.max(2, Math.ceil(W / 16)), w: 0, l: r16(Dp - 2), mat: 'Hardware', note: 'hidden rods, one per stud' });
      if (sp.type === 'cleats') { add('Cleat', n, 1.5, W, 'Box', 'back, under each shelf'); add('Cleat', n * 2, 1.5, r16(Dp - 0.75), 'Box', 'ends, under each shelf'); }
    }
    else if (it.kind === 'wall' && it.style === 'mirror') parts.push({ name: 'Mirror', qty: 1, w: 0, l: r16(Math.max(W, H)), mat: 'By others', note: `${frac(W)} × ${frac(H)}, hung on the wall` });
    else if (it.kind === 'base' && it.style === 'bar') {
      // no box: the counter rests on a ledger along the wall and hidden brackets, and on the cabinets either side
      add('Counter ledger', 1, S.nailer, W, 'Box', 'on the wall, under the counter');
    }
    else if (it.kind === 'base' && it.style === 'knee') {
      // a side at each end, a finished back under the pencil drawer, stretchers across the top; the drawer's slides fix to the sides
      const inW = W - 2 * t, boxD = Dp - S.doorT, dr = fronts(it, D).fronts.find((f) => f.type === 'drawer'), dh = (dr?.h || 4.5) + 1;
      add('Side', 2, boxD, H, 'Box', 'full height; finished face toward the knee space');
      add('Back', 1, inW, H - dh, 'Box', 'finished face: the back of the open knee space, between the sides');
      add('Stretcher', 2, S.stretcher, inW, 'Box', 'front and back, laid flat');
      braces();
      if (dr) { fr.push({ type: 'drawer', w: dr.w, h: dr.h }); boxes.push({ w: r16(inW - S.slideClear), h: r16(boxHigh(S, dr.h, false, 2.5)), d: drawerDepth(it, boxD), front: { w: dr.w, h: dr.h } }); }
    }
    else if (isCornerCab(it)) {
      // a corner box: a side at the end of each arm, a back on each wall, a shaped bottom and top (L-shaped, or cut
      // across the front on the diagonal) and shelves to match; the fronts are laid out one at a time
      const tn = cornerTurn(wall, p, D), g = cornerGeom(wall, p, D), leg = tn?.leg || Number(it.leg) || W, pie = cornerShape(it) === 'pie';
      const here = `wall ${wall.name}`, on = tn ? `wall ${tn.to.name}` : 'the wall round the corner';
      // a corner base whose floor is its bottom: no toe kick and no bottom panel, the sides and backs stand on the floor
      const onFloor = floorBottom(it), toe = (it.kind === 'base' || it.kind === 'tall') && !onFloor, sep = toe && S.toe === 'base', notch = toe && S.toe === 'notch', ff = cons === 'faceframe';
      const boxH = sep ? H - S.toeH : H, backH = notch ? H - S.toeH : boxH;
      const boxD = Dp - S.doorT - (ff ? S.ffT : 0), inD = boxD - S.backT;
      const notchNote = notch ? `; notch ${frac(S.toeH)} × ${frac(notchD(S, ff))} at the front bottom` : onFloor ? '; to the floor, the floor is the bottom' : '';
      add('Side', 1, boxD, boxH, 'Box', `end of the arm on ${here}${notchNote}`);
      add('Side', 1, boxD, boxH, 'Box', `end of the arm on ${on}${notchNote}`);
      add('Back', 1, W - t, backH, 'Back', `on ${here}, from the side into the corner${onFloor ? ', to the floor' : ''}`);
      add('Back', 1, leg - t - S.backT, backH, 'Back', `on ${on}, butting the first${onFloor ? ', to the floor' : ''}`);
      const a = W - t - S.backT, b = leg - t - S.backT;
      const shaped = (dep) => (pie ? `L-shaped: ${frac(a)} along ${here}, ${frac(b)} along ${on}, arms ${frac(dep)} deep` : `${frac(a)} along ${here}, ${frac(b)} along ${on}, the front cut across the corner from ${frac(dep)} deep at each end`);
      // the sheet it comes from is a × b; the part itself is that less the corner cut away (all of it for an L, half for the diagonal)
      const area = (aa, bb, dep) => ({ area: aa * bb - Math.max(0, aa - dep) * Math.max(0, bb - dep) * (pie ? 1 : 0.5) });
      if (!onFloor) add('Bottom', 1, a, b, 'Box', shaped(inD), area(a, b, inD));
      add('Top', 1, a, b, 'Box', shaped(inD) + (it.kind === 'base' ? '; a full top, the counter screws up through it' : ''), area(a, b, inD));
      add('Corner shelf', shelfCount(it), a - 0.0625, b - 0.0625, 'Box', `adjustable; ${shaped(inD - 0.5)}`, area(a - 0.0625, b - 0.0625, inD - 0.5));
      if (S.backT < 0.5 && Number(S.nailer) > 0) { add('Hanging rail', 1, S.nailer, a, 'Box', `at the top on ${here}, in front of the back`); add('Hanging rail', 1, S.nailer, b - S.nailer, 'Box', `at the top on ${on}`); }
      const faces = cornerFaces(it, D, g);
      faces.forEach((fc, i) => {
        const which = faces.length > 1 ? ` (${i === 0 ? 'left' : 'right'} front)` : ' (across the corner)';
        // where two doors (or a door and an open part) stack on this face, a fixed shelf ties the box together at the split
        { const rws = rowsFor(faceItem(it, Math.max(1, fc.w), i, pie), D, H - fc.F.toe), body = (r) => r && (r.type === 'door' || r.type === 'open');
          const split = rws.filter((r, k) => body(r) && body(rws[k + 1])).length;
          if (split) add('Fixed corner shelf', split, a, b, 'Box', `at the split between the fronts${which}; ${shaped(inD)}`, area(a, b, inD)); }
        if (ff) for (const m of fc.F.frame) add(m.part === 'stile' ? (m.center ? 'Center stile' : 'Stile') : 'Rail', 1, m.w, m.h, 'Frame', (m.part === 'rail' ? 'between the stiles' : '') + which, { th: S.ffT });
        for (const f of fc.F.fronts) if (!f.opening) fr.push({ type: f.type === 'false' ? 'false front' : f.type, w: f.w, h: f.h, hinge: f.type === 'door' ? f.hinge : '', glass: !!f.glass, lift: !!f.lift, pieJoin: pie && i === 1 && f.type === 'door', ...(f.mesh ? { mesh: true } : {}) });
      });
      // the toe: its finished front set back under the fronts, round the corner or across it
      const td = Dp - S.toeD, kick = pie ? [[W - td + t, `on ${here}, to the inside corner`], [leg - td, `on ${on}, butting the first`]] : [[Math.hypot(W - td, leg - td), 'across the corner, ends cut to the angle']];
      if (sep) {
        add('Toe base rail', 1, S.toeH, W, 'Box', `back, on ${here}`); add('Toe base rail', 1, S.toeH, leg - t, 'Box', `back, on ${on}`);
        for (const [l, n2] of kick) add('Toe base front', 1, S.toeH, l, 'Box', `set back ${frac(S.toeD)}, finished; ${n2}`);
        { const n = Math.max(2, Math.ceil(W / 24) + (pie ? Math.ceil(leg / 24) : 1));
          add('Toe base cross piece', n, S.toeH, td - 2 * t, 'Box', n > 2 ? 'ends, 24" apart at most' : 'one at each end'); }
      }
      if (notch) for (const [l, n2] of kick) add('Toe kick', 1, S.toeH, l, 'Box', `set back ${frac(S.toeD)}, finished; ${n2}`);
      for (const gp of ends.get(it.id) || []) add('Filler strip', 1, gp.gap, toe ? H - S.toeH : H, 'Door stock', `${gp.side} side, ${gp.at}`);
    }
    else if (it.kind === 'panel') { const fa = it.frameFor && wall.items.find((q) => q.id === it.frameFor); add(fa ? 'Solid vertical' : 'End panel', 1, W < 2 ? Dp : W, H, 'Door stock', fa ? `beside the ${(APPLIANCES[fa.appliance] || 'appliance').toLowerCase()}; finished both faces` : 'finished both faces if exposed'); }
    else if (it.kind === 'closet' && it.style === 'bridge') {
      const cp = closetParts(it, D), leg = cornerLeg(wall, p, D), n = cp.shelves.length;
      if (leg) add('L bridge shelf', n, W, leg, 'Box', `L-shaped: ${frac(W)} along wall ${wall.name}, ${frac(leg)} along the next wall, legs ${frac(Dp)} deep`);
      else add('Bridge shelf', n, W, Dp, 'Box', it.cornerBridge?'measured corner gap; verify end supports and wall cleat before fabrication':'rests on the neighbors’ shelf pins');
      add('Wall cleat', n * (leg ? 2 : 1), 1.5, leg ? Math.max(W, leg) : W, 'Box', 'screwed to the studs under each shelf');
    } else if (openPantry(it)) {
      // open shelving: no panels, no toe kick, nothing on the floor; an L turns the corner as one shelf
      const cp = closetParts(it, D), n = cp.shelves.length, tn = it.style === 'corner' ? cornerTurn(wall, p, D) : null;
      const tops = `tops at ${cp.shelves.map((y) => frac(y + t)).join('", ')}" from the floor`;
      const posts = pantryPosts(it, p, tn, D), np = posts.here.length + posts.leg.length;
      const notch = cp.cleats && np ? `; notched ${frac(POST)} × ${frac(POST)} round each front support` : '';
      if (tn) add('L shelf', n, W, tn.leg, 'Box', `L-shaped: ${frac(W)} along wall ${wall.name}, ${frac(tn.leg)} along wall ${tn.to.name}, legs ${frac(Dp)} deep, edge-banded front${notch}; ${tops}`);
      else add('Shelf', n, W, Dp, 'Box', `edge-banded front${notch}; ${tops}`);
      if (cp.cleats) {
        // a cleat on the wall under each shelf (the leg's butts the first in the corner), and posts down the front to the floor
        const topAt = r16(Math.max(...cp.shelves) + t);
        add('Wall cleat', n, 1.5, W, 'Solid', `under each shelf on wall ${wall.name}${tn ? ', into the corner' : ''}; screwed to the studs`, { th: 0.75 });
        if (tn) add('Wall cleat', n, 1.5, tn.leg - 0.75, 'Solid', `under each shelf on wall ${tn.to.name}, butting the first`, { th: 0.75 });
        if (noPosts(it)) add('End cleat', n * 2, 1.5, r16(Dp - 0.75), 'Solid', `under each shelf at ${tn ? `the free end of each leg (on wall ${wall.name} and wall ${tn.to.name})` : 'each end of the run'}, screwed to the end wall; no front supports, so the run needs a wall at ${tn ? 'each free end' : 'each end'}${(tn ? Math.max(W, tn.leg) - Dp : W) > 36 ? '; a span over 36" sags under load: 1" stock, or a 1 1/2" strip glued under the front edge' : ''}`, { th: 0.75 });
        else add('Front support', np, POST, topAt, 'Solid', `from the floor to the top shelf’s top, its face flush with the shelf fronts; each shelf screwed to it${tn ? `; ${posts.here.length} along wall ${wall.name} (one in the inside corner), ${posts.leg.length} along wall ${tn.to.name}` : ''}; at most ${frac(postGap(it))}" apart`, { th: POST });
      } else {
        // standards along this wall and, for an L, along the leg clear of this wall's shelves
        const k = standardXs(W).length + (tn ? standardXs(tn.leg - Dp).length : 0);
        parts.push({ name: 'Wall standard', qty: k, w: 0, l: r16(H), mat: 'Hardware', note: `twin-slot, from the floor up, into studs, max 32" apart${tn ? `; ${standardXs(W).length} on wall ${wall.name}, ${standardXs(tn.leg - Dp).length} on wall ${tn.to.name}` : ''}` });
        parts.push({ name: 'Standard bracket', qty: n * k, w: 0, l: r16(Dp), mat: 'Hardware', note: `${frac(Dp)}" to suit the shelf; one per standard under each shelf` });
      }
    } else if (it.kind === 'closet' && it.style === 'corner' && cornerTurn(wall, p, D)) {
      const cp = closetParts(it, D), tn = cornerTurn(wall, p, D), leg = tn.leg, left = tn.hand === 'left', on = tn.to.name;
      // its side on this wall: a right-hand unit's left side only when it starts a run; a left-hand unit always owns its right one
      const side = left || runStart.has(it.id);
      // the end of the leg: with shared panels, a left-hand unit's leg end is the right panel of a section butted to it on that wall
      const legEnd = dbl || !left || !layoutWall(tn.to, D).some((q) => q.it.kind === 'closet' && q.it.style !== 'bridge' && Math.abs(q.x + q.w - tn.s0) < 0.01);
      if (side) add('Panel', 1, Dp, H, 'Box', `${left ? 'right' : 'left'} side, on wall ${wall.name}; drill for shelf pins`);
      if (legEnd) add('Panel', 1, Dp, H, 'Box', `end of the leg on wall ${on}; drill for shelf pins`);
      add('Corner vertical', 1, Dp, H, 'Box', `in the back corner, flat to wall ${on}; drill both faces for shelf pins`);
      const notch = (dp) => `notched ${frac(t)} × ${frac(dp)} at the back corner round the corner vertical`;
      // along this wall the shelves run from its side (or the panel of the section before it) to the corner
      const run = W - (side ? t : 0);
      const nFixL = cp.fixed.length, midL = nFixL - 2;
      add('L shelf (fixed)', nFixL, run, leg - t, 'Box', `top and bottom${midL > 0 ? ` and ${midL} more to hold the panels` : ''}; L-shaped, ${frac(run)} along wall ${wall.name}, ${frac(leg - t)} along wall ${on}, legs ${frac(Dp)} deep, ${notch(Dp)}`);
      const adj = cp.shelves.length - nFixL; if (adj > 0) add('L shelf', adj, run - 0.0625, leg - t - 0.0625, 'Box', `L-shaped, legs ${frac(Dp - 0.5)} deep, ${notch(Dp - 0.5)}`);
      if (Number(S.nailer) > 0) { add('Nailer', 1, S.nailer, run - t, 'Box', `under the top shelf on wall ${wall.name}, to the corner vertical — screw through it to the studs`); add('Nailer', 1, S.nailer, leg - t - Dp, 'Box', `under the top shelf on wall ${on}, from the corner vertical to the end of the leg`); }
      // the toe kicks meet at the inside corner of the L: this wall's runs through, the leg's butts it
      if(closetToe(it,D)){add('Toe kick', 1, S.toeH, run - Dp + t, 'Box', `along wall ${wall.name}, to the inside corner`); add('Toe kick', 1, S.toeH, leg - t - Dp, 'Box', `along wall ${on}, butting the first`);}
    } else if (it.kind === 'closet') {
      const cp = closetParts(it, D), own = runStart.has(it.id); // with double panels every section starts a run
      const inW = W - (own ? 2 * t : t), toeless = !closetToe(it, D), bot = cp.shelves[0];
      // no toe kick: the panels stand on the floor and the bottom shelf is fixed between them, open below
      const floorNote = mountedCloset(it,D) ? `; wall-mounted, bottom ${frac(p.y)}" above finished floor; verify rated wall support and mounting hardware` : toeless ? `; to the floor, no toe kick, open under the bottom shelf (its top ${frac(bot + t)}" up)` : '';
      const rightH=rightPanels.get(it.id)||H;
      if(Math.abs(rightH-H)>0.01){if(own)add('Panel',1,Dp,H,'Box','left panel; drill for shelf pins'+floorNote);add('Panel',1,Dp,rightH,'Box','shared right panel, to the taller adjacent section; drill for shelf pins'+floorNote);}
      else add('Panel', own ? 2 : 1, Dp, H, 'Box', (dbl ? 'left and right, its own (double panels); drill for shelf pins' : own ? 'left and right; drill for shelf pins' : rightPanels.has(it.id)?'right side, shared with the next section; drill for shelf pins':'right end panel; drill for shelf pins') + floorNote);
      const nFix = cp.fixed.length, mids = nFix - 2 - (['drawers', 'double-hang', 'long-hang'].includes(it.style) ? 1 : 0) - (cp.trackShelf !== null && it.style !== 'drawers' ? 1 : 0);
      const more = ({ drawers: ' and over the drawers', 'double-hang': ' and over the lower rod', 'long-hang': ' and over the rod' }[it.style] || '') + (mids > 0 ? `, ${mids} more to hold the panels` : '');
      const under = takesCounter(it) ? '; the countertop screws up through the top' : '';
      // sliding doors: the shelves between their track's two shelves stop short of it
      const sl = slides(it) ? closetSlide(it, D, own) : null, shortD = sl ? r16(Dp - trackDepth(D) - 0.25) : Dp, inS = (y) => !!sl && sl.inSpan(y);
      const fixIn = sl ? cp.fixed.filter(inS).length : 0, trackNote = sl && cp.trackShelf !== null ? `, the sliding door track on the one ${it.fronts === 'lower' ? 'over' : 'under'} the doors` : '';
      add('Shelf (fixed)', nFix - fixIn, inW, Dp, 'Box', `top, bottom${more}${trackNote}${under}`);
      if (fixIn) add('Shelf (fixed)', fixIn, inW, shortD, 'Box', 'behind the sliding doors, short of the track');
      // the adjustable shelves' heights, when they were typed in, so the pins go in the right holes first time
      const adj = cp.shelves.filter((y) => !cp.fixed.some((f) => Math.abs(f - y) < 0.01)), atNote = shelfHeights(it) && adj.length ? `; tops at ${adj.map((y) => frac(p.y + y + t)).join('", ')}" from the floor` : '';
      const adjIn = adj.filter(inS).length;
      if (it.style === 'shoes') { add('Shoe shelf', adj.length - adjIn, inW - 0.0625, Dp - 0.5, 'Box', 'slanted, with shoe fence'); add('Shoe shelf', adjIn, inW - 0.0625, Math.min(Dp - 0.5, shortD), 'Box', 'slanted, with shoe fence; short of the sliding door track'); }
      else { add('Shelf', adj.length - adjIn, inW - 0.0625, Dp - 0.5, 'Box', `adjustable${atNote}`); add('Shelf', adjIn, inW - 0.0625, Math.min(Dp - 0.5, shortD), 'Box', `adjustable; short of the sliding door track${atNote}`); }
      if (sl) tracks.push(sl.track);
      if (cp.rods.length) parts.push({ name: 'Closet rod', qty: cp.rods.length, w: 0, l: r16(inW - 0.125), mat: 'Rod', note: `opening less 1/8"; at ${cp.rods.map((r) => frac(p.y+r)).join('" and ')}" from the floor` });
      if (Number(S.nailer) > 0) add('Nailer', it.style === 'double-hang' ? 2 : 1, S.nailer, inW, 'Box', it.style === 'double-hang' ? 'under the top shelf and the middle one' : 'under the top shelf');
      if (!toeless) add('Toe kick', 1, S.toeH, inW, 'Box', 'between the panels');
      for (const d of cp.drawers) { fr.push({ type: 'drawer', w: r16(d.w), h: r16(d.h) }); boxes.push({ w: r16(inW - S.slideClear), h: drawerBoxHeight(it,D), d: drawerDepth(it, Dp), front: { w: r16(d.w), h: r16(d.h) } }); }
      for (const d of closetDoors(it, D, own)) fr.push({ type: 'door', w: d.w, h: d.h, hinge: d.slide ? '' : d.hinge, glass: false, ...(d.slide ? { slide: true } : {}), ...(d.mesh ? { mesh: true } : {}) });
    } else {
      const toe = (it.kind === 'base' || it.kind === 'tall') && !floorBottom(it), onFloor = floorBottom(it);
      const sep = toe && S.toe === 'base', notch = toe && S.toe === 'notch', ff = cons === 'faceframe';
      const boxH = sep ? H - S.toeH : H;
      const ov = ff ? S.ffOverhang : 0;
      const boxW = W - 2 * ov;
      const boxD = Dp - (isSpice(it) ? 0 : S.doorT) - (ff ? S.ffT : 0);
      const os = openSides(it, D), nSides = 2 - (os.L ? 1 : 0) - (os.R ? 1 : 0); // sides left off run the box out to its edge
      const inW = boxW - nSides * t, inD = boxD - S.backT;
      const backH = notch ? H - S.toeH : boxH; // with notched sides the bottom sits at the toe height
      // a side beside an open bar shows under the counter: finished face out
      const sideNote = notch ? `notch ${frac(S.toeH)} × ${frac(notchD(S, ff))} at the front bottom` : '';
      const toBar = p.row !== 'lower' ? 0 : [p.x, p.x + p.w].filter((e) => lay.some((q) => q.row === 'lower' && q.it.kind === 'base' && q.it.style === 'bar' && (Math.abs(q.x + q.w - e) < 0.5 || Math.abs(q.x - e) < 0.5) && q !== p)).length;
      const barSides = Math.min(toBar, nSides), openNote = os.L && os.R ? 'no sides: open to the cabinets on both sides, the face frame stays' : os.L ? 'no left side: open to the cabinet on the left, the face frame stays' : os.R ? 'no right side: open to the cabinet on the right, the face frame stays' : '';
      if (barSides) add('Side', barSides, boxD, boxH, 'Box', [sideNote, 'finished face toward the bar'].filter(Boolean).join('; '));
      if (barSides < nSides) add('Side', nSides - barSides, boxD, boxH, 'Box', [sideNote, onFloor ? 'to the floor; the floor is the bottom' : '', openNote].filter(Boolean).join('; '));
      // the floor is the bottom: no bottom panel and no toe kick, the sides and back stand on the floor
      if (!onFloor) add('Bottom', 1, inW, inD, 'Box');
      if (it.kind === 'base') { add('Stretcher', 2, S.stretcher, inW, 'Box', 'front and back, laid flat'); braces(); }
      else add('Top', 1, inW, inD, 'Box');
      add('Back', 1, inW, backH, 'Back', nSides === 2 ? 'captured between the sides' : nSides ? 'out to the open side' : 'the full width');
      // a back under 1/2" won't hold a screw: rails in front of it hang the box
      if (S.backT < 0.5 && Number(S.nailer) > 0) { const n = it.kind === 'tall' ? 3 : it.kind === 'wall' ? 2 : 1; add('Hanging rail', n, S.nailer, inW, 'Box', n === 1 ? 'at the top, in front of the back' : n === 2 ? 'top and bottom, in front of the back' : 'top, middle and bottom'); }
      const F = fronts(it, D);
      // behind sliding doors the shelves stop short of the track (it sits in the opening, the frame's or the box's)
      const shD = slides(it) ? Math.min(inD - 0.5, inD + (ff ? S.ffT : 0) - trackDepth(D) - 0.25) : inD - 0.5;
      const sr = spiceRails(it, D);
      if (sr) {
        // a spice rack: shelves fixed in dadoes, a dowel rail over each shelf (and the bottom), mesh under the rails if asked
        add('Shelf (fixed)', sr.tops.length - 1, inW + 0.5, inD, 'Box', `in 1/4" dadoes in the sides; tops at ${sr.tops.slice(1).map((y) => frac(y)).join('", ')}" from its bottom`);
        parts.push({ name: 'Dowel rail', qty: sr.rails.length, w: 0, l: r16(sr.x1 - sr.x0 + 0.75), mat: 'Dowel', note: `${frac(sr.railD)}" round, its center ${frac(sr.railH)}" above each shelf and the bottom, ${frac(sr.railD / 2 + 0.25)}" in from the front; 3/8" into holes in the sides` });
        const RL = resolveLook(D);
        if (sr.mesh) more.push({ name: 'Decorative mesh', qty: sr.rails.length, note: `${frac(r16(sr.x1 - sr.x0))}" × ${frac(r16(sr.railH + sr.railD / 2))}", ${RL.meshColor.label.toLowerCase()} ${RL.mesh.label.toLowerCase()}; under the rail, from the shelf to the rail's top, stapled to the back of the rail and into a kerf in the shelf` });
      } else if (nSides < 2) {
        // an open side has nothing to drill for pins: the shelves are fixed on cleats and the support post(s)
        const ys = F.shelfYs || [], n = ys.length, at = n ? `; tops at ${ys.map((y) => frac(r16(y + t))).join('", ')}" from the bottom of the cabinet` : '';
        add('Shelf', n, inW - 0.0625, shD, 'Box', `fixed; notched ${frac(POST)}" around the support at the open side, screwed down to the cleats${slides(it) ? '; short of the sliding door track' : ''}${at}`);
        add('Back cleat', n, 1.5, inW, 'Solid', 'under each shelf, screwed to the back', { th: 0.75 });
        add('Side cleat', n * nSides, 1.5, r16(shD - 0.75), 'Solid', 'under each shelf on the side that is there', { th: 0.75 });
      } else add('Shelf', shelfCount(it), inW - 0.0625, shD, 'Box', slides(it) ? 'adjustable; short of the sliding door track' : 'adjustable');
      if (nSides < 2) {
        // the support at the front of each open side, behind the face frame stile, from the bottom (or the floor) to the top
        const postL = r16(boxH - (notch ? S.toeH : 0) - (onFloor ? 0 : t) - t);
        add('Shelf support', 2 - nSides, POST, postL, 'Solid', `${frac(POST)}" square, at the front of the open side behind the stile, from the ${onFloor ? 'floor' : 'bottom'} to the ${it.kind === 'base' ? 'stretchers' : 'top'}`, { th: POST });
      }
      // fixed shelves: where doors (or open shelves) meet, over a built-in appliance's opening, and the shelf it stands on
      const rows = rowsFor(it, D, H - F.zone.y0), body = (r) => r && (r.type === 'door' || r.type === 'open');
      const app = (r) => (BUILT_IN[r.app || 'oven'] || 'appliance').toLowerCase();
      let split = 0; const over = [], under = [];
      rows.forEach((r, i) => {
        const nx = rows[i + 1]; if (!nx) return;
        if (body(r) && body(nx)) split++;
        if (body(r) && nx.type === 'oven') over.push(app(nx));
        if (r.type === 'oven') under.push(app(r)); // the lowest one stands on the cabinet's bottom
      });
      add('Fixed shelf', split, inW, inD, 'Box', 'at the split between the fronts');
      add('Fixed shelf', over.length, inW, inD, 'Box', `over the ${over.join(' and ')} opening`);
      add('Appliance shelf', under.length, inW, inD, 'Box', `fixed, under the ${under.join(' and ')}`);
      // the blind part of a blind corner: a partition where it ends, for the slides and hinges; frameless also covers it with a panel
      const blindF = F.fronts.find((f) => f.type === 'blind'), blindStile = F.frame.find((m) => m.blind);
      if (it.style === 'blind') {
        const side = (it.blindSide || 'L') === 'L' ? 'left' : 'right';
        const at = ff ? (blindStile?.w || 0) - ov : (Number(it.blind) || 24) + S.gap;
        add('Blind partition', 1, inD, backH - 2 * t, 'Box', `face ${frac(at)} from the ${side} side`);
      }
      if (blindF) add('Blind panel', 1, blindF.w, blindF.h, 'Door stock', 'covers the blind part');
      if (ff) for (const m of F.frame) add(m.part === 'stile' ? (m.center ? 'Center stile' : m.blind ? 'Blind stile' : 'Stile') : 'Rail', 1, m.w, m.h, 'Frame', m.part === 'rail' ? 'between the stiles' : m.blind ? 'the blind part of the corner' : '', { th: S.ffT });
      for (const f of F.fronts) if (!f.opening) fr.push({ type: f.type === 'false' ? 'false front' : f.type, w: f.w, h: f.h, hinge: f.type === 'door' && !f.slide ? f.hinge : '', glass: !!f.glass, lift: !!f.lift, ...(f.slide ? { slide: true } : {}), ...(f.mesh ? { mesh: true } : {}) });
      // drawers, a row at a time: each box is the room between what its slides fix to, less the slides
      const rowsD = new Map();
      for (const f of F.fronts) if (f.type === 'drawer') { const k = r16(f.y); if (!rowsD.has(k)) rowsD.set(k, []); rowsD.get(k).push(f); }
      const spacers = new Map(), sl = drawerDepth(it, inD);
      [...rowsD.values()].forEach((fs) => {
        const n = fs.length, f0 = fs[0], first = f0.y + f0.h > Math.max(...F.fronts.map((q) => q.y + q.h)) - 0.6; // the top row
        let each;
        if (ff) {
          const st = S.ffStile, centre = n === 2 && it.centerStile, stL = F.frame[0].w, stR = F.frame[1].w;
          each = centre ? (f0.ow - st) / 2 : (f0.ow - (n - 1) * t) / n;
          // slides fix to the box sides, packed out flush with the opening; behind a blind stile the partition is flush already
          const outL = F.frame[0].blind ? 0 : stL - ov - t, outR = F.frame[1].blind ? 0 : stR - ov - t, inner = centre ? (st - t) / 2 : 0;
          const pack = (th, q) => { if (th > 0.01) spacers.set(r16(th), (spacers.get(r16(th)) || 0) + q); };
          if (n === 1) { pack(outL, 1); pack(outR, 1); } else { pack(outL, 1); pack(outR, 1); pack(inner, 2 * (n - 1)); }
        } else {
          const span = it.style === 'blind' ? boxW - t - (Number(it.blind) || 24) - S.gap : inW;
          each = (span - (n - 1) * t) / n;
        }
        if (n > 1) {
          // drawers side by side: a divider between them and a deck under them carry the slides
          const bottom = ff ? f0.y + S.overlay : f0.y - S.gap / 2;
          const divH = first ? H - t - bottom : (ff ? f0.oh : f0.h + S.gap) - t;
          add('Drawer divider', n - 1, inD, divH, 'Box', 'between the drawers');
          add('Drawer deck', 1, inW, inD, 'Box', 'fixed, under the drawers');
        }
        for (const f of fs) boxes.push({ w: r16(each - S.slideClear), h: r16(boxHigh(S, ff ? f.oh : f.h, ff)), d: sl, front: { w: f.w, h: f.h } });
      });
      for (const [th, q] of spacers) add('Slide spacer', q, 2, sl, 'Solid', `${frac(th)}" thick, slide to frame`, { th });
      if (nSides < 2 && rowsD.size) add('Slide rail', rowsD.size * (2 - nSides), 4, r16(inD), 'Box', 'open side: where the side would be, one for each row of drawers, screwed to the support at the front and a block on the back; the slide fixes to it');
      if (sep) {
        // the ladder the box sits on; its front rail, set back, is the toe kick, in the cabinet's finish
        const tD = Dp - S.toeD, n = Math.max(2, Math.ceil(boxW / 24) + 1);
        add('Toe base rail', 2, S.toeH, boxW, 'Box', `front (set back ${frac(S.toeD)}, finished) and back`);
        add('Toe base cross piece', n, S.toeH, tD - 2 * t, 'Box', n > 2 ? 'ends, 24" apart at most' : 'one at each end');
      }
      if (notch) add('Toe kick', 1, S.toeH, inW, 'Box', `set back ${frac(S.toeD)}, finished`);
      for (const g of ends.get(it.id) || []) add('Filler strip', 1, g.gap, toe ? H - S.toeH : H, 'Door stock', `${g.side} side, ${g.at}`);
    }
    for (const g of toeRuns.get(it.id) || []) add('Toe kick', 1, S.toeH, g.cut, 'Box', 'into the inside corner, finished');
    let slopeNote = '';
    // a top that follows a sloped ceiling: the sides run up to it and a cap panel closes the angled part over the fronts
    if (p.top) {
      const low = p.y + p.h, hiL = p.top[0][1] - p.y, hiR = p.top.at(-1)[1] - p.y, rise = Math.max(...p.top.map((q) => q[1])) - low;
      const deg = Math.round(Math.max(...p.top.slice(1).map((q, i) => (Math.atan2(Math.abs(q[1] - p.top[i][1]), Math.max(0.01, q[0] - p.top[i][0])) * 180) / Math.PI)) * 2) / 2;
      parts.push({ name: 'Cap panel over the fronts, cut to the slope', qty: 1, w: r16(rise), l: r16(p.w), mat: 'Door stock', note: `${frac(rise)} at its tall end, ${deg}° top` });
      slopeNote = (`Top follows the ceiling: sides ${frac(hiL, { mark: true })} (left) and ${frac(hiR, { mark: true })} (right) overall. Check the heights on site, then cut the sides and top to the slope.`);
    }
    // merge identical lines
    const merged = [];
    for (const q of parts) { const m = merged.find((x) => x.name === q.name && x.w === q.w && x.l === q.l && x.mat === q.mat && x.note === q.note); if (m) m.qty += q.qty; else merged.push({ ...q }); }
    const frOk = fr.filter((f) => f.w > 0 && f.h > 0), bxOk = boxes.filter((b) => b.w > 0 && b.h > 0 && b.d > 0);
    boxes.length = 0; boxes.push(...bxOk);
    cabinets.push({ tag: tags.get(it.id), wall: wall.name, it, code: code(it), cons, parts: merged, fronts: frOk, boxes, slopeNote, hardware: hardwareFor(it, cons, merged, frOk, boxes, D, tracks, more) });
  }
  }
  cabinets.sort((a, b) => (a.tag || 0) - (b.tag || 0));
  const boxes = cabinets.flatMap((c) => c.boxes.map((b) => ({ ...b, tag: c.tag })));
  // drawer box parts, rolled up across the job
  const drawerParts = [];
  for (const b of boxes) for (const q of drawerBoxParts(b, S)) { const m = drawerParts.find((x) => x.name === q.name && x.w === q.w && x.l === q.l); if (m) { m.qty += q.qty; m.tags.add(b.tag); } else drawerParts.push({ ...q, tags: new Set([b.tag]) }); }
  // the doors, drawer fronts and false fronts are door stock too; skip the line if they are ordered out
  const frontParts = cabinets.flatMap((c) => c.fronts.filter((f) => f.w > 0 && f.h > 0).map((f) => ({ qty: 1, w: f.w, l: f.h, mat: 'Door stock' })));
  const all = cabinets.flatMap((c) => c.parts).concat(drawerParts, frontParts);
  const byMat = {};
  for (const p of all) if (p.w && SHEET_MATS.includes(p.mat)) (byMat[p.mat] ||= []).push(p);
  const sheets = Object.fromEntries(SHEET_MATS.filter((m) => byMat[m]).map((m) => [m, { sqft: sq(byMat[m]), sheets: Math.ceil((sq(byMat[m]) * 1.15) / 32) }]));
  // solid stock by the foot, each thickness and width, plus 15% for the saw and the defects
  const solid = [];
  for (const p of all) if (p.w && !SHEET_MATS.includes(p.mat) && p.th) { const m = solid.find((x) => x.mat === p.mat && x.th === p.th && x.w === p.w); if (m) m.inches += p.qty * p.l; else solid.push({ mat: p.mat, th: p.th, w: p.w, inches: p.qty * p.l }); }
  for (const x of solid) x.lf = Math.ceil((x.inches * 1.15) / 12);
  // hardware, rolled up across the job
  const hardware = [];
  for (const c of cabinets) for (const h of c.hardware) { const m = hardware.find((x) => x.name === h.name && x.note === h.note); if (m) { m.qty += h.qty; m.tags.add(c.tag); } else hardware.push({ ...h, tags: new Set([c.tag]) }); }
  return { cabinets, sheets, solid, drawerParts, hardware, doors: cabinets.flatMap((c) => c.fronts.map((f) => ({ ...f, tag: c.tag }))), boxes };
}

/* ---- trim ------------------------------------------------------------------- */
const trimOf = (D) => ({ ...TRIM_DEFAULTS, ...(D.trim || {}) });
/* Spans [a, b] of 0..len left once the given spans are taken out. */
function minus(len, cuts) {
  let segs = [[0, len]];
  for (const [a, b] of cuts) segs = segs.flatMap(([x, y]) => (b <= x || a >= y ? [[x, y]] : [[x, Math.max(x, a)], [Math.min(y, b), y]])).filter(([x, y]) => y - x > 0.5);
  return segs;
}
/* Baseboard along a wall where nothing stands on the floor; crown at the ceiling where no cabinet reaches it, and on top of the cabinet runs that stop short of it. */
export function trimRuns(wall, D) {
  const T = trimOf(D), out = { base: [], cabBase:[], crown: [], cabCrown: [] };
  const lay = layoutWall(wall, D), len = Number(wall.length) || 0;
  const ceilOf = (p) => ceilingOver(wall, D, p.x, p.x + p.w);
  if (wall.kind === 'wall' && T.baseboard) {
    const cuts = lay.filter((p) => p.it.kind !== 'gap' && p.it.style!=='bridge' && p.y < 1 && p.row === 'lower').map((p) => [p.x, p.x + p.w]);
    for (const [c, end] of [[cornerIn(wall, D), false], [cornerInEnd(wall, D), true]]) if (c && c.p.y < 1 && c.p.it.style!=='bridge') cuts.push(end ? [c.turn.s0, len] : [0, c.leg]);
    for (const o of wall.openings || []) if (o.type !== 'window') cuts.push([Number(o.from) || 0, (Number(o.from) || 0) + (Number(o.width) || 0)]);
    for (const o of wall.obstacles || []) if (['fireplace', 'chase'].includes(o.type) && (Number(o.elev) || 0) < 1) cuts.push([Number(o.from) || 0, (Number(o.from) || 0) + (Number(o.width) || 0)]);
    out.base = minus(len, cuts).map(([a, b]) => ({ x0: a, x1: b, h: T.baseH }));
  }
  if(T.cabBase){
    const bases=lay.filter(p=>p.row==='lower'&&p.y<0.01&&p.it.style!=='bridge'&&p.it.style!=='corner'&&!isCornerCab(p.it)&&['closet','base','tall'].includes(p.it.kind)&&toeHeight(p.it,D)>0.9).sort((a,b)=>a.x-b.x);
    for(const p of bases){
      const h=Math.min(T.baseH,toeHeight(p.it,D)),d=p.d,last=out.cabBase.at(-1);
      if(last&&Math.abs(last.x1-p.x)<0.01&&Math.abs(last.d-d)<0.01&&Math.abs(last.h-h)<0.01)last.x1=p.x+p.w;
      else out.cabBase.push({x0:p.x,x1:p.x+p.w,h,d});
    }
  }
  const cabs = lay.filter((p) => p.it.kind !== 'gap' && p.it.kind !== 'appliance' && p.it.kind !== 'filler' && !(p.it.kind === 'wall' && ['mirror', 'supports'].includes(p.it.style)) && (p.row !== 'lower' || fullHeight(p.it)) && !(p.it.kind === 'closet' && p.it.style === 'bridge'));
  if (wall.kind === 'wall' && (T.crown === 'ceiling' || T.crown === 'both')) {
    // a sloped top already stops the crown drop short of the ceiling all the way along
    const cuts = cabs.filter((p) => (p.top ? crownDrop(D) < T.crownH - 0.05 : p.y + p.h > ceilOf(p) - T.crownH + 0.05)).map((p) => [p.x, p.x + p.w]);
    for (const o of wall.obstacles || []) if (o.type === 'soffit') cuts.push([Number(o.from) || 0, (Number(o.from) || 0) + (Number(o.width) || 0)]);
    // the leg of a tall corner piece turning onto this wall reaches the ceiling as its own run does
    for (const [c, end] of [[cornerIn(wall, D), false], [cornerInEnd(wall, D), true]]) if (c && fullHeight(c.p.it) && c.p.y + c.p.h > ceilOf(c.p) - T.crownH + 0.05) cuts.push(end ? [c.turn.s0, len] : [0, c.leg]);
    out.crown = minus(len, cuts).map(([a, b]) => ({ x0: a, x1: b, h: T.crownH }));
  }
  if (T.crown === 'cabinets' || T.crown === 'both') {
    // tops of the cabinet runs, joined where neighbors share a top; a cabinet under an upper gets none
    const under = (p) => (T.crown === 'both' && wall.kind === 'wall' && p.y + p.h >= ceilOf(p) - T.crownH - 0.5); // tucked under the ceiling crown
    const tops = cabs.filter((p) => !p.top && p.y + p.h < ceilOf(p) - 0.5 && !under(p) && !lay.some((q) => q.row === 'stack' && q.it.kind !== 'gap' && q.x < p.x + p.w - 0.5 && q.x + q.w > p.x + 0.5 && Math.abs(q.y - (p.y + p.h)) < 0.5)).sort((a, b) => a.x - b.x);
    for (const p of tops) {
      const top = p.y + p.h, last = out.cabCrown.at(-1);
      if (last && Math.abs(last.x1 - p.x) < 0.3 && Math.abs(last.top - top) < 0.01) { last.x1 = p.x + p.w; last.d = Math.max(last.d, p.d); }
      else out.cabCrown.push({ x0: p.x, x1: p.x + p.w, top: Math.min(top, ceilOf(p) - 0.01), d: p.d, h: Math.min(T.cabCrownH, ceilOf(p) - top) });
    }
    out.cabCrown = out.cabCrown.filter((r) => r.h > 0.5);
  }
  return out;
}
/* Linear feet of each trim, with 10% for waste and joints. */
export function trimList(D) {
  const T = trimOf(D), sum = { base: 0, cabBase:0, crown: 0, cabCrown: 0, returns: 0 };
  for (const w of D.walls) {
    const r = trimRuns(w, D);
    sum.base += r.base.reduce((a, s) => a + s.x1 - s.x0, 0);
    sum.cabBase += r.cabBase.reduce((a,s)=>a+s.x1-s.x0,0);
    // crown along a sloped ceiling is longer than the wall under it
    for (const c of r.crown) { const q = ceilingLine(w, D, c.x0, c.x1); for (let i = 1; i < q.length; i++) sum.crown += Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]); }
    // cabinet crown wraps the exposed ends too
    for (const s of r.cabCrown) { sum.cabCrown += s.x1 - s.x0; sum.returns += 2 * s.d; }
  }
  const lf = (inches) => Math.ceil((inches * 1.1) / 12);
  const rows = [];
  if (sum.base) rows.push({ name: 'Baseboard', lf: lf(sum.base), note: `${frac(T.baseH, { mark: true })} high, along the open wall` });
  if(sum.cabBase)rows.push({name:'Cabinet base molding',lf:lf(sum.cabBase),note:'Straight floor-mounted runs; fitted to actual toe-kick heights.'});
  if (sum.crown) rows.push({ name: 'Crown at the ceiling', lf: lf(sum.crown), note: `${frac(T.crownH, { mark: true })} face` });
  if (sum.cabCrown) rows.push({ name: 'Cabinet crown', lf: lf(sum.cabCrown + sum.returns), note: `${frac(T.cabCrownH, { mark: true })} face, including returns at the ends (leave off any return that dies into a wall)` });
  return rows;
}

/* ---- scale ------------------------------------------------------------------ */
export const SCALES = [[12, '1" = 1\'-0"'], [16, '3/4" = 1\'-0"'], [24, '1/2" = 1\'-0"'], [32, '3/8" = 1\'-0"'], [48, '1/4" = 1\'-0"'], [64, '3/16" = 1\'-0"'], [96, '1/8" = 1\'-0"']];
/* The largest standard architectural scale at which w × h model inches fit in pw × ph paper inches. */
export function pickScale(w, h, pw, ph) {
  for (const [k, label] of SCALES) if (w / k <= pw && h / k <= ph) return { k, label };
  const k = Math.max(w / pw, h / ph);
  return { k, label: 'Not to scale' };
}
