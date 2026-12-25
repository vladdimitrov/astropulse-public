const button=document.getElementById('pwa-enable'),status=document.getElementById('pwa-status');
let promptEvent=null;
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();promptEvent=e;});
button?.addEventListener('click',async()=>{
 if(!('serviceWorker' in navigator)){status.textContent='Този браузър не поддържа PWA. Можеш да запазиш сайта като отметка.';return;}
 try{
  if(promptEvent){const e=promptEvent;promptEvent=null;await e.prompt();}
  await navigator.serviceWorker.register('/sw.js');await navigator.serviceWorker.ready;
  status.textContent='Използвай менюто на браузъра „Инсталиране на приложение“ или „Добавяне към началния екран“. При липса на интернет ще видиш офлайн съобщение.';
 }catch{status.textContent='Инсталирането не е достъпно в този браузър.';}
});

document.getElementById('reminder-download')?.addEventListener('click',()=>{
 const time=document.getElementById('reminder-time').value,out=document.getElementById('reminder-status');
 if(!/^\d{2}:\d{2}$/.test(time)){out.textContent='Избери валиден час.';return;}
 const now=new Date(),date=new Date(now),[h,m]=time.split(':').map(Number);date.setHours(h,m,0,0);if(date<=now)date.setDate(date.getDate()+1);
 const pad=n=>String(n).padStart(2,'0'),start=date.getFullYear()+pad(date.getMonth()+1)+pad(date.getDate())+'T'+pad(h)+pad(m)+'00';
 const stamp=now.toISOString().replace(/[-:]/g,'').split('.')[0]+'Z';
 const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//AstroPulse//Daily Reminder//BG','BEGIN:VEVENT','UID:astropulse-'+crypto.randomUUID()+'@astropulse.eu','DTSTAMP:'+stamp,'DTSTART:'+start,'DURATION:PT5M','RRULE:FREQ=DAILY','SUMMARY:AstroPulse - Tvoiat impuls','DESCRIPTION:https://astropulse.eu/','URL:https://astropulse.eu/','BEGIN:VALARM','TRIGGER:-PT0M','ACTION:DISPLAY','DESCRIPTION:AstroPulse','END:VALARM','END:VEVENT','END:VCALENDAR',''];
 const url=URL.createObjectURL(new Blob([lines.join('\r\n')],{type:'text/calendar;charset=utf-8'})),a=document.createElement('a');a.href=url;a.download='astropulse-daily.ics';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 out.textContent='Импортирай файла в календара си и провери разрешенията за известия. Часът следва местната часова зона на календара; AstroPulse не изпраща push известия.';
});
