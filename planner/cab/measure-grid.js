/* Model-inch measurements shared by the drawing and interactive 3D overlays.
   This is a display layer only: no dimension, item position or save is changed. */
import { layoutWall, wallFrames, at, legsOn, ceilingOver, ceilingAt, ceilingTop, ceilingLine, frac, roundNext, cornerAngle, closingCorner, projectOf } from './engine.js';
const EPS=0.01;
const num=v=>Number(v)||0;
export const inchLabel=n=>frac(n,{mark:true});
export function wallMeasurements(w,D){
  const length=num(w.length), lay=layoutWall(w,D), units=lay.filter(p=>p.it.kind!=='gap'&&p.w>EPS).map(p=>{
    const top=p.y+p.h, clg=w.kind==='island'?num(D.ceiling):ceilingOver(w,D,p.x,p.x+p.w,p.d), bridge=p.it.style==='bridge';
    return {...p,top,ceiling:clg,above:clg-top,bottom:bridge?top-num(D.shop.t):p.y,height:bridge?num(D.shop.t):p.h,bridge};
  });
  const spans=units.filter(p=>p.row==='lower'&&!p.bridge).map(p=>[p.x,p.x+p.w]);
  for(const leg of legsOn(w,D))if(leg.p.row==='lower'&&leg.p.it.style!=='bridge')spans.push([leg.turn.s0,leg.turn.s1]);
  spans.sort((a,b)=>a[0]-b[0]);let end=0;const gaps=[];
  for(const [lo,hi] of spans){if(lo>end+EPS)gaps.push({from:end,to:Math.min(length,lo),width:Math.min(length,lo)-end});end=Math.max(end,hi);}
  if(length>end+EPS)gaps.push({from:end,to:length,width:length-end});
  return {units,gaps:gaps.filter(g=>g.width>EPS).map(g=>({...g,wallEnd:g.from<=EPS||g.to>=length-EPS})),length};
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
  }
  return out;
}
// Dimension lines as model-coordinate 3D endpoints, for projection both in the
// live orbit view and the fallback axonometric drawing.
export function dimensions3d(D,selected=null){
  const frames=wallFrames(D),dims=[];
  for(const w of D.walls){if(w.kind==='open'||w.doorway)continue;const f=frames.get(w.id);if(!f)continue;const {units,gaps,length}=wallMeasurements(w,D);
    const P=(s,t,y)=>{const [x,z]=at(f,s,t);return [x,y,z];};
    const add=(a,b,label,type,id=null)=>dims.push({a,b,label,type,id,wall:w.id,normal:f.n});
    const maxD=Math.max(3,...units.filter(p=>!p.bridge).map(p=>p.d));
    for(const p of units){
      const t=p.d+0.25,mid=p.x+p.w/2, detail=true;
      add(P(p.x,t,p.top+0.45),P(p.x+p.w,t,p.top+0.45),`${inchLabel(p.w)} W`,'width',p.it.id);
      if(detail&&!p.bridge){
        add(P(p.x+p.w,t,p.y),P(p.x+p.w,t,p.top),`${inchLabel(p.h)} H`,'height',p.it.id);
        add(P(mid,0,p.top+0.45),P(mid,p.d,p.top+0.45),`${inchLabel(p.d)} D`,'depth',p.it.id);
        if(p.above>EPS&&w.kind!=='island')add(P(mid,t,p.top),P(mid,t,p.ceiling),`${inchLabel(p.above)} ceiling`,'clearance',p.it.id);
        if(p.y>EPS)add(P(mid,t,0),P(mid,t,p.y),`${inchLabel(p.y)} floor`,'clearance',p.it.id);
      }
    }
    if(units.length)for(const g of gaps)add(P(g.from,maxD+2,0.45),P(g.to,maxD+2,0.45),`${inchLabel(g.width)} ${g.wallEnd?'to wall':'gap'}`,'gap');
    if(!units.length&&length>0)add(P(0,0.35,1),P(length,0.35,1),`${inchLabel(length)} wall`,'gap');
  }
  for(const c of cornerClearances(D)){
    const f=frames.get(c.wall.id),P=s=>{const [x,z]=at(f,s,c.depth);return [x,1.2,z];};
    dims.push({a:P(c.from),b:P(c.to),label:inchLabel(c.width)+' corner clear',type:'gap',wall:c.wall.id,normal:f.n});
  }
  return dims;
}
