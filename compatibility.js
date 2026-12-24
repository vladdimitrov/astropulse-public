import {order,pairs} from './compatibility-data.js';
const tool=document.getElementById('compat-tool');
const form=document.getElementById('compat-form'),a=document.getElementById('compat-a'),b=document.getElementById('compat-b'),result=document.getElementById('compat-result');
if(tool&&form&&a&&b&&result){
 tool.hidden=false;
 function reset(){result.hidden=true;}
 a.addEventListener('change',reset);b.addEventListener('change',reset);
 form.addEventListener('submit',e=>{
  e.preventDefault();
  const i=order.indexOf(a.value),j=order.indexOf(b.value);if(i<0||j<0){reset();return;}
  const r=pairs[i<=j?a.value+'|'+b.value:b.value+'|'+a.value];if(!r){reset();return;}
  for(const [id,key] of [['compat-symbols','symbols'],['compat-names','name'],['compat-theme','theme'],['compat-connection','connection']])document.getElementById(id).textContent=r[key];
  document.getElementById('compat-details').href=r.url;
  result.hidden=false;
 });
}

