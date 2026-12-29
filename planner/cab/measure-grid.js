/* Model-inch measurements shared by the drawing and interactive 3D overlays.
   This is a display layer only: no dimension, item position or save is changed. */
import { layoutWall, wallFrames, at, legsOn, ceilingOver, ceilingAt, ceilingTop, ceilingLine, frac, roundNext, cornerAngle, closingCorner, projectOf, numberItems, describe, cornerTurn } from './engine.js';
const EPS=0.01;
const num=v=>Number(v)||0;
export const inchLabel=n=>frac(n,{mark:true});
// Overall return is measured from the actual inside corner to the end of
// the adjoining leg. Exposed length starts where the two shelf legs meet.
export function cornerReturnMeasurements(w,D){
  const length=num(w.length);
  return legsOn(w,D).map(({p,wall,turn})=>{
    const from=turn.into==='start'?0:length-turn.leg,to=turn.into==='start'?turn.leg:length;
    const top=p.y+p.h,bridge=p.it.style==='bridge',bottom=bridge?top-num(D.shop.t):p.y,ceiling=ceilingOver(w,D,from,to,p.d);
    return {it:p.it,source:wall,wall:w,hand:turn.hand,from,to,width:turn.leg,exposedFrom:turn.s0,exposedTo:turn.s1,exposedWidth:turn.s1-turn.s0,d:p.d,h:bridge?num(D.shop.t):p.h,y:p.y,bottom,top,ceiling,above:ceiling-top,left:from,right:length-to,row:p.row,bridge};
  });
}
export function wallMeasurements(w,D){
  const length=num(w.length), lay=layoutWall(w,D), units=lay.filter(p=>p.it.kind!=='gap'&&p.w>EPS).map(p=>{
    const top=p.y+p.h, clg=w.kind==='island'?num(D.ceiling):ceilingOver(w,D,p.x,p.x+p.w,p.d), bridge=p.it.style==='bridge';
    return {...p,top,ceiling:clg,above:clg-top,bottom:bridge?top-num(D.shop.t):p.y,height:bridge?num(D.shop.t):p.h,bridge,left:p.x,right:length-p.x-p.w,turn:cornerTurn(w,p,D)};
  });
  for(const p of units){
    const horizontallyOverlapping=units.filter(q=>q!==p&&Math.min(p.x+p.w,q.x+q.w)-Math.max(p.x,q.x)>EPS);
    const next=Math.min(p.ceiling,...horizontallyOverlapping.filter(q=>q.bottom>=p.top-EPS).map(q=>q.bottom));
    const prev=Math.max(0,...horizontallyOverlapping.filter(q=>q.top<=p.bottom+EPS).map(q=>q.top));
    p.clearAbove=Math.max(0,next-p.top);p.aboveBoundary=next;p.clearBelow=Math.max(0,p.bottom-prev);p.belowBoundary=prev;
  }
  const returns=cornerReturnMeasurements(w,D),rowGaps=[];
  for(const row of ['lower','upper','stack']){
    const spans=units.filter(p=>p.row===row&&!p.bridge).map(p=>[p.x,p.x+p.w]);
    for(const leg of returns)if(leg.row===row&&!leg.bridge)spans.push([leg.from,leg.to]);
    if(!spans.length&&row!=='lower')continue;
    spans.sort((a,b)=>a[0]-b[0]);let end=0;
    for(const [lo,hi] of spans){if(lo>end+EPS)rowGaps.push({row,from:end,to:Math.min(length,lo),width:Math.min(length,lo)-end});end=Math.max(end,hi);}
    if(length>end+EPS)rowGaps.push({row,from:end,to:length,width:length-end});
  }
  const allGaps=rowGaps.filter(g=>g.width>EPS).map(g=>({...g,wallEnd:g.from<=EPS||g.to>=length-EPS}));
  return {units,returns,gaps:allGaps.filter(g=>g.row==='lower'),allGaps,length};
}
export function planBounds(D){
  const frames=wallFrames(D), pts=[];
  for(const w of D.walls){const f=frames.get(w.id);if(!f)continue;const len=num(w.length),deep=Math.max(0,...layoutWall(w,D).map(p=>num(p.d)));
    pts.push(at(f,0,0),at(f,len,0),at(f,0,deep),at(f,len,deep));
  }
  if(!pts.length)return {x0:0,x1:96,y0:0,y1:96};
  return {x0:Math.min(...pts.map(p=>p[0])),x1:Math.max(...pts.map(p=>p[0])),y0:Math.min(...pts.map(p=>p[1])),y1:Math.max(...pts.map(p=>p[1]))};
}
export const gridStep=()=>12;
export function floorGrid(D){
  const b=planBounds(D),step=gridStep(Math.max(b.x1-b.x0,b.y1-b.y0)),lines=[];
  for(let x=Math.ceil(b.x0/step)*step;x<=b.x1+EPS;x+=step)lines.push([[x,0.03,b.y0],[x,0.03,b.y1]]);
  for(let y=Math.ceil(b.y0/step)*step;y<=b.y1+EPS;y+=step)lines.push([[b.x0,0.03,y],[b.x1,0.03,y]]);
  return {lines,step};
}
export function wallGrid(w,D,f){
  const len=num(w.length),C=ceilingTop(w,D),step=gridStep(Math.max(len,C)),out=[];
  const P=(s,y)=>{const [x,z]=at(f,s,0.04);return [x,y,z];};
  for(let s=0;s<=len+EPS;s+=step)out.push([P(s,0),P(s,ceilingAt(w,D,s))]);
  const cl=ceilingLine(w,D);
  for(let y=0;y<=C+EPS;y+=step)for(let i=1;i<cl.length;i++){
    let [a,h0]=cl[i-1],[b,h1]=cl[i];
    if(h0<y-EPS&&h1<y-EPS)continue;
    if(h0<y-EPS)a+=(b-a)*(y-h0)/(h1-h0);
    else if(h1<y-EPS)b=a+(b-a)*(y-h0)/(h1-h0);
    if(b>a+EPS)out.push([P(a,y),P(b,y)]);
  }
  return out;
}
export function cornerClearances(D){
  if(projectOf(D)!=='closet')return [];
  const out=[],chain=D.walls.filter(w=>w.kind!=='island');
  for(const a of chain){
    const b=roundNext(D,a),cc=a===chain.at(-1)?closingCorner(D):null,angle=cc?.angle??cornerAngle(a),side=cc?.side??a.corner;
    if(!b||a.kind!=='wall'||b.kind!=='wall'||a.doorway||b.doorway||side==='left'||Math.abs(angle-90)>.01)continue;
    const plain=p=>p.it.kind==='closet'&&!['corner','bridge'].includes(p.it.style);
    const p=layoutWall(a,D).filter(plain).sort((x,y)=>x.x+x.w-y.x-y.w).at(-1),q=layoutWall(b,D).filter(plain).sort((x,y)=>x.x-y.x)[0];
    if(!p||!q)continue;
    const ga=num(a.length)-p.x-p.w-q.d,gb=q.x-p.d;
    if(gb>=ga&&gb>EPS&&ga<=EPS)out.push({wall:b,from:p.d,to:q.x,depth:Math.min(p.w,q.d)+1,width:gb});
    else if(ga>EPS&&gb<=EPS)out.push({wall:a,from:p.x+p.w,to:num(a.length)-q.d,depth:Math.min(q.w,p.d)+1,width:ga});
    else if(ga>EPS&&gb>EPS){out.push({wall:a,from:p.x+p.w,to:num(a.length)-q.d,depth:p.d+1,width:ga});out.push({wall:b,from:p.d,to:q.x,depth:q.d+1,width:gb});}
  }
  return out;
}
export function opposingClearances(D){
  const frames=wallFrames(D), walls=D.walls.filter(w=>w.kind==='wall'&&!w.doorway),out=[];
  for(let i=0;i<walls.length;i++)for(let j=i+1;j<walls.length;j++){
    const a=walls[i],b=walls[j],f=frames.get(a.id),g=frames.get(b.id);
    if(f.n[0]*g.n[0]+f.n[1]*g.n[1]>-.9999)continue;
    const proj=q=>(q[0]-f.p[0])*f.u[0]+(q[1]-f.p[1])*f.u[1],span=(g.p[0]-f.p[0])*f.n[0]+(g.p[1]-f.p[1])*f.n[1];if(span<=EPS)continue;
    const [l,r]=[proj(at(g,0,0)),proj(at(g,num(b.length),0))].sort((x,y)=>x-y);
    const ap=wallMeasurements(a,D).units.filter(p=>p.row==='lower'&&!p.bridge),bp=wallMeasurements(b,D).units.filter(p=>p.row==='lower'&&!p.bridge);
    let best=null;
    const consider=(s0,s1,d0,d1)=>{const lo=Math.max(0,l,s0),hi=Math.min(a.length,r,s1);if(hi-lo<=EPS)return;const width=span-d0-d1;if(!best||width<best.width){const atS=(lo+hi)/2;best={a,b,width,from:at(f,atS,d0),to:at(f,atS,span-d1)};}};
    for(const p of ap){consider(p.x,p.x+p.w,p.d,0);for(const q of bp){const [qa,qb]=[proj(at(g,q.x,0)),proj(at(g,q.x+q.w,0))].sort((x,y)=>x-y);consider(Math.max(p.x,qa),Math.min(p.x+p.w,qb),p.d,q.d);}}
    for(const q of bp){const [qa,qb]=[proj(at(g,q.x,0)),proj(at(g,q.x+q.w,0))].sort((x,y)=>x-y);consider(qa,qb,0,q.d);}
    if(best)out.push(best);
  }
  return out;
}
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
// Complete measured schedule remains available when labels are obscured by the
// viewing angle, a very narrow unit, or a crowded room.
export function measurementDetails(D){
  const tags=numberItems(D), fmt=v=>esc(inchLabel(v)),names={lower:'Floor',upper:'Wall',stack:'Upper'};
  const rows=D.walls.filter(w=>w.kind!=='open'&&!w.doorway).map(w=>{
    const {units,returns,allGaps,length}=wallMeasurements(w,D);
    return `<details class="measurement-wall" open><summary>${esc(w.kind==='island'?'Island':'Wall '+w.name)} · ${fmt(length)} long · ${fmt(ceilingTop(w,D))} ceiling</summary><div class="measurement-table-wrap"><table><thead><tr><th>Unit</th><th>W × H × D</th><th>Left wall</th><th>Right wall</th><th>Bottom from floor</th><th>Top from floor</th><th>To ceiling</th><th>Open above</th><th>Open below</th></tr></thead><tbody>${units.map(p=>`<tr><th>#${tags.get(p.it.id)||'—'} ${esc(describe(p.it))}</th><td>${fmt(p.w)} × ${fmt(p.height)} × ${fmt(p.d)}${p.turn?` · main leg; return ${fmt(p.turn.leg)} on Wall ${esc(p.turn.to.name)}`:''}</td><td>${fmt(p.left)}</td><td>${fmt(p.right)}</td><td>${fmt(p.bottom)}</td><td>${fmt(p.top)}</td><td>${fmt(p.above)}</td><td>${fmt(p.clearAbove)}</td><td>${fmt(p.clearBelow)}</td></tr>`).join('')}${returns.map(r=>`<tr><th>#${tags.get(r.it.id)||'—'} Return from Wall ${esc(r.source.name)}</th><td>${fmt(r.width)} overall × ${fmt(r.h)} H × ${fmt(r.d)} D · ${fmt(r.exposedWidth)} exposed</td><td>${fmt(r.left)}</td><td>${fmt(r.right)}</td><td>${fmt(r.bottom)}</td><td>${fmt(r.top)}</td><td>${fmt(r.above)}</td><td>See adjoining section</td><td>See adjoining section</td></tr>`).join('')}${!units.length&&!returns.length?'<tr><td colspan="9">No storage on this wall.</td></tr>':''}</tbody></table></div>${allGaps.length?`<p><b>Open spans:</b> ${allGaps.map(g=>`${names[g.row]} ${fmt(g.width)} ${g.wallEnd?'to wall':'between units'} (from ${fmt(g.from)} to ${fmt(g.to)})`).join(' · ')}</p>`:''}${(w.openings||[]).map(o=>`<p><b>${esc(o.type)}:</b> ${fmt(o.width)} W × ${fmt(o.height)} H · ${fmt(o.from)} from left${o.type==='window'?' · sill '+fmt(o.sill):''}</p>`).join('')}${(w.obstacles||[]).map(o=>`<p><b>${esc(o.type)}:</b> ${fmt(o.width)} W × ${fmt(o.height)} H × ${fmt(o.depth||0)} D · ${fmt(o.from)} from left · ${fmt(o.elev||0)} above floor</p>`).join('')}</details>`;
  }).join('');
  const corners=cornerClearances(D).map(c=>`Wall ${esc(c.wall.name)} corner clear: ${fmt(c.width)}`),aisles=opposingClearances(D).map(c=>`Walls ${esc(c.a.name)} / ${esc(c.b.name)} narrowest modeled clear aisle: ${fmt(c.width)}`);
  return `<h3>All measurements</h3><p>In inches, to the nearest 1/16″. A negative clearance indicates an overlap. Aisles are measured between the modeled cabinet faces; verify clothing, doors and installation clearances separately.</p>${[...corners,...aisles].length?`<p><b>Corner and aisle clearance:</b> ${[...corners,...aisles].join(' · ')}</p>`:''}${rows}`;
}
// Dimension lines as model-coordinate 3D endpoints, for projection both in the
// live orbit view and the fallback axonometric drawing.
export function dimensions3d(D,selected=null){
  const frames=wallFrames(D),dims=[];
  for(const w of D.walls){if(w.kind==='open'||w.doorway)continue;const f=frames.get(w.id);if(!f)continue;const {units,returns,gaps,allGaps,length}=wallMeasurements(w,D);
    const P=(s,t,y)=>{const [x,z]=at(f,s,t);return [x,y,z];};
    const add=(a,b,label,type,id=null)=>dims.push({a,b,label,type,id,wall:w.id,normal:f.n});
    const maxD=Math.max(3,...units.filter(p=>!p.bridge).map(p=>p.d),...returns.map(p=>p.d));
    for(const p of units){
      const t=p.d+0.25,mid=p.x+p.w/2, detail=true;
      add(P(p.x,t,p.top+0.45),P(p.x+p.w,t,p.top+0.45),`${inchLabel(p.w)} ${p.turn?'main':'W'} × ${inchLabel(p.d)} D`,p.turn?'return':'width',p.it.id);if(p.turn)dims.at(-1).always=true;
      if(p.bridge){add(P(mid,t,p.top),P(mid,t,p.top+.1),'Top '+inchLabel(p.top),'height',p.it.id);}
      if(detail&&!p.bridge){
        add(P(p.x+p.w,t,p.y),P(p.x+p.w,t,p.top),`${inchLabel(p.h)} H`,'height',p.it.id);
        if(p.clearAbove>EPS&&w.kind!=='island')add(P(mid,t,p.top),P(mid,t,p.aboveBoundary),`${inchLabel(p.clearAbove)} ${Math.abs(p.aboveBoundary-p.ceiling)<EPS?'to ceiling':'above'}`,'clearance',p.it.id);
        if(p.clearBelow>EPS)add(P(mid,t,p.belowBoundary),P(mid,t,p.bottom),`${inchLabel(p.clearBelow)} ${p.belowBoundary<EPS?'from floor':'below'}`,'clearance',p.it.id);
      }
    }
    for(const r of returns){
      add(P(r.from,r.d+.5,r.top+.6),P(r.to,r.d+.5,r.top+.6),inchLabel(r.width)+' return × '+inchLabel(r.d)+' D','return',r.it.id);
      dims.at(-1).always=true;
      if(r.exposedWidth>EPS&&r.exposedWidth<r.width-EPS){
        add(P(r.exposedFrom,r.d+1.25,r.top-1.5),P(r.exposedTo,r.d+1.25,r.top-1.5),inchLabel(r.exposedWidth)+' exposed run','return',r.it.id);dims.at(-1).always=true;
      }
    }
    if(units.length||returns.length)for(const g of gaps)add(P(g.from,maxD+2,0.45),P(g.to,maxD+2,0.45),`${inchLabel(g.width)} ${g.wallEnd?'to wall':'gap'}`,'gap');
    for(const g of allGaps.filter(g=>g.row!=='lower'&&!gaps.some(l=>Math.abs(l.from-g.from)<EPS&&Math.abs(l.to-g.to)<EPS))){
      const z=Math.max(1,...units.filter(p=>p.row===g.row).map(p=>p.top))+1;
      add(P(g.from,maxD+2,z),P(g.to,maxD+2,z),inchLabel(g.width)+(g.wallEnd?' to wall':' gap'),'gap');
    }
    for(const o of w.openings||[]){const x=num(o.from),y=o.type==='window'?num(o.sill):0;add(P(x,.2,y+num(o.height)),P(x+num(o.width),.2,y+num(o.height)),inchLabel(o.width)+' '+o.type+' W','width');add(P(x,.2,y),P(x,.2,y+num(o.height)),inchLabel(o.height)+' H','height');}
    if(!units.length&&!returns.length&&length>0)add(P(0,0.35,1),P(length,0.35,1),`${inchLabel(length)} wall`,'gap');
  }
  for(const c of cornerClearances(D)){
    const f=frames.get(c.wall.id),P=s=>{const [x,z]=at(f,s,c.depth);return [x,1.2,z];};
    dims.push({a:P(c.from),b:P(c.to),label:inchLabel(c.width)+' corner clear',type:'gap',wall:c.wall.id,normal:f.n});
  }
  for(const c of opposingClearances(D))dims.push({a:[c.from[0],1,c.from[1]],b:[c.to[0],1,c.to[1]],label:inchLabel(c.width)+' aisle',type:'gap',wall:c.a.id,normal:[0,0],always:true});
  return dims;
}
