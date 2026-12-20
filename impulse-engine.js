// Pure daily-selection logic. Existing IDs and storage keys remain stable.
// Former t01–t21 are retired; their IDs are never reused.
export const dateKey = d => [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
export const makePool = approved => approved.filter(t=>/^[co]\d{4}$/.test(t.id));

function score(seed,id) {
  let h=2166136261;
  for (const c of seed+':'+id) h=Math.imul(h^c.charCodeAt(0),16777619);
  return h>>>0;
}

export function selectDaily({pool,seed,date,previous,seen}) {
  // No fallback to retired content. Render an explicit empty state until approved content exists.
  const available=pool;
  if(!available.length)return {active:null,seen:[]};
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
