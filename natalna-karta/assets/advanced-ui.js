import {skyDay,upcomingSkyEvents,solarReturn,timelineDay,timelineDates} from './advanced.js';
import {sofiaDate} from './day.js';
import {calculateNatal} from './natal.js';
import {signs,bodyInfo,aspectInfo,phaseNames} from './reading.js';
import {searchPlaces,placeById,placeLabel} from './places.js';
const $=id=>document.getElementById(id),mode=document.documentElement.dataset.tool;
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n};
const fmt=n=>new Intl.NumberFormat('bg-BG',{maximumFractionDigits:3}).format(n);
const localDate=t=>new Intl.DateTimeFormat('bg-BG',{timeZone:'Europe/Sofia',dateStyle:'medium',timeStyle:'short'}).format(new Date(t));
const row=values=>{const tr=el('tr');for(const v of values)tr.append(el('td',v));return tr};
function status(s){$('tool-status').textContent=s;}
function fail(e){status(e?.message||'Провери въведените данни.');}
function placeSearch(queryId,selectId,noteId){
 const query=$(queryId),select=$(selectId),note=$(noteId);
 function update(){const {items,total}=searchPlaces(query.value);const p=el('option','Избери място');p.value='';p.disabled=true;p.selected=true;select.replaceChildren(p);for(const place of items){const o=el('option',placeLabel(place));o.value=place.id;select.append(o)}note.textContent=items.length+' от '+total+' места';}
 query.addEventListener('input',update);select.addEventListener('change',()=>{const p=placeById.get(select.value);if(p)note.textContent=p.timeZone+' · '+fmt(p.latitude)+'° / '+fmt(p.longitude)+'°';});update();
 return ()=>placeById.get(select.value);
}
const form=$('tool-form');let revision=0;
function clearOutput(){revision++;if($('tool-result'))$('tool-result').hidden=true;if($('tool-rows'))$('tool-rows').replaceChildren();if($('tool-events'))$('tool-events').replaceChildren();status('');}
const profiles=()=>{try{const rows=JSON.parse(localStorage.getItem('astropulse:profiles:v1')||'[]');return Array.isArray(rows)?rows.filter(p=>p&&typeof p.id==='string'&&typeof p.label==='string'&&p.input&&typeof p.input.date==='string').slice(0,5):[];}catch{return [];}};
const timed=p=>typeof p?.input?.time==='string'&&/^\d{2}:\d{2}$/.test(p.input.time);
function birthReader(){
 const read=placeSearch('birth-query','birth-place','birth-note'),select=$('saved-birth'),manual=$('birth-manual'),rows=profiles().filter(timed);
 $('birth-date').max=sofiaDate();
 for(const p of rows){const o=el('option',p.label);o.value=p.id;select.append(o);}
 function sync(){manual.disabled=!!select.value;$('saved-birth-note').textContent=select.value?'Използваме запазените данни само за тази локална калкулация.':rows.length?'Можеш да избереш профил с точен час или да въведеш нови данни.':'Няма запазени профили с точен час. Създай профил в наталната карта.';}
 select.addEventListener('change',sync);sync();
 return ()=>{if(select.value){const p=profiles().find(p=>p.id===select.value&&timed(p));if(!p)throw Error('Профилът вече не е наличен.');return calculateNatal(p.input);}const p=read();if(!p)throw Error('Избери място на раждане.');
 return calculateNatal({date:$('birth-date').value,time:$('birth-time').value,timeZone:p.timeZone,latitude:p.latitude,longitude:p.longitude,disambiguation:$('birth-overlap').value});};
}
if(mode==='personal'){
 function refresh(){
  const rows=profiles(),target=$('personal-profiles');target.replaceChildren();
  if(!rows.length)target.append(el('p','Нямаш запазени профили. Създай натална карта и я запази по избор.'));
  for(const p of rows){const card=el('section',undefined,'tools-profile');card.append(el('h3',p.label),el('p',timed(p)?'Профил с точен час':'Профил без точен час','field-note'));const a=el('a','Отвори наталната карта','outline');a.href='/natalna-karta/';card.append(a);target.append(card);}
  let n=0;try{const d=JSON.parse(localStorage.getItem('astropulse:journal:v1')||'{}');if(d&&typeof d==='object'&&!Array.isArray(d))n=Object.entries(d).filter(([k,v])=>/^\d{4}-\d{2}-\d{2}$/.test(k)&&typeof v==='string'&&v.trim()).length;}catch{}
  $('personal-journal').textContent=n===0?'Няма запазени записи.':n===1?'1 запазен запис':n+' запазени записа';
 }
 form.addEventListener('submit',e=>e.preventDefault());window.addEventListener('storage',refresh);window.addEventListener('pageshow',refresh);refresh();
}else if(mode==='sky'){
 $('sky-date').value=sofiaDate();
 function render(){clearOutput();try{
  const date=$('sky-date').value,d=skyDay(date);
  $('tool-summary').textContent=localDate(d.sampleUtc)+' · '+phaseNames[d.moon.sector]+' · тропически зодиак';
  $('tool-rows').replaceChildren(...d.positions.map(p=>row([bodyInfo[p.body][0],signs[p.sign][0],fmt(p.longitude%30)+'°',fmt(p.dailyMotion)+'°',p.retrograde?'Ретроградно':'Директно'])));
  const labels=['Новолуние','Първа четвърт','Пълнолуние','Последна четвърт'];const types={partial:'частично',total:'пълно',annular:'пръстеновидно',penumbral:'полусенчесто'};
  $('tool-events').replaceChildren(...upcomingSkyEvents(date,180).map(x=>el('li',localDate(x.utc)+' · '+(x.kind==='quarter'?labels[x.quarter]:(x.kind==='solar-eclipse'?'Слънчево затъмнение':'Лунно затъмнение')+' · '+(types[x.type]??x.type)))));
  $('tool-result').hidden=false;
 }catch(e){fail(e);}}
 form.addEventListener('submit',e=>{e.preventDefault();render()});render();
}else if(mode==='solar'){
 const natal=birthReader(),returnPlace=placeSearch('return-query','return-place','return-note');
 $('return-year').value=Number(sofiaDate().slice(0,4));
 form.addEventListener('input',clearOutput);form.addEventListener('change',clearOutput);
 form.addEventListener('submit',e=>{e.preventDefault();clearOutput();try{
  const p=returnPlace();if(!p)throw Error('Избери място за соларната карта.');
  const result=solarReturn(natal(),Number($('return-year').value),p);
  $('tool-summary').textContent=localDate(result.utc)+' (София) · '+result.utc+' UTC · Асцендент: '+(result.ascendant.sign?signs[result.ascendant.sign][0]:'—');
  $('tool-rows').replaceChildren(...result.positions.map(p=>row([bodyInfo[p.body][0],signs[p.sign][0],fmt(p.longitude%30)+'°',p.house??'—'])));
  $('tool-result').hidden=false;
 }catch(e){fail(e);}});
}else if(mode==='timeline'){
 const natal=birthReader();$('timeline-start').value=sofiaDate();
 form.addEventListener('input',clearOutput);form.addEventListener('change',clearOutput);
 form.addEventListener('submit',async e=>{e.preventDefault();clearOutput();const token=revision;try{
 const chart=natal(),dates=timelineDates($('timeline-start').value,Number($('timeline-length').value));
 $('tool-result').hidden=false;$('tool-summary').textContent=dates[0]+' – '+dates.at(-1)+' · проби в 12:00 ч. София';
 for(let i=0;i<dates.length;i+=7){
  if(token!==revision)return;
  const items=dates.slice(i,i+7).map(d=>timelineDay(chart,d));
  for(const d of items)$('tool-rows').append(row([d.date,String(d.total),d.highlights.map(f=>bodyInfo[f.transiting][0]+' '+aspectInfo[f.type][0]+' '+bodyInfo[f.natal][0]+' ('+fmt(f.orb)+'°)').join(' · ')||'—']));
  status(Math.min(i+7,dates.length)+' / '+dates.length+' дни');await new Promise(r=>setTimeout(r,0));
 }
 }catch(e){if(token===revision)fail(e);}});
}else if(mode==='journal'){
 const key='astropulse:journal:v1',date=$('journal-date'),note=$('journal-text');date.value=sofiaDate();
 const get=()=>{try{const data=JSON.parse(localStorage.getItem(key)||'{}');return data&&typeof data==='object'&&!Array.isArray(data)?data:{};}catch{return {};}};
 const put=data=>localStorage.setItem(key,JSON.stringify(data));
 function refresh(){const data=get();$('journal-entries').replaceChildren(...Object.keys(data).sort().reverse().map(d=>{const button=el('button',d,'outline');button.type='button';button.addEventListener('click',()=>{date.value=d;note.value=typeof data[d]==='string'?data[d]:'';status('Отворен запис за '+d);});return button}));note.value=typeof data[date.value]==='string'?data[date.value]:'';}
 date.addEventListener('change',()=>{refresh();status('');});
 form.addEventListener('submit',e=>{e.preventDefault();try{const d=date.value,value=note.value.trim();if(!/^\d{4}-\d{2}-\d{2}$/.test(d)||!value)throw Error('Въведи дата и текст.');const data=get();data[d]=value;put(data);refresh();status('Записано само на това устройство.');}catch(e){fail(e)}});
 $('journal-delete').addEventListener('click',()=>{try{const data=get();delete data[date.value];put(data);refresh();status('Записът е изтрит.');}catch(e){fail(e)}});
 $('journal-clear').addEventListener('click',()=>{$('journal-confirm').hidden=false;});
 $('journal-cancel').addEventListener('click',()=>{$('journal-confirm').hidden=true;});
 $('journal-confirm-delete').addEventListener('click',()=>{try{localStorage.removeItem(key);refresh();$('journal-confirm').hidden=true;status('Всички записи са изтрити.');}catch(e){fail(e)}});
 refresh();
}
form.hidden=false;
