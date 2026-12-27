/* LAST ARDOR. A fresh, in-memory key for each page load. No identity or message content. */
(()=>{
  'use strict';
  const script=document.currentScript, page=script?.dataset.laPage;
  if(!['home','clinic'].includes(page))return;
  const key='la-metrics-off', flag=document.getElementById('la-stats-switch');
  const denied=navigator.globalPrivacyControl===true||navigator.doNotTrack==='1';
  let off=false;
  try{off=localStorage.getItem(key)==='1'}catch{}
  function label(){
    if(!flag)return;
    flag.disabled=denied;
    flag.textContent=denied?'브라우저에서 분석 거부 중':off?'방문 분석 다시 허용':'방문 분석 끄기';
  }
  label();
  flag?.addEventListener('click',()=>{
    const wasOff=off;
    off=!off;
    try{localStorage.setItem(key,off?'1':'0')}catch{
      if(flag)flag.textContent='브라우저 설정으로 변경을 저장하지 못했습니다.';
      return;
    }
    label();
    if(wasOff)location.reload();
  });
  addEventListener('storage',e=>{if(e.key===key&&e.newValue==='1'){off=true;label()}});
  if(off||denied||navigator.webdriver||!window.crypto?.getRandomValues||new URLSearchParams(location.search).get('la_test')==='1')return;
  const url='https://last-ardor-insights.martin1111123.chatgpt.site/v1/view';
  const items=(page==='clinic'?['.hero','#about','#promise','#topics','#storyboard','#framing','#sample','#how','#contact']:
    ['.hero','#work','#method','#examples','#service','#project','#contact']).map(s=>document.querySelector(s));
  if(items.some(el=>!el))return;
  let host='';
  try{host=new URL(document.referrer).hostname}catch{}
  const src=/Instagram/i.test(navigator.userAgent)||/(^|\.)instagram\.com$/i.test(host)?'ig':
    /(^|\.)(facebook\.com|fb\.com)$/i.test(host)||new URLSearchParams(location.search).has('fbclid')?'meta':host&&host!==location.hostname?'other':'direct';
  const v={id:Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join(''),
    page,src,seq:0,secs:0,depth:0,seen:0,last:0,buttons:0,taps:0,first:-1};
  let ms=0, clock=performance.now(), idle=clock+60000, visible=!document.hidden, changed=false, sentAt=0, pending=0, active=false;
  function accrue(){
    const now=performance.now();
    if(visible)ms+=Math.max(0,Math.min(now,idle)-clock);
    clock=now;v.secs=Math.min(86400,Math.floor(ms/1000));
  }
  function sample(){
    const height=document.documentElement.scrollHeight, bottom=window.scrollY+innerHeight;
    const d=Math.max(0,Math.min(100,bottom>=height-2?100:Math.floor(100*bottom/height)));
    let i=0;
    for(let j=1;j<items.length;j++)if(items[j].getBoundingClientRect().top<=innerHeight*.48)i=j;
    if(d===100)i=items.length-1;
    if(v.last!==i||!v.seen||d>v.depth)changed=true;
    v.depth=Math.max(v.depth,d);v.seen|=1<<i;v.last=i;
  }
  function send(){
    if(off||!active||v.seq>=20000)return;
    accrue();
    if(!changed&&v.secs===sentAt)return;
    changed=false;sentAt=v.secs;v.seq++;
    try{
      fetch(url,{method:'POST',mode:'no-cors',credentials:'omit',keepalive:true,referrerPolicy:'strict-origin',
        headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify(v)}).catch(()=>{changed=true});
    }catch{changed=true}
  }
  function activity(){
    if(!visible||off)return;
    accrue();idle=clock+60000;
    if(!pending)pending=setTimeout(()=>{pending=0;if(visible&&!off)sample()},180);
  }
  function start(){
    if(document.hidden||off||active&&visible)return;
    visible=active=true;clock=performance.now();idle=clock+60000;
    sample();send();
  }
  function end(){
    if(!visible||off)return;
    accrue();sample();visible=false;send();
  }
  document.addEventListener('visibilitychange',()=>document.hidden?end():start());
  addEventListener('pagehide',end);addEventListener('pageshow',start);
  for(const e of ['scroll','pointerdown','keydown','resize','touchstart'])addEventListener(e,activity,{passive:true});
  function onTap(e){
    const link=e.target.closest?.('a[href="https://open.kakao.com/o/sovdTP2i"]');
    if(!link||!visible||off||!e.isTrusted||e.type==='auxclick'&&e.button!==1)return;
    accrue();sample();
    const b=link.closest('.fixed,.dock')?1:link.closest('#contact')?2:link.closest('header')?3:0;
    if(v.taps===0)v.first=v.last;
    v.taps=Math.min(999,v.taps+1);v.buttons|=1<<b;changed=true;send();
  }
  document.addEventListener('click',onTap,true);document.addEventListener('auxclick',onTap,true);
  start();
  setInterval(()=>{if(!visible||off)return;accrue();if(changed||v.secs-sentAt>=10||clock>=idle&&v.secs!==sentAt)send()},3000);
})();
