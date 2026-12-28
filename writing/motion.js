'use strict';
(() => {
 const cn=document.documentElement.lang.startsWith('zh');
 const word=(en,zh)=>cn?zh:en;
 const one=(root,selector)=>root.querySelector(selector);
 const many=(root,selector)=>Array.from(root.querySelectorAll(selector));
 const limit=(x,max=1)=>Math.max(0,Math.min(max,x));

 // IMG_0440. Manual alignment of the phone footage with the three logged
 // turn cycles. The clip begins during the first pickup and ends on a roll.
 const study=document.querySelector('.sequence-view');
 if (study) {
   const camera=one(study,'video');
   const edge=['lift','brace','turn','release','tilt','roll','read'];
   const state=['right','both','both','right','edge','table','table'];
   const schedule=[
     [0,1.12,2.59,4.20,5.44,8.08,9.63],
     [16.36,22.26,23.8,25.39,26.72,29.41,30.92],
     [35.32,40.86,42.40,44.00,45.33,48.01,49.53]
   ];
   const cues=schedule.flatMap((times,i)=>times.map((t,j)=>({t,key:edge[j],hand:state[j],lap:i+1})));
   let active;
   function sync(){
     let next=cues[0];
     for(const cue of cues)if(cue.t<=camera.currentTime)next=cue;
     if(active===next)return;
     active=next;
     for(const g of many(study,'[data-edge]')){
       const on=g.dataset.edge===active.key;
       g.classList.toggle('lit',on);
       one(g,'path').setAttribute('marker-end',on?'url(#tip1)':'url(#tip0)');
     }
     for(const g of many(study,'[data-holder]'))g.classList.toggle('lit',g.dataset.holder===active.hand);
     one(study,'.loop-counter').textContent=cn?'第 '+active.lap+' 次转动':'Turn '+active.lap+' of 3';
   }
   for(const type of ['playing','timeupdate','seeking','seeked','ended']) camera.addEventListener(type,sync);
   sync();
 }

 const fig=document.querySelector('.composer');
 if(!fig)return;
 const actual=one(fig,'.actual'),cell=one(fig,'.cell'),model=one(fig,'.neutral');
 const diagram=one(fig,'.sketch'),kind=one(fig,'.preview-kind'),tray=one(fig,'.puzzle');
 const assets=new URL('.',document.querySelector('script[src$="motion.js"]').src);
 const playKey=one(fig,'.run'),range=one(fig,'input'),time=one(fig,'output');
 const verify=one(fig,'.verify'),view=one(fig,'.camera-kind');
 const menu=many(fig,'[data-sequence]'),hint=one(fig,'.move-note'),code=one(fig,'.live-code code');
 const actions={
   lift:[word('Lift','抓起'),'right.lift(cube)','pick',word('The right hand brings the cube within reach of the left.','右手把魔方递到左手够得到的位置。')],
   brace:[word('Brace','固定'),'left.brace(cube.bottom)','left-in',word('The left hand grips only the bottom layer.','左手只夹住下半截。')],
   turn:[word('Turn','拧动'),'right.turn(degrees=90)','turn',word('The right wrist turns while the left hand holds still.','左手固定，右手拧动上层。')],
   release:[word('Let go','松手'),'left.release()',null,word('The left hand opens. The right keeps its grip.','左手松开，右手继续夹住。')],
   roll:[word('Roll','翻面'),'right.roll_onto_table(cube)',null,word('The table supports one edge as the cube rolls over.','借桌面托住一条棱，把魔方翻过来。')],
   check:[word('Check','确认'),'return read_faces(cube)',null,word('The cameras can now distinguish the two possible sticker patterns.','换了个角度，两种可能的读法就能分清了。')],
   press:[word('Press','按压'),'press(cube.high_corners())',null,word('The first press moves the cube. The layers are still crooked.','第一下把魔方按挪了，层间还是错开的。')],
   retry:[word('Press again','再按'),'press(rescan(cube).high_corners())',null,word('The gripper finds the high corners again and presses them flat.','重新找两个高点，这次按平了。')],
   center:[word('Recenter','居中'),'recenter(cube)','fetch',word('The right hand brings the cube back to the middle.','右手把魔方放回中间。')]
 };
 // Each range refers to a single filmed action. In recovery the additional
 // column/row pair locates a wrist tile in the source montage (1250 → 1252 → 1254).
 const recordings={
   turn:{name:'turn_layer',film:actual,cuts:[
     ['lift',0,5.79],['brace',5.79,7.32],['turn',7.32,8.92],['release',8.92,10.25],['roll',10.25,16.74]]},
   verify:{name:'check_another_face',film:verify,cuts:[
     ['lift',0,3.06],['roll',3.06,7.48],['check',7.48,9.43]]},
   recover:{name:'realign',film:cell,cuts:[
     ['press',4.6,9.2,1,3],['retry',4.6,9.2,2,3],['center',0,4.6,2,3]]}
 };
 let pieces=[],lines=[],segments=[],length=0,at=0,idx=-1,source=actual;
 let running=false,token=0,frame=0,started=false;
 const ease=x=>{x=limit(x);return x*x*(3-2*x)};
 const pretty=n=>Math.round(n*100)/100;
 function sketch(key,t){
   // Draw in table coordinates. Translate and rotate each rigid layer separately.
   const work=ease((t-.17)/.56), open=ease((t-.72)/.24);
   const contact=ease(t/.26)-open;
   let x=155,y=166,ang=0,tilt=0,fingers='',base=201;
   const jaws=(cx,cy,w,deep=29)=>'<path class="finger" d="M'+cx+' -10V'+cy+'m-'+w+' '+deep+'v-'+deep+'h'+(2*w)+'v'+deep+'"/>';
   const trace=(ax,ay,bx,by)=>'<path class="gesture" d="M'+ax+' '+ay+'L'+bx+' '+by+'" marker-end="url(#sketch-head)"/>';
   if(key==='press'||key==='retry'){
     tilt=key==='press'?14:14*(1-work);
     const rise=key==='press'?28*work:0;
     x=key==='press'?131+rise:159;
     y=base-35-7*Math.abs(tilt)/14;
     const z=y-74-31*(1-contact);
     fingers=jaws(x,z,24,32)+trace(x+58,59,x+58,106);
   }else if(key==='release'){
     x=190;y=128;
     fingers=jaws(x,66,40,55)+'<path class="finger" d="M-10 146H'+(x-53-96*work)+'m45 -'+(22+9*work)+'h-45v'+(44+18*work)+'h45"/>'+trace(111,97,62,97);
   }else if(key==='roll'){
     x=110+70*work;ang=90*work;
     y=base-35*(Math.cos(ang*Math.PI/180)+Math.sin(ang*Math.PI/180))-38*(1-ease(t/.18));
     fingers=jaws(110+40*work,Math.min(104,y-53)-74*ease((t-.25)/.34),40+9*work,43)+'<path class="gesture" d="M174 71Q221 73 226 123" marker-end="url(#sketch-head)"/>';
   }else if(key==='check'){
     // Keep the rolled face on the right and frame the observed cube.
     x=180;ang=90;
     const pad=66-15*work;
     fingers='<path class="gesture" d="M'+(x-pad+16)+' '+(y-pad)+'h-16v16M'+(x+pad-16)+' '+(y-pad)+'h16v16M'+(x-pad+16)+' '+(y+42)+'h-16v-16M'+(x+pad-16)+' '+(y+42)+'h16v-16"/>';
   }
   const layer=(cy,rot,fill)=>'<g transform="translate(0 '+cy+') rotate('+rot+')"><rect x="-35" y="-17.5" width="70" height="35" rx="3" fill="'+fill+'"/><path d="M0 -17.5V17.5"/></g>';
   diagram.innerHTML='<defs><marker id="sketch-head" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="4.5" markerHeight="4.5" orient="auto"><path d="M0 0L8 4L0 8Z" fill="#c55709"/></marker></defs>'+
     '<path d="M20 202H300" stroke="#b8b6ad" stroke-width="2"/><ellipse cx="'+x+'" cy="205" rx="53" ry="4" fill="#0001"/>'+
     '<g transform="translate('+x+' '+y+') rotate('+ang+')" stroke="#4a4842" stroke-width="2.6">'+layer(17.5,0,'#e2e0d8')+
     layer(-17.5,-tilt,'#ffd1a1')+'</g>'+fingers;
 }
 function active(i){
   if(idx===i&&pieces[i].getAttribute('aria-current')==='step')return;
   idx=i;
   const m=segments[i];
   pieces.forEach((button,j)=>{if(i===j)button.setAttribute('aria-current','step');else button.removeAttribute('aria-current')});
   lines.forEach((line,j)=>line.classList.toggle('current',j===i));
   hint.textContent=m.line;
   verify.classList.toggle('fixed',m.key==='check');
   view.textContent=m.key==='check'?word('Table camera','桌面相机'):word('Wrist camera','手腕相机');
   if(source===cell){cell.style.left=(-100*m.x)+'%';cell.style.top=(-100*m.y)+'%'}
   model.pause();
   model.hidden=!m.plan;
   diagram.style.display=m.plan?'none':'block';
   kind.textContent=m.plan?word('Motion preview','动作预览'):word('Motion sketch','动作示意');
   if(m.plan){
     // The independent preview is advanced by seeking. No play() call
     // will load its metadata, so request it when playback starts.
     if(started)model.preload='auto';
     if(model.dataset.name!==m.plan){
       model.dataset.name=m.plan;
       model.poster=new URL('images/plan-'+m.plan+'.jpg',assets).href;
       model.src=new URL('films/plan-'+m.plan+'.mp4',assets).href;
     }
     if(started&&model.readyState===0)model.load();
   }
 }
 function paint(){
   range.value=at;range.style.setProperty('--pct',100*at/length+'%');
   time.textContent=at.toFixed(1)+' s';
   playKey.textContent=running?'Ⅱ':at>=length-.025?'↻':'▶';
   playKey.setAttribute('aria-label',running?word('Pause','暂停'):word('Play sequence','播放动作组合'));
   const m=segments[idx];
   const p=limit((at-m.start)/m.duration);
   if(!m.plan)sketch(m.key,p);
   else if(Number.isFinite(model.duration)&&model.readyState>=1&&!model.seeking){
     // Only scrub the independent motion illustration. Wrist footage always plays at 1×.
     const target=p*Math.max(0,model.duration-.045);
     if(Math.abs(target-model.currentTime)>.025)model.currentTime=target;
   }
 }
 function pause(){
   running=false;token++;cancelAnimationFrame(frame);
   actual.pause();verify.pause();cell.pause();model.pause();
   if(idx>=0)paint();
 }
 function locate(t){
   at=limit(t,length);
   let i=0;
   while(i+1<segments.length&&at>=segments[i+1].start-.0001)i++;
   active(i);
   const m=segments[idx];
   source.currentTime=Math.min(m.to-.055,m.from+Math.max(0,at-m.start));
   paint();
 }
 function tick(){
   if(!running)return;
   const m=segments[idx];
   if(source.readyState>=2&&!source.seeking){
     if(source.currentTime>=m.to-.042 || source.ended){
        if(idx===segments.length-1){at=length;pause();return}
        const next=segments[idx+1];
        if(!source.ended&&m.x===undefined&&next.x===undefined&&Math.abs(m.to-next.from)<.001){
          at=next.start;active(idx+1);paint();
        }else{start(next.start);return}
     }else{
       at=m.start+limit(source.currentTime-m.from,m.duration);paint();
     }
   }
   frame=requestAnimationFrame(tick);
 }
 function start(t=at){
   pause();
   started=true;
   if(typeof stopOthers==='function')stopOthers(fig);
   locate(t>length-.03?0:t);
   const id=++token;
   running=true;paint();
   source.play().then(()=>{if(id===token)tick()}).catch(()=>{
     if(id!==token)return;
     pause();
     if(source.error)hint.textContent=word('The recording is unavailable.','录像未能载入。');
   });
 }
 function toggle(){if(running)pause();else start()}
 function choose(name,autoplay=true){
   pause();
   const track=recordings[name];
   source=track.film;
   for(const vid of [actual,verify,cell])vid.hidden=vid!==source;
   for(const b of menu)b.setAttribute('aria-pressed',String(b.dataset.sequence===name));
   idx=-1;at=0;length=0;
   segments=track.cuts.map(([key,from,to,x,y])=>{
     const [title,call,plan,note]=actions[key],start=length,duration=to-from;
     length+=duration;
     let line=note;
     if(source===verify&&key==='lift')line=word('The right hand picks up the cube for another look.','右手重新抓起魔方，准备换个角度看。');
     if(source===verify&&key==='roll')line=word('The whole cube rolls over. Neither layer twists.','整个魔方翻面，两层之间没有转动。');
     return {key,title,call,plan,line,from,to,x,y,start,duration};
   });
   range.max=pretty(length);
   pieces=segments.map((m,i)=>{
     const b=document.createElement('button');
     b.type='button';b.textContent=m.title;
     b.setAttribute('aria-label',(i+1)+'. '+m.title);
     b.title=word('Play from here','从这一步开始播放');
     b.onclick=()=>start(m.start);
     return b;
   });
   tray.replaceChildren(...pieces);
   lines=segments.map(m=>{
     const line=document.createElement('span');
     line.textContent='    '+m.call;
     return line;
   });
   code.replaceChildren('def '+track.name+'(cube):',...lines.flatMap(line=>['\n',line]));
   if(autoplay)start(0);
   else {
     // The saved poster shows the turn. Playback begins at pickup.
     active(2);paint();
   }
 }
 for(const vid of [actual,verify,cell]){
   vid.addEventListener('pause',()=>{if(vid===source&&running&&vid.paused&&!vid.ended)pause()});
   vid.addEventListener('loadedmetadata',()=>{
     if(vid!==source||idx<0||!started)return;
     const seg=segments[idx],target=seg.from+limit(at-seg.start,seg.duration-.055);
     if(Math.abs(vid.currentTime-target)>.1)vid.currentTime=target;
   });
 }
 for(const event of ['loadedmetadata','loadeddata']){
   model.addEventListener(event,()=>{if(idx>=0&&started&&!running)paint()});
 }
 model.addEventListener('error',()=>{if(idx>=0&&segments[idx].plan)model.removeAttribute('src')},{once:true});
 one(fig,'.motion-pair').onclick=toggle;
 playKey.onclick=toggle;
 range.oninput=()=>{const t=+range.value;pause();started=true;locate(t)};
 for(const b of menu)b.onclick=()=>choose(b.dataset.sequence);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
 choose('turn',false);
 if(typeof frames!=='undefined'&&typeof frames.push==='function')frames.push({box:fig,pause});
})();
