import {bgRows} from './places-bg.js';
import {worldRows} from './places-world.js';

// Search is entirely local. No geocoding service or birth data is transmitted.
const translit={а:'a',б:'b',в:'v',г:'g',д:'d',е:'e',ж:'zh',з:'z',и:'i',й:'y',к:'k',л:'l',м:'m',н:'n',о:'o',п:'p',р:'r',с:'s',т:'t',у:'u',ф:'f',х:'h',ц:'ts',ч:'ch',ш:'sh',щ:'sht',ъ:'a',ь:'y',ю:'yu',я:'ya'};
const normalize=s=>s.toLowerCase().normalize('NFD').replace(/(?<=\p{Script=Latin})\p{M}+/gu,'').normalize('NFC').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const latin=s=>[...s.toLowerCase()].map(c=>translit[c]??c).join('');
const countryNames=new Intl.DisplayNames(['bg'],{type:'region'});
const englishCountries=new Intl.DisplayNames(['en'],{type:'region'});
const bgDuplicateKeys=new Map();
for(const [,name,type,region,municipality] of bgRows){
 const key=[name,type,region,municipality].join('|');
 bgDuplicateKeys.set(key,(bgDuplicateKeys.get(key)??0)+1);
}
const bg=bgRows.map(([id,name,type,region,municipality,latitude,longitude])=>{
 const key=[name,type,region,municipality].join('|');
 const detail=type+' · '+region+(region===municipality?'':' / '+municipality)+(bgDuplicateKeys.get(key)>1?' · ЕКАТТЕ '+id:'');
 return {id:'bg-'+id,name,type,country:'BG',countryName:'България',region,municipality,latitude,longitude,timeZone:'Europe/Sofia',detail,aliases:latin(name)+' '+latin(name).replaceAll('iya','ia')};
});
const world=worldRows.map(([country,name,local,latitude,longitude,timeZone,alias])=>({
 id:country.toLowerCase()+'-'+normalize(local).replaceAll(' ','-'),name,type:'гр.',country,countryName:countryNames.of(country),latitude,longitude,timeZone,
 detail:countryNames.of(country)+' · '+local,aliases:[local,alias].join(' ')
}));
export const places=Object.freeze([...bg,...world].map(p=>Object.freeze(p)));
export const placeById=new Map(places.map(p=>[p.id,p]));
export const placeLabel=p=>p.name+' · '+p.detail;
const index=places.map(p=>{
 const names=[p.name,p.aliases,latin(p.name),latin(p.name).replaceAll('iya','ia')].map(normalize);
 const context=[p.name,p.aliases,p.detail,p.countryName,p.country,englishCountries.of(p.country),latin(p.detail),latin(p.countryName),p.id].map(normalize).join(' ');
 return {p,names,context};
});
const favorites=['София','Пловдив','Варна','Бургас','Русе','Стара Загора','Плевен','Лондон','Берлин'];
export const popularPlaces=Object.freeze(favorites.map(name=>places.find(p=>p.name===name&&p.type==='гр.')).filter(Boolean));
const collator=new Intl.Collator('bg',{sensitivity:'base',numeric:true});
export function searchPlaces(query,limit=12){
 const q=normalize(query);
 if(!q)return {items:popularPlaces.slice(0,limit),total:popularPlaces.length};
 const tokens=q.split(' ');
 const matches=[];
 for(const {p,names,context} of index){
  if(!tokens.every(t=>context.includes(t)))continue;
  const score=names.some(n=>n===q)?0:names.some(n=>n.startsWith(q))?1:names.some(n=>n.includes(q))?2:3;
  matches.push({p,score});
 }
 matches.sort((a,b)=>a.score-b.score||Number(b.p.type==='гр.')-Number(a.p.type==='гр.')||Number(b.p.country==='BG')-Number(a.p.country==='BG')||collator.compare(placeLabel(a.p),placeLabel(b.p)));
 return {items:matches.slice(0,limit).map(m=>m.p),total:matches.length};
}
