(() => {
  'use strict';
  const prefix='astropulse:preview:';
  const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(prefix+key))??fallback;}catch{return fallback;}};
  const write=(key,value)=>{try{localStorage.setItem(prefix+key,JSON.stringify(value));return true;}catch{return false;}};
  const theme=document.querySelector('#theme');
  const setTheme=mode=>{document.documentElement.dataset.theme=mode;theme.setAttribute('aria-pressed',String(mode==='light'));theme.textContent=mode==='light'?'☀':'☾';write('theme',mode);};
  setTheme(read('theme','dark')==='light'?'light':'dark');
  theme.addEventListener('click',()=>setTheme(document.documentElement.dataset.theme==='light'?'dark':'light'));
  const button=document.querySelector('#choose-sign'),status=document.querySelector('#sign-status'),sign=document.body.dataset.profileSign;
  if(!button||!status||!sign)return;
  const defaultLabel=button.textContent;
  const render=()=>{const selected=read('sign',null)===sign;button.setAttribute('aria-pressed',String(selected));button.textContent=selected?'✓ Това е моята зодия':defaultLabel;};
  render();
  button.addEventListener('click',()=>{if(write('sign',sign)){render();status.textContent='Избрано и запазено на това устройство.';try{window.astropulseStats?.event('sign_select');}catch{}}else{status.textContent='Браузърът не позволява локално запазване.';}});
})();
