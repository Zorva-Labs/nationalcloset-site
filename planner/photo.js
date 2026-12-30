import * as E from './cab/engine.js';
import * as L from './cab/looks.js';
import {addUnit,issues} from './model.js';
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
export const PHOTO_SECTIONS={'cl-long':'Long hanging','cl-double':'Double hanging','cl-shelves':'Shelf tower','cl-drawers':'Drawer tower','cl-shoes':'Shoe shelves','cl-tower-doors':'Closed cabinet'};
export function photoPlans(raw){return (Array.isArray(raw)?raw:[]).slice(0,4).filter(p=>Number.isInteger(p?.source)&&p.source>=1&&p.source<=4&&Array.isArray(p.sections)).map(p=>({source:p.source,inspiration:p.inspiration===true,sections:p.sections.slice(0,8).filter(x=>Object.hasOwn(PHOTO_SECTIONS,x?.kind)).map(x=>({kind:x.kind,weight:[1,2,3].includes(x.weight)?x.weight:2}))})).filter(p=>p.sections.length);}
export const planLabel=p=>p.inspiration?'Inspiration picture':'Room photo '+p.source;
export function cleanPhotoResult(raw){
  const z={shape:SHAPES.includes(raw?.shape)?raw.shape:null,priority:Object.hasOwn(PRIORITIES,raw?.priority)?raw.priority:'balanced',finish:L.FINISHES.some(x=>x.key===raw?.finish)?raw.finish:null,features:{},plans:photoPlans(raw?.plans)};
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
// Start only from a measured, verified EMPTY room. The normal engine allocates
// exact 1/16-inch widths and rejects wall/corner/opening conflicts. Never remove
// obstacles or modify measurements to make the suggested units fit.
export function generatePhotoLayout(D,shape,preferences){
  if(E.projectOf(D)!=='closet'||D.walls.some(w=>w.items.length))throw Error('Start with an empty measured closet.');
  if(issues(D,shape).some(x=>x.level==='err'))throw Error('Fix room measurement issues first.');
  if(shape==='rect'&&!D.walls.some(w=>w.openings.some(o=>o.type==='door'||o.type==='opening')))throw Error('Add the entrance door or opening and its measurements before generating a walk-in layout.');
  let d=structuredClone(D);const mix=MIX[preferences.priority]||MIX.balanced;
  if(d.ceiling<84)E.setClosetTopHeight(d,d.ceiling,{apply:false});
  let count=0,skipped=0,skippedSections=0,photoCount=0;
  // Build only into measured, usable wall runs. The homeowner chooses which
  // photo corresponds to walls A/B/C/D; never infer the camera's orientation.
  const walls=(shape==='reach'?[d.walls[1]]:d.walls.filter(w=>w.kind==='wall')).map(w=>w.id);
  const plans=photoPlans(preferences.plans);
  for(const wid of walls){
    const w=d.walls.find(w=>w.id===wid),chosen=preferences.assignments?.[wid]||'auto';
    if(chosen==='skip'||w.openings.length||w.obstacles.length){skipped++;continue;}
    const usable=w.length-2*E.playOf(w,d);
    const source=plans.find(p=>String(p.source)===chosen);
    const target=Math.min(10,Math.max(1,Math.ceil(usable/34)));
    const sections=source?source.sections:Array.from({length:target},(_,i)=>({kind:mix[(count+i)%mix.length],weight:2}));
    let weights=sections.reduce((n,x)=>n+x.weight,0);
    for(const section of sections){
      if(count>=24)break;
      const width=Math.floor(Math.min(48,usable*(section.weight/weights))*16)/16;
      const candidates=source?[section.kind]:[section.kind,'cl-shelves','cl-double'];
      let made=false;
      for(const k of [...new Set(candidates)]){
        if(width<8)continue;
        try{const trial=structuredClone(d);addUnit(trial,trial.walls.find(w=>w.id===wid),k,{width});if(E.closetPlacementConflicts(trial).size||issues(trial,shape).some(x=>x.level==='err'))continue;d=trial;made=true;count++;if(source)photoCount++;break;}catch{/* rejected by geometry engine */}
      }
      if(!made){skippedSections++;if(!source)break;}
    }
  }
  if(!count)throw Error('No unobstructed section could be safely fitted. Add pieces manually after reviewing the room.');
  if(E.closetPlacementConflicts(d).size||issues(d,shape).some(x=>x.level==='err'))throw Error('The suggested layout conflicts with this room. Your measured room is unchanged; use manual storage.');
  if(L.FINISHES.some(x=>x.key===preferences.finish))d.look={...L.lookOf(d),finish:preferences.finish};
  return {design:d,count,skipped,skippedSections,photoCount};
}
