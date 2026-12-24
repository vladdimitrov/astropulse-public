import {calculateNatal,compareNatalCharts} from './natal.js';
import {sofiaDate} from './day.js';
import {searchPlaces,placeById,placeLabel} from './places.js';
import {bodyInfo,signs,aspectInfo,synastryReflection} from './reading.js';
import {zodiacWheel} from './wheel.js';
const $=id=>document.getElementById(id);
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n};
const fmt=n=>new Intl.NumberFormat('bg-BG',{maximumFractionDigits:2}).format(n);
const form=$('syn-form'),filter=$('syn-filter');
let current=null;
function clearResult(){
 current=null;$('syn-result').hidden=true;$('syn-summary').textContent='';$('syn-filter-state').textContent='';
 for(const id of ['syn-wheels','syn-focus','syn-aspects','syn-overlay'])$(id).replaceChildren();
 filter.value='all';
}
function error(text){$('syn-error').textContent=text;$('syn-error').hidden=!text;}
function makePerson(key,label){
 const panel=$('person-template').content.firstElementChild.cloneNode(true),fields={};
 panel.querySelector('legend').textContent=label;
 for(const n of panel.querySelectorAll('[data-field]')){const name=n.dataset.field;n.id=key+'-'+name;fields[name]=n;}
 for(const n of panel.querySelectorAll('[data-for]'))n.htmlFor=key+'-'+n.dataset.for;
 fields.date.max=sofiaDate();
 const resetOverlap=()=>{fields.overlap.value='reject';fields.overlap.disabled=true;fields['overlap-box'].hidden=true;fields['overlap-note'].textContent='';};
 const search=()=>{
  const {items,total}=searchPlaces(fields.query.value);
  const placeholder=el('option','','Избери място');placeholder.value='';placeholder.disabled=true;placeholder.selected=true;fields.place.replaceChildren(placeholder);
  for(const p of items){const option=el('option','',placeLabel(p));option.value=p.id;fields.place.append(option);}
  fields['place-note'].textContent=total?('Показани '+items.length+' от '+total+' места. Избери точния резултат.'):'Няма резултат. Опитай друго име или ръчни координати.';
 };
 const sync=()=>{
  const manual=fields.manual.checked;
  fields['search-fields'].hidden=manual;fields.query.disabled=manual;fields.place.disabled=manual;
  fields.coordinates.hidden=!manual;fields.coordinates.disabled=!manual;
 };
 fields.query.addEventListener('input',search);
 fields.place.addEventListener('change',()=>{
   const p=placeById.get(fields.place.value);
   if(p)fields['place-note'].textContent=p.timeZone+' · '+fmt(p.latitude)+'° / '+fmt(p.longitude)+'°';
 });
 fields.manual.addEventListener('change',sync);
 panel.addEventListener('input',e=>{if(e.target!==fields.overlap)resetOverlap();});
 panel.addEventListener('change',e=>{if(e.target!==fields.overlap)resetOverlap();});
 const read=()=>{
  const p=placeById.get(fields.place.value);
  const coords=fields.manual.checked?{latitude:fields.latitude.valueAsNumber,longitude:fields.longitude.valueAsNumber,timeZone:fields.zone.value.trim()}:p?{latitude:p.latitude,longitude:p.longitude,timeZone:p.timeZone}:null;
  if(!coords)throw Error('Избери място на раждане.');
  return {date:fields.date.value,time:fields.time.value,...coords,disambiguation:fields.overlap.value};
 };
 const calculate=()=>{
  try{return calculateNatal(read());}
  catch(err){
   if(err.code==='ambiguous'){
    fields['overlap-box'].hidden=false;fields.overlap.disabled=false;
    fields['overlap-note'].textContent=err.candidates.map((utc,i)=>(i?'Втори':'Първи')+' · '+utc.slice(11,16)+' UTC').join(' / ');
    fields.overlap.focus();throw Error(label+': местният час се е повторил. Избери първия или втория.');
   }
   if(err.code==='nonexistent')throw Error(label+': този местен час не е съществувал. Провери часа.');
   throw Error(label+': провери датата, часовата зона и мястото.');
  }
 };
 $('syn-fields').append(panel);search();sync();resetOverlap();
 return {calculate,reset(){search();sync();resetOverlap();}};
}
const people=[makePerson('a','Човек А'),makePerson('b','Човек Б')];
for(const zone of new Set(['Europe/Sofia','UTC',...(Intl.supportedValuesOf?.('timeZone')??[])])){
 const o=el('option');o.value=zone;$('syn-zones').append(o);
}
function row(values){const tr=el('tr');for(const v of values)tr.append(el('td','',v));return tr;}
function renderAspects(){
 if(!current)return;
 const items=filter.value==='all'?current.aspects:current.aspects.filter(a=>a.type===filter.value);
 $('syn-aspects').replaceChildren(...items.map(a=>row([bodyInfo[a.a][0],aspectInfo[a.type][0],bodyInfo[a.b][0],fmt(a.orb)+'°'])));
 $('syn-filter-state').textContent=items.length+' от '+current.aspects.length+' аспекта'+(!items.length?' · Няма аспекти в тази група.':'');
}
function chartCard(chart,label){
 const card=el('div','syn-chart');card.append(el('h3','',label),zodiacWheel(chart));
 const sun=chart.positions.find(p=>p.body==='Sun'),moon=chart.positions.find(p=>p.body==='Moon');
 const asc=chart.ascendant.status==='calculated'?signs[chart.ascendant.sign][0]:'—';
 card.append(el('p','field-note','Слънце: '+signs[sun.sign][0]+' · Луна: '+signs[moon.sign][0]+' · Асцендент: '+asc));return card;
}
function overlayCard(points,label){
 const card=el('div','syn-overlay-table'),table=el('table'),head=el('thead'),header=el('tr');
 for(const name of ['Тяло','Знак','Дом']){const th=el('th','',name);th.scope='col';header.append(th);}
 head.append(header);const tbody=el('tbody');tbody.append(...points.map(p=>row([bodyInfo[p.body][0],signs[p.sign][0]+' '+fmt(p.longitude%30)+'°',p.otherHouse===null?'—':String(p.otherHouse)])));
 table.append(head,tbody);card.append(el('h3','',label),table);return card;
}
function render(a,b){
 current=compareNatalCharts(a,b);
 $('syn-wheels').replaceChildren(chartCard(a,'Човек А'),chartCard(b,'Човек Б'));
 $('syn-summary').textContent=current.aspects.length+' изчислени междучартови аспекта. '+(a.houses&&b.houses?'Асценденти и домове са налични и за двете карти.':'Поне една карта е без изчислим асцендент и домове.');
 const highlights=current.aspects.slice(0,3);
 $('syn-focus').replaceChildren(...highlights.map(f=>{
  const r=synastryReflection(f),card=el('article','transit');
  card.append(el('h3','',r.title),el('p','theme-line',r.theme),el('p','prompt',r.prompt),el('p','factor','Орбис '+fmt(f.orb)+'° от '+fmt(f.maxOrb)+'°'));return card;
 }));
 if(!highlights.length)$('syn-focus').append(el('p','field-note','Няма аспекти в избраните орбиси.'));
 $('syn-overlay').replaceChildren(overlayCard(current.aInB,'Човек А в домовете на Б'),overlayCard(current.bInA,'Човек Б в домовете на А'));
 renderAspects();$('syn-result').hidden=false;$('syn-result-title').focus({preventScroll:true});$('syn-result').scrollIntoView({block:'nearest'});
}
filter.addEventListener('change',renderAspects);
form.addEventListener('input',()=>{clearResult();error('');});
form.addEventListener('change',()=>{clearResult();error('');});
form.addEventListener('submit',e=>{
 e.preventDefault();clearResult();error('');if(!form.reportValidity())return;
 try{const [a,b]=people.map(p=>p.calculate());render(a,b);}catch(err){error(err.message);}
});
$('syn-clear').addEventListener('click',()=>{form.reset();people.forEach(p=>p.reset());clearResult();error('');$('a-date').focus();});
// Theme is transient on this page as well; no browser storage is touched.
$('theme').addEventListener('click',()=>{
 const light=document.documentElement.dataset.theme!=='light';document.documentElement.dataset.theme=light?'light':'dark';
 $('theme').setAttribute('aria-pressed',String(light));$('theme').setAttribute('aria-label',light?'Тъмна тема':'Светла тема');$('theme').textContent=light?'☼':'☾';
});
form.hidden=false;
