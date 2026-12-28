'use strict';
(() => {
  let active=null, timeout=0, pinned=false;
  const clear=()=>window.clearTimeout(timeout);
  function dismiss(){
    clear(); if(!active)return;
    active.querySelector('.note-trigger').setAttribute('aria-expanded','false');
    active.querySelector('.refpanel').hidden=true;active=null;pinned=false;
  }
  function place(){
    if(!active)return;
    const b=active.querySelector('.note-trigger'),box=active.querySelector('.refpanel');
    const r=b.getBoundingClientRect(),pad=12,gap=6;
    const w=document.documentElement.clientWidth,h=window.innerHeight;
    box.style.maxHeight='min(68vh, 540px)';
    const above=r.top-pad-gap,below=h-r.bottom-pad-gap;
    const up=below<box.offsetHeight&&above>below;
    box.style.maxHeight=Math.max(96,Math.min(540,up?above:below))+'px';
    const x=Math.max(pad,Math.min(w-box.offsetWidth-pad, r.left+r.width*.35-box.offsetWidth*.33));
    const y=up?r.top-box.offsetHeight-gap:r.bottom+gap;
    box.style.left=x+'px';box.style.top=Math.max(pad,y)+'px';
  }
  function open(wrap){
    clear();if(active!==wrap)dismiss();
    active=wrap;
    wrap.querySelector('.note-trigger').setAttribute('aria-expanded','true');
    wrap.querySelector('.refpanel').hidden=false;place();
  }
  document.querySelectorAll('.refwrap').forEach(wrap=>{
    const trigger=wrap.querySelector('.note-trigger');
    const hitbox=wrap.closest('.calibration')||wrap;
    const leave=()=>{if(active===wrap&&!pinned){clear();timeout=window.setTimeout(dismiss,210)}};
    hitbox.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'){clear();open(wrap)}});
    hitbox.addEventListener('pointerleave',leave);
    if(hitbox!==wrap)hitbox.querySelector('p').addEventListener('click',()=>{if(active===wrap&&pinned)dismiss();else{open(wrap);pinned=true}});
    trigger.addEventListener('focus',()=>{if(trigger.matches(':focus-visible'))open(wrap)});
    trigger.addEventListener('click',()=>{if(active===wrap&&pinned)dismiss();else{open(wrap);pinned=true}});
    wrap.addEventListener('focusout',e=>{if(active===wrap&&!wrap.contains(e.relatedTarget))dismiss()});
    wrap.querySelector('.refpanel').addEventListener('pointerenter',clear);
  });
  document.addEventListener('pointerdown',e=>{if(active&&!(active.closest('.calibration')||active).contains(e.target))dismiss()});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&active){const b=active.querySelector('button');b.focus({preventScroll:true});dismiss()}});
  addEventListener('resize',place);
  addEventListener('scroll',()=>{if(active){if(pinned)place();else dismiss()}},{passive:true});
})();
