import * as E from './cab/engine.js';
import {plan,elevation,view3d} from './cab/draw.js';
import {measurementDetails} from './cab/measure-grid.js';
import * as L from './cab/looks.js';
import {bindMeasuredInteraction,bindCatalogDrag,createSvgNavigator} from './cab/resize.js';
import {PROJECTS,SHAPES,catalog,itemLabel,measure,makeRoom,updateWall,opening,obstacle,addUnit,editUnit,issues,usedOnWall,importDesign} from './model.js';
import {PHOTO_FEATURES,preparePhoto,scanPhotos,generatePhotoLayout,isPhotoTest,PHOTO_SECTIONS,photoPlans,steppedPhotoRoom,planLabel,photoGeometry,estimatedRoomValues,DETAIL_LABELS,REFERENCE_LABELS,roomWallOptions,preferredWall,detailDefaults,applyPhotoDetails} from './photo.js';
const $=id=>document.getElementById(id);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const f=v=>E.frac(Number(v));
const inch=v=>f(v)+'″';
const key='homeowner-planner-v1';
const PLANNER_RELEASE='2026-12-29-storage-mix-1';
const brand=document.body.dataset.brand||'Cabinet Maker Pro';
const review=document.body.dataset.review||'/contact/';
const labels=['Measure room','Add storage','Choose finishes','Review & share'];
let state={type:null,shape:null,D:null,wall:null,selected:null,step:0,view:'plan',grid:false,bridgeDismissed:[]};
let history=[],future=[],scene=null,drawVersion=0,openDoors=false,openDrawers=false,err='',localSaved=false,search='';
let pendingType=null,pendingShape=null;
let photoOpen=false,photoRooms=[],photoInspo=null,photoResult=null,photoBusy=false,photoConsent=false,photoMessage='',photoEpoch=0,photoFormDraft={};
function clearPhotos(){photoEpoch++;photoRooms=[];photoInspo=null;photoResult=null;photoBusy=false;photoConsent=false;photoMessage='';photoOpen=false;photoFormDraft={};}

