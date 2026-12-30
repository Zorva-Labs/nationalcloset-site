/* Measured placement and resize handles shared by both design studios. The
 * pointer moves in model inches, never changes scale, and commits only once
 * on release, through each host's normal save / undo pipeline. */
import * as E from './engine.js';
const NS='http://www.w3.org/2000/svg';
const snap=x=>Math.round(x*16)/16;
const solid=w=>w&&!w.doorway&&w.kind!=='open';
const fixedCorner=it=>!!it.upperFor||!!it.cornerBridge||E.isCornerCab(it)||(it.kind==='closet'&&['corner','bridge'].includes(it.style));
const scalar=(q,axis)=>q[0]*axis[0]+q[1]*axis[1];
const node=(tag,attrs={})=>{const el=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);return el;};
function drawing(canvas,c){return canvas.querySelector(c.view==='plan'?'svg.cab-svg .plan-rot':'svg.cab-svg');}
function modelPoint(canvas,c,e){const svg=drawing(canvas,c),matrix=svg?.getScreenCTM();if(!matrix)return null;const pt=new DOMPoint(e.clientX,e.clientY).matrixTransform(matrix.inverse());return [pt.x,pt.y];}
function itemInfo(c,id){const w=c.D.walls.find(w=>w.items.some(it=>it.id===id));if(!w)return null;const p=E.layoutWall(w,c.D).find(p=>p.it.id===id);return p?{w,p,it:p.it}:null;}
function geometry(c,info){const {w,p,it}=info;if(c.view==='elev'){const lay=E.layoutWall(w,c.D),C=w.kind==='island'?Math.max(40,...lay.map(p=>p.y+p.h))+6:E.ceilingTop(w,c.D);return {width:{at:[p.x+p.w,C-p.y-p.h/2],axis:[1,0],key:'w',base:p.w},...(it.kind==='gap'||it.slope||p.top||it.stack&&it.auto!==false?{}:{height:{at:[p.x+p.w/2,C-p.y-p.h],axis:[0,-1],key:'h',base:p.h}})};}
 const f=E.wallFrames(c.D).get(w.id);if(!f)return {};return {width:{at:E.at(f,p.x+p.w,p.d/2),axis:f.u,key:'w',base:p.w},...(it.kind==='gap'?{}:{depth:{at:E.at(f,p.x+p.w/2,p.d),axis:f.n,key:'d',base:p.d}})};}
