'use strict';
(() => {
  const cn=document.documentElement.lang.startsWith('zh');
  const word=(en,zh)=>cn?zh:en;
  const box=document.querySelector('.finish');
  if (box) {
    const v=box.querySelector('video'), button=box.querySelector('button');
    const mark=button.querySelector('span'), bar=box.querySelector('.finish-track i');
    const [start,end]=v.getAttribute('src').split('#t=')[1].split(',').map(Number);
    // Let our own clock rewind the excerpt. A media-fragment end can
    // otherwise pause the browser before the last animation frame.
    v.src=v.getAttribute('src').split(',')[0];
    let frame=0;
    v.controls=false;
    button.hidden=false;
    function paint(){
      mark.textContent=v.paused?'▶':'Ⅱ';
      button.setAttribute('aria-label',(v.paused?word('Play','播放'):word('Pause','暂停'))+' · '+v.getAttribute('aria-label'));
    }
    function tick(){
      cancelAnimationFrame(frame);
      if(!v.paused&&!v.seeking&&v.currentTime>=end-.02)v.currentTime=start;
      bar.style.transform='scaleX('+Math.max(0,Math.min(1,(v.currentTime-start)/(end-start)))+')';
      if(!v.paused)frame=requestAnimationFrame(tick);
    }
    function run(){
      if(!v.paused)return;
      if(v.currentTime<start||v.currentTime>=end-.03)v.currentTime=start;
      v.play().catch(()=>{if(v.error){button.hidden=true;v.controls=true}paint()});
    }
    v.addEventListener('playing',()=>{paint();tick()});
    v.addEventListener('pause',()=>{if(v.paused)cancelAnimationFrame(frame);paint()});
    const want=watchFilm(v,run,()=>v.pause());
    v.onclick=button.onclick=()=>want(v.paused);
    paint();
  }

  const linen=document.querySelector('.linen');
  if(linen){
    const v=linen.querySelector('video'), btn=linen.querySelector('.run');
    const slider=linen.querySelector('input'), clock=linen.querySelector('output');
    const update=()=>{
      slider.value=v.currentTime;
      slider.style.setProperty('--pct',(100*v.currentTime/+slider.max)+'%');
      clock.textContent=v.currentTime.toFixed(1)+' s';
      btn.textContent=v.paused?'▶':'Ⅱ';
      btn.setAttribute('aria-label',v.paused?word('Play towel clip','播放毛巾录像'):word('Pause','暂停'));
    };
    v.onloadedmetadata=()=>{if(Number.isFinite(v.duration))slider.max=v.duration};
    v.loop=true;
    const want=watchFilm(v,()=>{if(v.paused)v.play().catch(update)},()=>v.pause());
    btn.onclick=v.onclick=()=>want(v.paused);
    slider.oninput=()=>{const time=+slider.value;want(false);v.currentTime=time;update()};
    for(const ev of ['playing','pause','timeupdate','ended'])v.addEventListener(ev,update);
  }
})();
