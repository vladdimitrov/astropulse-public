// IANA local civil time -> UTC. No guessed timezone or silent DST adjustment.
import {parseDate} from './day.js';
const HOUR=3600000, MINUTE=60000;
export const BIRTH_TIME_VERSION='birth-time-v1';
const formatters=new Map();
function formatter(zone){
  if(typeof zone!=='string'||!(zone==='UTC'||/^[A-Za-z0-9_+-]+(?:\/[A-Za-z0-9_+-]+)+$/.test(zone)))throw new RangeError('Select an IANA time zone (e.g. Europe/Sofia).');
  if(!formatters.has(zone)){
    const fmt=new Intl.DateTimeFormat('en-CA',{timeZone:zone,calendar:'gregory',numberingSystem:'latn',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
    // Keep a small cache in a long-lived process.
    if(formatters.size>=64)formatters.clear();
    formatters.set(zone,fmt);
  }
  return formatters.get(zone);
}
function wallParts(ms,zone){
  return Object.fromEntries(formatter(zone).formatToParts(new Date(ms)).filter(x=>x.type!=='literal').map(x=>[x.type,x.value]));
}
function wallStamp(ms,zone){
  const p=wallParts(ms,zone);
  return Date.UTC(+p.year,+p.month-1,+p.day,+p.hour,+p.minute,+p.second);
}
function wallDate(ms,zone){
  const p=wallParts(ms,zone);return p.year+'-'+p.month+'-'+p.day;
}
export class BirthTimeError extends RangeError{
  constructor(code,message,candidates=[]){super(message);this.name='BirthTimeError';this.code=code;this.candidates=candidates;}
}
export function localBirthCandidates(date,time,zone){
  const day=parseDate(date).getTime();formatter(zone);
  if(typeof time!=='string'||!/^([01]\d|2[0-3]):[0-5]\d$/.test(time))throw new RangeError('Enter time in HH:MM.');
  const [h,m]=time.split(':').map(Number),wall=day+h*HOUR+m*MINUTE;
  // Collect nearby historical offsets on both sides of any civil-time change.
  // UTC validation also handles non-hour and pre-1970 second-level offsets.
  const offsets=new Set();
  for(let t=wall-48*HOUR;t<=wall+48*HOUR;t+=2*HOUR)offsets.add(wallStamp(t,zone)-t);
  const candidates=[...offsets].map(offset=>wall-offset).filter(t=>wallStamp(t,zone)===wall);
  return [...new Set(candidates)].sort((a,b)=>a-b).map(t=>new Date(t));
}
export function resolveBirthTime(date,time,zone,disambiguation='reject'){
  if(!['reject','earlier','later'].includes(disambiguation))throw new RangeError('Unknown time disambiguation.');
  const candidates=localBirthCandidates(date,time,zone);
  if(!candidates.length)throw new BirthTimeError('nonexistent','This local time did not exist in the selected time zone.');
  if(candidates.length>1&&disambiguation==='reject')throw new BirthTimeError('ambiguous','Choose which of the repeated local times is correct.',candidates.map(d=>d.toISOString()));
  const instant=disambiguation==='later'?candidates.at(-1):candidates[0];
  return {instant,ambiguous:candidates.length>1,disambiguation:candidates.length>1?disambiguation:null};
}
// Return UTC intervals belonging to the whole civil date (including 23/25-hour dates).
// No assumption that midnight itself exists. Resolve transition boundaries to seconds.
export function localBirthDay(date,zone){
  const day=parseDate(date).getTime();formatter(zone);
  const matches=t=>wallDate(t,zone)===date;
  const start=day-36*HOUR,end=day+60*HOUR,step=30*MINUTE;
  const intervals=[];let previous=start,active=matches(start),open=active?start:null;
  if(active)throw new Error('Civil date outside search bounds.');
  function boundary(lo,hi,wasActive){
    while(hi-lo>1000){
      const mid=Math.floor((lo+hi)/2000)*1000;
      if(matches(mid)===wasActive)lo=mid;else hi=mid;
    }
    return hi;
  }
  for(let t=start+step;t<=end;t+=step){
    const same=matches(t);
    if(same!==active){
      const edge=boundary(previous,t,active);
      if(same)open=edge;else {intervals.push({start:new Date(open),end:new Date(edge)});open=null;}
      active=same;
    }
    previous=t;
  }
  if(active)throw new Error('Civil date outside search bounds.');
  if(!intervals.length)throw new BirthTimeError('nonexistent-date','This calendar date did not exist in the selected time zone.');
  return intervals;
}
