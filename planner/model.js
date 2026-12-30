/* Shared homeowner planner model. All geometry is in inches and delegated to the
 * Cabinet Maker Pro engine; only the guided workflow and validation live here. */
import * as L from './cab/looks.js';

import * as E from './cab/engine.js';
export const PROJECTS = {
  closet: { label:'Closet', description:'Hanging, drawers, shoes and shelves', keys:['cl-double','cl-long','cl-shelves','cl-drawers','cl-shoes','cl-tower-doors','cl-corner','cl-bridge'] },
  pantry: { label:'Pantry', description:'Shelves, drawers and countertop space', keys:['pan-tall','pan-deep','pan-counter','pan-cleat','pan-cleat-l','pan-std','base-drawers','pantry','wall-open'] },
  cabinet: { label:'Kitchen & cabinets', description:'Base cabinets, uppers, tall cabinets and appliances', keys:['base-door','base-doors','base-drawers','sink','wall-30','wall-36','pantry','corner-base','corner-wall','range','fridge','dw','hood','wall-open','tall-open','bath-sink','desk-drawers'] }
};
export const SHAPES = {
  single:{ label:'One wall', fields:[['width','Wall A width']], walls:(a)=>[a.width] },
  reach:{ label:'Reach-in', fields:[['width','Back wall B width'],['depth','Side walls A and C depth']], walls:a=>[a.depth,a.width,a.depth] },
  l:{ label:'L-shaped', fields:[['width','Wall A length'],['depth','Wall B length']], walls:a=>[a.width,a.depth] },
  u:{ label:'U-shaped', fields:[['width','Back wall B length'],['left','Wall A length'],['right','Wall C length']], walls:a=>[a.left,a.width,a.right] },
  galley:{ label:'Galley', fields:[['width','Wall A length'],['depth','Distance between walls'],['right','Wall C length']], walls:a=>[a.width,a.depth,a.right], open:[1] },
  rect:{ label:'Walk-in / rectangle', fields:[['width','Walls A and C length'],['depth','Walls B and D length']], walls:a=>[a.width,a.depth,a.width,a.depth], closed:true },
  custom:{ label:'Custom walls', fields:[['width','First wall A length']], walls:a=>[a.width] }
};
export const catalog = new Map(E.PRESETS.flatMap(g=>g.items.map(p=>[p.key,p])));
export const itemLabel = it=>{
 const label=catalog.get(it.preset)?.label||E.kindLabel(it)||'Storage unit';
 if(it.kind!=='closet'||['corner','bridge'].includes(it.style))return label;
 const base=it.preset==='cl-tower-doors'?'Shelf tower':it.preset==='cl-tower-drawers'?'Drawer tower':label;
 return it.fronts&&it.fronts!=='none'?base+' · doors':base;
};
export function measure(raw, min, max, label='Measurement', optional=false) {
  if (String(raw??'').trim()==='' && optional) return null;
  const str=String(raw??'').trim();
  const n=str.startsWith('-')?-E.parseDim(str.slice(1)):E.parseDim(raw);
  if(str.startsWith('-')&&E.parseDim(str.slice(1))===null)throw Error(label+': enter a valid measurement.');
  if (n===null || n<min || n>max) throw Error(label + ': enter '+E.frac(min)+'–'+E.frac(max)+' inches.');
  const exact=Math.round(n*16)/16;
  if (Math.abs(n-exact)>1e-6) throw Error(label+': use increments of 1/16 inch. Nearest is '+E.frac(exact)+'″.');
  return exact;
}
export function makeRoom(type, shape, input, ceiling) {
  if(!PROJECTS[type]||!SHAPES[shape]) throw Error('Choose your space and room shape.');
  const def=SHAPES[shape], a={};
  for(const [key,label] of def.fields) a[key]=measure(input[key],12,600,label);
  const D=E.blankDesign();
  D.project=type==='closet'?'closet':'cabinet';
  D.ceiling=measure(ceiling,72,240,'Ceiling height');
  D.walls=def.walls(a).map((len,i)=>E.newWall(String.fromCharCode(65+i),len,{kind:def.open?.includes(i)?'open':'wall'}));
  return D;
}
export function updateWall(D,id,raw,shape) {
  const w=D.walls.find(w=>w.id===id);
  if(!w) throw Error('Choose a wall.');
  const value=measure(raw,12,600,'Wall length');
  w.length=value;
  if(shape==='rect'){
    const chain=D.walls.filter(x=>x.kind!=='island');
    const i=chain.indexOf(w);
    if(chain.length===4&&i>=0)chain[(i+2)%4].length=value;
  }
  if(shape==='reach'&&D.walls.length===3&&(w===D.walls[0]||w===D.walls[2])) {
    D.walls[0].length=value; D.walls[2].length=value;
  }
}
export function opening(w,values,ceiling) {
  const type=values.type;
  if(!['door','window','opening'].includes(type)) throw Error('Choose a door, window or opening.');
  const from=measure(values.from,0,w.length,'Distance from left');
  const width=measure(values.width,1,w.length,'Opening width');
  const height=measure(values.height,1,ceiling,'Opening height');
  const sill=type==='window'?measure(values.sill,0,ceiling,'Window sill height'):0;
  if(from+width>w.length+1e-8)throw Error('The opening extends past the wall. Check its width and distance from the left.');
  if(sill+height>ceiling+1e-8)throw Error('The opening extends above the ceiling. Check its height.');
  if((w.openings||[]).some(o=>from<o.from+o.width-1e-8&&from+width>o.from+1e-8))throw Error('This opening overlaps an existing opening. Remove or correct the existing opening first.');
  return {id:E.uid(),type,from,width,height,...(type==='window'?{sill}:{hinge:values.hinge==='R'?'R':'L'})};
}
export function obstacle(w,values,ceiling) {
  let type=values.type;
  if(!['outlet','switch','vent','plumbing','soffit','chase','other'].includes(type))throw Error('Choose an obstruction.');
  let from=measure(values.from,0,w.length,'Distance from left'),width=measure(values.width,1,w.length,'Width'),height=measure(values.height,1,ceiling,'Height'),elev=measure(values.elev,0,ceiling,'Height from floor');
  if(from+width>w.length+1e-8||elev+height>ceiling+1e-8)throw Error('Obstruction extends past the room dimensions.');
  return {id:E.uid(),type,from,width,height,elev,depth:measure(values.depth,0,96,'Depth into room')};
}
export function addUnit(D,wall,key,{at=null,width=null}={}) {
  if(!wall||wall.kind==='open'||!catalog.has(key))throw Error('Select a solid wall and storage type.');
  if(wall.items.length>=40)throw Error('Limit 40 items per wall.');
  const it=E.newItem(key,width===null?{}:{w:width},D);
  /* Placement uses actual manufactured dimensions, never visual scaling. */
  if(E.isCornerCab(it)||(it.kind==='closet'&&it.style==='corner')) {
    const trial=hand=>E.cornerTurn(wall,{it:{...it,hand},x:hand==='right'?wall.length-E.playOf(wall,D)-it.w:E.playOf(wall,D),w:it.w,d:it.d},D);
    if(!trial('right')&&trial('left')) it.hand='left';
  }
  if(E.projectOf(D)==='closet'){E.placeClosetItem(wall,D,it,{at});return it;}
  wall.items.push(it);
  if(!E.snapClosetRun(wall,D,{item:it,at})&&at!==null&&!E.isCornerCab(it)&&!(it.kind==='closet'&&['corner','bridge'].includes(it.style)))it.x=at;
  return it;
}
export function editUnit(it,values,D) {
  const w=measure(values.w,1,E.maxUnitWidth(it),'Width'),h=values.top!==undefined&&E.closetTopEligible(it,D)?measure(values.top,E.elevOf(it,D)+1,240,'Top shelf above floor')-E.elevOf(it,D):measure(values.h,it.kind==='gap'?0:1,240,'Height'),d=measure(values.d,it.kind==='gap'?0:1,96,'Depth');
  const x=measure(values.x,0,600,'From left',true);
  if(E.standardDrawer(it)&&!E.CLOSET_DRAWER_WIDTHS.includes(w))throw Error('Choose a 24″, 28″ or 30″ drawer section.');
  const patch={w,h,d,x};
  if(values.drawerBoxH!==undefined){const n=Number(values.drawerBoxH);if(!E.CLOSET_DRAWER_HEIGHTS.includes(n))throw Error('Choose a standard drawer box depth.');patch.drawerBoxH=n;}
  if(values.elev!==undefined)patch.elev=measure(values.elev,0,240,'Height above floor',true);
  if(values.leg!==undefined)patch.leg=measure(values.leg,1,36,'Corner return');
  if(values.shelves!==undefined){const n=Number(values.shelves);if(!Number.isInteger(n)||n<0||n>20)throw Error('Enter 0–20 shelves.');patch.shelves=n;}
  if(values.drawers!==undefined){const n=Number(values.drawers);if(!Number.isInteger(n)||n<1||n>8)throw Error('Enter 1–8 drawers.');patch.drawers=n;}
  Object.assign(it,patch);if(it.stack)it.auto=false;
  return it;
}
export function issues(D,shape){
  const out=E.warnings(D).slice();
  for(const w of D.walls){
    for(const o of w.openings||[]){
      if(o.from<0||o.width<=0||o.from+o.width>w.length+1e-8||((o.type==='window'?Number(o.sill)||0:0)+o.height)>D.ceiling+1e-8)
        out.push({wall:w.id,level:'err',text:'Wall '+w.name+': opening exceeds measured room dimensions.'});
    }
    for(const o of w.obstacles||[]){
      if(o.from<0||o.from+o.width>w.length+1e-8||o.elev+o.height>D.ceiling+1e-8)
        out.push({wall:w.id,level:'err',text:'Wall '+w.name+': obstruction exceeds measured room dimensions.'});
    }
  }
  if(shape==='rect'||shape==='galley'){
    const chain=D.walls.filter(w=>w.kind!=='island'), frames=E.wallFrames(D);
    const pairs=shape==='rect'?[[0,2],[1,3]]:[[0,2]];
    for(const [a,b] of pairs){
      const A=chain[a], B=chain[b];if(!A||!B)continue;
      const af=frames.get(A.id),bf=frames.get(B.id);
      const proj=p=>(p[0]-af.p[0])*af.u[0]+(p[1]-af.p[1])*af.u[1];
      const span=Math.abs((bf.p[0]-af.p[0])*af.n[0]+(bf.p[1]-af.p[1])*af.n[1]);
      let aisle=Infinity;
      const effective=(p)=>Math.max(p.d,p.it.kind==='closet'&&['double-hang','long-hang'].includes(p.it.style)?Number(D.shop.hangD)||24:0,E.takesCounter(p.it)?p.d+(Number(D.shop.counterOverhang)||0):0);
      const solid=w=>E.layoutWall(w,D).filter(p=>p.row==='lower'&&p.it.kind!=='gap');
      for(const p of solid(A))for(const q of solid(B)){
        const qa=proj(E.at(bf,q.x,0)),qb=proj(E.at(bf,q.x+q.w,0));
        if(Math.min(p.x+p.w,Math.max(qa,qb))-Math.max(p.x,Math.min(qa,qb))>1/16)
          aisle=Math.min(aisle,span-effective(p)-effective(q));
      }
      const target=D.project==='closet'?36:42;
      if(Number.isFinite(aisle)&&aisle<target)out.push({wall:A.id,level:aisle<=0?'err':'info',text:'Between walls '+A.name+' and '+B.name+': '+E.frac(Math.max(0,aisle))+'″ clear at the narrowest facing floor units (including hanging clothes and countertop overhang where applicable). Aim for at least '+target+'″ for a comfortable planning aisle; verify appliance, drawer and door clearances separately.'});
    }
  }
  if(shape==='rect'&&!E.roomClosed(D,1/16))out.push({level:'err',text:'Room outline does not close within 1/16 inch. Recheck the measured walls.'});
  if(shape==='rect'&&!D.walls.some(w=>w.openings.some(o=>o.type==='door'||o.type==='opening')))out.push({level:'info',text:'Add the entrance door or opening so we can check its clearance.'});
  return out;
}
/* Contiguous room boundaries, not a guess based on the cabinet count. */
export function usedOnWall(w,D,row){
  const lay=E.layoutWall(w,D).filter(p=>p.row===row);
  const end=Math.max(E.playOf(w,D),...lay.map(p=>p.x+p.w));
  return {end,remaining:w.length-E.playOf(w,D)-end};
}
export function importDesign(doc){
  if(doc?.format!=='cmp-homeowner-v1'||!PROJECTS[doc.type]||!SHAPES[doc.shape]||!Array.isArray(doc.design?.walls)||!doc.design.walls.length||doc.design.walls.length>12)throw Error('Choose a design file exported by this planner.');
  const src=doc.design, D=E.blankDesign();
  D.project=doc.type==='closet'?'closet':'cabinet';
  D.ceiling=measure(src.ceiling,72,240,'Ceiling height');
  // Install saved mount before restoring physical lengths; do not resize imported items.
  if(doc.type==='closet'&&src.closetMount!==undefined)E.setClosetMount(D,src.closetMount,src.closetClearance??12);
  if(doc.type==='closet'&&src.closetTopHeight!==undefined)E.setClosetTopHeight(D,src.closetTopHeight,{apply:false});
  D.walls=src.walls.map((v,i)=>{
    const kind=['wall','open','island'].includes(v.kind)?v.kind:'wall';
    const w=E.newWall(kind==='island'?'Island':String.fromCharCode(65+i),measure(v.length,12,600,'Wall length'),{kind});
    if(kind==='island'){w.x=measure(v.x,-600,600,'Island x');w.y=measure(v.y,-600,600,'Island y');const n=Number(v.rot);if(!Number.isFinite(n)||n<0||n>360)throw Error('Invalid island rotation.');w.rot=n;}
    if(doc.shape==='custom'){const a=Number(v.angle??90);if(!Number.isFinite(a)||a<20||a>180)throw Error('Invalid corner angle.');w.angle=a;w.corner=v.corner==='left'?'left':'right';}
    if(!Array.isArray(v.items)||v.items.length>40||!Array.isArray(v.openings)||v.openings.length>30||!Array.isArray(v.obstacles)||v.obstacles.length>30)throw Error('Invalid or oversized design file.');
    for(const o of v.openings)w.openings.push(opening(w,{...o,hinge:o.hinge},D.ceiling));
    for(const o of v.obstacles)w.obstacles.push(obstacle(w,o,D.ceiling));
    const sourceIds=new Map(), upperLinks=[];
    for(const item of v.items){
      if(!catalog.has(item.preset))throw Error('Unknown storage type in file.');
      const it=E.newItem(item.preset,{},D);
      editUnit(it,Object.fromEntries(['w','h','d','x','elev','leg','shelves','drawers','drawerBoxH'].filter(k=>item[k]!==undefined&&item[k]!==null).map(k=>[k,item[k]])),D);
      if(item.hand==='left'||item.hand==='right')it.hand=item.hand;
      if(item.fronts!==undefined&&E.quickDoorModes(it,D).some(([k])=>k===item.fronts))E.setQuickDoorMode(it,D,item.fronts);
      if(['none','full','lower','upper'].includes(item.lastDoorMode))it.lastDoorMode=item.lastDoorMode;
      if(item.doors!==undefined&&[1,2,...(item.doorType==='slide'?[3]:[])].includes(Number(item.doors)))it.doors=Number(item.doors);
      if(['L','R'].includes(item.hinge))it.hinge=item.hinge;
      if(Number.isFinite(Number(item.split))&&Number(item.split)>0&&Number(item.split)<it.h)it.split=Number(item.split);
      if(item.doorType==='slide'&&E.canSlide(it))it.doorType='slide';
      if(doc.type==='closet'&&it.style==='bridge'&&['left','right'].includes(item.cornerBridge)){it.cornerBridge=item.cornerBridge;if(item.cornerBridgePair===true)it.cornerBridgePair=true;}
      if(typeof item.id==='string')sourceIds.set(item.id,it.id);
      if(it.stack&&typeof item.upperFor==='string')upperLinks.push([it,item.upperFor]);
      w.items.push(it);
    }
    for(const [it,oldId] of upperLinks){if(!sourceIds.has(oldId))throw Error('Attached upper is missing its original section.');it.upperFor=sourceIds.get(oldId);it.auto=false;}
    return w;
  });
  const standard=SHAPES[doc.shape];
  if(doc.shape!=='custom'){
    const chain=D.walls.filter(w=>w.kind!=='island');
    const expected=standard.walls({width:1,depth:1,left:1,right:1}).length;
    if(chain.length!==expected)throw Error('Room shape does not match the wall count.');
    if(doc.shape==='rect'&&!E.roomClosed(D,1/16))throw Error('Opposite rectangle walls do not match.');
    if(doc.shape==='reach'&&chain[0].length!==chain[2].length)throw Error('Reach-in side walls do not match.');
    if(chain.some((w,i)=>w.kind!==(standard.open?.includes(i)?'open':'wall')))throw Error('Invalid open wall.');
  }
  if(src.trim&&typeof src.trim==='object'){
    for(const k of ['baseboard','cabBase'])if(typeof src.trim[k]==='boolean')D.trim[k]=src.trim[k];
    if(E.CROWNS.some(([k])=>k===src.trim.crown))D.trim.crown=src.trim.crown;
    for(const k of ['baseH','cabCrownH','crownH'])if(src.trim[k]!==undefined)D.trim[k]=measure(src.trim[k],1,12,'Molding height');
  }
  if(src.look&&typeof src.look==='object'){
    const look=L.lookOf(D);
    for(const [k,list] of Object.entries({finish:L.FINISHES,door:L.DOORS,drawer:L.DRAWERS,pullColor:L.METALS,wall:L.WALLS,floor:L.FLOORS,counter:L.COUNTERS,trim:L.TRIMS}))if(list.some(p=>p.key===src.look[k]))look[k]=src.look[k];
    const fl=L.FLOORS.find(x=>x.key===look.floor);
    look.floorColor=fl.colors.some(c=>c.key===src.look.floorColor)?src.look.floorColor:fl.colors[0].key;
    D.look=look;
  }
  if(typeof src.snapClosetRuns==='boolean')D.snapClosetRuns=src.snapClosetRuns;
  if(D.snapClosetRuns===true)D.shop.closetPanels='shared';
  if(typeof src.planRot==='number'&&Number.isFinite(src.planRot))D.planRot=((src.planRot%360)+360)%360;
  E.syncCornerBridges(D);
  return {type:doc.type,shape:doc.shape,example:doc.example===true,design:D};
}
