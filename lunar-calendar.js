// Local date display only: no persistence, analytics events or external requests.
const sf=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Sofia',year:'numeric',month:'2-digit',day:'2-digit'});
const parts=Object.fromEntries(sf.formatToParts(new Date()).map(x=>[x.type,x.value]));
const today=parts.year+'-'+parts.month+'-'+parts.day,month=today.slice(0,7);
const todayLink=document.getElementById('lunar-today');
const monthLink=document.querySelector('[data-month="'+month+'"]');
if(todayLink&&monthLink){todayLink.href=monthLink.href+'#date-'+today;todayLink.hidden=false;monthLink.classList.add('lunar-current-month');}
const selected=document.getElementById('lunar-selected');
const days=[...document.querySelectorAll('.lunar-day')];
function showDay(el){
 if(!selected)return;
 for(const a of days)a.removeAttribute('aria-current');
 el.setAttribute('aria-current','true');
 document.getElementById('lunar-selected-date').textContent=new Intl.DateTimeFormat('bg-BG',{dateStyle:'long',timeZone:'Europe/Sofia'}).format(new Date(el.dataset.date+'T12:00:00Z'));
 document.getElementById('lunar-selected-value').textContent=el.dataset.icon+' '+el.dataset.phase+' · '+el.dataset.illumination+' осветеност · Луна в '+el.dataset.sign;
 const event=document.getElementById('lunar-selected-event');event.textContent=el.dataset.event?'Основна фаза: '+el.dataset.event+' ч.':'';
 event.hidden=!el.dataset.event;document.getElementById('lunar-selected-row').href=el.getAttribute('href');
 selected.hidden=false;
}
for(const a of days){
 if(a.dataset.date===today)a.classList.add('lunar-today-cell');
 a.addEventListener('click',e=>{if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||!selected)return;e.preventDefault();showDay(a);});
}
if(selected&&days.length){const target=days.find(x=>x.getAttribute('href')===location.hash)||days.find(x=>x.dataset.date===today)||days[0];showDay(target);}