export function bindMeasuredInteraction(canvas,{context,place,edit,error,limits={w:[1,96],h:[1,120],d:[1,120]}}){
 let action=null,consumeClick=false;
 const valid=()=>{const c=context();return c?.D&&c.enabled&&['plan','elev'].includes(c.view)?c:null;};
 const validDrop=()=>{const c=context();return c?.D&&c.enabled&&['plan','elev','3d'].includes(c.view)?c:null;};
 function clear(){canvas.querySelector('[data-dimension-overlay]')?.remove();canvas.querySelector('[data-dimension-readout]')?.remove();canvas.classList.remove('studio-drop-target');}
 function readout(text){let el=canvas.querySelector('[data-dimension-readout]');if(!el){el=document.createElement('output');el.className='dimension-readout';el.dataset.dimensionReadout='';canvas.append(el);}el.textContent=text;}
 function decorate(){clear();const c=valid();if(!c||!c.selected)return;const info=itemInfo(c,c.selected),root=drawing(canvas,c);if(!info||!root||fixedCorner(info.it)||(c.view==='elev'&&info.w.id!==c.wall?.id))return;const matrix=root.getScreenCTM(),scale=Math.hypot(matrix?.a||1,matrix?.b||0)||1,r=Math.max(1,Math.min(18,8/scale));const handles=geometry(c,info),g=node('g',{'data-dimension-overlay':'','aria-label':'Drag handles to resize storage'});for(const [name,h] of Object.entries(handles)){const el=node('g',{'data-size-handle':name,'data-dim-key':h.key,'data-piece-id':info.it.id,role:'presentation',style:'cursor:'+(name==='height'?'ns-resize':name==='depth'?'move':'ew-resize')+';touch-action:none'});const title=node('title');title.textContent='Drag to change '+name+' (or enter the exact measurement in the editor)';el.append(title,node('circle',{cx:h.at[0],cy:h.at[1],r:r*1.65,fill:'#fff','fill-opacity':'0',stroke:'none'}),node('circle',{cx:h.at[0],cy:h.at[1],r,fill:'#fff',stroke:'#267b54','stroke-width':'2.5','vector-effect':'non-scaling-stroke'}),node('circle',{cx:h.at[0],cy:h.at[1],r:r*.38,fill:'#267b54','pointer-events':'none'}));g.append(el);}root.append(g);}
 function wallAt(c,q,e){if(c.view==='elev')return solid(c.wall)&&q[0]>=0&&q[0]<=c.wall.length?{w:c.wall,x:snap(q[0])}:null;const frames=E.wallFrames(c.D),hit=e.target.closest('[data-id]'),target=hit&&itemInfo(c,hit.dataset.id)?.w;const candidates=c.D.walls.filter(solid).map(w=>{const f=frames.get(w.id),d=[q[0]-f.p[0],q[1]-f.p[1]],x=scalar(d,f.u),dist=Math.abs(scalar(d,f.n));return{w,x,dist};}).filter(o=>o.x>=0&&o.x<=o.w.length&&o.dist<=42);const best=candidates.find(o=>o.w===target)||candidates.sort((a,b)=>a.dist-b.dist)[0];return best?{w:best.w,x:snap(best.x)}:null;}
 function targetAt(e){
   const c=validDrop();if(!c||e.target.closest?.('.drawing-navigation'))return null;
   if(c.view==='3d'){const hit=c.scene?.dropTarget(e.clientX,e.clientY);const w=hit&&c.D.walls.find(x=>x.id===hit.wallId);return solid(w)?{w,x:snap(hit.x)}:null;}
   const q=modelPoint(canvas,c,e);return q&&wallAt(c,q,e);
 }
 function clearDrop(){canvas.querySelector('[data-dimension-readout]')?.remove();canvas.classList.remove('studio-drop-target');}
 function previewDrop(e){
   const target=targetAt(e);canvas.classList.toggle('studio-drop-target',!!target);
   if(target)readout(`Drop on ${target.w.kind==='island'?'Island':'Wall '+target.w.name} · ${E.frac(target.x)}″`);
   else canvas.querySelector('[data-dimension-readout]')?.remove();
   return target;
 }
 function dropPreset(key,e){
   const target=targetAt(e);clearDrop();
   if(!target){error('Drop on a solid measured wall in the room.');return false;}
   place(target.w,key,target.x);return true;
 }
 const nativeType=e=>{const types=Array.from(e.dataTransfer?.types||[]);return types.includes('application/x-cmp-preset')||types.includes('text/plain');};
 canvas.addEventListener('dragover',e=>{if(!validDrop()||!nativeType(e))return;e.preventDefault();e.dataTransfer.dropEffect='copy';previewDrop(e);});
 canvas.addEventListener('dragleave',e=>{if(!(e.relatedTarget instanceof Node)||!canvas.contains(e.relatedTarget))clearDrop();});
 canvas.addEventListener('drop',e=>{if(!validDrop())return;const dt=e.dataTransfer,plain=dt?.getData('text/plain')||'',key=dt?.getData('application/x-cmp-preset')||(plain.startsWith('CMP_STORAGE:')?plain.slice(12):'');if(!key){clearDrop();return;}e.preventDefault();dropPreset(key,e);});
 canvas.addEventListener('pointerdown',e=>{const c=valid();if(!c||e.button!==0)return;const h=e.target.closest('[data-size-handle]'),hit=e.target.closest('svg [data-id]');const info=itemInfo(c,h?.dataset.pieceId||hit?.dataset.id);if(!info||fixedCorner(info.it)||c.view==='elev'&&c.wall?.id!==info.w.id)return;const q=modelPoint(canvas,c,e);if(!q)return;if(h){const dim=geometry(c,info)[h.dataset.sizeHandle];if(!dim)return;action={mode:'resize',id:e.pointerId,info,dim,q,view:c.view,moved:true};canvas.setPointerCapture(e.pointerId);readout(`${h.dataset.sizeHandle}: ${E.frac(dim.base)}″`);e.preventDefault();e.stopImmediatePropagation();return;}if(e.pointerType==='touch')return;const axis=c.view==='elev'?[1,0]:E.wallFrames(c.D).get(info.w.id)?.u;if(!axis)return;action={mode:'move',id:e.pointerId,info,dim:{axis,key:'x',base:info.p.x},q,view:c.view,start:[e.clientX,e.clientY],moved:false};},true);
 canvas.addEventListener('pointermove',e=>{const a=action,c=valid();if(!a||!c||a.id!==e.pointerId||a.view!==c.view)return;if(!a.moved&&Math.hypot(e.clientX-a.start[0],e.clientY-a.start[1])<5)return;if(!a.moved){a.moved=true;canvas.setPointerCapture(e.pointerId);}const q=modelPoint(canvas,c,e);if(!q)return;const newValue=snap(a.dim.base+scalar([q[0]-a.q[0],q[1]-a.q[1]],a.dim.axis));const range=a.mode==='move'?[0,Number(a.info.w.length)]:limits[a.dim.key];a.next=Math.max(range[0],Math.min(a.mode==='resize'&&a.dim.key==='w'?E.maxUnitWidth(a.info.it):range[1],newValue));if(a.mode==='resize'&&a.dim.key==='w'&&E.standardDrawer(a.info.it))a.next=E.CLOSET_DRAWER_WIDTHS.reduce((best,n)=>Math.abs(n-a.next)<Math.abs(best-a.next)?n:best);let label={w:'Width',h:'Height',d:'Depth',x:'From left'}[a.dim.key];readout(`${label}: ${E.frac(a.next)}″${a.next!==newValue?' (limit)':''}`);if(a.mode==='resize'){const h=canvas.querySelector(`[data-size-handle][data-dim-key=${a.dim.key}]`);if(h){const diff=a.next-a.dim.base;h.setAttribute('transform',`translate(${a.dim.axis[0]*diff} ${a.dim.axis[1]*diff})`);}}else {const root=drawing(canvas,c),f=c.view==='plan'?E.wallFrames(c.D).get(a.info.w.id):null;root?.querySelector('[data-move-guide]')?.remove();if(root){const svg=canvas.querySelector('svg.cab-svg'),vb=svg.viewBox.baseVal;const ends=f?[E.at(f,a.next,0),E.at(f,a.next,a.info.p.d)]:[[a.next,vb.y],[a.next,vb.y+vb.height]];root.append(node('line',{'data-move-guide':'',x1:ends[0][0],y1:ends[0][1],x2:ends[1][0],y2:ends[1][1],stroke:'#278456','stroke-width':'2','stroke-dasharray':'5 4','vector-effect':'non-scaling-stroke','pointer-events':'none'}));}}e.preventDefault();e.stopImmediatePropagation();},true);
 function finish(e,cancel=false){const a=action;if(!a||a.id!==e.pointerId)return;action=null;canvas.querySelector('[data-move-guide]')?.remove();canvas.querySelector('[data-dimension-readout]')?.remove();if(!a.moved)return;consumeClick=true;setTimeout(()=>consumeClick=false,0);e.preventDefault();e.stopImmediatePropagation();if(cancel||a.next===undefined){decorate();return;}edit(a.info.w,a.info.it,a.dim.key,a.next);}
 canvas.addEventListener('pointerup',e=>finish(e),true);canvas.addEventListener('pointercancel',e=>finish(e,true),true);canvas.addEventListener('click',e=>{if(consumeClick||e.target.closest('[data-size-handle]')){e.preventDefault();e.stopImmediatePropagation();}},true);
 return {decorate,previewDrop,dropPreset,clearDrop};
}

