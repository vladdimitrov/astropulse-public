import { dateKey, makePool, selectDaily, attribution, shareText } from './impulse-engine.js';
import { approvedThoughts } from './impulse-catalogue.js';
(() => {
  'use strict';
  const $ = (s) => document.querySelector(s);
  const namespace = 'astropulse:preview:';
  const get = (key, fallback) => {
    try { return JSON.parse(localStorage.getItem(namespace + key)) ?? fallback; }
    catch { return fallback; }
  };
  const set = (key, value) => { try { localStorage.setItem(namespace + key, JSON.stringify(value)); } catch {} };
  const thoughts = makePool(approvedThoughts);
  const signs = {
    aries:['Овен','Огън · кардинален знак. В традицията е свързан с инициативност, смелост и нови начала.'],
    taurus:['Телец','Земя · неподвижен знак. Символизира устойчивост, сетивност и грижа за материалния свят.'],
    gemini:['Близнаци','Въздух · подвижен знак. Свързва се с любопитство, общуване и разнообразие.'],
    cancer:['Рак','Вода · кардинален знак. Символизира принадлежност, емоционалност и грижа.'],
    leo:['Лъв','Огън · неподвижен знак. Свързва се с творческо изразяване, щедрост и увереност.'],
    virgo:['Дева','Земя · подвижен знак. Свързва се с наблюдателност, практичност и внимание към детайла.'],
    libra:['Везни','Въздух · кардинален знак. Символизира равновесие, сътрудничество и хармония.'],
    scorpio:['Скорпион','Вода · неподвижен знак. Свързва се с дълбочина, промяна и вътрешна сила.'],
    sagittarius:['Стрелец','Огън · подвижен знак. Свързва се с изследване, свобода и широк поглед.'],
    capricorn:['Козирог','Земя · кардинален знак. Символизира постоянство, отговорност и целенасоченост.'],
    aquarius:['Водолей','Въздух · неподвижен знак. Свързва се с независимост, идеи и общност.'],
    pisces:['Риби','Вода · подвижен знак. Символизира въображение, чувствителност и съпричастност.']
  };
  function randomSeed() {
    try { return Array.from(crypto.getRandomValues(new Uint32Array(4)),x=>x.toString(16).padStart(8,'0')).join(''); }
    catch { return String(Math.random()); }
  }
  const track = (name) => { try { window.astropulseStats?.event(name); } catch {} };
  let seed = get('seed',null);
  if (typeof seed !== 'string' || !seed) { seed=randomSeed();set('seed',seed); }
  let saved = get('favorites',[]);
  if(!Array.isArray(saved))saved=[];
  let active;
  let renderedDate;
  let history=get('seen',[]);
  function refreshDaily() {
    const now=new Date(),date=dateKey(now);
    $('#greeting').textContent=now.getHours()<12?'Добро утро!':now.getHours()<18?'Добър ден!':'Добър вечер!';
    $('#birth-title').textContent='Родените на '+new Intl.DateTimeFormat('bg',{day:'numeric',month:'long'}).format(now);
    if(renderedDate===date)return;
    renderedDate=date;
    const result=selectDaily({pool:thoughts,seed,date,previous:active??get('daily',null),seen:history});
    active=result.active;history=result.seen;set('seen',history);set('daily',active?{date,id:active.id}:null);
    $('#impulse-empty').hidden=Boolean(active);
    $('#impulse-quote').hidden=!active;
    $('#impulse-actions').hidden=!active;
    if(!active){$('#thought').textContent='';$('#thought-credit').textContent='';return;}
    $('#thought').textContent=active.text;renderAttribution($('#thought-credit'),active);renderSave();track('impulse_view');
  }
  function renderAttribution(element,thought) {
    const credit=attribution(thought);
    element.replaceChildren(document.createTextNode(credit?'— '+credit:''));
    if(thought.source) {
      const link=document.createElement('a');link.href=thought.source;link.target='_blank';link.rel='noopener noreferrer';
      link.textContent='Източник';element.append(' · ',link);
    }
  }
  function renderSave(){
    if(!active)return;
    const isSaved=saved.includes(active.id);$('#save').setAttribute('aria-pressed',String(isSaved));
    $('#save').textContent=(isSaved?'♥ Запазена мисъл':'♡ Запази мисълта');
  }
  $('#save').addEventListener('click',()=>{if(!active)return;saved=saved.includes(active.id)?saved.filter(id=>id!==active.id):[...saved,active.id];set('favorites',saved);renderSave();renderFavorites();track(saved.includes(active.id)?'impulse_save':'impulse_unsave');});
  $('#share').addEventListener('click',async()=>{
    if(!active)return;
    const text=shareText(active);
    try {
      if(navigator.share){await navigator.share({text});$('#share-status').textContent='';track('impulse_share');}
      else if(navigator.clipboard){await navigator.clipboard.writeText(text);$('#share-status').textContent='Мисълта е копирана.';track('impulse_share');}
      else {$('#share-status').textContent='Копирай текста: '+text;}
    }catch(error){if(error?.name!=='AbortError')$('#share-status').textContent='Копирай текста: '+text;}
  });
  const signButtons=[...document.querySelectorAll('[data-sign]')];
  const horoscopeLink=$('#horoscope-link');
  const profileLink=(key)=>signButtons.find(b=>b.dataset.sign===key)?.closest('.sign-tile')?.querySelector('.sign-profile');
  function updateHoroscopeLink(){
    const selected=signButtons.find(b=>b.getAttribute('aria-pressed')==='true');
    const profile=selected&&profileLink(selected.dataset.sign);
    const available=horoscopeLink.dataset.available==='true';
    horoscopeLink.href=profile?profile.getAttribute('href')+(available?'#daily-horoscope':''):'#zodiac';
    horoscopeLink.textContent=profile?(available?'Хороскоп: ':'Профил: ')+signs[selected.dataset.sign][0]:'Избери зодия';
  }
  horoscopeLink.addEventListener('astropulse:horoscope-update',updateHoroscopeLink);
  function selectSign(key){
    if(!Object.hasOwn(signs,key))return;
    signButtons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.sign===key)));
    $('#selection').textContent='Твоята зодия: '+signs[key][0]+' · Запазена само на това устройство.';
    $('#sign-detail').hidden=false;
    $('#sign-name').textContent=signs[key][0];$('#sign-description').textContent=signs[key][1];updateHoroscopeLink();
  }
  signButtons.forEach(b=>b.addEventListener('click',()=>{set('sign',b.dataset.sign);selectSign(b.dataset.sign);track('sign_select');}));
  const lastSign=get('sign',null);
  if(lastSign)selectSign(lastSign);
  updateHoroscopeLink();
  const theme=$('#theme');
  function setTheme(mode){document.documentElement.dataset.theme=mode;theme.setAttribute('aria-pressed',String(mode==='light'));theme.textContent=mode==='light'?'☀':'☾';set('theme',mode);for(const frame of document.querySelectorAll('.sky-widget iframe')){const url=new URL(frame.src);if(url.searchParams.get('theme')!==mode){url.searchParams.set('theme',mode);frame.src=url.href;}}}
  setTheme(get('theme','dark')==='light'?'light':'dark');
  theme.addEventListener('click',()=>setTheme(document.documentElement.dataset.theme==='light'?'dark':'light'));
  document.querySelectorAll('[data-dialog]').forEach(b=>b.addEventListener('click',()=>document.getElementById(b.dataset.dialog).showModal()));
  document.querySelectorAll('dialog .close').forEach(b=>b.addEventListener('click',()=>b.closest('dialog').close()));
  function renderFavorites(){
    const list=$('#favorites-list');list.replaceChildren();
    const items=[...new Set(saved.filter(id=>typeof id==='string'))];
    if(!items.length){const p=document.createElement('p');p.textContent='Все още няма запазени мисли.';list.append(p);return;}
    items.forEach(id=>{
      const thought=thoughts.find(t=>t.id===id);
      const row=document.createElement('div');row.className='favorite-row';
      const body=document.createElement('div');const p=document.createElement('span');
      p.textContent=thought?.text??'Тази мисъл вече не е налична.';body.append(p);
      if(thought){const credit=document.createElement('div');credit.className='muted';renderAttribution(credit,thought);body.append(credit);}
      const remove=document.createElement('button');remove.type='button';remove.textContent='Премахни';
      remove.addEventListener('click',()=>{saved=saved.filter(x=>x!==id);set('favorites',saved);renderFavorites();renderSave();track('impulse_unsave');});
      row.append(body,remove);list.append(row);
    });
  }
  $('#favorites-open').addEventListener('click',()=>{renderFavorites();$('#favorites-dialog').showModal();});
  const month=$('#month'),day=$('#day');
  const months=Array.from({length:12},(_,i)=>new Intl.DateTimeFormat('bg',{month:'long'}).format(new Date(2024,i,1)));
  months.forEach((name,i)=>month.add(new Option(name,String(i+1))));
  const fillDays=(wanted)=>{day.replaceChildren();for(let i=1;i<=new Date(2024,Number(month.value),0).getDate();i++)day.add(new Option(String(i),String(i)));day.value=String(Math.min(wanted,day.options.length));};
  const today=new Date();month.value=String(today.getMonth()+1);fillDays(today.getDate());
  const clearBirthdayResult=()=>{$('#birthday-result').textContent='';$('#birthday-links').replaceChildren();};
  month.addEventListener('change',()=>{fillDays(Number(day.value));clearBirthdayResult();});
  day.addEventListener('change',clearBirthdayResult);
  const threshold=[20,19,21,20,21,21,23,23,23,23,22,22];
  const order=['capricorn','aquarius','pisces','aries','taurus','gemini','cancer','leo','virgo','libra','scorpio','sagittarius'];
  $('#birthday-form').addEventListener('submit',e=>{
    e.preventDefault();const m=Number(month.value)-1,d=Number(day.value);
    const border=Math.abs(d-threshold[m])<=1,key=d<threshold[m]?order[m]:order[(m+1)%12];
    $('#birthday-result').textContent=border?d+' '+months[m]+': гранична дата между '+signs[order[m]][0]+' и '+signs[order[(m+1)%12]][0]+'.':d+' '+months[m]+': традиционно '+signs[key][0]+'. '+signs[key][1];
    const links=$('#birthday-links');links.replaceChildren();
    for(const resultKey of (border?[order[m],order[(m+1)%12]]:[key])){
      const profile=profileLink(resultKey);if(!profile)continue;
      const link=document.createElement('a');link.className='pill';link.href=profile.getAttribute('href');link.textContent='Профил: '+signs[resultKey][0];links.append(link);
    }
  });
  refreshDaily();setInterval(refreshDaily,60000);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshDaily();});
})();
