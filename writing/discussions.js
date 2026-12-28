'use strict';
(() => {
  const block=document.querySelector('#discussion[data-repo]');
  if(!block?.dataset.repo) return;
  const repo=block.dataset.repo;
  if(!/^[a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+$/.test(repo)) return;
  const gh='https://github.com/'+repo+'/issues';
  const api='https://api.github.com/repos/'+repo+'/issues';
  const localTest=location.protocol==='http:'&&['127.0.0.1','localhost'].includes(location.hostname);
  const zh=document.documentElement.lang.startsWith('zh'), tr=(en,cn)=>zh?cn:en;
  function el(tag,text,cls) {
    const v=document.createElement(tag);
    if (text) v.textContent=text;
    if (cls) v.className=cls;
    return v;
  }
  function anchor(txt,url) {
    const a=el('a',txt);
    a.href=url;a.rel='noreferrer noopener';return a;
  }
  const all=gh+'?q=is%3Aissue';
  if(!block.querySelector('.gh-menu')){
    const menu=el('div','','gh-menu');
    menu.append(anchor(tr('New comment ↗','发表评论 ↗'),gh+'/new'),anchor(tr('All threads ↗','全部讨论 ↗'),all));
    if(repo==='hzyjerry/robotics-at-home-2x2')menu.append(anchor(tr('Reply on X ↗','在 X 上回复 ↗'),'https://x.com/_herobotics_/status/2137613358719533549'));
    block.querySelector('h2').after(menu);
  }
  if(localTest&&block.querySelector('#reply')) return;
  const status=block.querySelector('#preview'), threads=block.querySelector('#responses');
  status.setAttribute('role','status');
  const get=async path=>{
    const controller=new AbortController();
    const timer=setTimeout(()=>controller.abort(),9500);
    try{
      const res=await fetch(api+path,{credentials:'omit',referrerPolicy:'no-referrer',signal:controller.signal});
      if(!res.ok) throw Error(String(res.status));
      return await res.json();
    }finally{clearTimeout(timer)}
  };
  function note(entry,reply=false) {
    const node=el(reply?'div':'section','',reply?'gh-reply':'gh-issue');
    if(!reply)node.append(anchor(entry.title,gh+'/'+entry.number));
    const author=entry.user?.login||'GitHub';
    node.append(el('small','@'+author+' · '+entry.created_at.slice(0,10)));
    const body=(entry.body||'').trim();
    if(body)node.append(el('p',body.length>900?body.slice(0,900)+'…':body));
    return node;
  }
  async function load(){
    status.textContent=tr('Loading comments…','正在读取 GitHub 评论…');
    try {
      const page=await get('?state=all&sort=created&direction=desc&per_page=30');
      const issues=page.filter(i=>!i.pull_request&&Number.isInteger(i.number));
      const replies=issues.some(i=>i.comments>0)?await get('/comments?sort=created&direction=desc&per_page=100').catch(()=>[]):[];
      threads.replaceChildren();
      for (const i of issues){
        const row=note(i),associated=replies.filter(r=>r.issue_url===api+'/'+i.number).reverse();
        for(const r of associated.slice(-3))row.append(note(r,true));
        const actions=el('div','','gh-actions'),url=gh+'/'+i.number;
        if(!i.locked)actions.append(anchor(tr('Reply ↗','回复 ↗'),url+'#new_comment_field'));
        if(i.comments>3||associated.length<i.comments)actions.append(anchor(tr('Read all replies ↗','查看全部回复 ↗'),url));
        if(actions.childElementCount)row.append(actions);
        threads.append(row);
      }
      status.textContent=issues.length?tr('Comments are public. Sign in to GitHub to reply.','评论公开可见。登录 GitHub 即可回复。'):tr('No comments yet. Sign in to GitHub to leave a public comment.','还没有评论。登录 GitHub 即可公开留言。');
    } catch(e) {
      const retry=el('button',tr('Retry','重试'));
      retry.type='button';retry.onclick=load;
      status.replaceChildren(tr('Couldn’t load comments here. ','暂时无法读取评论。'),anchor(tr('Read on GitHub ↗','在 GitHub 上阅读 ↗'),all),' · ',retry);
    }
  }
  if(!('IntersectionObserver' in window)){load();return}
  const observer=new IntersectionObserver(records=>{
    if(records.some(r=>r.isIntersecting)){observer.disconnect();load()}
  },{rootMargin:'500px 0px'});
  observer.observe(block);
})();
