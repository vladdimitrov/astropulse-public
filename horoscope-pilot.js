import {pilotDays} from './horoscope-pilot-data.js';
const dateKey=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Sofia',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const card=document.getElementById('daily-horoscope');
const note=document.getElementById('horoscope-note');
const link=document.getElementById('horoscope-link');
function render(){
  const date=dateKey(), data=pilotDays[date];
  if(note&&link){
    note.textContent=data?'Днешният хороскоп носи лично вдъхновение за всеки от дванадесетте знака. Избери своя.':'Дневният хороскоп се подготвя. Разгледай символиката на своя знак.';
    link.dataset.available=String(Boolean(data));
    link.dispatchEvent(new Event('astropulse:horoscope-update'));
  }
  const hub=document.getElementById('hub-status');
  if(hub){
    const formatted=new Intl.DateTimeFormat('bg-BG',{dateStyle:'long',timeZone:'Europe/Sofia'}).format(new Date(date+'T12:00:00Z'));
    const message=data?'Хороскопи за '+formatted+' · Налични за 12-те зодии.':'За '+formatted+' все още няма одобрен дневен хороскоп. Разгледай постоянните профили.';
    if(hub.textContent!==message)hub.textContent=message;
    for(const a of document.querySelectorAll('[data-hub-sign]')){
      const target=a.getAttribute('href').split('#')[0]+(data?.[a.dataset.hubSign]?'#daily-horoscope':'');
      if(a.getAttribute('href')!==target)a.setAttribute('href',target);
    }
  }
  if(!card)return;
  const entry=data?.[document.body.dataset.profileSign];
  const wasHidden=card.hidden;
  card.hidden=!entry;
  if(!entry)return;
  card.querySelector('time').dateTime=date;
  card.querySelector('time').textContent=new Intl.DateTimeFormat('bg-BG',{dateStyle:'long',timeZone:'Europe/Sofia'}).format(new Date(date+'T12:00:00Z'));
  for(const key of ['general','love','work','energy','guidance'])card.querySelector('[data-field="'+key+'"]').textContent=entry[key];
  if(wasHidden&&location.hash==='#daily-horoscope')requestAnimationFrame(()=>card.scrollIntoView({block:'start'}));
}
render();document.addEventListener('visibilitychange',()=>{if(!document.hidden)render()});setInterval(render,60000);
