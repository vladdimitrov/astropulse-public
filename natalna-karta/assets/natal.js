// Calculation only. No account, storage, network calls or predictive interpretations.
import {AstroTime,Observer,Vector,RotateVector,Rotation_ECT_EQD,Rotation_EQD_HOR,HorizonFromVector} from "./astronomy.js";
import {ASPECTS,BODIES,EPHEMERIS_VERSION,SIGNS,longitude,majorAspects,normalize,separation,zodiacSign,computeAstroDay,parseDate,addDays} from './day.js';
import {BIRTH_TIME_VERSION,resolveBirthTime,localBirthDay} from './birth-time.js';
export const NATAL_VERSION='natal-v1';
export const TRANSIT_VERSION='personal-transits-v1';
export const HOUSE_SYSTEM='whole-sign';
const FRAME='geocentric-true-ecliptic-of-date-tropical';
const HOUR=3600000, RAD=Math.PI/180;
function coordinates(lat,lon){
  if(lat==null&&lon==null)return null;
  if(!Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>90||Math.abs(lon)>180)throw new RangeError('Latitude/longitude outside supported coordinates.');
  return {latitude:lat,longitude:lon};
}
function at(body,instant){
  const value=longitude(body,instant);
  return {body,longitude:value,sign:zodiacSign(value)};
}
// Ecliptic/horizon intersection in true-of-date rotation frames.
// Horizontal right-handed coordinates are north, west, up. The eastern point has y<0.
export function calculateAscendant(instant,lat,lon){
  const coord=coordinates(lat,lon);
  if(!coord||!(instant instanceof Date)||!Number.isFinite(instant.getTime()))throw new RangeError('Instant and coordinates required.');
  // Conservative v1 guard: edge/polar geometry will need a separate validation pass.
  if(Math.abs(lat)>=66)return {status:'unsupported-latitude',longitude:null,sign:null};
  const time=new AstroTime(instant),observer=new Observer(lat,lon,0);
  const ecliptic=Rotation_ECT_EQD(time),horizontal=Rotation_EQD_HOR(time,observer);
  const project=(x,y)=>RotateVector(horizontal,RotateVector(ecliptic,new Vector(x,y,0,time)));
  const x=project(1,0),y=project(0,1);
  if(Math.hypot(x.z,y.z)<1e-10)return {status:'degenerate',longitude:null,sign:null};
  let l=Math.atan2(-x.z,y.z);
  let p=project(Math.cos(l),Math.sin(l));
  if(p.y>0){l+=Math.PI;p=project(Math.cos(l),Math.sin(l));}
  if(Math.abs(p.y)<1e-10)return {status:'degenerate',longitude:null,sign:null};
  const h=HorizonFromVector(p,null),value=normalize(l/RAD);
  if(Math.abs(h.lat)>1e-7||h.lon>=180||h.lon<=0)throw new Error('Invalid eastern horizon intersection.');
  return {status:'calculated',longitude:value,sign:zodiacSign(value)};
}
export function wholeSignHouses(ascendant){
  if(ascendant?.status!=='calculated'||!SIGNS.includes(ascendant.sign)||zodiacSign(ascendant.longitude)!==ascendant.sign)throw new RangeError('A valid calculated ascendant is required.');
  const start=SIGNS.indexOf(ascendant.sign);
  return Array.from({length:12},(_,i)=>({house:i+1,sign:SIGNS[(start+i)%12],longitude:((start+i)%12)*30}));
}
function withHouse(p,houses){
  return {...p,house:houses?.find(h=>h.sign===p.sign)?.house??null};
}
export function calculateNatal(input){
  if(!input||typeof input!=='object')throw new TypeError('Birth details required.');
  const {date,time=null,timeZone,latitude=null,longitude:lon=null,disambiguation='reject'}=input;
  const coord=coordinates(latitude,lon);
  const common={version:NATAL_VERSION,ephemeris:EPHEMERIS_VERSION,timeVersion:BIRTH_TIME_VERSION,frame:FRAME,houseSystem:null};
  if(time==null||time===''){
    const intervals=localBirthDay(date,timeZone);
    const samples=[];
    for(const period of intervals){
      const first=period.start.getTime(),end=period.end.getTime();
      for(let ms=first;ms<end;ms+=HOUR)samples.push(new Date(ms));
      samples.push(new Date(end-1000));
    }
    // Approximate whole-date silhouettes only. Every position remains explicitly uncertain.
    const positions=BODIES.map(body=>{
      const values=samples.map(instant=>at(body,instant));
      return {body,precision:'date-only-sampled',possibleSigns:[...new Set(values.map(v=>v.sign))],sampledLongitudes:values.map(v=>v.longitude)};
    });
    return {...common,precision:'date-only',sampleCount:samples.length,positions,ascendant:{status:'unknown-time',longitude:null,sign:null},houses:null,aspects:null};
  }
  const resolved=resolveBirthTime(date,time,timeZone,disambiguation),instant=resolved.instant;
  const ascendant=coord?calculateAscendant(instant,coord.latitude,coord.longitude):{status:'unknown-location',longitude:null,sign:null};
  const houses=ascendant.status==='calculated'?wholeSignHouses(ascendant):null;
  const positions=BODIES.map(body=>withHouse(at(body,instant),houses));
  return {...common,precision:'timed',instantUtc:instant.toISOString(),disambiguation:resolved.disambiguation,positions,ascendant,
    houseSystem:houses?HOUSE_SYSTEM:null,houses,aspects:majorAspects(positions)};
}
// Cross-chart aspects are factual angular geometry, not interpreted outcomes.
const TRANSIT_ASPECTS=Object.freeze([{type:'conjunction',angle:0,maxOrb:3},{type:'sextile',angle:60,maxOrb:2},{type:'square',angle:90,maxOrb:2.5},{type:'trine',angle:120,maxOrb:2.5},{type:'opposition',angle:180,maxOrb:3}].map(Object.freeze));
export function personalTransits(natal,date){
  parseDate(date);
  if(natal?.version!==NATAL_VERSION)throw new RangeError('Unsupported natal chart.');
  if(natal.precision!=='timed')return {version:TRANSIT_VERSION,date,status:'birth-time-required',sampleUtc:null,factors:[],highlights:[]};
  if(!Array.isArray(natal.positions)||natal.positions.length!==BODIES.length||
    new Set(natal.positions.map(p=>p.body)).size!==BODIES.length||
    natal.positions.some(p=>!BODIES.includes(p.body)||!Number.isFinite(p.longitude)))throw new RangeError('Invalid natal positions.');
  const snapshot=computeAstroDay(date);
  const targets=[...natal.positions];
  if(natal.ascendant?.status==='calculated'){
    if(!Number.isFinite(natal.ascendant.longitude))throw new RangeError('Invalid ascendant.');
    targets.push({body:'Ascendant',longitude:natal.ascendant.longitude});
  }
  const factors=[];
  for(const moving of snapshot.positions)for(const target of targets){
    const distance=separation(moving.longitude,target.longitude);
    for(const a of TRANSIT_ASPECTS){
      const orb=Math.abs(distance-a.angle);
      if(orb<=a.maxOrb)factors.push({id:moving.body+':'+target.body+':'+a.type,transiting:moving.body,natal:target.body,type:a.type,angle:a.angle,
        separation:distance,orb,maxOrb:a.maxOrb,transitingLongitude:moving.longitude,natalLongitude:target.longitude});
    }
  }
  factors.sort((a,b)=>a.orb/a.maxOrb-b.orb/b.maxOrb||(a.id<b.id?-1:a.id>b.id?1:0));
  const highlights=[],used=new Set();
  for(const f of factors){if(used.has(f.transiting))continue;highlights.push(f);used.add(f.transiting);if(highlights.length===3)break;}
  return {version:TRANSIT_VERSION,date,status:'calculated',sampleUtc:snapshot.sampleUtc,factors,highlights};
}

