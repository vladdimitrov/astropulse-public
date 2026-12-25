import {SearchMoonQuarter,NextMoonQuarter,SearchGlobalSolarEclipse,SearchLunarEclipse,SearchSunLongitude} from "./astronomy.js";
import {BODIES,computeAstroDay,longitude,normalize,zodiacSign,parseDate,addDays,noonSofia,separation} from './day.js';
import {calculateAscendant,wholeSignHouses,personalTransits,NATAL_VERSION} from './natal.js';
export const ADVANCED_VERSION='advanced-v1';
export function skyDay(date){
 const sky=computeAstroDay(date),instant=noonSofia(date),before=new Date(+instant-43200000),after=new Date(+instant+43200000);
 return {...sky,positions:sky.positions.map(p=>{
  const delta=normalize(longitude(p.body,after)-longitude(p.body,before)+180)-180;
  return {...p,dailyMotion:delta,retrograde:delta<0};
 })};
}
export function upcomingSkyEvents(date,days=180){
 const start=parseDate(date);if(!Number.isInteger(days)||days<1||days>366)throw RangeError('Invalid event range');
 const first=new Date(+noonSofia(date)-43200000),end=new Date(+first+days*86400000);
 const out=[];let q=SearchMoonQuarter(first);
 for(let i=0;i<60&&q.time.date<end;i++,q=NextMoonQuarter(q))out.push({kind:'quarter',quarter:q.quarter,utc:q.time.date.toISOString()});
 // Next eclipse of each type, when inside this range. Global solar geometry, not local visibility.
 for(const [kind,event] of [['solar-eclipse',SearchGlobalSolarEclipse(first)],['lunar-eclipse',SearchLunarEclipse(first)]]){
  if(event.peak.date<end)out.push({kind,type:event.kind,utc:event.peak.date.toISOString()});
 }
 return out.sort((a,b)=>a.utc.localeCompare(b.utc)||a.kind.localeCompare(b.kind));
}
export function solarReturn(natal,year,{latitude,longitude:lon}={}){
 if(natal?.version!==NATAL_VERSION||natal.precision!=='timed'||!Number.isInteger(year)||year<1900||year>2100)throw RangeError('Timed natal chart and year 1900–2100 required');
 const birth=new Date(natal.instantUtc),target=natal.positions.find(p=>p.body==='Sun')?.longitude;
 if(!Number.isFinite(+birth)||!Number.isFinite(target))throw RangeError('Invalid birth chart');
 // Search around the UTC birth anniversary; handles leap day by JS calendar normalization.
 const anniversary=Date.UTC(year,birth.getUTCMonth(),birth.getUTCDate(),12),start=new Date(anniversary-5*86400000);
 const found=SearchSunLongitude(target,start,10);
 if(!found)throw Error('Solar longitude search did not converge');
 const date=found.date,positions=BODIES.map(body=>{const l=longitude(body,date);return {body,longitude:l,sign:zodiacSign(l)}});
 if(separation(positions[0].longitude,target)>0.0001)throw Error('Solar return longitude mismatch');
 const hasLocation=latitude!=null||lon!=null;
 const ascendant=hasLocation?calculateAscendant(date,latitude,lon):{status:'unknown-location',sign:null,longitude:null};
 const houses=ascendant.status==='calculated'?wholeSignHouses(ascendant):null;
 return {version:ADVANCED_VERSION,year,utc:date.toISOString(),targetLongitude:target,positions:positions.map(p=>({...p,house:houses?.find(h=>h.sign===p.sign)?.house??null})),ascendant,houses};
}
export function timelineDay(natal,date){
 const t=personalTransits(natal,date);return {date:t.date,status:t.status,sampleUtc:t.sampleUtc,total:t.factors.length,highlights:t.highlights};
}
export function timelineDates(start,days){
 parseDate(start);if(![30,90,365].includes(days))throw RangeError('Invalid timeline length');
 const result=[];for(let i=0;i<days;i++){const date=addDays(start,i);result.push(date);if(date==='2100-12-31')break;}return result;
}
