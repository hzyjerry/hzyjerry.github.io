'use strict';
(() => {
  const cn=document.documentElement.lang.startsWith('zh');
  const word=(en,zh)=>cn?zh:en;
  const box=document.querySelector('.finish');
  if (box) {
    const v=box.querySelector('video'), button=box.querySelector('button');
    const mark=button.querySelector('span'), bar=box.querySelector('.finish-track i');
    const [start,end]=v.getAttribute('src').split('#t=')[1].split(',').map(Number);
    let frame=0, started=false, done=false;
    v.controls=false;
    button.hidden=false;
    function paint(){
      const playing=!v.paused && !done;
      mark.textContent=playing?'Ⅱ':done?'↻':'▶';
      button.setAttribute('aria-label',(playing?word('Pause','暂停'):done?word('Replay','重播'):word('Play','播放'))+' · '+v.getAttribute('aria-label'));
      box.toggleAttribute('data-done',done);
    }
    function tick(){
      cancelAnimationFrame(frame);
      const t=v.currentTime;
      bar.style.transform='scaleX('+Math.max(0,Math.min(1,(t-start)/(end-start)))+')';
      if (t>=end-.02 && !v.seeking) {
        done=true;
        v.pause();
        if(t>end+.05)v.currentTime=end-.01;
        paint();
      } else if(!v.paused)frame=requestAnimationFrame(tick);
    }
    function run(){
      started=true;
      if (done||v.currentTime<start||v.currentTime>=end-.03) v.currentTime=start;
      done=false;
      v.play().catch(()=>{if(v.error) {button.hidden=true; v.controls=true;}paint()});
    }
    v.addEventListener('playing',()=>{paint();tick()});
    v.addEventListener('pause',()=>{
      cancelAnimationFrame(frame);
      if (v.currentTime>=end-.05) done=true;
      paint();
    });
    v.addEventListener('timeupdate',tick);
    v.onclick=button.onclick=()=>{if(v.paused)run();else v.pause()};
    const motion=matchMedia('(prefers-reduced-motion: reduce)');
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([entry])=>{
        if (!entry.isIntersecting) v.pause();
        else if(entry.intersectionRatio>=.62&&!started&&!motion.matches&&!document.hidden
                 &&!Array.from(document.querySelectorAll('video')).some(x=>!x.paused)) run();
      },{threshold:[0,.62]}).observe(box);
    }
    document.addEventListener('visibilitychange',()=>{if(document.hidden)v.pause()});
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
    btn.onclick=v.onclick=()=>{if(v.paused)v.play().catch(update);else v.pause()};
    slider.oninput=()=>{const time=+slider.value;v.pause();v.currentTime=time;update()};
    for(const ev of ['playing','pause','timeupdate','ended'])v.addEventListener(ev,update);
    document.addEventListener('visibilitychange',()=>{if(document.hidden)v.pause()});
  }
})();
