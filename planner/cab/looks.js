/* The selections: door and drawer fronts, cabinet paints and stains, pulls,
   closet rods, counters, and the room's walls and floor. Plain data, no DOM,
   so the editor, the 3D view, the elevations and the printed sets all read the
   same catalog. A drawing keeps its choices in design.look; a cabinet or
   closet section may carry its own finish (it.finish), and a wall or island
   its own counter (w.counter). */

export const DOORS = [
  { key: 'shaker', label: 'Shaker', rail: 2.25 },
  { key: 'slim', label: 'Slim shaker', rail: 1.25 },
  { key: 'slab', label: 'Slab (flat)', rail: 0 },
  { key: 'raised', label: 'Raised panel', rail: 2.5, raised: true },
  { key: 'beadboard', label: 'Beadboard panel', rail: 2.25, bead: true },
];
export const DRAWERS = [
  { key: 'match', label: 'Match the doors' },
  { key: 'slab', label: 'Slab (flat)' },
  { key: 'shaker', label: 'Shaker' },
  { key: 'slim', label: 'Slim shaker' },
];

/* Paints: flat color. Stains: a base tone and a grain tone, drawn as wood in 3D. */
export const PAINTS = [
  { key: 'white', label: 'Bright white', color: '#f4f2ec' },
  { key: 'warmwhite', label: 'Warm white', color: '#efe8da' },
  { key: 'cream', label: 'Cream', color: '#ece0c6' },
  { key: 'linen', label: 'Linen', color: '#e2d6c1' },
  { key: 'greige', label: 'Greige', color: '#b9ada0' },
  { key: 'lightgray', label: 'Light gray', color: '#c9c9c4' },
  { key: 'slate', label: 'Slate gray', color: '#6f7479' },
  { key: 'charcoal', label: 'Charcoal', color: '#3d3f41' },
  { key: 'black', label: 'Black', color: '#232221' },
  { key: 'sage', label: 'Sage', color: '#9aa68b' },
  { key: 'olive', label: 'Olive', color: '#6f7150' },
  { key: 'forest', label: 'Forest green', color: '#34483a' },
  { key: 'dustyblue', label: 'Dusty blue', color: '#8b9eab' },
  { key: 'navy', label: 'Navy', color: '#2f3f56' },
  { key: 'clay', label: 'Clay', color: '#b07a5c' },
];
export const STAINS = [
  { key: 'oak-natural', label: 'Natural white oak', color: '#cfae82', grain: '#a8845a', wood: 'oak' },
  { key: 'oak-rift', label: 'Rift white oak', color: '#c9a87e', grain: '#a38158', wood: 'rift' },
  { key: 'oak-honey', label: 'Honey oak', color: '#c98f4f', grain: '#9a6230', wood: 'oak' },
  { key: 'oak-gray', label: 'Gray-washed oak', color: '#aea69a', grain: '#857d72', wood: 'oak' },
  { key: 'maple', label: 'Natural maple', color: '#e3c99f', grain: '#c9a878', wood: 'maple' },
  { key: 'alder', label: 'Rustic alder', color: '#b9825a', grain: '#8e5a38', wood: 'maple', knots: true },
  { key: 'cherry', label: 'Cherry', color: '#8a4a30', grain: '#5c2e1c', wood: 'maple' },
  { key: 'walnut', label: 'Walnut', color: '#6b4a33', grain: '#45301f', wood: 'walnut' },
  { key: 'espresso', label: 'Espresso', color: '#3b2a20', grain: '#241811', wood: 'oak' },
];
export const FINISHES = [...PAINTS.map((p) => ({ ...p, kind: 'paint' })), ...STAINS.map((s) => ({ ...s, kind: 'stain' }))];
const OLD_FINISH = { oak: 'oak-natural' };