// Native dragging on a button can be swallowed by its nested SVG, Safari's
// data-transfer handling, or touch input. Use a measured pointer gesture
// inside the designer, preserving ordinary click-to-add and native DnD as
// a fallback. No item is added until the release lands on a valid wall.
export function bindCatalogDrag(root,canvas,interaction){
 let drag=null,suppress=false;
 const inside=(x,y)=>{const r=canvas.getBoundingClientRect();return x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom;};
 const point=e=>({clientX:e.clientX,clientY:e.clientY,target:document.elementFromPoint(e.clientX,e.clientY)||canvas});
 const cancel=()=>{if(!drag)return;drag.card.setAttribute('draggable','true');drag.ghost?.remove();interaction.clearDrop();drag=null;};
 root.addEventListener('pointerdown',e=>{
   const card=e.target.closest?.('[data-add][draggable="true"]');if(!card||e.button!==0)return;
   cancel();drag={card,key:card.dataset.add,id:e.pointerId,x:e.clientX,y:e.clientY,moved:false,ghost:null};
   // Prevent the browser from switching to its native drag halfway through
   // our in-page pointer gesture. Restored on every release/cancel.
   card.setAttribute('draggable','false');
 },true);
 document.addEventListener('pointermove',e=>{
   const a=drag;if(!a||e.pointerId!==a.id)return;
   if(!a.moved&&Math.hypot(e.clientX-a.x,e.clientY-a.y)<6)return;
   if(!a.moved){a.moved=true;a.ghost=document.createElement('div');a.ghost.className='catalog-drag-ghost';a.ghost.textContent=a.card.querySelector('b,strong')?.textContent||a.card.textContent.trim();document.body.append(a.ghost);try{a.card.setPointerCapture(e.pointerId);}catch{}}
   a.ghost.style.left=(e.clientX+12)+'px';a.ghost.style.top=(e.clientY+12)+'px';
   if(inside(e.clientX,e.clientY))interaction.previewDrop(point(e));else interaction.clearDrop();
   e.preventDefault();e.stopPropagation();
 },{capture:true,passive:false});
 document.addEventListener('pointerup',e=>{
   const a=drag;if(!a||e.pointerId!==a.id)return;
   const moved=a.moved,key=a.key,at=point(e),ok=inside(e.clientX,e.clientY);
   cancel();
   if(!moved)return;
   suppress=true;setTimeout(()=>suppress=false,0);e.preventDefault();e.stopPropagation();
   if(ok)interaction.dropPreset(key,at);
 },true);
 document.addEventListener('pointercancel',e=>{if(drag?.id===e.pointerId)cancel();},true);
 window.addEventListener('blur',cancel);
 root.addEventListener('click',e=>{if(suppress&&e.target.closest?.('[data-add]')){e.preventDefault();e.stopImmediatePropagation();}},true);
 root.addEventListener('dragstart',e=>{
   const card=e.target.closest?.('[data-add]');if(!card)return;
   if(drag){e.preventDefault();return;}
   if(!e.dataTransfer)return;
   e.dataTransfer.setData('text/plain','CMP_STORAGE:'+card.dataset.add);
   try{e.dataTransfer.setData('application/x-cmp-preset',card.dataset.add);}catch{}
   e.dataTransfer.effectAllowed='copy';
 });
 root.addEventListener('dragend',()=>interaction.clearDrop());
}


