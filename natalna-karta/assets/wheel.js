import {normalize,SIGNS} from './day.js';
import {bodyInfo,signs} from './reading.js';
const NS='http://www.w3.org/2000/svg',C=264;
function node(type,attrs={},text){
 const el=document.createElementNS(NS,type);
 for(const [k,v] of Object.entries(attrs))el.setAttribute(k,String(v));
 if(text!==undefined)el.textContent=text;
 return el;
}
const point=(lon,r,ref)=>{const a=(lon-ref)*Math.PI/180;return [C-r*Math.cos(a),C+r*Math.sin(a)]};
const line=(svg,a,b,attrs={})=>svg.append(node('line',{x1:a[0],y1:a[1],x2:b[0],y2:b[1],...attrs}));
const label=(svg,lon,r,ref,txt,cls)=>{const [x,y]=point(lon,r,ref);svg.append(node('text',{x,y,class:cls},txt));};
// Move labels only; leader line starts at the true ecliptic longitude.
// Split at the largest unoccupied angle, enforce minimum angular label separation.
export function spreadLabels(positions,minimum=16){
 if(!positions.length)return [];
 if(positions.length*minimum>=360)throw new RangeError('Too many labels for one ring');
 const sorted=positions.map(p=>({...p,longitude:normalize(p.longitude)})).sort((a,b)=>a.longitude-b.longitude||a.body.localeCompare(b.body));
 let gap=-1,start=0;
 for(let i=0;i<sorted.length;i++){
  const g=(i===sorted.length-1?sorted[0].longitude+360:sorted[i+1].longitude)-sorted[i].longitude;
  if(g>gap){gap=g;start=(i+1)%sorted.length;}
 }
 const cut=normalize(sorted[start].longitude-gap/2);
 const ordered=[...sorted.slice(start),...sorted.slice(0,start)];
 const desired=ordered.map(p=>normalize(p.longitude-cut));
 const angles=desired.map((v,i)=>Math.max(v,i===0?minimum/2:0));
 for(let i=1;i<angles.length;i++)angles[i]=Math.max(angles[i],angles[i-1]+minimum);
 angles[angles.length-1]=Math.min(angles.at(-1),360-minimum/2);
 for(let i=angles.length-2;i>=0;i--)angles[i]=Math.min(angles[i],angles[i+1]-minimum);
 return ordered.map((p,i)=>({...p,labelLongitude:normalize(angles[i]+cut)}));
}
export function zodiacWheel(chart){
 if(chart.precision!=='timed')throw new Error('Exact positions required for the wheel');
 const hasAsc=chart.ascendant.status==='calculated',ref=hasAsc?chart.ascendant.longitude:0;
 const svg=node('svg',{viewBox:'0 0 528 528',class:'chart-svg',role:'img','aria-label':'Натална карта с изчислените положения на небесните тела'+(hasAsc?', асцендент и Whole Sign домове':'; без домове')});
 svg.append(node('title',{},'Натална карта — точни положения по еклиптична дължина'));
 const ring=(r,fill='none',stroke='var(--line)',width=1)=>svg.append(node('circle',{cx:C,cy:C,r,fill,stroke,'stroke-width':width}));
 ring(248,'var(--chart)','var(--gold)',1.2);ring(241);ring(203,'var(--panel-solid)','var(--gold)',1);
 ring(189);ring(178);ring(126,'none','var(--line)',1);ring(110);
 for(let i=0;i<360;i+=5){
  const major=i%30===0;
  line(svg,point(i,203,ref),point(i,major?189:197,ref),{stroke:major?'var(--gold-strong)':'var(--muted)','stroke-opacity':major?.8:.5,'stroke-width':major?1.2:.7});
 }
 for(let i=0;i<12;i++){
  const start=i*30;
  line(svg,point(start,248,ref),point(start,203,ref),{stroke:'var(--gold)','stroke-opacity':.65});
  label(svg,start+15,223,ref,signs[SIGNS[i]][1]+'\uFE0E','sign-glyph');
 }
 if(chart.houses)for(const h of chart.houses){
  line(svg,point(h.longitude,189,ref),point(h.longitude,178,ref),{stroke:'var(--gold)','stroke-opacity':.65});
  label(svg,h.longitude+15,183.5,ref,h.house,'house-number');
 }
 // Aspect web uses true positions. Up to 12 closest aspects for legibility; all are listed below.
 const pos=Object.fromEntries(chart.positions.map(p=>[p.body,p.longitude]));
 for(const a of chart.aspects.slice(0,12)){
  const cool=a.type==='square'||a.type==='opposition';
  line(svg,point(pos[a.a],110,ref),point(pos[a.b],110,ref),{stroke:cool?'var(--chart-blue)':'var(--gold)','stroke-width':1.15,'stroke-opacity':.53,'stroke-dasharray':cool?'4 3':'none'});
 }
 for(const p of spreadLabels(chart.positions)){
  const a=point(p.longitude,172,ref),b=point(p.longitude,164,ref),c=point(p.labelLongitude,149,ref);
  svg.append(node('polyline',{points:[a,b,c].map(q=>q.join(',')).join(' '),fill:'none',stroke:'var(--gold)','stroke-width':.85,'stroke-opacity':.8}));
  svg.append(node('circle',{cx:a[0],cy:a[1],r:3,fill:'var(--gold-strong)'}));
  const [x,y]=point(p.labelLongitude,147,ref);
  svg.append(node('circle',{cx:x,cy:y,r:13.9,fill:'var(--chart)',stroke:'var(--line)'}));
  const g=node('text',{x,y,class:'planet-glyph'},bodyInfo[p.body][1]);g.append(node('title',{},bodyInfo[p.body][0]));svg.append(g);
 }
 if(hasAsc){
  const [x,y]=point(ref,248,ref);const [i,j]=point(ref,235,ref);
  svg.append(node('path',{d:`M ${x-4} ${y-6} L ${i} ${j} L ${x-4} ${y+6} Z`,fill:'var(--gold-strong)'}));
  svg.append(node('text',{x:17,y:C-15,class:'asc-label'},'ASC'));
 }
 return svg;
}
