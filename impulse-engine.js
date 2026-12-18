// Pure daily-selection logic. Existing IDs and storage keys remain stable.
export const legacyThoughts = [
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
  ].map(([id,text])=>({id,text,author:'AstroPulse'}));
export const dateKey = d => [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
export const makePool = approved => [...legacyThoughts,...approved];

function score(seed,id) {
  let h=2166136261;
  for (const c of seed+':'+id) h=Math.imul(h^c.charCodeAt(0),16777619);
  return h>>>0;
}

export function selectDaily({pool,seed,date,previous,seen}) {
  // Keep the existing, already published original fallback if a catalogue becomes empty.
  const available=pool.length?pool:[legacyThoughts[0]];
  const byId=new Map(available.map(t=>[t.id,t]));
  let history=[...new Set(Array.isArray(seen)?seen.filter(id=>byId.has(id)):[])];
  const old=byId.get(previous?.id);
  if(previous?.date===date&&old) {
    if(!history.includes(old.id))history.push(old.id);
    return {active:{...old,date},seen:history};
  }
  let candidates=available.filter(t=>!history.includes(t.id));
  if(!candidates.length) { history=[];candidates=available; }
  // Also avoid immediate repetition if a partial history was damaged or a catalogue changed.
  if(old&&available.length>1){
    const alternatives=candidates.filter(t=>t.id!==old.id);
    if(alternatives.length)candidates=alternatives;
    else {history=[];candidates=available.filter(t=>t.id!==old.id);}
  }
  const item=[...candidates].sort((a,b)=>score(seed,a.id)-score(seed,b.id)||(a.id<b.id?-1:a.id>b.id?1:0))[0];
  return {active:{...item,date},seen:[...history,item.id]};
}

export function attribution(thought) {
  return [thought.author,thought.work,thought.locator].filter(Boolean).join(' · ');
}

export function shareText(thought) {
  const credit=attribution(thought);
  return thought.text+(credit?' — '+credit:'')+(thought.source?'\n'+thought.source:'');
}