// Shared visible navigation controls. These adjust the view only, never the
// measured design. Stop their clicks at the pad so they do not select units.
export function navigationPad(host,{pan,zoom,reset,togglePan}){
 const pad=document.createElement('div');pad.className='drawing-navigation';pad.setAttribute('role','group');pad.setAttribute('aria-label','Drawing navigation');
 const title=document.createElement('span');title.className='drawing-nav-title';title.textContent='Move view';pad.append(title);
 const buttons=document.createElement('div');buttons.className='drawing-nav-buttons';pad.append(buttons);
 const button=(key,label,glyph,action,slot)=>{
   const b=document.createElement('button');b.type='button';b.dataset.nav=key;b.title=label;b.setAttribute('aria-label',label);b.textContent=glyph;b.style.gridArea=slot;
   b.addEventListener('click',e=>{e.stopPropagation();action(b);});buttons.append(b);return b;
 };
 button('up','Move drawing up','↑',()=>pan(0,-1),'up');
 button('left','Move drawing left','←',()=>pan(-1,0),'left');
 button('reset','Reset drawing view','⌂',reset,'reset');
 button('right','Move drawing right','→',()=>pan(1,0),'right');
 button('down','Move drawing down','↓',()=>pan(0,1),'down');
 button('zoom-out','Zoom out','−',()=>zoom(-1),'minus');
 button('zoom-in','Zoom in','+',()=>zoom(1),'plus');
 if(togglePan){const b=button('pan-mode','Toggle drag to pan','Pan',btn=>{const enabled=togglePan();btn.setAttribute('aria-pressed',String(enabled));btn.textContent=enabled?'Pan on':'Pan';},'mode');b.setAttribute('aria-pressed','false');}
 pad.addEventListener('pointerdown',e=>e.stopPropagation());pad.addEventListener('pointerup',e=>e.stopPropagation());host.append(pad);return pad;
}

// Reapply a two-dimensional zoom/pan across selection and measurement redraws.
// A changed wall or geometry bounds gets a fresh fit, so stale zoom cannot
// hide a different room. Coordinates always use the same SVG viewBox.
export function createSvgNavigator(host,onChange=()=>{}){
 let previous=null,svg=null,base=null,vb=null;
 function apply(){if(!svg||!vb)return;svg.setAttribute('viewBox',vb.join(' '));onChange();}
 function attach(key){
   svg=host.querySelector('svg.cab-svg');if(!svg)return;
   const vals=(svg.getAttribute('viewBox')||'').trim().split(/[,\s]+/).map(Number);
   if(vals.length!==4||!vals.every(Number.isFinite)||vals[2]<=0||vals[3]<=0)return;
   const signature=key+':'+vals.join(',');
   if(previous!==signature){base=vals;vb=[...base];previous=signature;}
   apply();
   navigationPad(host,{
     pan:(dx,dy)=>{vb[0]-=dx*vb[2]*.14;vb[1]-=dy*vb[3]*.14;apply();},
     zoom:dir=>{const z=dir>0?.8:1.25,scale=Math.max(.18,Math.min(1.5,vb[2]/base[2]*z)),w=base[2]*scale,h=base[3]*scale;vb=[vb[0]+(vb[2]-w)/2,vb[1]+(vb[3]-h)/2,w,h];apply();},
     reset:()=>{vb=[...base];apply();}
   });
 }
 return {attach};
}
