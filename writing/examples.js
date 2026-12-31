'use strict';
(() => {
 const tiles=[...document.querySelectorAll('.demonstrations a')];
 if(!tiles.length)return;
 const cn=document.documentElement.lang.startsWith('zh');
 for(const tile of tiles){
   const photo=tile.querySelector('img');
   photo.onerror=()=>{photo.hidden=true;photo.style.display='none'};
 }
 // Local previews lack a web origin for the embedded player. The links
 // go straight to the original videos in that case.
 if(!/^https?:$/.test(location.protocol)||!window.HTMLDialogElement)return;
 const dialog=document.createElement('dialog');
 dialog.id='reference-player';
 const host=document.createElement('div'), visit=document.createElement('a'), close=document.createElement('button');
 visit.target='_blank';visit.rel='noreferrer';visit.textContent=cn?'在 YouTube 中观看 ↗':'Watch on YouTube ↗';
 close.type='button';close.textContent=cn?'关闭':'Close';
 close.onclick=()=>dialog.close();
 host.append(visit,close);dialog.append(host);document.body.append(dialog);
 const refresh=()=>document.dispatchEvent(new Event('referencechange'));
 dialog.addEventListener('close',()=>{dialog.querySelector('iframe')?.remove();refresh()});
 for(const a of tiles)a.addEventListener('click',e=>{
   if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
   e.preventDefault();
   const view=document.createElement('iframe');
   view.src='https://www.youtube-nocookie.com/embed/'+a.dataset.film+'?autoplay=1&start='+a.dataset.seconds;
   view.allow='autoplay; fullscreen; picture-in-picture';
   view.title=a.querySelector('b').textContent;
   view.referrerPolicy='strict-origin-when-cross-origin';
   dialog.setAttribute('aria-label',view.title);visit.href=a.href;
   dialog.prepend(view);dialog.showModal();refresh();close.focus();
 });
})();
