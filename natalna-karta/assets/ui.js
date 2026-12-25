import {calculateNatal,personalTransits,personalTransitWeek,compareTransitDays} from './natal.js';
import {sofiaDate,addDays,computeAstroDay} from './day.js';
import {searchPlaces,placeLabel} from './places.js';
import {signs,bodyInfo,aspectInfo,reflection,signReflection,readingSeed,phaseNames} from './reading.js';
import {zodiacWheel} from './wheel.js';
const $=id=>document.getElementById(id);
const date=$('birth-date'),time=$('birth-time'),unknown=$('unknown-time'),place=$('birth-place'),manual=$('manual-place'),ambiguity=$('ambiguous');
const form=$('birth-form');
const choose=(t,cls,txt)=>{const el=document.createElement(t);if(cls)el.className=cls;if(txt!==undefined)el.textContent=txt;return el};
const put=(id,t)=>{$(id).textContent=t};
const fmtDate=d=>new Intl.DateTimeFormat('bg-BG',{dateStyle:'long',timeZone:'UTC'}).format(new Date(d+'T12:00:00Z'));
const number=n=>new Intl.NumberFormat('bg-BG',{maximumFractionDigits:2}).format(n);
function withinSign(lon){const minutes=Math.floor((lon%30)*60+1e-8);return Math.floor(minutes/60)+'° '+String(minutes%60).padStart(2,'0')+'′';}
let selectedPlace=null,manualMode=false,results=[],activeIndex=-1,lastInput=null;
const placeList=$('place-list'),placeCount=$('place-count'),manualToggle=$('manual-toggle');
function closePlaces(){
 placeList.hidden=true;placeCount.hidden=true;place.setAttribute('aria-expanded','false');
 place.removeAttribute('aria-activedescendant');activeIndex=-1;results=[];placeList.replaceChildren();placeCount.textContent='';
}
function activatePlace(index){
 activeIndex=index;
 for(const [i,el] of [...placeList.children].entries())el.setAttribute('aria-selected',String(i===index));
 if(index>=0){const el=placeList.children[index];place.setAttribute('aria-activedescendant',el.id);el.scrollIntoView({block:'nearest'});}
 else place.removeAttribute('aria-activedescendant');
}
function openPlaces(){
 if(manualMode)return;
 const {items,total}=searchPlaces(place.value);
 results=items;placeList.replaceChildren();activeIndex=-1;place.removeAttribute('aria-activedescendant');
 for(const [i,p] of items.entries()){
  const el=choose('li');el.id='place-option-'+i;el.setAttribute('role','option');el.setAttribute('aria-selected','false');
  el.append(choose('span','place-name',p.name),choose('span','place-region',p.detail));
  el.addEventListener('mousedown',e=>e.preventDefault());
  el.addEventListener('click',()=>selectPlace(p));
  placeList.append(el);
 }
 placeList.hidden=!items.length;place.setAttribute('aria-expanded',String(Boolean(items.length)));
 placeCount.hidden=false;placeCount.textContent=total>items.length?'Показани са '+items.length+' от '+total+' места. Уточни името или района.':!total?'Въведи друго име или използвай ръчните координати.':place.value?'Намерени места: '+total:'Популярни градове';
}
function selectPlace(p){
 selectedPlace=p;place.value=placeLabel(p);place.setCustomValidity('');closePlaces();
 clearAmbiguity();clearError();clearResult();syncFields();
}
place.addEventListener('input',()=>{
 selectedPlace=null;place.setCustomValidity('Избери населено място от резултатите.');openPlaces();
});
place.addEventListener('focus',()=>{if(!selectedPlace)openPlaces();});
place.addEventListener('click',()=>{if(!selectedPlace&&placeList.hidden)openPlaces();});
place.addEventListener('keydown',e=>{
 if(e.key==='ArrowDown'||e.key==='ArrowUp'){
  e.preventDefault();if(placeList.hidden){openPlaces();if(placeList.hidden)return;}
  const index=e.key==='ArrowDown'?(activeIndex+1)%results.length:(activeIndex<0?results.length-1:(activeIndex-1+results.length)%results.length);
  activatePlace(index);
 }else if(e.key==='Enter'&&!placeList.hidden){
  e.preventDefault();if(activeIndex>=0)selectPlace(results[activeIndex]);
 }else if(e.key==='Escape'){e.preventDefault();closePlaces();}
});
place.addEventListener('blur',closePlaces);
manualToggle.addEventListener('click',()=>{
 manualMode=!manualMode;selectedPlace=null;place.value='';closePlaces();
 clearAmbiguity();clearError();clearResult();syncFields();
 if(manualMode)$('latitude').focus();else place.focus();
});
const zones=Intl.supportedValuesOf?.('timeZone')??['Europe/Sofia','UTC'];
for(const z of new Set(['Europe/Sofia','UTC',...zones])){const o=document.createElement('option');o.value=z;$('time-zones').append(o);}
date.max=sofiaDate();
function syncFields(){
 time.disabled=unknown.checked;time.required=!unknown.checked;
 const isManual=manualMode;manual.hidden=!isManual;manual.disabled=!isManual;place.disabled=isManual;place.required=!isManual;
 manualToggle.setAttribute('aria-pressed',String(isManual));manualToggle.textContent=isManual?'Обратно към търсенето на място':'Въведи координати ръчно';
 place.setCustomValidity(!isManual&&!selectedPlace?'Избери населено място от резултатите.':'');
 const p=selectedPlace;
 put('place-details',p?p.timeZone+' · '+number(p.latitude)+'° / '+number(p.longitude)+'° · приблизителни координати':isManual?'Въведи координатите и часовата зона на мястото.':'Търси град или село по име и област. Координатите са приблизителни.');
}
function clearAmbiguity(){ambiguity.hidden=true;ambiguity.disabled=true;$('time-options').replaceChildren();}
function clearError(){$('form-error').hidden=true;put('form-error','');}
function clearResult(){
 lastInput=null;$('profile-save').disabled=true;
 $('before').hidden=false;$('result').hidden=true;$('today').hidden=true;$('placements').hidden=true;
 for(const id of ['chart-wrap','big-three','transit-cards','transit-days','personal-counts','personal-delta-list','positions-body','aspects-list'])$(id).replaceChildren();
 $('chart-wrap').hidden=true;$('transit-week').hidden=true;$('personal-overview').hidden=true;$('personal-changes').hidden=true;$('personal-highlight-title').hidden=true;$('personal-delta-details').open=false;$('aspects').hidden=true;$('aspects').open=false;
 for(const id of ['chart-meta','chart-status','today-date','selected-transit-date','today-status','personal-sun','personal-moon','personal-phase','personal-compare-note'])put(id,'');
}
function invalidate(e){
 if(!ambiguity.contains(e.target))clearAmbiguity();
 clearError();clearResult();syncFields();
}
form.addEventListener('input',invalidate);
form.addEventListener('change',invalidate);
$('clear').addEventListener('click',()=>{form.reset();selectedPlace=null;manualMode=false;closePlaces();clearAmbiguity();clearError();clearResult();syncFields();date.focus();});
// Production shares the site's existing theme preference, never birth information.
// The standalone review does not read or write browser storage.
const production=document.documentElement.dataset.natalProduction==='true';
const themeKey='astropulse:preview:theme';
function theme(mode,save=false){
 const light=mode==='light';
 document.documentElement.dataset.theme=light?'light':'dark';
 $('theme').setAttribute('aria-pressed',String(light));$('theme').setAttribute('aria-label',light?'Тъмна тема':'Светла тема');put('theme',light?'☼':'☾');
 if(production&&save)try{localStorage.setItem(themeKey,JSON.stringify(light?'light':'dark'));}catch{}
}
if(production)try{theme(JSON.parse(localStorage.getItem(themeKey)));}catch{}
$('theme').addEventListener('click',()=>theme(document.documentElement.dataset.theme==='light'?'dark':'light',true));
function error(msg){put('form-error',msg);$('form-error').hidden=false;}
function showTimeOptions(candidates){
 const container=$('time-options');container.replaceChildren();
 for(const [i,utc] of candidates.entries()){
  const label=choose('label','time-choice'),radio=document.createElement('input');radio.type='radio';radio.name='birth-overlap';radio.value=i===0?'earlier':'later';radio.required=true;
  label.append(radio,document.createTextNode((i===0?'Първи час':'Втори час')+' · '+utc.slice(11,16)+' UTC'));container.append(label);
 }
 ambiguity.hidden=false;ambiguity.disabled=false;container.querySelector('input').focus();
}
function readInput(){
 const p=selectedPlace;
 let coords;
 if(p)coords={latitude:p.latitude,longitude:p.longitude,timeZone:p.timeZone};
 else if(manualMode)coords={latitude:$('latitude').valueAsNumber,longitude:$('longitude').valueAsNumber,timeZone:$('time-zone').value.trim()};
 else throw new Error('Избери място на раждане.');
 return {date:date.value,time:unknown.checked?null:time.value,...coords,disambiguation:ambiguity.hidden?'reject':(ambiguity.querySelector('input:checked')?.value??'reject')};
}
function renderMini(role,position,chart){
 const info=bodyInfo[role],card=choose('article','mini'),glyph=choose('span',role==='Ascendant'?'glyph asc-mini':'glyph',role==='Ascendant'?info[1]:info[1]+'\uFE0E');glyph.setAttribute('aria-hidden','true');card.append(glyph);
 const headings={Sun:'Слънце · идентичност',Moon:'Луна · вътрешен свят',Ascendant:'Асцендент · присъствие'};
 card.append(choose('h3','',headings[role]));
 if(!position||position.status&&position.status!=='calculated'){
  card.append(choose('p','sign','По точен час и място'),choose('p','',chart.precision==='date-only'?'Асцендентът се изчислява при известен час.':'Виж условията за изчисление на асцендента.'));
 }else if(chart.precision==='date-only'){
  const names=position.possibleSigns.map(id=>signs[id][0]).join(' / ');
  card.append(choose('p','sign',names),choose('p','',position.possibleSigns.length>1?'Възможни знаци според часовите проби.':'Знак според часовите проби.'));
 }else{
  const v=signReflection(role,position.sign);
  card.append(choose('p','sign',v.sign),choose('p','',v.prompt));
 }
 return card;
}
function renderPositions(chart){
 const timed=chart.precision==='timed';$('degree-heading').hidden=!timed;$('house-heading').hidden=!chart.houses;
 const tbody=$('positions-body');tbody.replaceChildren();
 for(const p of chart.positions){
  const row=choose('tr'),name=choose('td');
  name.append(choose('span','table-glyph',bodyInfo[p.body][1]),document.createTextNode(bodyInfo[p.body][0]));
  const sign=choose('td','',timed?signs[p.sign][0]:p.possibleSigns.map(s=>signs[s][0]).join(' / '));
  row.append(name,sign);
  if(timed)row.append(choose('td','',withinSign(p.longitude)));
  if(chart.houses)row.append(choose('td','',String(p.house)));
  tbody.append(row);
 }
 const list=$('aspects-list');list.replaceChildren();
 if(chart.aspects?.length){
  $('aspects').hidden=false;
  for(const a of chart.aspects)list.append(choose('li','',bodyInfo[a.a][0]+' · '+aspectInfo[a.type][0]+' · '+bodyInfo[a.b][0]+' · орбис '+number(a.orb)+'°'));
 }else $('aspects').hidden=true;
 $('placements').hidden=false;
}
function factorLabel(f){
 return bodyInfo[f.transiting][0]+' · '+aspectInfo[f.type][0]+' · натална позиция: '+bodyInfo[f.natal][0]+' · '+number(f.orb)+'° орбис';
}
function renderPersonalOverview(data,previous){
 const sky=computeAstroDay(data.date);
 for(const [id,body] of [['personal-sun','Sun'],['personal-moon','Moon']]){
  const sign=signs[sky.positions.find(p=>p.body===body).sign];
  put(id,sign[1]+' '+sign[0]);
 }
 put('personal-phase',phaseNames[sky.moon.sector]);
 $('personal-overview').hidden=false;
 const counts=$('personal-counts'),list=$('personal-delta-list');
 counts.replaceChildren();list.replaceChildren();$('personal-delta-details').open=false;
 $('personal-highlight-title').hidden=data.status!=='calculated';
 if(!previous||data.status!=='calculated'){
  $('personal-changes').hidden=true;put('personal-compare-note','');return;
 }
 const diff=compareTransitDays(previous,data);
 if(diff.status!=='calculated'){$('personal-changes').hidden=true;return;}
 const groups=[['entered','Нови в орбис'],['continuing','Остават в орбис'],['left','Извън орбис']];
 for(const [key,label] of groups){
  const count=choose('div','personal-count');count.append(choose('strong','',String(diff[key].length)),choose('span','',label));counts.append(count);
  const group=choose('section','personal-delta-group');
  group.append(choose('h4','',label));
  if(!diff[key].length)group.append(choose('p','field-note','Няма аспекти в тази група.'));
  else{const ul=choose('ul');for(const f of diff[key])ul.append(choose('li','',factorLabel(f)));group.append(ul);}
  list.append(group);
 }
 put('personal-compare-note','Сравнение на '+fmtDate(previous.date)+' и '+fmtDate(data.date)+' в 12:00 ч. Това не е точен начален или краен час на аспект.');
 $('personal-changes').hidden=false;
}
function renderTransitDay(chart,data,previous=null){
 const d=data.date;
 put('selected-transit-date',fmtDate(d)+' · дневни транзити');
 renderPersonalOverview(data,previous);
 const cards=$('transit-cards');cards.replaceChildren();
 put('today-status','');
 if(data.status==='birth-time-required'){put('today-status','Личните дневни транзити се изчисляват с точен час на раждане.');return;}
 if(!data.highlights.length){put('today-status','За този ден няма аспекти в избраните орбиси. Посвети малко време на любимата си тема от наталната карта.');return;}
 for(const f of data.highlights){
  const r=reflection(f,d,readingSeed(chart)),card=choose('article','transit');
  const glyph=choose('span','glyph',bodyInfo[f.transiting][1]);glyph.setAttribute('aria-hidden','true');
  card.append(glyph,choose('h3','',r.title),choose('p','theme-line',r.theme),choose('p','prompt',r.prompt),
   choose('p','factor',bodyInfo[f.transiting][0]+' транзит · '+aspectInfo[f.type][0]+' · натална позиция: '+bodyInfo[f.natal][0]+' · '+number(f.orb)+'° орбис'));
  cards.append(card);
 }
}
function renderToday(chart){
 const start=sofiaDate();
 $('today').hidden=false;
 const week=$('transit-week'),days=$('transit-days');
 days.replaceChildren();
 if(chart.precision!=='timed'){
  week.hidden=true;put('today-date','');
  renderTransitDay(chart,personalTransits(chart,start));return;
 }
 const data=personalTransitWeek(chart,start),last=data.at(-1).date;
 const yesterday=start==='1900-01-01'?null:personalTransits(chart,addDays(start,-1));
 put('today-date',fmtDate(start)+' – '+fmtDate(last));
 const dateFormat=new Intl.DateTimeFormat('bg-BG',{day:'numeric',month:'short',timeZone:'UTC'});
 const weekday=new Intl.DateTimeFormat('bg-BG',{weekday:'short',timeZone:'UTC'});
 function select(index){
  for(const [i,button] of [...days.children].entries())button.setAttribute('aria-pressed',String(i===index));
  renderTransitDay(chart,data[index],index===0?yesterday:data[index-1]);
 }
 for(const [i,day] of data.entries()){
  const button=choose('button','transit-day');button.type='button';button.dataset.date=day.date;
  const utc=new Date(day.date+'T12:00:00Z');
  button.append(choose('span','transit-weekday',i===0?'Днес':weekday.format(utc)),choose('span','transit-day-number',dateFormat.format(utc)));
  button.setAttribute('aria-label',(i===0?'Днес, ':'')+fmtDate(day.date));
  button.addEventListener('click',()=>select(i));days.append(button);
 }
 week.hidden=false;select(0);
}
function render(chart,input){
 const chartWrap=$('chart-wrap');chartWrap.replaceChildren();$('before').hidden=true;$('result').hidden=false;
 const timed=chart.precision==='timed';
 put('chart-meta',fmtDate(input.date)+(timed?' · '+input.time:' · Часът е неизвестен')+' · '+(manualMode?input.timeZone:placeLabel(selectedPlace)));
 if(timed){chartWrap.append(zodiacWheel(chart));chartWrap.hidden=false;}else chartWrap.hidden=true;
 const status=timed?(chart.houses?'Тропически зодиак · Whole Sign домове · изчислени позиции за въведения час.':'Изчислени позиции за въведения час. Домовете и асцендентът са достъпни при поддържана географска ширина.'):'Показани са възможни знаци според часови проби през рождената дата. За асцендент, домове и точни градуси е необходим час.';
 put('chart-status',status);
 const cards=$('big-three');cards.replaceChildren();
 for(const b of ['Sun','Moon','Ascendant'])cards.append(renderMini(b,b==='Ascendant'?chart.ascendant:chart.positions.find(p=>p.body===b),chart));
 renderPositions(chart);renderToday(chart);
 lastInput={...input,disambiguation:chart.disambiguation??input.disambiguation};if(production)$('profile-save').disabled=false;
 $('result-title').focus({preventScroll:true});$('result').scrollIntoView({block:'nearest'});
}
form.addEventListener('submit',e=>{
 e.preventDefault();clearError();clearResult();
 if(!form.reportValidity())return;
 try{const input=readInput();const chart=calculateNatal(input);clearAmbiguity();render(chart,input);}
 catch(err){
  if(err.code==='ambiguous'){showTimeOptions(err.candidates);error('Часът се е повторил при смяна на часовото време. Избери първия или втория вариант.');}
  else if(err.code==='nonexistent'){error('Този местен час не е съществувал при смяната на часовото време. Провери часа или избери „Не знам точния час“.');}
  else if(err.code==='nonexistent-date'){error('Тази дата е пропусната в избраната часова зона. Провери датата и зоната.');}
  else if(manualMode&&(!Number.isFinite($('latitude').valueAsNumber)||!Number.isFinite($('longitude').valueAsNumber))){error('Въведи валидни координати.');}
  else {error('Провери календарната дата, координатите и часовата зона.');}
 }
});
form.reset();syncFields();
if(production){
 const key='astropulse:profiles:v1',select=$('profile-select'),name=$('profile-name');
 const read=()=>{try{const rows=JSON.parse(localStorage.getItem(key)||'[]');return Array.isArray(rows)?rows.filter(p=>p&&typeof p.id==='string'&&typeof p.label==='string'&&p.input&&typeof p.input.date==='string').slice(0,5):[];}catch{return [];}};
 const write=rows=>{if(rows.length)localStorage.setItem(key,JSON.stringify(rows));else localStorage.removeItem(key);};
 function refresh(selected=''){
  const rows=read(),empty=choose('option','','Избери профил');empty.value='';select.replaceChildren(empty);
  for(const p of rows){const o=choose('option','',p.label);o.value=p.id;select.append(o);}
  select.value=selected;$('profile-load').disabled=!select.value;$('profile-remove').disabled=!select.value;
 }
 select.addEventListener('change',()=>refresh(select.value));
 $('profile-save').addEventListener('click',()=>{
  try{
   if(!lastInput)return;
   const rows=read();if(rows.length>=5){put('profile-status','До 5 профила. Изтрий един, преди да добавиш нов.');return;}
   const label=name.value.trim()||'Карта '+(rows.length+1),id=crypto.randomUUID();
   const {date,time,timeZone,latitude,longitude,disambiguation}=lastInput;
   rows.push({id,label,input:{date,time,timeZone,latitude,longitude,disambiguation}});
   write(rows);name.value='';refresh(id);put('profile-status','Запазено само в този браузър.');
  }catch{put('profile-status','Локалното хранилище не е достъпно.');}
 });
 $('profile-load').addEventListener('click',()=>{
  const p=read().find(x=>x.id===select.value);if(!p)return;
  form.reset();selectedPlace=null;manualMode=true;closePlaces();clearAmbiguity();clearError();clearResult();
  date.value=p.input.date;time.value=p.input.time??'';unknown.checked=!p.input.time;
  $('latitude').value=p.input.latitude;$('longitude').value=p.input.longitude;$('time-zone').value=p.input.timeZone;
  syncFields();put('profile-status','Данните са заредени. Провери ги и натисни „Изчисли моята карта“. При повторен час избери вариант отново.');date.focus();
 });
 $('profile-remove').addEventListener('click',()=>{
  try{write(read().filter(p=>p.id!==select.value));refresh();put('profile-status','Профилът е изтрит.');}catch{put('profile-status','Локалното хранилище не е достъпно.');}
 });
 $('local-profiles').hidden=false;refresh();
}

