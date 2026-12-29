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
  const rail=document.querySelector('.section-rail');
  const anchors=rail?[...rail.querySelectorAll('a')]:[];
  const sections=anchors.map(a=>document.getElementById(a.hash.slice(1)));
  const toggle=document.querySelector('.rail-toggle');
  const jumpLabel=toggle?.getAttribute('aria-label');
  const crumb=toggle?.querySelector('span');
  // The outline uses shorter labels than the headings in the article.
  let parent=null;
  const parents=anchors.map(a=>{
    if(a.classList.contains('sub'))return parent;
    parent=a;
    return null;
  });
  function revealCurrent(){
    const link=anchors[previous];
    if(!link || !rail.clientHeight || rail.scrollHeight<=rail.clientHeight)return;
    const item=link.getBoundingClientRect(), box=rail.getBoundingClientRect();
    if(item.top<box.top || item.bottom>box.bottom)
      rail.scrollTop+=(item.top+item.bottom-box.top-box.bottom)/2;
  }
  let previous=-1;
  if(toggle){
    const close=()=>toggle.setAttribute('aria-expanded','false');
    toggle.onclick=()=>{
      const opening=toggle.getAttribute('aria-expanded')!=='true';
      toggle.setAttribute('aria-expanded',String(opening));
      if(opening)revealCurrent();
    };
    anchors.forEach(a=>a.addEventListener('click',close));
    document.addEventListener('click',e=>{if(!e.target.closest('.section-rail,.rail-toggle'))close()});
    document.addEventListener('keydown',e=>{
      if(e.key==='Escape'&&toggle.getAttribute('aria-expanded')==='true'){close();toggle.focus()}
    });
  }
  function progress(){
    let selected=0;
    // A subsection may start only one line below its parent heading.
    // Keep the clicked heading active until the next one reaches the reading edge.
    const edge=innerWidth<=720?76:60;
    sections.forEach((h,i)=>{if(h && h.getBoundingClientRect().top<=edge)selected=i});
    if(innerHeight+scrollY>=document.documentElement.scrollHeight-3)selected=sections.length-1;
    if(toggle)toggle.style.setProperty('--progress',100*Math.min(1,Math.max(0,scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight)))+'%');
    if(selected===previous)return;
    if(crumb){
      const section=parents[selected], child=anchors[selected].textContent.trim();
      crumb.replaceChildren();
      if(section){
        const name=document.createElement('span'), divider=document.createElement('span');
        name.className='crumb-section';
        name.textContent=section.textContent.trim();
        divider.className='crumb-divider';
        divider.setAttribute('aria-hidden','true');
        divider.textContent='›';
        crumb.append(name,divider);
      }
      const current=document.createElement('span');
      current.className='crumb-current';
      current.textContent=child;
      crumb.append(current);
      toggle.setAttribute('aria-label',[jumpLabel,section?.textContent.trim(),child].filter(Boolean).join(', '));
    }
    anchors.forEach((a,i)=>{
      a.classList.toggle('current-parent',a===parents[selected]);
      if(i===selected)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');
    });
    previous=selected;
    revealCurrent();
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
