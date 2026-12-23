// Geocentric apparent tropical ecliptic of date, sampled at 12:00 Europe/Sofia.
// Astronomy Engine is MIT licensed; the version is pinned in package-lock.json.
import {Body, Ecliptic, EclipticGeoMoon, GeoVector, MoonPhase, SunPosition} from "./astronomy.js";

export const EPHEMERIS_VERSION='astronomy-engine@2.1.19';
export const ASTRO_VERSION='astro-day-v1';
export const TIME_ZONE='Europe/Sofia';
export const SIGNS=Object.freeze(['aries','taurus','gemini','cancer','leo','virgo','libra','scorpio','sagittarius','capricorn','aquarius','pisces']);
export const BODIES=Object.freeze(['Sun','Moon','Mercury','Venus','Mars','Jupiter','Saturn','Uranus','Neptune','Pluto']);
const PHASES=['new-sector','waxing-crescent','first-quarter-sector','waxing-gibbous','full-sector','waning-gibbous','last-quarter-sector','waning-crescent'];
export const ASPECTS=Object.freeze([
  {type:'conjunction',angle:0,orb:6},{type:'sextile',angle:60,orb:4},
  {type:'square',angle:90,orb:5},{type:'trine',angle:120,orb:5},{type:'opposition',angle:180,orb:6}
].map(Object.freeze));
const fmt=new Intl.DateTimeFormat('en-CA',{timeZone:TIME_ZONE,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
export function parseDate(date){
  if(typeof date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(date))throw new Error('Expected YYYY-MM-DD');
  const d=new Date(date+'T00:00:00Z');
  if(!Number.isFinite(d.getTime())||d.toISOString().slice(0,10)!==date||d.getUTCFullYear()<1900||d.getUTCFullYear()>2100)throw new Error('Date outside supported calendar 1900–2100: '+date);
  return d;
}
export function addDays(date,days){
  if(!Number.isInteger(days))throw new Error('Expected integer day offset');
  const d=parseDate(date);d.setUTCDate(d.getUTCDate()+days);
  const next=d.toISOString().slice(0,10);parseDate(next);return next;
}
export function sofiaDate(now=new Date()){
  const p=Object.fromEntries(fmt.formatToParts(now).map(x=>[x.type,x.value]));
  return p.year+'-'+p.month+'-'+p.day;
}
export function noonSofia(date){
  const wanted=parseDate(date).getTime()+12*3600000;
  let utc=wanted;
  for(let i=0;i<4;i++){
    const p=Object.fromEntries(fmt.formatToParts(new Date(utc)).map(x=>[x.type,x.value]));
    const local=Date.UTC(+p.year,+p.month-1,+p.day,+p.hour,+p.minute,+p.second);
    if(local===wanted)return new Date(utc);
    utc+=wanted-local;
  }
  throw new Error('Cannot resolve Sofia noon: '+date);
}
export function normalize(degrees){
  if(!Number.isFinite(degrees))throw new Error('Non-finite angle');
  return ((degrees%360)+360)%360;
}
export function separation(a,b){const d=normalize(a-b);return Math.min(d,360-d);}
export function zodiacSign(degrees){return SIGNS[Math.floor(normalize(degrees)/30)];}
export function moonPhaseAngle(instant){return normalize(MoonPhase(instant));}
export function phaseSector(angle){return PHASES[Math.floor((normalize(angle)+22.5)/45)%8];}
export function longitude(body,instant){
  if(!BODIES.includes(body))throw new Error('Unknown body: '+body);
  if(body==='Sun')return normalize(SunPosition(instant).elon);
  if(body==='Moon')return normalize(EclipticGeoMoon(instant).lon);
  return normalize(Ecliptic(GeoVector(Body[body],instant,true)).elon);
}
export function majorAspects(positions){
  const out=[];
  for(let i=0;i<positions.length;i++)for(let j=i+1;j<positions.length;j++){
    const a=positions[i],b=positions[j],distance=separation(a.longitude,b.longitude);
    for(const aspect of ASPECTS){
      const offset=Math.abs(distance-aspect.angle);
      if(offset<=aspect.orb)out.push({a:a.body,b:b.body,type:aspect.type,angle:aspect.angle,separation:distance,orb:offset});
    }
  }
  return out.sort((a,b)=>a.orb-b.orb||BODIES.indexOf(a.a)-BODIES.indexOf(b.a)||BODIES.indexOf(a.b)-BODIES.indexOf(b.b));
}
export function computeAstroDay(date){
  const instant=noonSofia(date);
  const positions=BODIES.map(body=>{
    const lon=longitude(body,instant);
    return {body,longitude:lon,sign:zodiacSign(lon)};
  });
  const phase=moonPhaseAngle(instant);
  return {date,timeZone:TIME_ZONE,sampleUtc:instant.toISOString(),frame:'geocentric-true-ecliptic-of-date-tropical',astroVersion:ASTRO_VERSION,ephemeris:EPHEMERIS_VERSION,
    positions,moon:{elongation:phase,sector:phaseSector(phase),waxing:phase<180},aspects:majorAspects(positions)};
}
