/* Preview content: original draft thoughts, not a launch-ready reviewed catalogue. */
(() => {
  'use strict';
  const $ = (s) => document.querySelector(s);
  const namespace = 'astropulse:preview:';
  const get = (key, fallback) => {
    try { return JSON.parse(localStorage.getItem(namespace + key)) ?? fallback; }
    catch { return fallback; }
  };
  const set = (key, value) => { try { localStorage.setItem(namespace + key, JSON.stringify(value)); } catch {} };
  const thoughts = [
    ['t01','Всяко начало носи нова възможност.'],
    ['t02','Дай си време да откриеш радостта в малките неща.'],
    ['t03','Една спокойна крачка напред също е напредък.'],
    ['t04','Остави място за любопитство в днешния ден.'],
    ['t05','Можеш да започнеш оттам, където си.'],
    ['t06','Намери миг за благодарност и го запази.'],
    ['t07','Нека усилията ти бъдат придружени от доброта.'],
    ['t08','Позволи си да се зарадваш и на недовършеното.'],
    ['t09','Днес не е нужно да знаеш всички отговори.'],
    ['t10','Създай малко пространство за онова, което обичаш.'],
    ['t11','Твоята стойност не се измерва с днешния резултат.'],
    ['t12','Спокойствието може да започне с една минута тишина.'],
    ['t13','Отнеси се към себе си със същата доброта, която даваш на другите.'],
    ['t14','Дори в обикновен ден има нещо, което си струва да забележиш.'],
    ['t15','Нека днешният избор бъде малко по-близо до това, което цениш.'],
    ['t16','Не е нужно да бързаш, за да се движиш в добра посока.'],
    ['t17','Направи място за малка радост, без да чакаш идеалния момент.'],
    ['t18','Един искрен разговор може да направи деня по-светъл.'],
    ['t19','Дай на новата идея време и въздух, преди да я оцениш.'],
    ['t20','Днес можеш да бъдеш едновременно смел и нежен към себе си.'],
    ['t21','Малките избори, които правиш с внимание, имат своята красота.']
  ];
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
  const dateKey = (d) => [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
  function randomSeed() {
    try { return Array.from(crypto.getRandomValues(new Uint32Array(4)),x=>x.toString(16).padStart(8,'0')).join(''); }
    catch { return String(Math.random()); }
  }
  let seed = get('seed',null);
  if (typeof seed !== 'string' || !seed) { seed=randomSeed();set('seed',seed); }
  const score = (id) => {
    let h=2166136261;
    for(const c of seed+':'+id) h=Math.imul(h^c.charCodeAt(0),16777619);
    return h>>>0;
  };
  let saved = get('favorites',[]);
  if(!Array.isArray(saved))saved=[];
  let active;
  function refreshDaily() {
    const now=new Date(),date=dateKey(now);
    $('#greeting').textContent=now.getHours()<12?'Добро утро!':now.getHours()<18?'Добър ден!':'Добър вечер!';
    $('#birth-title').textContent='Родените на '+new Intl.DateTimeFormat('bg',{day:'numeric',month:'long'}).format(now);
    const previous=get('daily',null);
    if(active?.date===date)return;
    const valid=thoughts.find(t=>t[0]===previous?.id);
    if(previous?.date===date&&valid)active={date,id:valid[0],text:valid[1]};
    else {
      let seen=get('seen',[]);
      if(!Array.isArray(seen))seen=[];
      let candidates=thoughts.filter(t=>!seen.includes(t[0]));
      if(!candidates.length){seen=[];candidates=thoughts.filter(t=>t[0]!==previous?.id);if(!candidates.length)candidates=thoughts;}
      const item=[...candidates].sort((a,b)=>score(a[0])-score(b[0])||a[0].localeCompare(b[0]))[0];
      active={date,id:item[0],text:item[1]};set('seen',[...seen,item[0]]);set('daily',{date,id:item[0]});
    }
    $('#thought').textContent=active.text;renderSave();
  }
  function renderSave(){
    const isSaved=saved.includes(active.id);$('#save').setAttribute('aria-pressed',String(isSaved));
    $('#save').textContent=(isSaved?'♥ Запазена мисъл':'♡ Запази мисълта');
  }
  $('#save').addEventListener('click',()=>{saved=saved.includes(active.id)?saved.filter(id=>id!==active.id):[...saved,active.id];set('favorites',saved);renderSave();renderFavorites();});
  $('#share').addEventListener('click',async()=>{
    const text=active.text+' — AstroPulse';
    try {
      if(navigator.share){await navigator.share({text});$('#share-status').textContent='';}
      else if(navigator.clipboard){await navigator.clipboard.writeText(text);$('#share-status').textContent='Мисълта е копирана.';}
      else {$('#share-status').textContent='Копирай текста: '+text;}
    }catch(error){if(error?.name!=='AbortError')$('#share-status').textContent='Копирай текста: '+text;}
  });
  const signButtons=[...document.querySelectorAll('[data-sign]')];
  function selectSign(key){
    if(!Object.hasOwn(signs,key))return;
    signButtons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.sign===key)));
    $('#selection').textContent='Твоята зодия: '+signs[key][0]+' · Запазена само на това устройство.';
    $('#sign-detail').hidden=false;
    $('#sign-name').textContent=signs[key][0];$('#sign-description').textContent=signs[key][1];
  }
  signButtons.forEach(b=>b.addEventListener('click',()=>{set('sign',b.dataset.sign);selectSign(b.dataset.sign);}));
  const lastSign=get('sign',null);
  if(lastSign)selectSign(lastSign);
  const theme=$('#theme');
  function setTheme(mode){document.documentElement.dataset.theme=mode;theme.setAttribute('aria-pressed',String(mode==='light'));theme.textContent=mode==='light'?'☀':'☾';set('theme',mode);}
  setTheme(get('theme','dark')==='light'?'light':'dark');
  theme.addEventListener('click',()=>setTheme(document.documentElement.dataset.theme==='light'?'dark':'light'));
  document.querySelectorAll('[data-dialog]').forEach(b=>b.addEventListener('click',()=>document.getElementById(b.dataset.dialog).showModal()));
  document.querySelectorAll('dialog .close').forEach(b=>b.addEventListener('click',()=>b.closest('dialog').close()));
  function renderFavorites(){
    const list=$('#favorites-list');list.replaceChildren();
    const items=thoughts.filter(t=>saved.includes(t[0]));
    if(!items.length){const p=document.createElement('p');p.textContent='Все още няма запазени мисли.';list.append(p);return;}
    items.forEach(([id,text])=>{const row=document.createElement('div');row.className='favorite-row';const p=document.createElement('span');p.textContent=text;const remove=document.createElement('button');remove.type='button';remove.textContent='Премахни';remove.addEventListener('click',()=>{saved=saved.filter(x=>x!==id);set('favorites',saved);renderFavorites();renderSave();});row.append(p,remove);list.append(row);});
  }
  $('#favorites-open').addEventListener('click',()=>{renderFavorites();$('#favorites-dialog').showModal();});
  const month=$('#month'),day=$('#day');
  const months=Array.from({length:12},(_,i)=>new Intl.DateTimeFormat('bg',{month:'long'}).format(new Date(2024,i,1)));
  months.forEach((name,i)=>month.add(new Option(name,String(i+1))));
  const fillDays=(wanted)=>{day.replaceChildren();for(let i=1;i<=new Date(2024,Number(month.value),0).getDate();i++)day.add(new Option(String(i),String(i)));day.value=String(Math.min(wanted,day.options.length));};
  const today=new Date();month.value=String(today.getMonth()+1);fillDays(today.getDate());
  month.addEventListener('change',()=>fillDays(Number(day.value)));
  const threshold=[20,19,21,20,21,21,23,23,23,23,22,22];
  const order=['capricorn','aquarius','pisces','aries','taurus','gemini','cancer','leo','virgo','libra','scorpio','sagittarius'];
  $('#birthday-form').addEventListener('submit',e=>{
    e.preventDefault();const m=Number(month.value)-1,d=Number(day.value);
    const border=Math.abs(d-threshold[m])<=1,key=d<threshold[m]?order[m]:order[(m+1)%12];
    $('#birthday-result').textContent=border?d+' '+months[m]+': гранична дата между '+signs[order[m]][0]+' и '+signs[order[(m+1)%12]][0]+'.':d+' '+months[m]+': традиционно '+signs[key][0]+'. '+signs[key][1];
  });
  refreshDaily();setInterval(refreshDaily,60000);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshDaily();});
})();
