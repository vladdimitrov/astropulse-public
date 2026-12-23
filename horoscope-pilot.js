import {pilotDays} from './horoscope-pilot-data.js';
const dateKey=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Sofia',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const card=document.getElementById('daily-horoscope');
const note=document.getElementById('horoscope-note');
const link=document.getElementById('horoscope-link');
function render(){
  const date=dateKey(), data=pilotDays[date];
  if(note&&link){
    note.textContent=data?'Днешният хороскоп носи лично вдъхновение за всеки от дванадесетте знака. Избери своя.':'Дневният хороскоп се подготвя. Разгледай символиката на своя знак.';
    link.textContent=data?'Прочети хороскопа':'Към зодиите';
  }
  if(!card)return;
  const entry=data?.[document.body.dataset.profileSign];
  card.hidden=!entry;
  if(!entry)return;
  card.querySelector('time').dateTime=date;
  card.querySelector('time').textContent=new Intl.DateTimeFormat('bg-BG',{dateStyle:'long',timeZone:'Europe/Sofia'}).format(new Date(date+'T12:00:00Z'));
  for(const key of ['general','love','work','energy','guidance'])card.querySelector('[data-field="'+key+'"]').textContent=entry[key];
}
render();document.addEventListener('visibilitychange',()=>{if(!document.hidden)render()});setInterval(render,60000);