export const METALS = [
  { key: 'black', label: 'Matte black', color: '#1c1c1d', rough: 0.6, metal: 0.3 },
  { key: 'brass', label: 'Brushed brass', color: '#b8904f', rough: 0.34, metal: 0.9 },
  { key: 'champagne', label: 'Champagne bronze', color: '#a88e68', rough: 0.3, metal: 0.9 },
  { key: 'polnickel', label: 'Polished nickel', color: '#d6d3cb', rough: 0.12, metal: 1 },
  { key: 'satnickel', label: 'Satin nickel', color: '#babbb7', rough: 0.36, metal: 0.9 },
  { key: 'chrome', label: 'Polished chrome', color: '#e0e3e5', rough: 0.07, metal: 1 },
  { key: 'bronze', label: 'Oil-rubbed bronze', color: '#3f2e23', rough: 0.45, metal: 0.6 },
];
/* Decorative mesh for door centers (an item's insert 'mesh'): the weave, and its metal from METALS. */
export const MESHES = [
  { key: 'diamond', label: 'Diamond lattice', step: 1.5 },
  { key: 'square', label: 'Square weave', step: 1 },
];
export const DOOR_PULLS = [
  { key: 'bar', label: 'Bar pull' },
  { key: 'knob', label: 'Knob' },
  { key: 'long', label: 'Long bar' },
  { key: 'edge', label: 'Edge (tab) pull' },
  { key: 'none', label: 'None (push to open)' },
];
export const DRAWER_PULLS = [
  { key: 'bar', label: 'Bar pull' },
  { key: 'knob', label: 'Knob' },
  { key: 'cup', label: 'Cup (bin) pull' },
  { key: 'long', label: 'Long bar' },
  { key: 'edge', label: 'Edge (tab) pull' },
  { key: 'none', label: 'None (push to open)' },
];
export const RODS = [
  { key: 'round', label: 'Round' },
  { key: 'oval', label: 'Oval' },
  { key: 'flat', label: 'Flat bar' },
];

export const COUNTERS = [
  { key: 'quartz', label: 'White quartz', color: '#eeece8', rough: 0.25 },
  { key: 'warmquartz', label: 'Warm white quartz', color: '#ebe4d6', speck: '#d3c8b4', rough: 0.25 },
  { key: 'grayquartz', label: 'Gray quartz', color: '#9fa1a1', speck: '#7f8283', rough: 0.25 },
  { key: 'taj', label: 'Taupe-veined quartzite', color: '#e4dac9', vein: '#a8927a', rough: 0.22 },
  { key: 'calacatta', label: 'Calacatta (gold vein)', color: '#f1eee8', vein: '#b9a27c', rough: 0.2 },
  { key: 'marble', label: 'Gray-veined marble', color: '#e2e1dd', vein: '#8d8f92', rough: 0.2 },
  { key: 'speckle', label: 'Speckled granite', color: '#b9b3aa', speck: '#4a4540', rough: 0.25 },
  { key: 'blackgranite', label: 'Black granite', color: '#26272a', speck: '#4c4d50', rough: 0.15 },
  { key: 'soapstone', label: 'Soapstone', color: '#4b4f50', vein: '#6f7577', rough: 0.55 },
  { key: 'concrete', label: 'Concrete', color: '#a9a69f', mottle: true, rough: 0.7 },
  { key: 'blackquartz', label: 'Black quartz', color: '#1f2022', speck: '#3a3b3e', rough: 0.2 },
  { key: 'butcher', label: 'Maple butcher block', color: '#c99a66', grain: '#9a6d40', wood: 'block', rough: 0.6 },
  { key: 'walnutblock', label: 'Walnut butcher block', color: '#6e4b33', grain: '#47301f', wood: 'block', rough: 0.6 },
];

export const WALLS = [
  { key: 'warmwhite', label: 'Warm white', color: '#ece6db' },
  { key: 'white', label: 'Bright white', color: '#f3f2ee' },
  { key: 'cream', label: 'Cream', color: '#eee4cf' },
  { key: 'greige', label: 'Greige', color: '#d5ccbf' },
  { key: 'lightgray', label: 'Light gray', color: '#d9d9d5' },
  { key: 'sage', label: 'Sage', color: '#c4cab7' },
  { key: 'dustyblue', label: 'Dusty blue', color: '#b8c4cc' },
  { key: 'blush', label: 'Blush', color: '#e3cdc2' },
  { key: 'tan', label: 'Tan', color: '#cdb899' },
  { key: 'slate', label: 'Slate', color: '#8b9095' },
  { key: 'navy', label: 'Navy', color: '#3a4a60' },
  { key: 'charcoal', label: 'Charcoal', color: '#4a4b4d' },
];

