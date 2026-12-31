'use strict';
const q=(s,e=document)=>e.querySelector(s),all=(s,e=document)=>[...e.querySelectorAll(s)];
const zh=document.documentElement.lang.startsWith('zh'),L=(en,cn)=>zh?cn:en;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
// Each figure owns one timeline, even if it shows two camera feeds.
// Only a reader's play, pause or seek changes their choice on re-entry.
const filmMotion=matchMedia('(prefers-reduced-motion: reduce)');
function watchFilm(target,run,pause){
  let visible=false,choice=null;
  function sync(){
    const allowed=choice===null?!filmMotion.matches:choice;
    if(visible&&allowed&&!document.hidden&&!q('#reference-player[open]'))run();
    else pause();
  }
  if('IntersectionObserver' in window){
    new IntersectionObserver(([entry])=>{
      const seen=entry.isIntersecting&&entry.intersectionRatio>=.1;
      if(visible===seen)return;
      visible=seen;sync();
    },{threshold:[0,.1]}).observe(target);
  }else visible=true;
  if(target.tagName==='VIDEO')target.addEventListener('ended',sync);
  document.addEventListener('visibilitychange',sync);
  document.addEventListener('referencechange',sync);
  filmMotion.addEventListener?.('change',sync);
  // Explicit controls still work in browsers without a visibility observer.
  return play=>{choice=play;play?run():pause()};
}

const sequenceFilm=q('.sequence-view video');
if(sequenceFilm){
  const v=sequenceFilm;
  v.loop=true;
  let autoPaused=false;
  const choose=watchFilm(v,()=>{
    autoPaused=false;
    if(v.paused)v.play().catch(()=>{v.controls=true});
  },()=>{autoPaused=true;v.pause()});
  v.addEventListener('pause',()=>{
    if(v.paused&&!autoPaused&&!v.ended&&!v.seeking)choose(false);
  });
  v.addEventListener('play',()=>{if(!v.paused&&autoPaused)choose(true)});
}
function link(box,offsets,render){
 const videos=all('video',box),slider=q('input',box),btn=q('.openclip',box),out=q('output',box);
 const lo=+slider.min,hi=+slider.max,icon=(active)=>{btn.textContent=active?'Ⅱ':'▶';btn.setAttribute('aria-label',active?L('Pause','暂停'):L('Play','播放'))};
 let t=+slider.value,raf=0,running=false,last=0,token=0;
 function paint(){
   slider.value=t;slider.style.setProperty('--pct',100*(t-lo)/(hi-lo)+'%');
   out.textContent=t.toFixed(2)+' s';if(render)render(t);
 }
 function pause(){running=false;token++;cancelAnimationFrame(raf);videos.forEach(v=>v.pause());icon(false)}
 function seek(s){
   t=clamp(s,lo,hi);
   videos.forEach((v,i)=>{v.currentTime=t+offsets[i]});paint();
 }
 function loop(now){
   if(!running)return;
   if(videos.length){
     t=videos[0].currentTime-offsets[0];
     if(videos.some(v=>v.ended))t=hi;
     const b=videos[1];if(b.readyState>=2&&!b.seeking&&Math.abs(b.currentTime-t-offsets[1])>.13)b.currentTime=t+offsets[1];
   }else t+=(now-last)/1000;
   last=now;t=clamp(t,lo,hi);paint();
   if(t>=hi-.005){pause();seek(lo);run()}else raf=requestAnimationFrame(loop);
 }
 function run(){
   if(running)return;
   const id=++token;
   running=true;icon(true);
   seek(t>=hi-.01?lo:t);
   videos.forEach(v=>v.play().catch(()=>{
     if(id!==token)return;
     pause();
     if(v.error)videos.forEach(v=>v.controls=true);
   }));
   last=performance.now();raf=requestAnimationFrame(loop);
 }
 const want=watchFilm(q('.pair',box),run,pause);
 const toggle=()=>want(!running);
 btn.onclick=toggle;slider.oninput=()=>{want(false);seek(+slider.value)};
 for(const v of videos){v.controls=false;v.onclick=()=>{if(!v.controls)toggle()}}
 const jump=s=>{want(false);seek(s)};
 all('[data-jump]',box).forEach(b=>b.onclick=()=>jump(+b.dataset.jump));
 icon(false);
 if(lo>0)seek(t);else paint();
 return jump;
}
if(q('#pair'))link(q('#pair'),[1.9,0]);