try{
  const saved=JSON.parse(localStorage.getItem(key)||'null');
  if(saved?.D&&PROJECTS[saved.type]&&SHAPES[saved.shape]&&saved.D.walls?.length){
    state={...state,...saved,D:E.normalize(saved.D),step:Math.min(3,Math.max(0,Number(saved.step)||0)),view:'plan'};
    localSaved=true;
  }
}catch{}
const D=()=>state.D;
const activeWall=()=>D()?.walls.find(w=>w.id===state.wall)||D()?.walls.find(w=>w.kind!=='open')||D()?.walls[0];
const selected=()=>activeWall()?.items.find(i=>i.id===state.selected);
function persist(){
  try{if(D())localStorage.setItem(key,JSON.stringify({...state,selected:null}));else localStorage.removeItem(key);
    localSaved=!!D();$('save-status').textContent=D()?'Saved on this device':'Your private design';
  }catch{$('save-status').textContent='Not saved — download a copy';localSaved=false;}
}
const snapshot=()=>JSON.stringify(state);
function commit(fn){
  const prev=snapshot();
  try{fn();const prior=JSON.parse(prev).D;if(prior&&D()){E.syncCornerBridges(D());const conflict=E.closetPlacementError(prior,D(),{anyProject:true,manufacturingOnly:E.projectOf(D())!=='closet'&&!D().walls.some(w=>w.items.some(it=>it.upperFor))});if(conflict)throw Error(conflict+' Previous layout kept.');}err='';if(snapshot()!==prev){history.push(prev);if(history.length>40)history.shift();future=[];persist();}render();}
  catch(e){state=JSON.parse(prev);showError(e.message||'Check your measurements.');}
}
function undo(redo=false){
  const from=redo?future:history,to=redo?history:future;
  if(!from.length)return;to.push(snapshot());state=JSON.parse(from.pop());err='';persist();render();
}
function showError(message){err=message;const mix=$('storage-mix-tools')?.querySelector('.mix-result');if(mix&&/No additional .* fits/.test(message)){mix.textContent=message;mix.classList.add('error');}const el=$('error');if(el){el.textContent=message;el.hidden=false;el.focus();}else render();}
function go(step){state.step=step;if(step===0)state.view='plan';if(step===1&&state.view==='plan')state.view='elev';if(step===2){state.view='3d';state.selected=null;}if(step===3)state.selected=null;persist();render();if(innerWidth<=850)$('steps').scrollIntoView({block:'start'});}
const field=(label,name,value='',opts={})=>'<label class="field">'+esc(label)+'<input '+(opts.type?'type="'+opts.type+'" ':'')+'name="'+esc(name)+'" value="'+esc(value)+'" '+(opts.num?'inputmode="decimal" ':'')+(opts.required?'required ':'')+'autocomplete="off" '+(opts.placeholder?'placeholder="'+esc(opts.placeholder)+'" ':'')+'>'+ (opts.help?'<small>'+esc(opts.help)+'</small>':'')+'</label>';
const selectField=(label,name,options,value)=>'<label class="field">'+esc(label)+'<select name="'+esc(name)+'">'+options.map(([v,t])=>'<option value="'+esc(v)+'"'+(String(v)===String(value)?' selected':'')+'>'+esc(t)+'</option>').join('')+'</select></label>';
const btn=(text,act,cl='secondary',extra='')=>'<button type="button" data-act="'+act+'" class="'+cl+'" '+extra+'>'+esc(text)+'</button>';
const next=(label,step)=>'<button class="primary wide" type="button" data-step="'+step+'">'+esc(label)+' →</button>';
const error=()=>'<p id="error" class="error" role="alert" tabindex="-1"'+(!err?' hidden':'')+'>'+esc(err)+'</p>';
const measureHelp='<p class="help">Measure the finished inside wall, not the framing. Enter inches (96, 95 7/8) or feet and inches (8\' 0"). Accepted to 1/16″. Measure twice at floor, middle and ceiling; use the smallest actual clear dimension.</p>';
function icon(kind){
  const box='<rect x="15" y="5" width="34" height="50" rx="2" fill="#f5f3eb" stroke="#365548" stroke-width="2"/>';
  let inner='';
  if(/double|long/.test(kind))inner='<path d="M18 14h28M18 22h28'+(kind.includes('double')?'M18 37h28M18 45h28':'')+'" stroke="#45685a" stroke-width="2"/><path d="M29 24l-7 5v3h19v-3l-7-5" fill="none" stroke="#ae895c" stroke-width="1.5"/>';
  else if(/drawer/.test(kind))inner='<path d="M15 31h34M15 39h34M15 47h34M28 35h8M28 43h8M28 51h8M16 19h32" stroke="#365548" stroke-width="1.5"/>';
  else if(/shelf|shelves|shoe|pan|open|cleat/.test(kind))inner='<path d="M15 15h34M15 25h34M15 35h34M15 45h34" stroke="#365548" stroke-width="1.8"/>';
  else if(/range|hood|dw|fridge/.test(kind))inner='<rect x="19" y="11" width="26" height="26" rx="2" fill="#dce2dd" stroke="#45685a"/><path d="M23 43h18M44 17v10" stroke="#365548" stroke-width="2"/>';
  else inner='<path d="M32 6v49M28 25v8M36 25v8" stroke="#365548" stroke-width="1.7"/>';
  return '<svg viewBox="0 0 64 60" aria-hidden="true">'+box+inner+'</svg>';
}
function shapeIcon(shape){
  const paths={single:'M8 14H63',reach:'M10 47V12H62V47',l:'M10 48V12H62',u:'M10 48V12H62V48',galley:'M10 12H62M10 48H62',rect:'M10 12H62V48H40M27 48H10Z',custom:'M10 48V12H40L62 30V48'};
  return '<svg viewBox="0 0 72 60" aria-hidden="true"><path d="'+paths[shape]+'" stroke="#365548" fill="none" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
}
function choiceCards(){return Object.entries(PROJECTS).map(([k,t])=>'<button class="choice '+(pendingType===k?'selected':'')+'" type="button" data-project="'+k+'" aria-pressed="'+(pendingType===k)+'">'+icon(k==='closet'?'cl-double':k==='pantry'?'pan-tall':'base-doors')+'<span><strong>'+esc(t.label)+'</strong><small>'+esc(t.description)+'</small></span></button>').join('');}
function photoStart(){
  if(!photoOpen)return '<section class="photo-card"><div class="photo-title"><span class="eyebrow">PHOTO-ASSISTED DESIGN</span><h3>Start with a photo</h3><p class="help">See a suggested layout from your closet photo, then fit it to your room.</p></div>'+btn('Design from photos','photo-open','primary wide')+'</section>';
  const previews=(urls,label)=>urls.length?'<div class="photo-previews">'+urls.map((url,i)=>'<figure><img src="'+esc(url)+'" alt="'+esc(label)+' '+(i+1)+'"><figcaption>'+esc(label)+' '+(i+1)+'</figcaption></figure>').join('')+'</div>':'';
  if(!photoResult)return '<section class="photo-card photo-flow"><div class="photo-title"><span class="eyebrow">STEP 1 OF 2 · PHOTOS</span>'+(isPhotoTest()?'<p class="notice"><strong>Private testing: unlimited scans</strong></p>':'')+'<h3>Show us your closet</h3><p class="help">Take pictures from the doorway and each side. We’ll suggest actual storage bays and a finish.</p></div>'+
    '<label class="photo-drop"><strong>📷 '+(photoRooms.length?'Replace closet photos':'Choose closet photos')+'</strong><small>1–3 pictures · JPEG, PNG or WebP</small><input aria-label="Choose closet photos" id="photo-rooms" type="file" accept="image/*" multiple '+(photoBusy?'disabled':'')+'></label>'+previews(photoRooms,'Room')+
    '<details class="option"><summary>Optional: add an inspiration photo</summary><label class="field">Preferred style<input id="photo-inspo" type="file" accept="image/*" '+(photoBusy?'disabled':'')+'></label>'+previews(photoInspo?[photoInspo]:[],'Inspiration')+'</details>'+
    '<label class="photo-confirm"><input id="photo-consent" type="checkbox" '+(photoConsent?'checked':'')+' '+(photoBusy?'disabled':'')+'><span>I agree to send resized photos to Cloudflare AI for this analysis. I have permission to use them and removed sensitive details. Photos are not stored.</span></label>'+
    '<button data-act="photo-scan" class="primary wide photo-main" type="button" '+(photoRooms.length&&photoConsent&&!photoBusy?'':'disabled')+'>'+(photoBusy?'Analyzing photos…':'Analyze photos &amp; preview design →')+'</button>'+
    (photoMessage?'<p class="notice" role="status">'+esc(photoMessage)+'</p>':'')+btn('Back to manual design','photo-clear','link-btn',photoBusy?'disabled':'')+'</section>';
  const p=photoResult,sh=SHAPES[pendingShape],shapeChoices=[['','Choose a room shape'],...Object.entries(SHAPES).map(([k,v])=>[k,k==='u'?'Walk-in (3 walls, U-shaped)':v.label])],g=photoGeometry(p.geometry),est=estimatedRoomValues(pendingShape,g),pv=(k,v)=>Object.hasOwn(photoFormDraft,k)?photoFormDraft[k]:v,dims=k=>(g.dimensions[k]===null?'Assumed example':'AI estimate');
  const details=g.details.length?'<section class="photo-details"><h4>Architecture detected in the photo</h4><p class="help">These features are incorporated in the 3D room, including wall bump-outs. Edit or remove anything incorrect. Positions and sizes are estimates unless verified.</p>'+g.details.map((o,i)=>{const v=detailDefaults(o,est.ceiling),wi=Number(preferredWall(pendingShape,o.wall)),len=sh?sh.walls(est)[wi]||est.width:est.width;v.start=o.anchor==='right'?Math.max(0,Math.round(len-v.width)):o.anchor==='left'?0:Math.round(Math.max(0,Math.min(len-v.width,len*v.start/100)));const slider=(label,k,min,max)=>'<label class="photo-slider"><span>'+esc(label)+' <output id="photo-value-'+k+'-'+i+'">'+esc(pv('detail-'+k+'-'+i,v[k]))+'″</output></span><input type="range" min="'+min+'" max="'+max+'" step="1" value="'+esc(pv('detail-'+k+'-'+i,v[k]))+'" data-photo-range="detail-'+k+'-'+i+'"></label>';const review=o.needsReview?'<p class="error">This protrusion is unusually wide or uncertain. Compare its outline to the photo before including it.</p>'+selectField('Confirm this feature','detail-review-'+i,[['','Review before generating'],['keep','Yes, keep the bump-out'],['exclude','No, this is a wall/cabinet, not a bump-out']],pv('detail-review-'+i,'')):'';return '<details class="option" open><summary>'+esc(DETAIL_LABELS[o.type])+(o.anchor==='right'||o.anchor==='left'?' · rear '+esc(o.anchor)+' edge':'')+' · '+(o.confidence==='seen'?'visible':'possible')+'</summary>'+review+'<label class="photo-confirm"><input name="detail-use-'+i+'" type="checkbox" '+(photoFormDraft['detail-use-'+i]==='off'?'':'checked')+'><span>Include in layout</span></label>'+selectField('Wall','detail-wall-'+i,roomWallOptions(pendingShape),pv('detail-wall-'+i,preferredWall(pendingShape,o.wall)))+(o.type==='chase'?'<div class="photo-sliders">'+slider('Position','start',0,Math.max(1,Math.floor(len)))+slider('Bump-out width','width',1,Math.max(1,Math.floor(len)))+slider('Projection into room','depth',1,Math.min(96,Math.max(1,est.depth)))+'</div>':'')+'<div class="grid2">'+field('From left (in)','detail-start-'+i,pv('detail-start-'+i,v.start),{num:true})+field('Width (in)', 'detail-width-'+i,pv('detail-width-'+i,v.width),{num:true})+field('Depth into room (in)','detail-depth-'+i,pv('detail-depth-'+i,v.depth),{num:true})+field('Height (in)','detail-height-'+i,pv('detail-height-'+i,v.height),{num:true})+field('Height above floor (in)','detail-elev-'+i,pv('detail-elev-'+i,v.elev),{num:true})+'</div></details>';}).join('')+'</section>':'<p class="help">No distinct structural feature was identified. Look for missed bump-outs, doors, vents and windows before verifying.</p>';
  return '<section class="photo-card photo-flow"><span class="eyebrow">STEP 2 OF 2 · PHOTO ESTIMATES</span><h3>Your estimated room &amp; layout</h3><p class="notice" role="status"><strong>✓ Photos analyzed.</strong> Approximate dimensions use '+esc(REFERENCE_LABELS[g.reference].toLowerCase())+' for rough scale. All values are editable. Unknown dimensions use labeled example values. These are not field measurements.</p>'+(g.cameraView==='inside_aisle'&&p.shape==='u'?'<p class="notice"><strong>Walk-in inferred from perspective:</strong> The camera looks down an aisle between two long side walls toward the rear wall.</p>':'')+(g.adjustedGalley?'<p class="notice"><strong>Room shape corrected:</strong> The AI suggested facing walls with a walkway too narrow for two storage rows. A reach-in layout is suggested instead. Confirm the room shape.</p>':'')+(p.plans?.length?'<p class="photo-inline-result"><strong>Storage observed in your photo:</strong> '+esc(p.plans[0].sections.map(x=>PHOTO_SECTIONS[x.kind]).join(' → '))+'</p>':'')+
    '<form id="photo-create-room">'+selectField('Room layout (AI suggests '+(p.shape?SHAPES[p.shape].label:'unknown')+')','photo-shape',shapeChoices,pendingShape||'')+(sh?'<div class="grid2">'+sh.fields.map(([k,l])=>field(l,k,pv(k,est[k]),{num:true,required:true,help:dims(k)})).join('')+field('Ceiling height','ceiling',pv('ceiling',est.ceiling),{num:true,required:true,help:dims('ceiling')})+'</div>':'')+
    (sh?details+btn('+ Add a missing bump-out','photo-add-bump','secondary wide'):'')+
    selectField('Finish', 'finish', [['','Keep default'],...L.FINISHES.map(x=>[x.key,x.label])],pv('finish',p.finish||''))+
    selectField('Other openings or obstacles?', 'opening-status', [['clear','Use detected features & generate'],['review','Add or review additional features first']],pv('opening-status','clear'))+
    '<p class="help">This makes an estimated concept, including only the features you choose to keep. Verify every real measurement in Measure room later before it can be marked verified.</p><button class="primary wide photo-main" type="submit" '+(sh?'':'disabled')+'>Generate my 3D closet →</button></form><div class="actions">'+btn('Try different photos','photo-retry','secondary')+btn('Back to manual design','photo-clear','link-btn')+'</div></section>';
}
function photoConcept(){
  if(!photoResult)return '<div class="placeholder photo-placeholder">'+(photoRooms.length?'<img src="'+esc(photoRooms[0])+'" alt="Selected closet photo"><h3>Photo selected</h3><p class="help">Give permission and select Analyze photos to see the suggested layout.</p>':shapeIcon('rect')+'<h3>Upload a closet photo.</h3><p class="help">We’ll show the storage arrangement recognized or suggested from your pictures here.</p>')+'</div>';
  const plans=photoPlans(photoResult.plans),g=photoGeometry(photoResult.geometry);
  let footprint='';
  try{
    if(SHAPES[pendingShape]){
      const form=$('photo-create-room'),v=form?Object.fromEntries(new FormData(form)):estimatedRoomValues(pendingShape,g);
      const d=makeRoom('closet',pendingShape,v,v.ceiling);if(pendingShape==='u'||pendingShape==='reach')d.planRot=270;
      for(let i=0;i<g.details.length;i++){if(v['detail-use-'+i]==='on'&&v['detail-review-'+i]!=='exclude')v['detail-review-'+i]='keep';}
      applyPhotoDetails(d,pendingShape,g,v,false);
      footprint='<section class="estimated-floor-plan"><h4>Estimated floor plan — review wall protrusions</h4>'+plan(d).svg+'</section>';
    }
  }catch{}

  return '<div class="photo-concept"><span class="eyebrow">AI DESIGN CONCEPT · NOT TO SCALE</span><h3>Storage observed in your photos</h3><p class="help">These are observations, not measured dimensions. Auto-fill prioritizes double hanging, shoe towers and long hanging; drawers and doors are used only in larger closets.</p>'+(g.details.length?'<p class="notice"><b>Architecture identified:</b> '+esc(g.details.map(o=>DETAIL_LABELS[o.type]+' ('+o.wall+' wall)').join(' · '))+'</p>':'')+
    (photoRooms.length?'<div class="photo-compare"><figure><img src="'+esc(photoRooms[0])+'" alt="Original uploaded closet photo"><figcaption>Original photo · compare the wall geometry</figcaption></figure>'+footprint+'</div>':footprint)+
    (plans.length?plans.map(p=>'<section class="concept-run"><h4>'+esc(planLabel(p))+'</h4><div class="concept-bays">'+p.sections.map(x=>'<div class="concept-bay" style="flex:'+x.weight+'">'+icon(x.kind)+'<strong>'+esc(PHOTO_SECTIONS[x.kind])+'</strong></div>').join('')+'</div></section>').join(''):'<p class="notice">The photo did not show enough detail for a specific storage layout. A measured starter design is available, or try a clearer photo.</p>')+'</div>';
}
function defaultPhotoAssignments(d,shape,p){
  const plans=photoPlans(p?.plans),preferred=plans.find(x=>x.inspiration)||plans[0];
  const primary=shape==='reach'?d.walls[1]:d.walls.filter(w=>w.kind==='wall').sort((a,b)=>b.length-a.length)[0];
  return Object.fromEntries(d.walls.map(w=>[w.id,preferred&&primary===w?String(preferred.source):'auto']));
}
function applyPhotoDesign(values,assignments=null){
  if(!state.photo||values.confirmed!=='on')throw Error('Review the room geometry before generating.');
  const p=state.photo,r=generatePhotoLayout(D(),state.shape,{priority:values.priority||p.priority,finish:values.finish??p.finish,plans:p.plans,estimated:state.photoEstimated===true,assignments:assignments||defaultPhotoAssignments(D(),state.shape,p)});
  state.D=r.design;state.shape=r.shape||state.shape;state.photoGenerated=true;state.photoSummary={photoCount:r.photoCount,count:r.count,skipped:r.skipped,skippedSections:r.skippedSections,optimization:r.optimization};state.step=1;state.view='3d';state.selected=null;
}
function photoReview(){
  if(!state.photo||state.type!=='closet'||D().walls.some(w=>w.items.length))return '';
  const p=state.photo,plans=photoPlans(p.plans),primary=state.shape==='reach'?D().walls[1]:D().walls.filter(w=>w.kind==='wall').sort((a,b)=>b.length-a.length)[0];
  const preferred=plans.find(p=>p.inspiration)||plans[0];
  const choices=[['auto','Auto storage mix'],...plans.map(p=>[String(p.source),planLabel(p)+' — '+p.sections.map(q=>PHOTO_SECTIONS[q.kind]).join(', ')]),['skip','Leave empty']];
  const mapping=plans.length?'<h4>Choose which photo to use on each wall</h4><p class="help">Match the picture to the measured wall letter in the floor plan. Each run is sized to fit that wall, left to right.</p>'+D().walls.filter(w=>w.kind==='wall'&&(state.shape!=='reach'||w===D().walls[1])).map(w=>selectField('Wall '+w.name+' · '+inch(w.length),'photo-wall-'+w.id,choices,w===primary&&preferred?String(preferred.source):'auto')).join(''):'';
  return '<section class="photo-card"><h3>Generate the photo-assisted design</h3><p class="help">Check all room dimensions and use the controls above to add each door, window, vent or obstacle. The layout attempts to fit storage around those features without collisions.</p>'+
    Object.entries(PHOTO_FEATURES).filter(([k])=>p.features?.[k]==='seen'||p.features?.[k]==='uncertain').map(([k,label])=>'<p class="help">Check: '+esc(label)+'</p>').join('')+
    '<form id="photo-generate">'+'<p class="help">Auto-fill uses double hang, shoe towers, then long hang. Drawer and door sections are reserved for larger closets.</p>'+selectField('Finish suggestion','finish',[['','Keep current finish'],...L.FINISHES.map(x=>[x.key,x.label])],p.finish||'')+mapping+
    '<label class="photo-confirm"><input name="confirmed" type="checkbox" required><span>I reviewed the room dimensions and recorded all known openings and obstructions. I understand unverified geometry is approximate.</span></label><button class="primary wide" type="submit">Generate editable 3D design →</button></form></section>';
}
async function setPhotos(input){
  const epoch=photoEpoch;const files=[...input.files];if(!files.length)return;
  if(input.id==='photo-rooms'&&files.length>3){photoMessage='Choose up to three room photos.';renderControls();return;}
  photoBusy=true;photoMessage='Preparing photos…';photoResult=null;render();
  try{const urls=await Promise.all(files.map(preparePhoto));if(epoch!==photoEpoch)return;if(input.id==='photo-rooms')photoRooms=urls;else photoInspo=urls[0];photoMessage='Ready to analyze.';}
  catch(e){if(epoch===photoEpoch)photoMessage=e.message;}
  finally{if(epoch===photoEpoch){photoBusy=false;render();}}
}
async function analyzePhotos(){
  if(!photoRooms.length||!photoConsent||photoBusy)return;
  const epoch=photoEpoch;photoBusy=true;photoMessage='Looking at the room and storage…';render();
  try{const r=await scanPhotos(photoRooms,photoInspo);if(epoch!==photoEpoch||D())return;photoResult=r;pendingType='closet';pendingShape=r.shape||'single';photoMessage='Review the suggestions, choose your layout and enter actual measurements.';}
  catch(e){if(epoch===photoEpoch)photoMessage=e.message;}
  finally{if(epoch===photoEpoch){photoBusy=false;render();}}
}
function initialRoom(){
  if(photoOpen)return '<h2>Design from photos</h2>'+error()+photoStart();
  const sh=SHAPES[pendingShape];
  return '<h2>What are you designing?</h2><p class="help">Start with one space. You can create a new design any time.</p>'+photoStart()+'<label class="file-label">Open a saved design file<input type="file" id="import-file" accept="application/json,.json"></label>'+error()+'<div class="cards">'+choiceCards()+'</div>'+(pendingType?'<h3>Choose the room layout</h3><div class="shapes">'+Object.entries(SHAPES).filter(([k])=>pendingType==='closet'||k!=='reach').map(([k,s])=>'<button class="shape '+(pendingShape===k?'selected':'')+'" data-shape="'+k+'" aria-pressed="'+(pendingShape===k)+'" type="button">'+shapeIcon(k)+'<strong>'+esc(k==='rect'&&pendingType==='cabinet'?'Rectangle':s.label)+'</strong></button>').join('')+'</div>':'')+(sh?'<form id="create-room"><h3>Enter actual measurements</h3>'+measureHelp+'<div class="grid2">'+sh.fields.map(([k,l])=>field(l,k,'',{num:true,required:true,placeholder:'e.g. 96'})).join('')+field('Ceiling height','ceiling','',{num:true,required:true,placeholder:'e.g. 96'})+'</div><button class="primary wide" type="submit">Create my room →</button><p class="help">Not sure yet? '+btn('Try an example','example','link-btn')+'</p></form>':'');
}
const wallTabs=()=>'<div class="wall-tabs" aria-label="Select wall">'+D().walls.map(w=>'<button type="button" data-wall="'+esc(w.id)+'" aria-pressed="'+(activeWall()?.id===w.id)+'">'+esc(w.kind==='island'?'Island':w.kind==='open'?'Open side '+w.name:'Wall '+w.name)+'</button>').join('')+'</div>';
function roomControls(){
  const d=D(),w=activeWall();
  const custom=state.shape==='custom',editing=w.obstacles.find(o=>o.id===state.editObstacle);
  return '<h2>Measure your room</h2>'+(state.photo&&!state.photoGenerated?'<p class="notice"><strong>Photos analyzed and geometry ready to review.</strong> Add all doors and obstructions below, then select <a href="#photo-generate">Generate editable 3D design ↓</a>.</p>':'')+(state.example?'<p class="notice"><strong>Estimated dimensions — not verified.</strong> Replace all estimates and confirm real geometry before fabrication.</p>':'')+measureHelp+error()+'<form id="wall-form"><div class="grid2">'+field('Ceiling height','ceiling',f(d.ceiling),{num:true,required:true})+d.walls.map(v=>field(v.kind==='island'?'Island length':'Wall '+v.name+(v.kind==='open'?' (open side)':''),'wall-'+v.id,f(v.length),{num:true,required:true})).join('')+'</div>'+((state.shape==='rect'||state.shape==='reach')?'<p class="help">Parallel paired walls must match for this layout. If they differ, use Custom walls.</p>':'')+(state.photoEstimated?'<label class="photo-confirm"><input name="verified" type="checkbox"><span>I physically verified every wall and ceiling, doorway, window and bump-out dimensions and corrected their geometry.</span></label>':'')+'<button class="secondary wide" type="submit">Update dimensions</button></form>'+(custom?'<h3>Custom corners</h3>'+wallTabs()+'<form id="angle-form"><div class="grid2">'+selectField('Turn after wall','corner',[['right','Right / inside'],['left','Left / outside']],w.corner)+field('Corner angle (degrees)','angle',w.angle??90,{num:true,required:true})+'</div><button class="secondary" type="submit">Update corner</button></form>'+btn('+ Add a wall','add-wall','secondary'):'')+(state.type==='cabinet'?'<div class="actions">'+btn('+ Add island','add-island','secondary')+'</div>':'')+(w.kind==='island'?'<form id="island-form"><h3>Island position</h3><div class="grid3">'+field('Across from wall A start','x',f(w.x),{num:true,required:true})+field('Into room','y',f(w.y),{num:true,required:true})+field('Rotation (°)','rot',w.rot,{num:true,required:true})+'</div><button type="submit" class="secondary">Move island</button></form>':'')+'<h3>Doors, windows & obstructions</h3>'+wallTabs()+(w.kind!=='wall'?'<p class="help">Choose a solid wall to add openings.</p>':
  (w.openings.map(o=>'<div class="item"><div><strong>'+esc(o.type)+'</strong><small> '+inch(o.width)+' wide · at '+inch(o.from)+'</small></div>'+btn('Remove','remove-opening','link-btn','data-id="'+esc(o.id)+'"')+'</div>').join(''))+
  (w.obstacles.map(o=>'<div class="item"><div><strong>'+esc(DETAIL_LABELS[o.type]||o.type)+'</strong><small> '+inch(o.width)+' W × '+inch(o.depth)+' D · at '+inch(o.from)+'</small></div>'+btn('Edit','edit-obstacle','link-btn','data-id="'+esc(o.id)+'"')+btn('Remove','remove-obstacle','link-btn','data-id="'+esc(o.id)+'"')+'</div>').join(''))+
  '<details class="option"><summary>+ Add door or window</summary><form id="opening-form">'+selectField('Type','type',[['door','Door'],['window','Window'],['opening','Open doorway']],'door')+'<div class="grid2">'+field('From left','from','',{num:true,required:true})+field('Width','width','',{num:true,required:true})+field('Height','height','',{num:true,required:true})+field('Sill from floor (window only)','sill','0',{num:true})+'</div>'+selectField('Door hinge','hinge',[['L','Left'],['R','Right']],'L')+'<button class="secondary wide" type="submit">Add opening</button></form></details>'+
  '<details class="option" '+(editing?'open':'')+'><summary>'+(editing?'Edit obstruction':'+ Add obstruction / bump-out')+'</summary><form id="obstacle-form">'+selectField('Type','type',[['outlet','Outlet'],['switch','Wall switch'],['vent','Vent'],['plumbing','Plumbing'],['soffit','Soffit'],['chase','Wall bump-out / pipe chase'],['other','Other']],editing?.type||'chase')+'<div class="grid2">'+field('From left','from',editing?f(editing.from):'',{num:true,required:true})+field('Width','width',editing?f(editing.width):'',{num:true,required:true})+field('Height','height',editing?f(editing.height):f(d.ceiling),{num:true,required:true})+field('Height from floor','elev',editing?f(editing.elev):'0',{num:true,required:true})+field('Depth into room','depth',editing?f(editing.depth):'6',{num:true,required:true})+'</div><button class="secondary wide" type="submit">'+(editing?'Save obstruction':'Add obstruction')+'</button></form></details>')+photoReview()+'<div class="actions">'+next('Add storage',1)+btn('Change room shape','restart','link-btn')+btn('New design from photos','photo-new','link-btn')+'</div>';
}
function upperTrimCard(w,d,it){
  const T={...E.TRIM_DEFAULTS,...d.trim},l=L.lookOf(d);
  const trimDim=(k,label)=>'<label class="field">'+esc(label)+'<input inputmode="decimal" data-quick-trim="'+k+'" value="'+esc(f(T[k]))+'"></label>';
  const opts=(k,values,cur)=>'<select data-quick-trim="'+k+'">'+values.map(([x,t])=>'<option value="'+esc(x)+'" '+(x===cur?'selected':'')+'>'+esc(t)+'</option>').join('')+'</select>';
  return '<details class="notice upper-trim-card" data-upper-trim '+(state.upperTrimOpen?'open':'')+'><summary>Add uppers, crown &amp; baseboard</summary><div class="upper-trim-fields"><label class="field">Upper cabinet style<select data-quick-upper-style><option value="doors">Doors</option><option value="open">Open shelf</option><option value="glass">Glass doors</option></select></label><div class="actions">'+btn('Add uppers to this wall','quick-upper-wall','primary compact',E.upperSourceCount(w,d)?'':'disabled')+btn('Above selected unit','quick-upper-one','secondary compact',it&&E.upperSourceCount(w,d,it.id)?'':'disabled')+'</div><p class="help">Automatically fits the space above straight sections or wall cabinets, leaving room for crown. Needs at least 6″ of space.</p>'+
  '<label><input type="checkbox" data-quick-trim="baseboard" '+(T.baseboard?'checked':'')+'> Baseboard along exposed walls</label><br><label><input type="checkbox" data-quick-trim="cabBase" '+(T.cabBase?'checked':'')+'> Base molding across cabinet toe kicks</label>'+
  (T.baseboard||T.cabBase?trimDim('baseH','Baseboard height (inches)'):'')+
  '<label class="field">Crown molding'+opts('crown',E.CROWNS,T.crown)+'</label>'+
  (['cabinets','both'].includes(T.crown)?trimDim('cabCrownH','Cabinet crown height (inches)'):'')+
  (['ceiling','both'].includes(T.crown)?trimDim('crownH','Ceiling crown height (inches)'):'')+
  '<label class="field">Trim finish<select data-quick-trim-finish>'+L.TRIMS.map(x=>'<option value="'+esc(x.key)+'" '+(l.trim===x.key?'selected':'')+'>'+esc(x.label)+'</option>').join('')+'</select></label><p class="help">Trim applies to the room. Cabinet base molding fits the existing toe height and is omitted from floating sections.</p></div></details>';
}
function doorQuickControls(it,d){
  const modes=E.quickDoorModes(it,d);if(modes.length<2)return '';
  const mode=E.quickDoorMode(it,d),on=mode!=='none',single=Number(it.doors||0)===1||(!it.doors&&it.w<=24);
  const options=(key,values,cur,label)=>'<label class="field">'+esc(label)+'<select '+key+'>'+values.map(([v,l])=>'<option value="'+esc(v)+'" '+(String(v)===String(cur)?'selected':'')+'>'+esc(l)+'</option>').join('')+'</select></label>';
  return '<section class="quick-doors"><h4>Cabinet doors</h4>'+btn(on?'Remove doors':'Add doors','toggle-unit-doors',on?'secondary wide':'primary wide')+
    (on?'<div class="grid2">'+options('data-quick-door-mode',modes.filter(([k])=>k!=='none'),mode,'Door coverage')+options('data-quick-door-count',E.slides(it)?[['','Auto'],['2','Two sliding doors'],['3','Three sliding doors']]:[['','Auto'],['1','Single door'],['2','Pair of doors']],it.doors||'','Door count')+(single&&!E.slides(it)?options('data-quick-door-hinge',[['L','Hinge left'],['R','Hinge right']],it.hinge||'L','Door swing'):'')+'</div><p class="help">Handles automatically sit opposite the hinge at a reachable height.</p>':'<p class="help">Keep shelves and hanging space open, or enclose them without changing the unit.</p>')+'</section>';
}
function storageControls(){
  const d=D(),w=activeWall(),it=selected(),list=PROJECTS[state.type].keys;
  const unitCount=d.walls.reduce((n,w)=>n+w.items.length,0);
  let palette=list.map(k=>catalog.get(k)).filter(Boolean);
  const canRefit=state.photoGenerated&&state.photo&&state.shape==='u'&&!!steppedPhotoRoom({...d,walls:d.walls.map(w=>({...w,items:[]}))},state.shape);
  return '<h2>Add your storage</h2><p class="help">Drag pieces onto a wall or tap to add. Auto-fit sections are 12–36″ wide. You may manually size a smaller section. Closet drawers come in 24″, 28″ and 30″ section widths. Select a piece to resize it or enter exact dimensions below. '+(state.photoEstimated?'The drawing uses approximate photo geometry.':'The drawing uses actual measurements.')+'</p>'+(state.photoGenerated?'<p class="notice">Photo-assisted '+(state.photoEstimated?'estimated concept':'draft')+': '+Number(state.photoSummary?.count||d.walls.flatMap(w=>w.items).filter(E.storageUnit).length)+' storage sections fitted.'+(state.photoSummary?.skipped?' '+Number(state.photoSummary.skipped)+' walls left open for manual placement.':'')+(state.photoSummary?.skippedSections?' '+Number(state.photoSummary.skippedSections)+' suggested sections did not fit.':'')+(d.photoStepped?' The full-height bump-out is drawn as editable wall faces.':'')+(state.photoSummary?.optimization?.joinedCorner?' A continuous L shelf uses the corner so the adjacent run remains accessible.':'')+' You can edit all pieces.</p>':'')+(state.type==='closet'?'<div class="notice"><strong>Optimize the entire closet</strong><p class="help">Compare wall arrangements, usable corner shelves and access clearance. Double hang, shoe towers and long hang first; 12–36″ sections only. Rebuild storage; Undo restores your layout.</p>'+((state.photoSummary?.optimization||state.layoutOptimization)?'<p class="help">Last optimization compared '+Number((state.photoSummary?.optimization||state.layoutOptimization).evaluated)+' valid arrangements and fitted '+inch((state.photoSummary?.optimization||state.layoutOptimization).frontage)+' of usable storage run.</p>':'')+(state.photoGenerated&&d.walls.flatMap(w=>w.items).some(it=>E.storageUnit(it)&&it.w<12)?'<p class="error">This saved layout includes a section under 12″. Optimize to apply the current automatic sizing rules.</p>':'')+btn('Optimize storage','refill-photo-storage','secondary wide')+'</div>':'')+(canRefit?'<div class="notice"><strong>Use the bump-out face for shelving</strong><p class="help">Rebuild this photo layout around the actual stepped wall, including usable corner storage. Your current design can be restored with Undo.</p>'+btn('Refit bump-out corner','refit-photo-corner','secondary wide')+'</div>':'')+error()+wallTabs()+(w.kind==='open' ?'<p class="notice">This is an open side. Choose a solid wall.</p>':'<div class="notice"><strong>'+esc(w.kind==='island'?'Island':'Wall '+w.name)+' · '+inch(w.length)+'</strong><br>'+(state.type==='closet'?['lower']:['lower','upper']).map((r,i)=>{const a=usedOnWall(w,d,r);return (i?'Upper':state.type==='closet'?'Closet':'Floor')+' row: '+(a.remaining<0?inch(-a.remaining)+' over':inch(a.remaining)+' unoccupied at right')}).join(' · ')+'</div>'+
  upperTrimCard(w,d,it)+
  (state.type==='closet'?E.cornerBridgeOptions(d).filter(o=>o.a===w||o.b===w).map(o=>'<section class="notice"><h3>Corner '+esc(o.a.name)+' / '+esc(o.b.name)+'</h3><p class="help">10″ minimum clearance between the units. '+(o.shelf?'Top bridge shelf added.':'Add a bridge shelf across the open space at the top?')+'</p><p class="help">'+(o.paired?'Two measured shelf pieces':inch(o.w)+' wide × '+inch(o.d)+' deep')+' · '+inch(o.top)+' above floor. Verify shelf support with your installer.</p><label><input type="checkbox" data-corner-bridge="'+esc(o.wall.id)+'" data-hand="'+o.hand+'" '+(o.shelf?'checked':'')+'> Add top bridge shelf (optional)</label></section>').join(''):'')+
  (state.type==='closet'?'<div class="notice closet-mount"><h3>Closet mounting</h3>'+selectField('System type','closet-mount',[['floor','Floor mount'],['wall','Wall mount (floating)']],E.closetMountOf(d))+(E.closetMountOf(d)==='wall'?field('Clearance above finished floor (inches)','closet-clearance',f(E.closetClearanceOf(d)),{num:true,required:true,help:'Panel sections float at this clearance with no toe kick. Their top shelf stays at its finished-floor height. Verify the supporting wall with your installer.'}):'<p class="help">Panels sit on the floor.</p>')+field('Top shelf above finished floor (inches)','closet-top',f(E.closetTopHeightOf(d)),{num:true,required:true,help:'Default 84 inches. Applies to standard closet sections; edit each section individually if needed.'})+btn('Set all top shelves to this height','set-closet-top','secondary wide')+'</div>':'')+
  (E.closetSnapAvailable(w,d)?'<div class="snap-closet-bar"><label><input type="checkbox" data-snap-closet '+(d.snapClosetRuns!==false?'checked':'')+'> Snap sections left</label>'+btn('Pack & fit this wall','pack-closet','secondary compact')+'<small>'+(d.snapClosetRuns!==false?'Matching depths share a panel; different depths touch with separate panels.':'Manual positioning enabled.')+'</small></div>':'')+
  '<div class="actions catalog-actions">'+(!w.items.length&&w.kind==='wall'&&!w.openings.length&&!w.obstacles.length?btn('Suggested layout','starter','secondary wide'):'')+'</div><div class="module-grid">'+palette.map(p=>'<button class="module" type="button" draggable="true" data-add="'+esc(p.key)+'">'+icon(p.key)+'<span><strong>'+esc(p.label)+'</strong><small>'+inch(p.w)+' wide</small></span></button>').join('')+'</div>'+
  '<details class="option"><summary>More storage, appliances & fillers</summary><form id="catalog-form">'+selectField('Search the full catalog','preset',E.presetsFor(d).flatMap(g=>g.items.map(p=>[p.key,g.group+' — '+p.label])),palette[0]?.key)+'<button class="secondary wide" type="submit">Add selected piece</button></form></details>')+
  '<h3>On this wall · '+w.items.length+'</h3>'+(w.items.length?w.items.map(v=>'<div class="item '+(it?.id===v.id?'pick':'')+'"><button data-item="'+esc(v.id)+'" type="button"><strong>'+esc(itemLabel(v))+'</strong><small>'+inch(v.w)+' W × '+inch(v.h)+' H × '+inch(v.d)+' D</small></button><button type="button" class="x" data-remove="'+esc(v.id)+'" aria-label="Remove '+esc(itemLabel(v))+'">×</button></div>').join(''):'<p class="help">Add a storage piece from above.</p>')+
  (it?.upperFor?'<section class="notice"><h3>Attached upper</h3><p>'+inch(it.w)+' W × '+inch(it.h)+' H × '+inch(it.d)+' D</p><p class="help">Follows the section and fits below crown. Unlock it to edit the dimensions.</p>'+doorQuickControls(it,d)+btn('Unlock dimensions','unlock-upper','secondary')+'</section>':it?.cornerBridge?'<section class="notice"><h3>Corner bridge shelf</h3><p class="help">Automatically fits the corner. Edit the neighboring sections to resize it.</p></section>':it?'<section class="notice unit-editor"><h3 style="margin:0 0 5px">Edit '+esc(itemLabel(it))+'</h3>'+doorQuickControls(it,d)+'<form id="unit-form"><div class="grid3">'+(E.standardDrawer(it)?selectField('Drawer section width','w',E.CLOSET_DRAWER_WIDTHS.map(n=>[n,n+'″']),it.w):field('Width','w',f(it.w),{num:true,required:true,help:E.storageUnit(it)?'Maximum 36″ per section':''}))+(E.closetTopEligible(it,d)?field('Top shelf height','top',f(E.closetTopOf(it,d)),{num:true,required:true,help:'Above finished floor'}):field('Height','h',f(it.h),{num:true,required:true}))+field('Depth','d',f(it.d),{num:true,required:true})+'</div><div class="grid2">'+field('From left','x',it.x==null?'':f(it.x),{num:true,placeholder:'Auto-pack in row',help:'Blank = pack in row'})+(E.rowOf(it)!=='lower'?field('Bottom above floor','elev',it.elev==null?'':f(it.elev),{num:true,placeholder:'Automatic'}):'')+((E.isCornerCab(it)||it.style==='corner')?field('Corner return','leg',f(it.leg??it.w),{num:true,required:true}):'')+(it.kind==='closet'&&!['double-hang','long-hang','bridge'].includes(it.style)||it.style==='open'?field('Shelves','shelves',it.shelves??5,{num:true,required:true}):'')+(it.style==='drawers'?field('Drawers','drawers',it.drawers??4,{num:true,required:true}):'')+(E.standardDrawer(it)?selectField('Drawer box depth (vertical)', 'drawerBoxH', E.CLOSET_DRAWER_HEIGHTS.map(n=>[n,n+'″']), E.drawerBoxHeight(it,d)):'')+'</div><button type="submit" class="primary wide">Apply exact dimensions</button></form><div class="actions">'+btn('Duplicate','duplicate','secondary')+btn('Move left','move-left','secondary')+btn('Move right','move-right','secondary')+'</div></section>':'')+
  '<div class="actions">'+next('Choose finishes',2)+btn('Back to measurements','back-room','link-btn')+'</div><p class="help">'+unitCount+' total pieces in the design.</p>';
}
function finishControls(){
  const l=L.lookOf(D());
  const sw=(name,items)=>'<div class="swatches">'+items.map(p=>'<button type="button" class="swatch" data-look="'+name+'" data-value="'+esc(p.key)+'" aria-pressed="'+(l[name]===p.key)+'"><i style="background:'+esc(p.color)+'"></i>'+esc(p.label)+'</button>').join('')+'</div>';
  return '<h2>Make it your style</h2><p class="help">Choose a visual finish. These are appearance previews, not confirmed product availability.</p>'+error()+'<h3>Cabinet color & wood</h3>'+sw('finish',L.FINISHES)+'<h3>Door style & hardware</h3><div class="grid2">'+selectField('Door style','door',L.DOORS.map(p=>[p.key,p.label]),l.door)+selectField('Drawer front style','drawer',L.DRAWERS.map(p=>[p.key,p.label]),l.drawer)+selectField('Hardware color','pullColor',L.METALS.map(p=>[p.key,p.label]),l.pullColor)+'</div><h3>Room colors</h3>'+sw('wall',L.WALLS)+'<div class="grid2">'+selectField('Floor','floor',L.FLOORS.map(p=>[p.key,p.label]),l.floor)+selectField('Countertop','counter',L.COUNTERS.map(p=>[p.key,p.label]),l.counter)+'</div><div class="actions">'+next('Review design',3)+btn('Back to storage','back-storage','link-btn')+'</div>';
}
function reviewControls(){
  const d=D(),all=issues(d,state.shape),bad=all.filter(x=>x.level==='err'),count=d.walls.reduce((n,w)=>n+w.items.length,0);
  return '<h2>Review your design</h2>'+(state.example?'<p class="error">Approximate or example measurements have not been confirmed. Do not use for ordering or fabrication. Verify the room and every obstruction physically.</p>':'')+'<p class="help">Check the measured plan and every wall before you share it with a designer.</p>'+error()+'<div class="notice"><strong>'+esc(PROJECTS[state.type].label)+'</strong><br>'+esc(SHAPES[state.shape].label)+' · '+inch(d.ceiling)+' ceiling · '+count+' pieces'+(state.type==='closet'?'<br>'+(E.closetMountOf(d)==='wall'?'Wall mount (floating) · '+inch(E.closetClearanceOf(d))+' above floor':'Floor mount'):'')+'</div>'+(E.trimList(d).length?'<div class="notice"><strong>Molding</strong>'+E.trimList(d).map(t=>'<p>'+esc(t.name)+' · '+t.lf+' linear ft estimated</p>').join('')+'</div>':'')+(bad.length?'<p class="error">'+bad.length+' fit issue'+(bad.length===1?'':'s')+' to resolve. You can save your concept, but it is not ready for construction.</p>':'<p class="ok">No fit conflicts found by the current checks. A professional still needs to verify every measurement.</p>')+
  '<div class="actions">'+btn('Print / Save PDF','print','primary wide')+btn('Download design file','download','secondary wide')+'</div><p class="help">Print or save a PDF with the floor plan, elevation of each wall, and measured list. The design file keeps the full editable layout. Save both for your design appointment.</p><a class="primary wide" href="'+esc(review)+'">Request a professional design review →</a><p class="help">Submitting the existing inquiry form requests a designer to contact you. It does not book an appointment or send your design file automatically. Keep the PDF to share with your designer.</p><div class="actions">'+btn('Back to storage','back-storage','secondary')+btn('Start a new design','restart','link-btn')+'</div>';
}
$('controls').addEventListener('toggle',e=>{if(e.target.matches('[data-upper-trim]')&&e.target.isConnected){state.upperTrimOpen=e.target.open;persist();}},true);
function renderControls(){
  $('steps').innerHTML=labels.map((l,i)=>'<button type="button" data-step="'+i+'" '+(state.step===i?'aria-current="step"':'')+(!D()&&i>0?' disabled':'')+'><span>'+ (D()&&i<state.step?'✓':i+1)+'</span>'+esc(l)+'</button>').join('');
  let html=!D()?initialRoom():state.step===0?roomControls():state.step===1?storageControls():state.step===2?finishControls():reviewControls();
  if(D())html='<div class="actions" style="margin:0 0 13px;justify-content:space-between"><span class="eyebrow">'+esc(PROJECTS[state.type].label)+' · STEP '+(state.step+1)+'</span><span>'+btn('Undo','undo','secondary compact',history.length?'':'disabled')+' '+btn('Redo','redo','secondary compact',future.length?'':'disabled')+'</span></div>'+html;
  if(!D()&&history.length)html='<div class="actions">'+btn('Undo new design','undo','secondary compact')+'</div>'+html;
  $('controls').innerHTML=html;
  const edit=$('controls').querySelector('.unit-editor'),catalog=$('controls').querySelector('.catalog-actions');
  if(edit&&catalog)catalog.before(edit);
  if(D())$('mobile-tools').hidden=false;else $('mobile-tools').hidden=true;
}
const measureToggle=$('measure-toggle'),measureTools=$('measure-tools'),cornerPrompt=$('corner-prompt');
measureToggle.addEventListener('click',()=>{state.grid=!state.grid;persist();renderDrawing();});
function renderCornerPrompt(){
  const questions=state.step===1&&D()?E.cornerBridgeQuestions(D()).filter(q=>!q.shelf&&!(state.bridgeDismissed||[]).includes(q.key)):[];
  cornerPrompt.hidden=!questions.length;
  cornerPrompt.innerHTML=questions.map(q=>'<section class="corner-question"><div><b>Add a top bridge shelf at corner '+esc(q.a.name)+' / '+esc(q.b.name)+'?</b><small>'+(q.option?(q.option.paired?'A measured two-piece L shelf bridges the corner.':inch(q.option.w)+' wide × '+inch(q.option.d)+' deep')+' · top '+inch(q.option.top)+' above floor. The opening below stays clear.':esc(q.reason))+'</small></div><div class="corner-actions">'+(q.option?'<button type="button" class="primary compact" data-bridge-yes="'+esc(q.option.wall.id)+'" data-hand="'+q.option.hand+'">Yes, add shelf</button>':q.needsFit?'<button class="primary compact" type="button" data-bridge-fit="'+esc(q.b.id)+'">Pack &amp; fit corner</button>':'')+'<button type="button" class="secondary compact" data-bridge-no="'+esc(q.key)+'">Leave open</button></div></section>').join('');
}
cornerPrompt.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.dataset.bridgeNo){state.bridgeDismissed=[...(state.bridgeDismissed||[]),b.dataset.bridgeNo];persist();renderCornerPrompt();return;}
  commit(()=>{if(b.dataset.bridgeYes){const it=E.toggleCornerBridge(D(),b.dataset.bridgeYes,b.dataset.hand,true);state.wall=b.dataset.bridgeYes;state.selected=it?.id||null;}
  if(b.dataset.bridgeFit){state.wall=b.dataset.bridgeFit;E.fitPackedClosetWall(activeWall(),D());}});
});
async function renderDrawing(){
  const n=++drawVersion,canvas=$('canvas'),d=D();renderCornerPrompt();
  const mixTools=$('storage-mix-tools'),mixVisible=state.step===1&&d&&state.type==='closet';
  if(mixTools){mixTools.hidden=!mixVisible;mixTools.innerHTML=mixVisible?'<div class="mix-head"><strong>Customize storage</strong><small>Each click adds or converts one section. Undo anytime.</small></div><div class="mix-buttons">'+E.STORAGE_MIX_OPTIONS.map(o=>btn(o.label,'more-storage','secondary compact','data-mix="'+esc(o.key)+'"')).join('')+'</div><p class="mix-result" role="status">'+esc(state.mixNotice||'')+'</p>':'';}
  const doorTools=$('selected-door-tools'),doorItem=state.step===1&&d?selected():null;
  if(doorTools){
    const visible=doorItem&&E.quickDoorModes(doorItem,d).length>1;
    doorTools.hidden=!visible;
    doorTools.innerHTML=visible?'<strong>Selected: '+esc(itemLabel(doorItem))+'</strong>'+btn(E.quickDoorMode(doorItem,d)==='none'?'Add doors':'Remove doors','toggle-unit-doors','secondary compact'):'';
  }measureTools.hidden=!d;measureToggle.setAttribute('aria-pressed',String(!!state.grid));measureToggle.textContent='Measurements: '+(state.grid?'on':'off');measureTools.querySelector('.measure-legend').hidden=!state.grid;const md=$('measurement-details');md.hidden=!d||!state.grid;md.innerHTML=md.hidden?'':measurementDetails(d);
  $('views').innerHTML=d?[['plan','Floor plan'],['elev','Wall view'],['3d','3D view']].map(([k,l])=>'<button type="button" data-view="'+k+'" aria-pressed="'+(state.view===k)+'">'+l+'</button>').join(''):'';
  $('view-title').textContent=d?(state.view==='elev'?'Wall '+activeWall().name:state.view==='3d'?'Walk around your design':'Floor plan'):'Your room';
  $('view-tools').innerHTML='';
  if(!d){scene?.dispose();scene=null;if(photoOpen){canvas.innerHTML=photoConcept();$('view-title').textContent=photoResult?'Photo-inspired concept':'Photo preview';$('issues').innerHTML='';$('fit-status').textContent='';return;}canvas.innerHTML='<div class="placeholder">'+shapeIcon('rect')+'<h3>Start with your room.</h3><p class="help">Choose a space and enter your measurements. Your scaled preview will appear here.</p></div>';$('issues').innerHTML='';$('fit-status').textContent='';return;}
  if(state.view==='3d'){
    try{
      if(!scene){canvas.innerHTML='<div class="scene" id="scene"></div>';const mod=await import('./cab/scene3d.js');if(n!==drawVersion)return;scene=mod.createScene($('scene'),{onPick:id=>selectItem(id)});}
      if(n!==drawVersion)return;
      scene.build(d,{sel:state.step===1?state.selected:null,grid:!!state.grid});scene.setOpen({doors:openDoors,drawers:openDrawers,items:{}});
      $('view-tools').innerHTML=btn('Reset view','fit','secondary compact')+btn(openDoors?'Close doors':'Open doors','doors','secondary compact')+btn(openDrawers?'Close drawers':'Open drawers','drawers','secondary compact')+'<span>Drop storage on a wall · drag to rotate · pinch or scroll to zoom · arrows or Pan mode to move the view · click empty space to deselect</span>';
    }catch(e){if(n!==drawVersion)return;scene?.dispose();scene=null;canvas.innerHTML=view3d(d,{sel:state.selected,grid:!!state.grid}).svg;svgNav.attach('iso');$('view-tools').textContent='Interactive 3D is unavailable on this device. Showing the measured isometric drawing.';}
  }else{
    if(scene){scene.dispose();scene=null;}
    canvas.innerHTML=(state.view==='elev'?elevation(d,activeWall(),{sel:state.selected,grid:!!state.grid}):plan(d,{sel:state.selected,grid:!!state.grid})).svg;
    $('view-tools').innerHTML=state.view==='elev'?wallTabs()+'<span>Drag to move · green handles resize width and height</span>':'<div class="plan-orientation"><button type="button" data-plan-rotate="-90" class="secondary compact" aria-label="Rotate plan left 90 degrees">↶ Rotate left</button><button type="button" data-plan-rotate="90" class="secondary compact" aria-label="Rotate plan right 90 degrees">Rotate right ↷</button><button type="button" data-plan-rotate="reset" class="secondary compact">Reset</button><span role="status">'+((Number(d.planRot)||0)%360+360)%360+'°</span></div><span>'+ (state.step===1?'Drop on a wall · green handles change width and depth':'Rotate the view without changing measurements.')+'</span>';svgNav.attach(state.view+':'+(state.view==='elev'?activeWall().id:d.planRot||0));if(state.step===1)interactions.decorate();
  }
  if(n!==drawVersion)return;
  const all=issues(d,state.shape),bad=all.filter(x=>x.level==='err'),info=all.filter(x=>x.level!=='err');
  $('fit-status').textContent=bad.length?bad.length+' fit issue'+(bad.length===1?'':'s'):(state.photoEstimated?'Estimated geometry · no modeled fit conflicts':'No fit conflicts found');$('fit-status').className='fit-status '+(bad.length?'bad':'good');$('issues').innerHTML=(bad.length?'<p class="error"><strong>'+bad.length+' issue'+(bad.length===1?'':'s')+' to fix</strong></p>':'<p class="ok"><strong>✓ No fit conflicts found</strong> · verify on site before installation</p>')+(bad.length?'<details open><summary>Fit checks</summary>'+bad.map(x=>'<p>'+esc(x.text)+'</p>').join('')+'</details>':'')+(info.length?'<details><summary>'+info.length+' planning notes</summary>'+info.map(x=>'<p>'+esc(x.text)+'</p>').join('')+'</details>':'');
}
function render(){renderControls();renderDrawing();}
function selectItem(id){
  if(!id){if(state.selected!==null){state.selected=null;persist();render();}return;}
  const w=D()?.walls.find(w=>w.items.some(i=>i.id===id));if(!w)return;
  state.wall=w.id;state.selected=id;state.step=1;persist();render();
}
function reset(){
  if(D()&&!confirm('Start a new design? Download or print this one first. You can undo the change in this session.'))return;
  commit(()=>{clearPhotos();pendingType=state.type;pendingShape=null;state={type:null,shape:null,D:null,wall:null,selected:null,step:0,view:'plan'};});
}
function create(values){
  const d=makeRoom(pendingType,pendingShape,values,values.ceiling);
  const photo=pendingType==='closet'&&photoResult?structuredClone(photoResult):null;clearPhotos();
  state={type:pendingType,shape:pendingShape,D:d,...(photo?{photo}:{}),wall:(pendingShape==='reach'?d.walls[1]:d.walls.find(w=>w.kind==='wall')).id,selected:null,step:0,view:'plan'};
}
function printDesign(){
  const d=D(),rows=d.walls.flatMap(w=>E.layoutWall(w,d).map(p=>'<tr><td>'+esc(w.name)+'</td><td>'+esc(itemLabel(p.it))+'</td><td>'+inch(p.w)+'</td><td>'+inch(p.h)+'</td><td>'+inch(p.d)+'</td><td>'+inch(p.x)+'</td><td>'+inch(p.y)+'</td></tr>'));
  const warnings=issues(d,state.shape);
  $('printout').innerHTML='<div class="sheet"><h1>'+esc(brand)+' · '+esc(PROJECTS[state.type].label)+' design</h1><p>Concept only • All dimensions in inches • Verify professionally before building.</p>'+(state.example?'<p><strong>UNVERIFIED ESTIMATED / EXAMPLE DIMENSIONS — NOT FOR ORDERING OR FABRICATION.</strong></p>':'')+'<h2>Floor plan</h2>'+plan(d).svg+'<p>Ceiling '+inch(d.ceiling)+' · '+esc(SHAPES[state.shape].label)+(state.type==='closet'?' · '+(E.closetMountOf(d)==='wall'?'Wall mount (floating), '+inch(E.closetClearanceOf(d))+' floor clearance':'Floor mount'):'')+'</p><h2>Fit checks</h2>'+ (warnings.length?warnings.map(x=>'<p>'+esc(x.text)+'</p>').join(''):'<p>No fit conflicts found by the planner.</p>')+'</div>'+d.walls.filter(w=>w.kind!=='open').map(w=>'<div class="sheet"><h2>'+esc(w.kind==='island'?'Island':'Wall '+w.name)+' · '+inch(w.length)+'</h2>'+elevation(d,w).svg+'</div>').join('')+'<div class="sheet"><h2>Measured storage list</h2><table><thead><tr><th>Wall</th><th>Piece</th><th>Width</th><th>Height</th><th>Depth</th><th>From left</th><th>Above floor</th></tr></thead><tbody>'+rows.join('')+'</tbody></table><p>Finish: '+esc(L.finishOf(L.lookOf(d).finish).label)+'</p>'+(E.trimList(d).length?'<h2>Molding</h2>'+E.trimList(d).map(t=>'<p>'+esc(t.name)+' · '+t.lf+' estimated linear ft · '+esc(t.note)+'</p>').join(''):'')+'</div>';
  window.print();
}
function download(){
  const url=URL.createObjectURL(new Blob([JSON.stringify({format:'cmp-homeowner-v1',type:state.type,shape:state.shape,example:state.example===true,design:D()},null,2)],{type:'application/json'}));
  const a=document.createElement('a');a.href=url;a.download=state.type+'-design.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
$('studio')?.addEventListener('click',()=>{});
document.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.dataset.planRotate!==undefined&&D()){commit(()=>{const r=b.dataset.planRotate;D().planRot=r==='reset'?0:((Number(D().planRot)||0)+Number(r)+360)%360;});return;}
  if(b.dataset.project){if(b.dataset.project!=='closet')clearPhotos();pendingType=b.dataset.project;pendingShape=null;err='';renderControls();return;}
  if(b.dataset.shape){pendingShape=b.dataset.shape;err='';renderControls();return;}
  if(b.dataset.step!==undefined){if(D())go(Number(b.dataset.step));return;}
  if(b.dataset.wall){state.wall=b.dataset.wall;state.selected=null;persist();render();return;}
  if(b.dataset.view){state.view=b.dataset.view;renderDrawing();return;}
  if(b.dataset.item){selectItem(b.dataset.item);return;}
  if(b.dataset.add){commit(()=>{const it=addUnit(D(),activeWall(),b.dataset.add);state.selected=it.id;});return;}
  if(b.dataset.remove){commit(()=>{const w=activeWall();const it=w.items.find(x=>x.id===b.dataset.remove);if(it?.cornerBridge)E.removeCornerBridge(D(),w.id,it.cornerBridge);else w.items=w.items.filter(x=>x.id!==b.dataset.remove);E.snapClosetRun(w,D());state.selected=null;});return;}
  if(b.dataset.look){commit(()=>{D().look={...L.lookOf(D()),[b.dataset.look]:b.dataset.value};});return;}
  const a=b.dataset.act;if(!a)return;
  if(a==='photo-open'){photoOpen=true;render();return;}
  if(a==='photo-new'){reset();if(!D()){photoOpen=true;render();}return;}
  if(a==='photo-clear'){clearPhotos();pendingType=null;pendingShape=null;render();return;}
  if(a==='photo-add-bump'){if(!photoResult)return;const form=$('photo-create-room');photoFormDraft=form?Object.fromEntries(new FormData(form)):{};for(const el of form?.querySelectorAll('input[type=checkbox]')||[])if(!el.checked)photoFormDraft[el.name]='off';const g=photoGeometry(photoResult.geometry);if(g.details.length>=10){showError('Limit ten detected or manually added features.');return;}g.details.push({source:1,type:'chase',wall:'back',start:.5,width:12,depth:6,height:null,elev:0,confidence:'possible',needsReview:false});photoResult.geometry=g;render();return;}
  if(a==='photo-retry'){photoResult=null;pendingShape=null;photoFormDraft={};photoMessage='Choose or replace photos, then analyze again.';render();return;}
  if(a==='photo-scan'){analyzePhotos();return;}
  if(a==='example'){
    const sh=SHAPES[pendingShape],ex={width:96,depth:pendingType==='closet'&&pendingShape==='reach'?24:96,left:96,right:96,ceiling:96};
    if(pendingShape==='reach')ex.depth=24;
    commit(()=>{create(ex);state.example=true;delete state.photo;});return;
  }
  if(a==='undo'||a==='redo'){undo(a==='redo');return;}
  if(a==='restart'){reset();return;}
  if(a==='back-room'){go(0);return;}
  if(a==='back-storage'){go(1);return;}
  if(a==='print'){printDesign();return;}
  if(a==='download'){download();return;}
  if(a==='fit'){scene?.fit();return;}
  if(a==='mobile-preview'){ $('drawing').scrollIntoView({block:'start',behavior:'smooth'});return; }
  if(a==='mobile-edit'){ $('controls').scrollIntoView({block:'start',behavior:'smooth'});return; }
  if(a==='doors'||a==='drawers'){if(a==='doors')openDoors=!openDoors;else openDrawers=!openDrawers;renderDrawing();return;}
  commit(()=>{
    const w=activeWall(),it=selected(),d=D();
    if(a==='more-storage'){
      const result=E.increaseStorageMix(d,b.dataset.mix,{selected:it?.id});
      state.D=result.design;state.wall=result.wallId;state.selected=result.itemId;state.mixNotice=result.message;
      delete state.layoutOptimization;if(state.photoSummary){delete state.photoSummary.optimization;state.photoSummary.count=state.D.walls.flatMap(w=>w.items).filter(E.storageUnit).length;}
      return;
    }
    if(a==='toggle-unit-doors'&&it){E.toggleQuickDoors(it,d);return;}
    if(a==='refit-photo-corner'||a==='refill-photo-storage'){
      const empty=structuredClone(d);empty.walls.forEach(w=>w.items=[]);
      const r=generatePhotoLayout(empty,state.shape,{priority:state.photo?.priority||'balanced',finish:L.lookOf(d).finish,plans:state.photo?.plans||[],estimated:state.photoEstimated===true,assignments:defaultPhotoAssignments(empty,state.shape,state.photo)});
      if(a==='refit-photo-corner'&&(r.shape!=='custom'||!r.design.photoStepped))throw Error('This bump-out does not have a face that can be safely fitted. Your existing layout is unchanged.');
      state.D=r.design;state.shape=r.shape;state.wall=r.design.walls[0].id;state.selected=null;state.layoutOptimization=r.optimization;state.photoSummary={photoCount:r.photoCount,count:r.count,skipped:r.skipped,skippedSections:r.skippedSections,optimization:r.optimization};state.view='3d';return;
    }
    if(a==='quick-upper-wall'||a==='quick-upper-one'){const r=E.addQuickUppers(w,d,{only:a==='quick-upper-one'?it?.id:null,style:$('controls').querySelector('[data-quick-upper-style]').value});state.selected=r.added[0].id;}
    if(a==='unlock-upper'&&it){delete it.upperFor;it.auto=false;}
    if(a==='set-closet-top')E.setClosetTopHeight(d,$('controls').querySelector('[name=closet-top]').value);
    if(a==='pack-closet'){if(E.projectOf(d)==='closet')E.fitPackedClosetWall(w,d);else E.snapClosetRun(w,d,{enable:true});}
    if(a==='remove-opening')w.openings=w.openings.filter(o=>o.id!==b.dataset.id);
    if(a==='edit-obstacle'){state.editObstacle=b.dataset.id;}
    if(a==='remove-obstacle'){w.obstacles=w.obstacles.filter(o=>o.id!==b.dataset.id);state.editObstacle=null;}
    if(a==='starter'){
      if(w.items.length||w.openings.length||w.obstacles.length)throw Error('Suggested layouts need a clear, empty wall.');
      const usable=Math.floor((w.length-2*E.playOf(w,d))*16)/16;
      if(usable<12)throw Error('Not enough wall width for a suggested layout.');
      const size=state.type==='closet'?84:state.type==='pantry'?84:34.5;
      if(d.ceiling<size)throw Error('Your ceiling is too low for the standard starter. Add individual pieces and set their exact height.');
      let spec;
      if(state.type==='closet'){
        const bounds=E.closetRunBounds(w,d,14);spec=E.autoClosetBays(bounds.end-bounds.start,{large:E.largeAutoCloset(d)});
      }else if(state.type==='pantry'){
        const n=Math.ceil(usable/36),each=Math.floor(usable/n*16)/16;spec=Array.from({length:n},(_,i)=>['pan-tall',i===n-1?usable-each*(n-1):each]);
      }else{
        const n=Math.ceil(usable/36),each=Math.floor(usable/n*16)/16;
        spec=Array.from({length:n},(_,i)=>['base-door',i===n-1?usable-each*(n-1):each]);
      }
      if(!spec.length||spec.some(([,width])=>width<12||width>36))throw Error('Add individual modules to this wider space.');
      const prev=issues(d,state.shape).filter(x=>x.level==='err').length;
      for(const [k,width] of spec)addUnit(d,w,k,{width});
      if(issues(d,state.shape).filter(x=>x.level==='err').length>prev)throw Error('The suggested layout conflicts with the adjacent room. Place individual modules instead.');
      state.selected=w.items[0].id;
    }
    if(a==='add-wall'){if(d.walls.length>=12)throw Error('Limit 12 walls.');const length=prompt('Measured new wall length in inches:', '');if(length===null)return;const x=E.newWall(String.fromCharCode(65+d.walls.length),measure(length,12,600,'New wall length'));d.walls.push(x);state.wall=x.id;}
    if(a==='add-island'){if(d.walls.some(x=>x.kind==='island'))throw Error('One island per design.');const length=prompt('Enter measured island length in inches:', '');if(length===null)return;const x=E.newWall('Island',measure(length,12,600,'Island length'),{kind:'island',x:0,y:0,rot:0});d.walls.push(x);state.wall=x.id;}
    if(a==='duplicate'&&it){const cp={...structuredClone(it),id:E.uid(),x:null};if(E.projectOf(d)==='closet'){const p=E.layoutWall(w,d).find(x=>x.it===it);E.placeClosetItem(w,d,cp,{at:p?p.x+p.w:null});}else{w.items.push(cp);E.snapClosetRun(w,d);}state.selected=cp.id;}
    if((a==='move-left'||a==='move-right')&&it){let i=w.items.indexOf(it),j=i+(a==='move-left'?-1:1);if(j>=0&&j<w.items.length){[w.items[i],w.items[j]]=[w.items[j],w.items[i]];it.x=null;w.items[i].x=null;E.snapClosetRun(w,d);}}
  });
});
const interactions=bindMeasuredInteraction($('canvas'),{context:()=>({D:D(),view:state.view,wall:activeWall(),selected:state.selected,enabled:state.step===1,scene}),place:(wall,preset,x)=>commit(()=>{state.wall=wall.id;const it=addUnit(D(),wall,preset,{at:x});state.selected=it.id;}),edit:(wall,it,k,v)=>commit(()=>{if(k==='w'&&E.storageUnit(it)){E.fitClosetWidth(wall,D(),it,v);state.wall=wall.id;state.selected=it.id;return;}const moved=k==='x'&&E.snapClosetRun(wall,D(),{item:it,at:v});if(!moved)it[k]=v;if(k==='h'&&it.stack)it.auto=false;if(k!=='x')E.snapClosetRun(wall,D(),{item:it});state.wall=wall.id;state.selected=it.id;}),error:showError,limits:{w:[1,96],h:[1,240],d:[1,96]}});
const svgNav=createSvgNavigator($('canvas'),()=>interactions.decorate());
bindCatalogDrag($('controls'),$('canvas'),interactions);
$('canvas').addEventListener('click',e=>{const el=e.target.closest('[data-id]');if(state.view!=='3d'||!scene)selectItem(el?.dataset.id||null);});
$('controls').addEventListener('input',e=>{
  const id=e.target.dataset.photoRange;if(!id||D())return;
  const form=$('photo-create-room'),field=form?.elements.namedItem(id);if(!field)return;
  field.value=e.target.value;const out=$('photo-value-'+id.replace('detail-',''));if(out)out.value=e.target.value+'″';
  renderDrawing();
});
$('controls').addEventListener('change',async e=>{
  if(e.target.name==='photo-shape'){pendingShape=SHAPES[e.target.value]?e.target.value:null;photoFormDraft={};render();return;}
  if(!D()&&e.target.closest('#photo-create-room')){renderDrawing();return;}
  if(e.target.id==='photo-consent'){photoConsent=e.target.checked;const b=$('controls').querySelector('[data-act=photo-scan]');if(b)b.disabled=!photoConsent||!photoRooms.length||photoBusy;return;}
  if(['photo-rooms','photo-inspo'].includes(e.target.id)){await setPhotos(e.target);return;}
  if(e.target.matches('[name="closet-top"]')){commit(()=>E.setClosetTopHeight(D(),e.target.value));return;}
  if(e.target.matches('[data-quick-door-mode],[data-quick-door-count],[data-quick-door-hinge]')){
    commit(()=>{const it=selected();if(!it)return;const v=e.target.value;
      if(e.target.hasAttribute('data-quick-door-mode'))E.setQuickDoorMode(it,D(),v);
      if(e.target.hasAttribute('data-quick-door-count')){if(v==='')delete it.doors;else if([1,2,3].includes(Number(v)))it.doors=Number(v);}
      if(e.target.hasAttribute('data-quick-door-hinge')&&['L','R'].includes(v))it.hinge=v;
    });return;
  }
  if(e.target.matches('[data-quick-trim]')){commit(()=>E.setQuickTrim(D(),e.target.dataset.quickTrim,e.target.type==='checkbox'?e.target.checked:e.target.value));return;}
  if(e.target.matches('[data-quick-trim-finish]')){commit(()=>{D().look={...L.lookOf(D()),trim:e.target.value};});return;}
  if(e.target.matches('[data-corner-bridge]')){commit(()=>{const it=E.toggleCornerBridge(D(),e.target.dataset.cornerBridge,e.target.dataset.hand,e.target.checked);state.selected=it?.id||null;if(it)state.wall=e.target.dataset.cornerBridge;});return;}
  if(e.target.matches('[name="closet-mount"],[name="closet-clearance"]')){commit(()=>E.setClosetMount(D(),e.target.name==='closet-mount'?e.target.value:E.closetMountOf(D()),e.target.name==='closet-clearance'?e.target.value:E.closetClearanceOf(D())));return;}
  if(e.target.matches('[data-snap-closet]')){commit(()=>{if(e.target.checked)E.snapClosetRun(activeWall(),D(),{enable:true});else D().snapClosetRuns=false;});return;}
  if(e.target.id==='import-file'){
    const file=e.target.files?.[0];if(!file)return;
    try{if(file.size>600000)throw Error('Design file is too large.');const imported=importDesign(JSON.parse(await file.text()));commit(()=>{state={...state,type:imported.type,shape:imported.shape,example:imported.example,photoEstimated:imported.example,D:imported.design,wall:imported.design.walls[0].id,step:0,view:'plan',selected:null};});}
    catch(e){showError(e.message||'That design file could not be opened.');}return;
  }
  if(state.step===2&&e.target.matches('select[name]'))commit(()=>{const k=e.target.name,v=e.target.value;D().look={...L.lookOf(D()),[k]:v};if(k==='floor'){const floor=L.FLOORS.find(x=>x.key===v);D().look.floorColor=floor.colors[0].key;}});
});
$('controls').addEventListener('submit',e=>{
  e.preventDefault();const values=Object.fromEntries(new FormData(e.target)),id=e.target.id;
  commit(()=>{
    if(id==='create-room'){create(values);return;}
    if(id==='photo-create-room'){
      if(!photoResult||!SHAPES[pendingShape]||!['clear','review'].includes(values['opening-status']))throw Error('Choose room shape and review its geometry.');
      const measured=makeRoom('closet',pendingShape,values,values.ceiling),p=structuredClone(photoResult),shape=pendingShape,verified=false;
      if(shape==='u'||shape==='reach')measured.planRot=270;
      applyPhotoDetails(measured,shape,p.geometry,values,verified);
      state={type:'closet',shape,D:measured,photo:p,photoEstimated:!verified,example:!verified,wall:(shape==='reach'?measured.walls[1]:measured.walls[0]).id,selected:null,step:0,view:'plan'};
      if(values.finish&&L.FINISHES.some(x=>x.key===values.finish)){p.finish=values.finish;measured.look={...L.lookOf(measured),finish:values.finish};}
      if(values['opening-status']==='clear'&&(!verified||shape!=='rect'||measured.walls.some(w=>w.openings.some(o=>o.type==='door'||o.type==='opening'))))applyPhotoDesign({confirmed:'on',finish:values.finish||p.finish});
      clearPhotos();return;
    }
    if(id==='photo-generate'){const assignment=Object.fromEntries(D().walls.map(w=>[w.id,values['photo-wall-'+w.id]||'auto']));applyPhotoDesign(values,assignment);return;}
    const d=D(),w=activeWall();
    if(id==='wall-form'){
      const ceil=measure(values.ceiling,72,240,'Ceiling height');
      const lens=d.walls.map(o=>measure(values['wall-'+o.id],12,600,'Wall '+o.name));
      if(state.shape==='rect'&&(lens[0]!==lens[2]||lens[1]!==lens[3]))throw Error('Opposite walls must match in a rectangular room. Enter matching opposite measurements or use custom walls.');
      if(state.shape==='reach'&&lens[0]!==lens[2])throw Error('Reach-in side walls must match. Use custom walls if they differ.');
      d.ceiling=ceil;d.walls.forEach((o,i)=>o.length=lens[i]);if(!state.photoEstimated||values.verified==='on'){state.example=false;state.photoEstimated=false;}
    }
    if(id==='angle-form'){const n=Number(values.angle);if(!Number.isFinite(n)||n<20||n>180)throw Error('Corner angle must be 20–180 degrees.');w.angle=n;w.corner=values.corner;}
    if(id==='island-form'){w.x=measure(values.x,-600,600,'Across');w.y=measure(values.y,-600,600,'Into room');const r=Number(values.rot);if(!Number.isFinite(r)||r<0||r>360)throw Error('Rotation must be 0–360 degrees.');w.rot=r;}
    if(id==='opening-form')w.openings.push(opening(w,values,d.ceiling));
    if(id==='obstacle-form'){const o=obstacle(w,values,d.ceiling),i=w.obstacles.findIndex(x=>x.id===state.editObstacle);if(i>=0){o.id=w.obstacles[i].id;w.obstacles[i]=o;}else w.obstacles.push(o);state.editObstacle=null;}
    if(id==='catalog-form'){const it=addUnit(d,w,values.preset);state.selected=it.id;}
    if(id==='unit-form'){const it=selected();if(E.projectOf(d)==='closet'){const v=measure(values.w,1,E.maxUnitWidth(it),'Width');if(v!==Number(it.w))values.w=String(E.fitClosetWidth(w,d,it,v));}const oldX=it.x;editUnit(it,values,d);const wanted=it.x;it.x=oldX;if(!E.snapClosetRun(w,d,{item:it,at:wanted}))it.x=wanted;}
  });
});
if(localSaved)$('save-status').textContent='Restored from this device';
render();


// The user may keep a draft open during releases. Never overwrite it or
// silently reload; offer an explicit refresh when an updated build is live.
async function checkPlannerRelease(){
 if(document.hidden)return;
 try{
   const r=await fetch('./version.json',{cache:'no-store'});if(!r.ok)return;
   const data=await r.json();if(typeof data.release!=='string'||data.release===PLANNER_RELEASE)return;
   let banner=document.getElementById('planner-update');
   if(!banner){
     banner=document.createElement('div');banner.id='planner-update';banner.className='notice planner-update';banner.setAttribute('role','status');
     const message=document.createElement('span');message.textContent='A new designer version is available. Apply any pending edits, then refresh your saved draft. ';
     const refresh=document.createElement('button');refresh.type='button';refresh.className='secondary compact';refresh.textContent='Refresh designer';refresh.addEventListener('click',()=>{persist();location.reload();});
     banner.append(message,refresh);document.querySelector('main.studio').prepend(banner);
   }
 }catch{/* A failed version check does not affect the design. */}
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkPlannerRelease();});
window.addEventListener('focus',checkPlannerRelease);
setInterval(checkPlannerRelease,90000);checkPlannerRelease();