/* Floor types, each with its own colors. */
export const FLOORS = [
  { key: 'hardwood', label: 'Hardwood', colors: [
    { key: 'natural', label: 'Natural oak', color: '#c9a577', grain: '#a07c50' },
    { key: 'honey', label: 'Honey', color: '#c48b4e', grain: '#956130' },
    { key: 'whitewash', label: 'Whitewashed', color: '#d8cbb5', grain: '#b3a48b' },
    { key: 'gray', label: 'Weathered gray', color: '#a39a8d', grain: '#7d7468' },
    { key: 'walnut', label: 'Walnut', color: '#6d4b33', grain: '#4a3120' },
    { key: 'espresso', label: 'Espresso', color: '#3f2d22', grain: '#2a1d15' },
  ] },
  { key: 'lvp', label: 'Luxury vinyl plank', colors: [
    { key: 'natural', label: 'Natural oak look', color: '#c7a67d', grain: '#a88760' },
    { key: 'light', label: 'Light oak look', color: '#dccab0', grain: '#bfab8e' },
    { key: 'gray', label: 'Gray oak look', color: '#a7a198', grain: '#8a847b' },
    { key: 'hickory', label: 'Hickory look', color: '#a8774d', grain: '#7a5233' },
    { key: 'dark', label: 'Dark walnut look', color: '#5b4231', grain: '#3f2c20' },
  ] },
  { key: 'tile', label: 'Tile (24 × 24)', colors: [
    { key: 'white', label: 'White', color: '#ecebe7', grout: '#cfccc5' },
    { key: 'marble', label: 'White marble look', color: '#e6e4e0', grout: '#d0cdc7', vein: '#a8a9ab' },
    { key: 'beige', label: 'Warm beige', color: '#d6c7ae', grout: '#b9a98f' },
    { key: 'lightgray', label: 'Light gray', color: '#c4c3bf', grout: '#a9a8a3' },
    { key: 'charcoal', label: 'Charcoal', color: '#54575a', grout: '#3e4042' },
    { key: 'terracotta', label: 'Terracotta', color: '#b3694a', grout: '#cbb9a4' },
  ] },
  { key: 'carpet', label: 'Carpet', colors: [
    { key: 'oatmeal', label: 'Oatmeal', color: '#cfc3ae' },
    { key: 'greige', label: 'Greige', color: '#b3aa9d' },
    { key: 'gray', label: 'Gray', color: '#9a9a97' },
    { key: 'charcoal', label: 'Charcoal', color: '#58595a' },
    { key: 'navy', label: 'Navy', color: '#3c4658' },
  ] },
  { key: 'concrete', label: 'Polished concrete', colors: [
    { key: 'light', label: 'Light', color: '#c3c0b9' },
    { key: 'medium', label: 'Medium', color: '#9c9991' },
    { key: 'dark', label: 'Dark', color: '#6a6862' },
  ] },
];

export const LOOK_DEFAULTS = {
  door: 'shaker', drawer: 'shaker', finish: 'white',
  pullDoor: 'bar', pullDrawer: 'bar', pullColor: 'black',
  rod: 'round', rodColor: 'chrome',
  counter: 'quartz', sink: 'undermount', faucet: 'gooseneck', faucetColor: 'satnickel',
  wall: 'warmwhite', floor: 'hardwood', floorColor: 'natural',
  trim: 'white', hangers: 'wood', mesh: 'diamond', meshColor: 'brass',
};
/* Baseboard and crown paint: a paint, or the cabinets' own finish. */
export const TRIMS = [{ key: 'match', label: 'Match the cabinets' }, ...PAINTS];
/* The hangers drawn on the closet rods (drawings and 3D). */
export const HANGERS = [
  { key: 'wood', label: 'Natural wood', color: '#b98a5c' },
  { key: 'black', label: 'Black velvet', color: '#222224' },
  { key: 'white', label: 'White', color: '#f1f0ec' },
  { key: 'chrome', label: 'Chrome wire', color: '#d6d8da', metal: true },
  { key: 'none', label: 'Don’t show hangers', color: '#000' },
];

