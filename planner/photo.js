import * as E from './cab/engine.js';
import * as L from './cab/looks.js';
import {addUnit,issues,opening,obstacle,measure} from './model.js';
// Private test links use a URL fragment (not sent in request URLs). Keep the
// code in session storage, never in a saved design, and strip it from the URL.
const testKey='cmp-photo-private-test';
let testToken='';
try{
  const m=location.hash.match(/^#photo-test=([a-f0-9]{48})$/);
  if(m){sessionStorage.setItem(testKey,m[1]);history.replaceState(null,'',location.pathname+location.search);}
  testToken=sessionStorage.getItem(testKey)||'';
}catch{}
export const isPhotoTest=()=>/^[a-f0-9]{48}$/.test(testToken);
export const PRIORITIES={balanced:'Balanced storage',hanging:'More hanging space',shelves:'More shelving and shoe space',drawers:'More drawers'};
export const PHOTO_FEATURES={door:'Doors / doorway',window:'Windows',obstacle:'Vents, outlets, pipes or other obstacles'};
const SHAPES=['single','reach','l','u','galley','rect','custom'];
export const DETAIL_LABELS={chase:'Wall bump-out / pipe chase',soffit:'Soffit / bulkhead',door:'Room doorway',window:'Window',vent:'Vent',outlet:'Outlet',other:'Other obstruction'};
export const REFERENCE_LABELS={hanger:'Clothes hangers',shoe:'Shoes',clothing:'Clothing',door:'Door',shelf:'Shelving',other:'Visible household object',none:'No reliable scale reference'};
const DIM_KEYS=['width','depth','left','right','ceiling'];
const est=(v,lo,hi)=>typeof v==='number'&&Number.isFinite(v)&&v>=lo&&v<=hi?Math.round(v):null;
export function photoGeometry(raw){
  const dimensions={};for(const k of DIM_KEYS)dimensions[k]=est(raw?.dimensions?.[k],k==='ceiling'?72:12,k==='ceiling'?240:600);
  const details=(Array.isArray(raw?.details)?raw.details:[]).slice(0,10).filter(o=>Object.hasOwn(DETAIL_LABELS,o?.type)).map(o=>({source:Number.isInteger(o.source)?Math.min(3,Math.max(1,o.source)):1,type:o.type,wall:['back','left','right','entry','unknown'].includes(o.wall)?o.wall:'unknown',anchor:['left','right','center','unknown'].includes(o.anchor)?o.anchor:'unknown',start:typeof o.start==='number'&&o.start>=0&&o.start<=1?o.start:null,span:typeof o.span==='number'&&o.span>0&&o.span<=1?o.span:null,needsReview:o.needsReview===true,width:est(o.width,1,600),height:est(o.height,1,240),depth:est(o.depth,0,96),elev:est(o.elev,0,240),confidence:o.confidence==='seen'?'seen':'possible'}));
  return {dimensions,details,adjustedGalley:raw?.adjustedGalley===true,cameraView:['inside_aisle','facing_wall','corner'].includes(raw?.cameraView)?raw.cameraView:null,topologyDriven:raw?.topologyDriven===true,reference:Object.hasOwn(REFERENCE_LABELS,raw?.reference)?raw.reference:'none'};
}
export function estimatedRoomValues(shape,g){
  const d=photoGeometry(g).dimensions;
  // Unknowns are explicitly illustrative placeholders, NOT image observations.
  const defaults={width:96,depth:shape==='reach'?24:96,left:96,right:96,ceiling:96};
  return Object.fromEntries(DIM_KEYS.map(k=>[k,d[k]??defaults[k]]));
}
export function roomWallOptions(shape){
  return shape==='reach'||shape==='u'?[['0','Wall A (left)'],['1','Wall B (back)'],['2','Wall C (right)']]:shape==='rect'?[['0','Wall A (back)'],['1','Wall B (right)'],['2','Wall C (entry)'],['3','Wall D (left)']]:shape==='l'?[['0','Wall A (back)'],['1','Wall B (right)']]:shape==='galley'?[['0','Wall A'],['2','Wall C (opposite)']]:[['0','Wall A']];
}
export function preferredWall(shape,side){
  if(shape==='reach'||shape==='u')return side==='left'?'0':side==='right'?'2':'1';
  if(shape==='rect')return side==='right'?'1':side==='entry'?'2':side==='left'?'3':'0';
  if(shape==='l')return side==='right'?'1':'0';
  if(shape==='galley')return side==='right'?'2':'0';
  return '0';
}
export function detailDefaults(o,ceiling){
  const width=o.width??(o.type==='door'?30:o.type==='window'?24:o.type==='soffit'?36:o.type==='chase'?12:4),
    height=o.height??(o.type==='door'?Math.min(80,ceiling):o.type==='window'?36:o.type==='chase'?ceiling:o.type==='soffit'?12:4),
    depth=o.depth??(o.type==='chase'?6:o.type==='soffit'?12:0),
    elev=o.elev??(o.type==='window'?36:o.type==='soffit'?Math.max(0,ceiling-height):0);
  return {width,height,depth,elev,start:Math.round((o.start??0.5)*100)};
}
// Use confirmed form values to construct real modeled protrusions/openings.
// Estimated geometry is clamped only to plausible room dimensions and remains
// explicitly marked not verified. Never silently clamp a verified measurement.
export function applyPhotoDetails(D,shape,g,values,verified=false){
  const details=photoGeometry(g).details;
  for(let i=0;i<details.length;i++){
    const o=details[i];
    if(values['detail-use-'+i]!=='on'||values['detail-review-'+i]==='exclude')continue;
    if(o.needsReview&&values['detail-review-'+i]!=='keep')throw Error('Review the unusually large or uncertain bump-out. Keep it only if the photo really shows a protruding wall section.');
    const idx=Number(values['detail-wall-'+i]),w=D.walls[idx];
    if(!w||w.kind!=='wall')throw Error('Choose a physical wall for each feature.');
    const read=(k,lo,hi)=>measure(values['detail-'+k+'-'+i],lo,hi,k);
    let width=read('width',1,600),height=read('height',1,240),elev=read('elev',0,240),depth=read('depth',0,96);
    let from=read('start',0,600);
    if(!verified){width=Math.min(width,w.length);height=Math.min(height,D.ceiling);elev=Math.min(elev,Math.max(0,D.ceiling-height));from=Math.min(from,w.length-width);}
    if(o.type==='door'||o.type==='window')w.openings.push(opening(w,{type:o.type,from,width,height,sill:elev,hinge:'L'},D.ceiling));
    else w.obstacles.push(obstacle(w,{type:o.type,from,width,height,elev,depth},D.ceiling));
  }
}

export const PHOTO_SECTIONS={'cl-long':'Long hanging','cl-double':'Double hanging','cl-shelves':'Shelf tower','cl-drawers':'Drawer tower','cl-shoes':'Shoe shelves','cl-tower-doors':'Closed cabinet'};
export function photoPlans(raw){return (Array.isArray(raw)?raw:[]).slice(0,4).filter(p=>Number.isInteger(p?.source)&&p.source>=1&&p.source<=4&&Array.isArray(p.sections)).map(p=>({source:p.source,inspiration:p.inspiration===true,sections:p.sections.slice(0,8).filter(x=>Object.hasOwn(PHOTO_SECTIONS,x?.kind)).map(x=>({kind:x.kind,weight:[1,2,3].includes(x.weight)?x.weight:2}))})).filter(p=>p.sections.length);}
export const planLabel=p=>p.inspiration?'Inspiration picture':'Room photo '+p.source;
export function cleanPhotoResult(raw){
  const g=photoGeometry(raw?.geometry),original=SHAPES.includes(raw?.shape)?raw.shape:null;
  let shape=original;
  // A common recognition error is to call a shallow reach-in a galley. Two
  // facing 14"-deep sections in a 30" space would leave only 2" of clearance.
  // Treat this as a suggested reach-in, not a verified room classification.
  if(shape==='galley'&&g.dimensions.depth!==null&&g.dimensions.depth<54){
    g.adjustedGalley=true;shape='reach';
    const oldWidth=g.dimensions.width;
    for(const o of g.details)if(o.type==='chase'&&oldWidth&&o.width>=oldWidth*.6)o.needsReview=true;
    if(g.dimensions.right!==null)g.dimensions.width=Math.max(g.dimensions.width||0,g.dimensions.right);
    g.dimensions.depth=Math.min(36,g.dimensions.depth);
  }
  for(const o of g.details){
    if(o.type!=='chase')continue;
    const defaults=estimatedRoomValues(shape,g),i=Number(preferredWall(shape,o.wall));
    const lengths=shape==='reach'?[defaults.depth,defaults.width,defaults.depth]:shape==='u'?[defaults.left,defaults.width,defaults.right]:shape==='rect'?[defaults.width,defaults.depth,defaults.width,defaults.depth]:shape==='l'?[defaults.width,defaults.depth]:shape==='galley'?[defaults.width,defaults.depth,defaults.right]:[defaults.width];
    const len=lengths[i]||defaults.width;
    if(o.span&&len){
      const byRatio=Math.max(1,Math.round(o.span*len));
      // If the absolute inches and visible fraction disagree materially,
      // flag the feature rather than inventing a confident geometry.
      if(o.width!==null&&Math.abs(byRatio-o.width)>Math.max(6,o.width*.3)){o.needsReview=true;o.width=byRatio;}
      if(o.width===null)o.width=byRatio;
      if(o.anchor==='right'&&o.width!==null)o.start=Math.max(0,1-o.width/len);
      if(o.anchor==='left')o.start=0;
    }
    if((o.width!==null&&o.width>=len*.55)||(o.span!==null&&o.span>=.55)||o.width===null||o.depth===null)o.needsReview=true;
  }
  const z={shape,priority:Object.hasOwn(PRIORITIES,raw?.priority)?raw.priority:'balanced',finish:L.FINISHES.some(x=>x.key===raw?.finish)?raw.finish:null,features:{},plans:photoPlans(raw?.plans),geometry:g};
  for(const k of Object.keys(PHOTO_FEATURES))z.features[k]=['seen','uncertain','not-clear'].includes(raw?.features?.[k])?raw.features[k]:'uncertain';
  return z;
}
export async function preparePhoto(file){
  if(!file||file.size>20*1024*1024||!/^image\/(jpeg|png|webp|heic|heif|avif)$/i.test(file.type))throw Error('Choose a JPEG, PNG, WebP or supported phone photo under 20 MB.');
  const url=URL.createObjectURL(file);
  try{
    const image=new Image();image.src=url;await image.decode();
    if(!image.naturalWidth||!image.naturalHeight)throw Error('Invalid photo.');
    const s=Math.min(1,1024/Math.max(image.naturalWidth,image.naturalHeight));
    const cv=document.createElement('canvas');cv.width=Math.max(1,Math.round(image.naturalWidth*s));cv.height=Math.max(1,Math.round(image.naturalHeight*s));
    const ctx=cv.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,cv.width,cv.height);ctx.drawImage(image,0,0,cv.width,cv.height);
    let data=cv.toDataURL('image/jpeg',0.83);if(data.length>750000)data=cv.toDataURL('image/jpeg',0.62);if(data.length>750000)throw Error('Use a smaller photo.');
    return data;
  }catch(e){throw Error('Could not open this photo. If using HEIC, export it as JPEG first.');}finally{URL.revokeObjectURL(url);}
}
export async function scanPhotos(rooms,inspiration){
  const r=await fetch('/api/public/closet-photo',{method:'POST',headers:{'content-type':'application/json',...(isPhotoTest()?{'x-closet-test':testToken}:{})},credentials:'same-origin',body:JSON.stringify({rooms,inspiration,consent:true})});
  let data;try{data=await r.json();}catch{throw Error('Photo analysis unavailable. Continue manually or try again later.');}
  if(!r.ok)throw Error(data.error||'Photo analysis unavailable.');
  if(isPhotoTest()&&data.privateTest!==true){try{sessionStorage.removeItem(testKey);}catch{}testToken='';}
  return cleanPhotoResult(data);
}
const MIX={
  balanced:['cl-double','cl-drawers','cl-long','cl-shelves','cl-shoes'],
  hanging:['cl-double','cl-long','cl-double','cl-shelves'],
  shelves:['cl-shelves','cl-shoes','cl-double','cl-shelves'],
  drawers:['cl-drawers','cl-shelves','cl-double','cl-drawers']
};
function fitObstructedWall(d,w,shape,mix,source){
  const trial=structuredClone(d),tw=trial.walls.find(v=>v.id===w.id);
  const b=E.closetRunBounds(tw,trial,14),start=Math.ceil(b.start*16-1e-8)/16,end=Math.floor(b.end*16+1e-8)/16;
  if(end-start<8)return null;
  const blocks=[...tw.openings,...tw.obstacles].map(o=>[Math.max(start,Math.floor((Number(o.from)-0.5)*16)/16),Math.min(end,Math.ceil((Number(o.from)+Number(o.width)+0.5)*16)/16)]).filter(([a,b])=>b>a).sort((a,b)=>a[0]-b[0]);
  const merged=[];for(const q of blocks){const last=merged.at(-1);if(last&&q[0]<=last[1])last[1]=Math.max(last[1],q[1]);else merged.push(q);}
  const pattern=source?.sections?.map(q=>q.kind)||mix,segments=[];let cursor=start;
  for(const [a,b] of merged){if(a>cursor)segments.push({from:cursor,to:a,open:true});if(b>cursor)segments.push({from:Math.max(a,cursor),to:b,open:false});cursor=Math.max(cursor,b);}
  if(cursor<end)segments.push({from:cursor,to:end,open:true});
  let n=0;const gap=width=>{if(width>0.01)tw.items.push(E.newItem('gap',{w:width},trial));};
  for(const s of segments){
    const span=s.to-s.from;if(!s.open||span<8){gap(span);continue;}
    const count=Math.min(8,Math.max(1,Math.ceil(span/36)));let remain=span;
    for(let i=0;i<count;i++){
      let k=pattern[n%pattern.length],width=Math.min(36,i===count-1?remain:Math.floor(span/count*16)/16);
      if(width<24&&k==='cl-drawers'||width<18&&['cl-long','cl-double'].includes(k))k='cl-shelves';
      if(width<8){gap(width);remain-=width;continue;}
      const piece=E.newItem(k,{w:width},trial);tw.items.push(piece);n++;remain-=piece.w;
    }
    while(remain>=8){const width=Math.min(36,remain);tw.items.push(E.newItem('cl-shelves',{w:width},trial));n++;remain-=width;}if(remain>0.01)gap(remain);
  }
  while(tw.items.at(-1)?.kind==='gap')tw.items.pop();
  if(!n)return null;
  E.snapClosetRun(tw,trial,{enable:true});
  if(E.closetPlacementConflicts(trial).size||issues(trial,shape).some(q=>q.level==='err'))return null;
  return {design:trial,count:n};
}
// A full-height bump-out connected to a rear corner is an actual stepped
// wall, not an appliance standing in the room. Build its exposed faces as
// editable walls so shelves can safely use the front face. Only convert a
// simple, unambiguous edge chase; keep partial/central/complex obstructions.
export function steppedPhotoRoom(D,shape){
  if(shape!=='u'||D.walls.length!==3||D.walls.some(w=>w.kind!=='wall'||w.items.length))return null;
  const [a,b,c]=D.walls,features=b.obstacles||[];
  if(features.length!==1||D.walls.some(w=>w.openings.length)||a.obstacles.length||c.obstacles.length)return null;
  const o=features[0],eps=0.01;
  if(o.type!=='chase'||Math.abs(Number(o.elev))>eps||Math.abs(Number(o.height)-D.ceiling)>eps||Number(o.depth)<12)return null;
  const W=Number(o.width),P=Number(o.depth),R=Number(b.length)-W;
  if(W<12||R<12||P>=Math.min(a.length,c.length)-24)return null;
  const left=Math.abs(Number(o.from))<eps,right=Math.abs(Number(o.from)+W-Number(b.length))<eps;
  if(left===right)return null;
  const d=structuredClone(D),[A,B,C]=d.walls;
  // The original wall identifiers survive; only their physically exposed
  // lengths shorten. The front face and narrow return preserve the original
  // rectangular envelope and the exact volume of the protrusion.
  B.length=R;B.obstacles=[];
  const face=E.newWall('Bump-out face',W,{photoFace:true,corner:left?'left':'right'});
  const step=E.newWall('Bump-out return',P,{photoReturn:true,corner:left?'right':'left'});
  if(right){C.length-=P;d.walls=[A,B,step,face,C];}
  else{A.length-=P;d.walls=[A,face,step,B,C];}
  d.walls.forEach((w,i)=>w.name=String.fromCharCode(65+i));
  d.photoStepped=true;
  // Do not create a geometrically different room: the two original entrance
  // endpoints must be exactly the same after tracing the bump-out.
  const end=(room)=>{const w=room.walls.at(-1),f=E.wallFrames(room).get(w.id);return E.at(f,w.length,0);};
  const before=end(D),after=end(d);
  if(Math.hypot(before[0]-after[0],before[1]-after[1])>eps)return null;
  if(issues(d,'custom').some(q=>q.level==='err'))return null;
  return d;
}
// Start only from a measured, verified EMPTY room. The normal engine allocates
// exact 1/16-inch widths and rejects wall/corner/opening conflicts. Never remove
// obstacles or modify measurements to make the suggested units fit.
export function generatePhotoLayout(D,shape,preferences){
  if(E.projectOf(D)!=='closet'||D.walls.some(w=>w.items.length))throw Error('Start with an empty measured closet.');
  const stepped=steppedPhotoRoom(D,shape);
  if(stepped){
    try{
      const result=generatePhotoLayoutCore(stepped,'custom',preferences);
      if(result.design.walls.find(w=>w.photoFace)?.items.some(it=>it.kind==='closet'))return {...result,shape:'custom'};
    }catch{/* Fallback retains original architecture and existing safe storage behavior. */}
  }
  return {...generatePhotoLayoutCore(D,shape,preferences),shape};
}
function generatePhotoLayoutCore(D,shape,preferences){
  if(E.projectOf(D)!=='closet'||D.walls.some(w=>w.items.length))throw Error('Start with an empty measured closet.');
  if(issues(D,shape).some(x=>x.level==='err'))throw Error('Fix room measurement issues first.');
  if(!preferences.estimated&&shape==='rect'&&!D.walls.some(w=>w.openings.some(o=>o.type==='door'||o.type==='opening')))throw Error('Add the entrance door or opening and its measurements before generating a walk-in layout.');
  let d=structuredClone(D);const mix=MIX[preferences.priority]||MIX.balanced;
  if(d.ceiling<84)E.setClosetTopHeight(d,d.ceiling,{apply:false});
  let count=0,skipped=0,skippedSections=0,photoCount=0;
  // Build only into measured, usable wall runs. The homeowner chooses which
  // photo corresponds to walls A/B/C/D; never infer the camera's orientation.
  const candidates=shape==='reach'?[d.walls[1]]:d.walls.filter(w=>w.kind==='wall'&&!w.photoReturn);
  // In a stepped room reserve the usable face first, before packing either
  // perpendicular wall, so clearance is measured from actual shelf faces.
  const walls=candidates.sort((a,b)=>Number(!!b.photoFace)-Number(!!a.photoFace)).map(w=>w.id);
  const plans=photoPlans(preferences.plans);
  for(const wid of walls){
    const w=d.walls.find(w=>w.id===wid),chosen=preferences.assignments?.[wid]||'auto';
    if(chosen==='skip'||(preferences.estimated&&shape==='rect'&&!d.walls.some(v=>v.openings.some(o=>o.type==='door'||o.type==='opening'))&&w===d.walls[2])){skipped++;continue;}
    const source=w.photoFace?null:plans.find(p=>String(p.source)===chosen);
    if(w.openings.length||w.obstacles.length){const r=fitObstructedWall(d,w,shape,mix,source);if(r){d=r.design;count+=r.count;if(source)photoCount+=r.count;}else skipped++;continue;}
    const usable=w.length-2*E.playOf(w,d);
    const target=Math.min(10,Math.max(1,Math.ceil(usable/34)));
    const sections=w.photoFace?Array.from({length:target},()=>({kind:'cl-shelves',weight:2})):source?source.sections:Array.from({length:target},(_,i)=>({kind:mix[(count+i)%mix.length],weight:2}));
    let weights=sections.reduce((n,x)=>n+x.weight,0);
    for(const section of sections){
      if(count>=24)break;
      const width=Math.floor(Math.min(36,usable*(section.weight/weights))*16)/16;
      const candidates=source?[section.kind]:[section.kind,'cl-shelves','cl-double'];
      let made=false;
      for(const k of [...new Set(candidates)]){
        if(width<8||(k==='cl-drawers'&&width<24)||(['cl-long','cl-double'].includes(k)&&width<18))continue;
        try{const trial=structuredClone(d);const home=trial.walls.find(w=>w.id===wid),it=addUnit(trial,home,k,{width});if(['cl-long','cl-double'].includes(k)&&it.w<18){it.style='shelves';it.preset='cl-shelves';it.shelves=5;}if(E.closetPlacementConflicts(trial).size||issues(trial,shape).some(x=>x.level==='err'))continue;d=trial;made=true;count++;if(source)photoCount++;break;}catch{/* rejected by geometry engine */}
      }
      if(!made){skippedSections++;if(!source)break;}
    }
  }
  // Fill genuinely usable tails after all adjacent walls have been laid out.
  // Keep photo bay order; expand only the terminal ordinary shelf when safe.
  for(const wid of d.photoStepped?walls:[]){
    if(preferences.assignments?.[wid]==='skip')continue;
    let w=d.walls.find(q=>q.id===wid);
    if(w.openings.length||w.obstacles.length||w.items.some(q=>q.kind==='gap')||!w.items.length)continue;
    const last=w.items.at(-1);
    if(last.kind==='closet'&&last.style==='shelves'&&last.w<36){
      try{const trial=structuredClone(d),tw=trial.walls.find(q=>q.id===wid),ti=tw.items.at(-1);E.fitClosetWidth(tw,trial,ti,36);if(!E.closetPlacementConflicts(trial).size&&!issues(trial,shape).some(q=>q.level==='err'))d=trial;}catch{}
    }
    while(count<24){
      const trial=structuredClone(d),tw=trial.walls.find(q=>q.id===wid);
      try{addUnit(trial,tw,'cl-shelves',{width:36});if(E.closetPlacementConflicts(trial).size||issues(trial,shape).some(q=>q.level==='err'))break;d=trial;count++;}catch{break;}
    }
  }
  if(preferences.estimated&&plans.length&&Object.values(preferences.assignments||{}).some(v=>plans.some(p=>String(p.source)===v))&&photoCount===0)throw Error('The estimated room geometry did not leave useful space for the photo layout. Review the shape or obstruction sizes instead of generating a misleading design.');
  if(!count)throw Error('No unobstructed section could be safely fitted. Add pieces manually after reviewing the room.');
  if(E.closetPlacementConflicts(d).size||issues(d,shape).some(x=>x.level==='err'))throw Error('The suggested layout conflicts with this room. Your measured room is unchanged; use manual storage.');
  if(L.FINISHES.some(x=>x.key===preferences.finish))d.look={...L.lookOf(d),finish:preferences.finish};
  return {design:d,count,skipped,skippedSections,photoCount};
}