// The longer clip sets the clock. A marked excerpt restarts from its own first frame.
function comparison(box){
 const btn=q('.run',box),bar=q('input[type=range]',box),out=q('output',box);
 const clips=all('.panes video',box).map(v=>({v,start:+v.dataset.start||0,end:+v.dataset.end||Infinity,
   repeats:+v.dataset.repeats||1,lap:-1}));
 if(!btn||!bar||!out||clips.length!==2)return;
 let time=0,total=0,master,active=false,token=0,frame=0,native=false;
 function paint(){
   bar.value=time;
   bar.style.setProperty('--pct',(total?100*time/total:0)+'%');
   out.textContent=time.toFixed(1)+' s';
 }
 function measure(){
   for(const c of clips){
     const length=Number.isFinite(c.v.duration)?c.v.duration:Infinity;
     c.span=Math.min(c.end,length)-c.start;
   }
   if(clips.some(c=>!Number.isFinite(c.span)))return;
   if(clips.some(c=>c.span<=0))return fallback();
   master=clips[0].span>=clips[1].span?clips[0]:clips[1];
   total=master.span;
   for(const c of clips){
     c.repeat=c.repeats>1&&c!==master;
     c.period=total/c.repeats;
     c.hold=Math.max(0,c.period-c.span);
     c.v.loop=false;
   }
   bar.max=total;bar.disabled=false;paint();
 }
 function pause(){
   active=false;token++;cancelAnimationFrame(frame);
   for(const c of clips)if(!c.v.paused)c.v.pause();
   btn.textContent=total&&time>=total-.02?'↻':'▶';
   btn.setAttribute('aria-label',total&&time>=total-.02?L('Replay both clips','重播两段视频'):L('Play both clips','同时播放两段视频'));
 }
 function fallback(){
   if(native)return;
   native=true;pause();box.classList.remove('joined');
   for(const {v} of clips){v.loop=false;v.controls=true;v.onclick=null}
 }
 function blocked(error){
   if(error.name==='NotAllowedError'||error.name==='AbortError')pause();
   else fallback();
 }
 function lap(c){return Math.min(c.repeats-1,Math.floor(time/c.period))}
 function locate(c){
   if(c.repeat)return c.start+clamp(time-lap(c)*c.period-c.hold,0,c.span-.001);
   return c.start+(time>=c.span?Math.max(0,c.span-.025):time);
 }
 function seek(t){
   time=clamp(t,0,total);
   for(const c of clips){
     if(c.repeat)c.lap=lap(c);
     c.v.currentTime=locate(c);
   }
   paint();
 }
 function replay(c){
   const v=c.v,turn=lap(c);
   // Use the spare time at the start of each lap to show the instant of contact.
   // A drift-correction seek here could skip the entire downward motion.
   if(c.lap!==turn){
     c.lap=turn;
     v.pause();
     v.currentTime=c.start;
     return;
   }
   if(v.seeking)return;
   if(v.currentTime>=c.start+c.span){
     if(!v.paused)v.pause();
   }else if(v.paused&&time-turn*c.period>=c.hold){
     const id=token;
     v.play().catch(error=>{if(id===token&&c.lap===turn)blocked(error)});
   }
 }
 function tick(){
   if(!active)return;
   if(master&&!master.v.seeking&&master.v.readyState>=2){
     time=master.v.ended?total:clamp(master.v.currentTime-master.start,0,total);
     for(const c of clips){
       const v=c.v;
       if(c.repeat){
         replay(c);
       }else if(time>=c.span-.008){
         if(!v.paused)v.pause();
       }else if(c!==master&&!v.seeking&&v.readyState>=2&&Math.abs(v.currentTime-locate(c))>.12){
         v.currentTime=locate(c);
       }
     }
     if(time>=total-.008){
       pause();seek(0);run();
       return
     }
     paint();
   }
   frame=requestAnimationFrame(tick);
 }
 function run(){
   if(active||native)return;
   if(total&&time>=total-.02)seek(0);
   const id=++token;active=true;btn.textContent='Ⅱ';
   btn.setAttribute('aria-label',L('Pause both clips','同时暂停两段视频'));
   for(const c of clips){
     if(c.repeat){
       c.v.preload='auto';
       if(c.v.readyState<1)c.v.load();
       continue;
     }
     if(time>=c.span)continue;
     if(Math.abs(c.v.currentTime-locate(c))>.015)c.v.currentTime=locate(c);
     c.v.play().catch(error=>{if(id===token)blocked(error)});
   }
   frame=requestAnimationFrame(tick);
 }
 bar.min=0;bar.step=.01;bar.disabled=true;
 bar.setAttribute('aria-label',L('Seek both clips','调整两段视频的进度'));
 const want=watchFilm(q('.panes',box),run,pause);
 const toggle=()=>want(!active);
 bar.oninput=()=>{want(false);seek(+bar.value)};
 btn.onclick=toggle;
 for(const {v} of clips){
   v.controls=false;v.onclick=toggle;
   v.addEventListener('loadedmetadata',measure);
   v.addEventListener('error',fallback);
 }
 box.classList.add('joined');measure();pause();paint();
}
all('figure.paired').forEach(comparison);
if(q('#reply')&&location.protocol==='http:'&&['127.0.0.1','localhost'].includes(location.hostname)){
 const form=q('#reply'),out=q('#response'),key='comments/'+document.body.dataset.post;
 async function init(){try{
    let response=await fetch(key,{cache:'no-store'});if(!response.ok)return;
    let records=await response.json();
    for(const r of records){let el=document.createElement('div');el.className='entry';
     for(const [tag,txt] of [['strong',r.name],['small',r.date],['p',r.message]]){let f=document.createElement(tag);f.textContent=txt;el.append(f)}q('#responses').append(el)}
    q('#preview').textContent=records.length?'':L('Where would you interrupt the motion, and what evidence would you use?','换你来写，会根据什么信号叫停？');form.hidden=false;
 }catch(e){q('#preview').textContent='Discussion is temporarily unavailable.'}}
 form.onsubmit=async e=>{
  e.preventDefault();const b=q('button',form);b.disabled=true;
  try{const r=await fetch(key,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(Object.fromEntries(new FormData(form)))});
   const data=await r.json();out.textContent=zh&&r.ok?'已提交，审核后显示。':data.result;if(r.ok)form.reset();
  }catch{out.textContent='Could not submit. Please try again.'}finally{b.disabled=false}
 };init();
}

if(q('#copybib')){
 const b=q('#copybib');
 b.onclick=async()=>{
   const source=q('#bibtext');
   try{await navigator.clipboard.writeText(source.textContent);b.textContent=L('Copied','已复制')}
   catch{const r=document.createRange();r.selectNodeContents(source);const s=window.getSelection();s.removeAllRanges();s.addRange(r);
     b.textContent=document.execCommand('copy')?L('Copied','已复制'):L('Text selected','已选中')}
   setTimeout(()=>b.textContent=L('Copy BibTeX','复制 BibTeX'),1800);
 };
}