const by = (list, key, fallback) => list.find((x) => x.key === key) || list.find((x) => x.key === fallback) || list[0];
export const finishOf = (key) => by(FINISHES, OLD_FINISH[key] || key, LOOK_DEFAULTS.finish);
export const counterOf = (key) => by(COUNTERS, key, LOOK_DEFAULTS.counter);
export const floorOf = (type, color) => { const t = by(FLOORS, type, LOOK_DEFAULTS.floor); return { type: t, color: by(t.colors, color, t.colors[0].key) }; };

/* The drawing's look with every gap filled; older drawings kept a finish and a counter from the 3D bar. */
export function lookOf(D) {
  const L = { ...LOOK_DEFAULTS, ...(D?.look || {}) };
  if (!D?.look) { if (D?.finishKey) L.finish = OLD_FINISH[D.finishKey] || D.finishKey; if (D?.counterKey) L.counter = D.counterKey; }
  return L;
}

/* Everything the 3D view needs, resolved from the keys. */
export function resolveLook(D) {
  const L = lookOf(D);
  const door = by(DOORS, L.door, 'shaker');
  const drawer = L.drawer === 'match' ? door : by(DOORS, L.drawer, 'shaker');
  return {
    keys: L, door, drawer, finish: finishOf(L.finish),
    pullDoor: L.pullDoor, pullDrawer: L.pullDrawer, pullColor: by(METALS, L.pullColor, 'black'),
    rod: L.rod, rodColor: by(METALS, L.rodColor, 'chrome'),
    counter: counterOf(L.counter), wall: by(WALLS, L.wall, 'warmwhite'), floor: floorOf(L.floor, L.floorColor),
    sink: by(SINKS, L.sink, 'undermount'), faucet: L.faucet, faucetColor: by(METALS, L.faucetColor, 'satnickel'),
    trim: L.trim === 'match' ? finishOf(L.finish) : by(PAINTS, L.trim, 'white'), hangers: by(HANGERS, L.hangers, 'wood'),
    mesh: by(MESHES, L.mesh, 'diamond'), meshColor: by(METALS, L.meshColor, 'brass'),
  };
}