// Seven consecutive Sofia calendar days, using exactly the daily transit calculation.
export function personalTransitWeek(natal,startDate){
  parseDate(startDate);
  const days=[];
  for(let offset=0;offset<7;offset++){
    const date=addDays(startDate,offset);
    days.push(personalTransits(natal,date));
    if(date==='2100-12-31')break;
  }
  return days;
}

// Compare membership in the same orbs at adjacent noon samples, not exact event times.
// Keep geometry independent from any editorial interpretation.
export function compareTransitDays(previous,current){
  if(previous?.version!==TRANSIT_VERSION||current?.version!==TRANSIT_VERSION||
    addDays(previous.date,1)!==current.date)throw new RangeError('Expected consecutive transit dates.');
  if(previous.status!=='calculated'||current.status!=='calculated')
    return {status:'birth-time-required',entered:[],continuing:[],left:[]};
  const old=new Set(previous.factors.map(f=>f.id)),now=new Set(current.factors.map(f=>f.id));
  return {status:'calculated',entered:current.factors.filter(f=>!old.has(f.id)),
    continuing:current.factors.filter(f=>old.has(f.id)),left:previous.factors.filter(f=>!now.has(f.id))};
}

// Synastry is the angular comparison of two exact natal charts; no score or prediction.
export const SYNASTRY_VERSION='synastry-v1';
function synastryPoints(chart){
  if(chart?.version!==NATAL_VERSION||chart.precision!=='timed'||!Array.isArray(chart.positions)||
    chart.positions.length!==BODIES.length||new Set(chart.positions.map(p=>p.body)).size!==BODIES.length||
    chart.positions.some(p=>!BODIES.includes(p.body)||!Number.isFinite(p.longitude)||p.longitude<0||p.longitude>=360||p.sign!==zodiacSign(p.longitude)))
    throw new RangeError('Two timed natal charts are required.');
  const points=chart.positions.map(({body,longitude,sign})=>({body,longitude,sign}));
  if(chart.ascendant?.status==='calculated'){
    const {longitude,sign}=chart.ascendant;
    if(!Number.isFinite(longitude)||longitude<0||longitude>=360||sign!==zodiacSign(longitude))throw new RangeError('Invalid ascendant.');
    points.push({body:'Ascendant',longitude,sign});
  }
  return points;
}
export function compareNatalCharts(a,b){
  const first=synastryPoints(a),second=synastryPoints(b),aspects=[];
  for(const p of first)for(const q of second){
    const difference=Math.abs(p.longitude-q.longitude),distance=Math.min(difference,360-difference);
    for(const {type,angle,orb:maxOrb} of ASPECTS){
      const orb=Math.abs(distance-angle);
      if(orb<=maxOrb)aspects.push({a:p.body,b:q.body,type,angle,separation:distance,orb,maxOrb});
    }
  }
  aspects.sort((x,y)=>x.orb/x.maxOrb-y.orb/y.maxOrb||x.a.localeCompare(y.a,'en')||x.b.localeCompare(y.b,'en')||x.type.localeCompare(y.type,'en'));
  const overlay=(points,chart)=>points.map(p=>({...p,otherHouse:chart.ascendant?.status==='calculated'?wholeSignHouses(chart.ascendant).find(h=>h.sign===p.sign).house:null}));
  return {version:SYNASTRY_VERSION,aspects,aInB:overlay(first,b),bInA:overlay(second,a)};
}
