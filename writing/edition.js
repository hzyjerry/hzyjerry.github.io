'use strict';
(() => {
  if(location.protocol==='file:' && !document.querySelector('link[rel=canonical]')){
    for (const a of document.querySelectorAll('.mast a[href^="https://hzyjerry.github.io/"]')){
      a.href='../../Homepage.html'+a.hash;
    }
  }
  const alt = document.querySelector('#edition-zh');
  const wantsChinese = () => ['#zh','#zh-cn','#cn'].includes(location.hash.toLowerCase());
  if (alt && wantsChinese()) {
    document.documentElement.lang = 'zh-CN';
    document.title = alt.dataset.title;
    document.querySelector('.frame').replaceChildren(alt.content);
    document.querySelector('meta[name=description]').content=document.querySelector('.subtitle').textContent;
  }
  const anchors=[...document.querySelectorAll('.section-rail a')];
  const sections=anchors.map(a=>document.getElementById(a.hash.slice(1)));
  const toggle=document.querySelector('.rail-toggle');
  if(toggle){
    const close=()=>toggle.setAttribute('aria-expanded','false');
    toggle.onclick=()=>toggle.setAttribute('aria-expanded',String(toggle.getAttribute('aria-expanded')!=='true'));
    anchors.forEach(a=>a.addEventListener('click',close));
    document.addEventListener('click',e=>{if(!e.target.closest('.section-rail,.rail-toggle'))close()});
    document.addEventListener('keydown',e=>{
      if(e.key==='Escape'&&toggle.getAttribute('aria-expanded')==='true'){close();toggle.focus()}
    });
  }
  let previous=-1;
  function progress(){
    let selected=0;
    // A subsection may start only one line below its parent heading.
    // Keep the clicked heading active until the next one reaches the reading edge.
    const edge=innerWidth<=720?76:60;
    sections.forEach((h,i)=>{if(h && h.getBoundingClientRect().top<=edge)selected=i});
    if(innerHeight+scrollY>=document.documentElement.scrollHeight-3)selected=sections.length-1;
    if(toggle)toggle.style.setProperty('--progress',100*Math.min(1,Math.max(0,scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight)))+'%');
    if(selected===previous)return;
    if(toggle){
      toggle.querySelector('span').textContent=anchors[selected].textContent;
      const rail=anchors[selected].parentElement;
      if(rail.scrollHeight>rail.clientHeight)rail.scrollTop=anchors[selected].offsetTop-rail.clientHeight/2;
    }
    anchors.forEach((a,i)=>{if(i===selected)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')});
    previous=selected;
  }
  if(anchors.length){
    progress();
    addEventListener('scroll',progress,{passive:true});
    addEventListener('resize',progress);
    addEventListener('load',progress);
    if(window.ResizeObserver)new ResizeObserver(progress).observe(document.querySelector('main'));
  }
  if(!alt)return;
  const isChinese=document.documentElement.lang==='zh-CN';
  addEventListener('hashchange',()=>{
    if ((wantsChinese()||location.hash==='#en') && (isChinese!==wantsChinese()))location.reload();
  });
  if(isChinese){
    for(const a of document.querySelectorAll('a[href^="#"]')){
      if(a.hash && !['#zh','#en'].includes(a.hash))a.href='cube-zh.html'+a.hash;
    }
  }
})();