const lab = (list, key) => (list.find((x) => x.key === key) || {}).label || '';
/* The selections as lines for the printed sets and the cabinet list. */
export function selectionsText(D) {
  const R = resolveLook(D), L = R.keys;
  const fin = (f) => `${f.kind === 'stain' ? 'stained' : 'painted'} ${f.label}`;
  const others = new Map();
  for (const w of D.walls || []) for (const it of w.items || []) if (it.finish && it.finish !== L.finish) {
    const k = finishOf(it.finish).key; others.set(k, (others.get(k) || 0) + 1);
  }
  const counters = [...new Set((D.walls || []).filter((w) => w.counter && w.counter !== L.counter).map((w) => `${counterOf(w.counter).label} on ${w.kind === 'island' ? (w.name || 'the island') : `wall ${w.name}`}`))];
  // a cabinet or pantry unit with a top of its own (butcher block on the pantry counter)
  const ownTops = new Map();
  for (const w of D.walls || []) for (const it of w.items || []) if ((it.ctop || it.ctopT) && it.counter !== 'no' && (it.counter === 'yes' || it.kind === 'base' || (it.kind === 'closet' && it.style === 'pantry' && (Number(it.h) || 0) <= 42))) { const k = `${counterOf(it.ctop || w.counter || L.counter).key}|${Number(it.ctopT) || ''}`; ownTops.set(k, (ownTops.get(k) || 0) + 1); }
  // its thickness when it has one of its own (butcher block 2 to 3½ thick)
  for (const [k, n] of ownTops) { const [c, t] = k.split('|'); counters.push(`${counterOf(c).label}${t ? `, ${String(t).replace('.5', '½')}" thick,` : ''} on ${n} item${n > 1 ? 's' : ''}`); }
  const pulls = L.pullDoor === L.pullDrawer
    ? (L.pullDoor === 'none' ? 'No pulls (push to open)' : `${R.pullColor.label} ${lab(DOOR_PULLS, L.pullDoor).toLowerCase()}s on doors and drawers`)
    : `${R.pullColor.label} — doors: ${lab(DOOR_PULLS, L.pullDoor).toLowerCase()}, drawers: ${lab(DRAWER_PULLS, L.pullDrawer).toLowerCase()}`;
  const sinkItems = (D.walls || []).flatMap((w) => (w.items || []).filter((it) => it.kind === 'base' && (it.style === 'sink' || (it.sink === 'yes' && ['bar', 'doors', 'open'].includes(it.style)))));
  const hasSink = sinkItems.length > 0;
  // a cabinet with its own sink or faucet (a bar sink beside the main one) is listed after the room's
  const ownSinks = [...new Set(sinkItems.filter((it) => it.sinkType || it.faucet).map((it) => `${by(SINKS, it.sinkType || L.sink, 'undermount').label.toLowerCase()} with a ${lab(FAUCETS, it.faucet || L.faucet).toLowerCase()} faucet`))];
  const meshN = (D.walls || []).reduce((a, w) => a + (w.items || []).filter((it) => it.insert === 'mesh').length, 0);
  const railN = (D.walls || []).reduce((a, w) => a + (w.items || []).filter((it) => it.kind === 'wall' && it.style === 'spice' && it.railMesh === 'yes').length, 0);
  const meshWhere = [meshN ? `in the door centers on ${meshN} item${meshN > 1 ? 's' : ''}` : '', railN ? `under the rails of ${railN} spice rack${railN > 1 ? 's' : ''}` : ''].filter(Boolean).join('; ');
  const hasCloset = (D.walls || []).some((w) => (w.items || []).some((it) => it.kind === 'closet' && ['double-hang', 'long-hang'].includes(it.style)));
  return [
    ['Doors', `${R.door.label}${L.drawer === 'match' ? ', drawer fronts to match' : `; drawer fronts ${R.drawer.label.toLowerCase()}`}`],
    ['Cabinet finish', `${fin(R.finish)}${others.size ? `; ${[...others].map(([k, n]) => `${fin(finishOf(k))} on ${n} item${n > 1 ? 's' : ''}`).join('; ')}` : ''}`],
    ['Hardware', pulls],
    ...(meshWhere ? [['Decorative mesh', `${R.meshColor.label} ${R.mesh.label.toLowerCase()}, ${meshWhere}`]] : []),
    ...(hasCloset ? [['Closet rods', `${lab(RODS, L.rod)}, ${R.rodColor.label.toLowerCase()}`]] : []),
    ['Countertop', `${R.counter.label}${counters.length ? `; ${counters.join('; ')}` : ''}`],
    ...(hasSink ? [['Sink & faucet', `${R.sink.label}; ${lab(FAUCETS, L.faucet).toLowerCase()} faucet, ${R.faucetColor.label.toLowerCase()}${ownSinks.length ? `; also ${ownSinks.join('; ')}` : ''}`]] : []),
    ...(D.trim && (D.trim.baseboard || (D.trim.crown && D.trim.crown !== 'none')) ? [['Trim', `${[D.trim.baseboard ? 'baseboard' : '', D.trim.crown === 'ceiling' ? 'crown at the ceiling' : D.trim.crown === 'cabinets' ? 'crown on the cabinets' : D.trim.crown === 'both' ? 'crown at the ceiling and on the cabinets' : ''].filter(Boolean).join(', ').replace(/^./, (c) => c.toUpperCase())}; ${L.trim === 'match' ? 'finished to match the cabinets' : `painted ${R.trim.label.toLowerCase()}`}`]] : []),
    ['Walls', `${R.wall.label} paint`],
    ['Floor', `${R.floor.type.label}, ${R.floor.color.label.toLowerCase()}`],
  ];
}
/* One line for the title block. */
export const lookLine = (D) => { const R = resolveLook(D); return `${R.door.label} · ${R.finish.kind === 'stain' ? 'stained' : 'painted'} ${R.finish.label}`; };

/* Where the pulls go on one front, in the front's own elevation inches (s along the wall, z up).
   Returns bars {type:'bar', a, b}, knobs {type:'knob', c}, cups {type:'cup', c, len} and edge tabs {type:'edge', a, b, top}. */
export function pullSpots(style, x0, x1, y0, y1, { door = false, hinge = 'L', upper = false, lift = false } = {}) {
  const w = x1 - x0, h = y1 - y0, cx = (x0 + x1) / 2, cz = (y0 + y1) / 2;
  if (style === 'none' || w < 3 || h < 2) return [];
  if (door && !lift) {
    // All rendering callers supply finished-floor elevations. A full-height
    // door needs its grip at a reachable height, not at the top of the unit.
    const s = hinge === 'R' ? x0 + Math.min(1.75,w*.25) : x1 - Math.min(1.75,w*.25);
    const tall=h>=44&&y0<42&&y1>48, high=upper||y0>=42;
    const len=style==='long'?Math.min(18,Math.max(1.25,h*.5),h-1):Math.min(5,Math.max(1,h-1));
    const clampZ=(z,half=0)=>Math.max(y0+half+.3,Math.min(y1-half-.3,z));
    const zc=clampZ(tall?42:high?y0+2.5+len/2:y1-2.5-len/2,len/2);
    if(style==='knob')return [{type:'knob',c:[s,clampZ(tall?42:high?y0+2.5:y1-2.5,.4)]}];
    if(style==='edge'){
      if(tall){const x=hinge==='R'?x0+.05:x1-.05,z=clampZ(42,1.5);return [{type:'edge',a:[x,z-1.5],b:[x,z+1.5],vertical:true,side:hinge==='R'?'left':'right'}];}
      const span=Math.min(3,w-1),a=hinge==='R'?x0+.5:x1-span-.5;
      return [{type:'edge',a:[a,high?y0:y1],b:[a+span,high?y0:y1],top:!high}];
    }
    return [{type:'bar',a:[s,zc-len/2],b:[s,zc+len/2]}];
  }
  const z = lift ? y0 + 2.5 : cz, two = w >= 30;
  if (style === 'knob') return two ? [{ type: 'knob', c: [x0 + w / 4, z] }, { type: 'knob', c: [x1 - w / 4, z] }] : [{ type: 'knob', c: [cx, z] }];
  if (style === 'cup') return (two ? [x0 + w / 4, x1 - w / 4] : [cx]).map((c) => ({ type: 'cup', c: [c, z + 0.4], len: 3.75 }));
  if (style === 'edge') { const tw = two ? 8 : 4; return [{ type: 'edge', a: [cx - tw / 2, y1], b: [cx + tw / 2, y1], top: true }]; }
  const len = style === 'long' ? Math.max(5, Math.min(30, w - 6)) : Math.min(w - 3, w < 15 ? 3.75 : w < 24 ? 5 : w < 36 ? 6.3 : 8.8);
  return [{ type: 'bar', a: [cx - len / 2, z], b: [cx + len / 2, z] }];
}

/* Sinks and faucets. */
export const SINKS = [
  { key: 'undermount', label: 'Stainless undermount', color: '#a9aeb2', metal: true },
  { key: 'double', label: 'Stainless double bowl', color: '#a9aeb2', metal: true, double: true },
  { key: 'white', label: 'White undermount', color: '#f1f0ec' },
  { key: 'farmhouse', label: 'White farmhouse (apron front)', color: '#f3f2ee', apron: true },
  { key: 'composite', label: 'Black composite', color: '#2a2b2d' },
];
export const FAUCETS = [
  { key: 'gooseneck', label: 'Gooseneck, single lever' },
  { key: 'pulldown', label: 'Pull-down, high arc' },
  { key: 'bridge', label: 'Bridge, two handles' },
  { key: 'commercial', label: 'Commercial spring coil' },
  { key: 'straight', label: 'Low arc, straight spout' },
];
