/* Umami is optional. Only the public website ID belongs in the rendered page. */
(() => {
  'use strict';
  const site=document.currentScript.dataset.websiteId;
  const root=document.documentElement;
  const locale=root.lang==='zh-CN'?'zh':'en';
  const t=(en,zh)=>locale==='zh'?zh:en;
  const panel=document.getElementById('privacy-panel');
  const toggle=document.getElementById('allow-metrics');
  const msg=document.getElementById('metrics-state');
  const key='umami.disabled';
  const optLink=location.hash==='#privacy';
  const production=location.origin==='https://yin-hanyu.github.io';
  const respectBrowser=navigator.globalPrivacyControl===true ||
    [window.doNotTrack,navigator.doNotTrack,navigator.msDoNotTrack].some(x=>['1','yes'].includes(String(x)));
  let storage=true;
  function optedOut(){
    try{return !!localStorage.getItem(key)}
    catch{storage=false;return true}
  }
  let off=optedOut();
  const allowed=()=>production && !respectBrowser && !off && storage;
  const show=()=>{if(!panel.open)panel.showModal()};
  const update=()=>{
    toggle.checked=allowed();
    toggle.disabled=!production || respectBrowser || !storage;
    msg.textContent=(!production ? t('Analytics are inactive on this copy.','此版本未启用访问统计。'):
      respectBrowser ? t('Off. Your browser requests privacy through Do Not Track or Global Privacy Control.','已关闭。浏览器已开启“请勿跟踪”或“全球隐私控制”。'):
      !storage ? t('Off. Browser settings prevent saving a preference.','已关闭。此浏览器无法保存偏好设置。'):
      off ? t('Off for this browser. This choice is saved on this device.','此浏览器已退出统计，设置保存在本设备。'):
      t('Turn off to exclude this browser, including your own visits.','关闭后，此浏览器后续的访问将不参与统计。'));
  };
  document.getElementById('open-privacy').addEventListener('click',show);
  panel.addEventListener('click',e=>{
    if(e.target!==panel)return;
    const b=panel.getBoundingClientRect();
    if(e.clientX<b.left || e.clientX>b.right || e.clientY<b.top || e.clientY>b.bottom)panel.close();
  });
  update();
  if(optLink)show();

  // Derive paths from the published route, never from a query or a visitor's input.
  const route=root.dataset.route.replace(/index\.html$/,'');
  const path='/'+(locale==='zh'?'zh/':'')+route;
  const study=route.match(/^publications\/([a-z0-9-]+)\/$/)?.[1];
  const landing=new URL(location.href);
  const sources=new Set(['google-scholar','researchgate','github','orcid','cv','conference','slides','poster','paper','email','wechat','linkedin','seminar']);
  const media=new Set(['profile','slides','qr','email','pdf','social','link']);
  const source=landing.searchParams.get('utm_source')?.toLowerCase();
  const medium=landing.searchParams.get('utm_medium')?.toLowerCase();
  const campaign=new URLSearchParams();
  function referringSite(){
    if(!document.referrer)return '';
    try{
      const from=new URL(document.referrer);
      if(from.origin===location.origin)return 'internal';
      // Keep only recognised referral hosts. Never send a URL path or a search term.
      const hosts=['scholar.google.com','scholar.google.com.hk','scholar.google.co.uk',
        'google.com','google.com.hk','google.co.uk','bing.com','baidu.com','duckduckgo.com',
        'researchgate.net','github.com','orcid.org','doi.org','figshare.com','linkedin.com',
        't.co','x.com','weixin.qq.com','chatgpt.com','semanticscholar.org','openalex.org'];
      return hosts.find(h=>from.hostname===h || from.hostname.endsWith('.'+h)) || '';
    }catch{return ''}
  }
  const ref=referringSite();
  if(ref!=='internal'&&sources.has(source)){
    campaign.set('utm_source',source);
    if(media.has(medium))campaign.set('utm_medium',medium);
  }
  const base={website:site,hostname:location.hostname,title:document.title,
    url:path+(campaign.size?'?'+campaign.toString():''),
    referrer:ref&&ref!=='internal'?'https://'+ref+'/':'',
    language:navigator.language};
  const payloads=[];
  let loaded=false,loading=false,started=false,failed=false,hold=optLink;
  const eligible=()=>!!site&&allowed()&&!hold&&!failed;
  function flush(){
    if(!loaded||!eligible())return;
    while(payloads.length){
      const item=payloads.shift();
      try{Promise.resolve(window.umami.track(item)).catch(()=>{})}catch{}
    }
  }
  function event(name,props={}){
    if(!started||!eligible()||payloads.length>=32)return;
    payloads.push({...base,name,data:{locale,...(study?{study}:{}),...props}});
    flush();
  }
  function start(){
    if(!eligible()||started||document.visibilityState!=='visible'||document.prerendering)return;
    started=true;
    payloads.push(base);
    if(study)event('Study view');
    if(loaded){flush();return}
    if(loading)return;
    loading=true;
    const script=document.createElement('script');
    script.async=true;
    script.src='https://cloud.umami.is/script.js';
    script.referrerPolicy='no-referrer';
    Object.assign(script.dataset,{websiteId:site,autoTrack:'false',doNotTrack:'true',
      excludeSearch:'true',excludeHash:'true',domains:location.hostname,fetchCredentials:'omit'});
    script.onload=()=>{loading=false;loaded=!!window.umami?.track;flush()};
    script.onerror=()=>{loading=false;failed=true;payloads.length=0};
    document.head.append(script);
  }

  // Time visible on a study page is a proxy for reading. Hidden tabs do not count.
  const milestones=[30,90];
  let elapsed=0,visibleSince=null,timer;
  function pause(){
    clearTimeout(timer);
    if(visibleSince!==null)elapsed+=performance.now()-visibleSince;
    visibleSince=null;
  }
  function resume(){
    pause();
    if(!eligible()||document.visibilityState!=='visible')return;
    start();
    if(!started||!study||!milestones.length)return;
    while(milestones.length && elapsed>=1000*milestones[0]){
      event('Study visible '+milestones.shift()+'s');
    }
    if(milestones.length){
      visibleSince=performance.now();
      timer=setTimeout(resume,Math.ceil(milestones[0]*1000-elapsed));
    }
  }
  function sync(){
    if(!allowed()){
      pause();elapsed=0;payloads.length=0;started=false;
    }else resume();
    update();
  }
  toggle.addEventListener('change',()=>{
    off=!toggle.checked;hold=false;
    try{if(off)localStorage.setItem(key,'1');else localStorage.removeItem(key)}
    catch{off=true;storage=false}
    sync();
  });
  window.addEventListener('storage',e=>{
    if(e.key===key||e.key===null){off=optedOut();sync()}
  });
  window.addEventListener('pagehide',pause);
  window.addEventListener('pageshow',e=>{if(e.persisted){off=optedOut();sync()}});
  document.addEventListener('visibilitychange',resume);
  document.addEventListener('prerenderingchange',resume);
  // The language preference can redirect the English landing page before it is shown.
  const redirecting=path==='/' && !landing.searchParams.has('en') && (()=>{try{return localStorage.getItem('hy-lang')==='zh'}catch{return false}})();
  if(redirecting)hold=true;
  window.addEventListener('hashchange',()=>{if(location.hash==='#privacy')show()});
  resume();

  const flags=new Set();
  function once(action){
    if(!eligible()||flags.has(action))return;
    flags.add(action);event(action);
  }
  document.addEventListener('hy:preview',e=>{
    const id=e.target.dataset?.preview;
    if(/^[a-z0-9-]+$/.test(id||''))event('Preview played',{study:id,trigger:e.detail==='hover'?'hover':'press'});
  });
  document.addEventListener('hy:email-copy',()=>event('Email copied'));
  const targets={dataset:'Dataset click',code:'Code click',model:'Model click',paper:'Publisher click'};
  function click(e){
    if(!e.isTrusted || (e.type==='auxclick'&&e.button!==1))return;
    const n=e.target.closest?.('a,button,[data-zoom]');
    if(!n)return;
    const d=n.dataset;
    if(Object.hasOwn(targets,d.outbound)&&/^[a-z0-9-]+$/.test(d.study||'')){
      event(targets[d.outbound],{study:d.study});return;
    }
    if(n.matches('a[download][href$=".pdf"]'))event('CV PDF click');
    else if(n.matches('a[href^="mailto:"]'))event('Email link click');
    else if(n.matches('a[download][href$=".bib"],#copy-cite'))event('Citation click');
    else if(n.matches('[data-share]'))event('Share link click');
    else if(n.matches('[data-zoom]'))event('Figure opened');
    else if(n.matches('a[href$="#explore"],a[href$="#timeline"]')){
      const id=new URL(n.href).pathname.match(/\/publications\/([a-z0-9-]+)\//)?.[1] || study;
      if(id)event('Explore click',{study:id});
    }else if(study&&n.closest('[data-widgets]')&&n.matches('button'))once('Study interaction');
  }
  document.addEventListener('click',click,true);
  document.addEventListener('auxclick',click,true);
  if(study){
    for(const type of ['change','input','pointerdown','keydown']){
      document.addEventListener(type,e=>{
        if(!e.isTrusted||!e.target.closest?.('[data-widgets]'))return;
        if(type==='keydown'&&!['Enter',' ','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;
        if(e.target.closest('select,input,button,canvas,[tabindex="0"],[role="button"],[role="slider"],.cube-space,.land-photo,svg [data-id]'))once('Study interaction');
      },true);
    }
    document.addEventListener('play',e=>{if(e.target.tagName==='VIDEO')once('Video played')},true);
  }
})();
