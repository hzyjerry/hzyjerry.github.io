'use strict';
(() => {
  const forum = document.querySelector('#discussion[data-repo]');
  if (!forum || !/^[\w.-]+\/[\w.-]+$/.test(forum.dataset.repo)) return;
  const repo = forum.dataset.repo;
  const owner = repo.split('/')[0].toLowerCase();
  const issues = 'https://github.com/' + repo + '/issues';
  const api = 'https://api.github.com/repos/' + repo + '/issues';
  const list = forum.querySelector('#forum-threads');
  if (!list) return;
  const intro = forum.querySelector('.forum-intro');
  const count = forum.querySelector('#forum-count');
  const refresh = forum.querySelector('.forum-refresh');
  const sort = forum.querySelector('select');
  const form = forum.querySelector('.forum-compose');
  const title = form.elements.namedItem('title');
  title.addEventListener('input', () => title.setCustomValidity(title.value.trim() ? '' : 'Please enter a thread title.'));
  // GitHub handles sign-in, final review and posting. Never send input on a keystroke.
  form.addEventListener('submit', event => {
    event.preventDefault();
    const url = new URL(issues + '/new');
    url.searchParams.set('title', title.value.trim());
    url.searchParams.set('body', form.elements.namedItem('body').value.trim());
    form.querySelector('.forum-notice')?.remove();
    if (url.href.length > 6000) {
      const note = element('p','forum-notice','This draft is too long to send in a link. Copy your text and ');
      note.append(link('paste it on GitHub ↗', issues + '/new'), '.');
      note.setAttribute('role','alert');
      form.append(note);
      return;
    }
    const open = link('Continue on GitHub', url.href);
    open.click();
  });

  function element(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text) node.textContent = text;
    return node;
  }
  function link(text, url, cls) {
    const node = element('a', cls, text);
    node.href = url;
    node.target = '_blank';
    node.rel = 'noopener noreferrer';
    return node;
  }
  function button(text, handler) {
    const node = element('button', '', text);
    node.type = 'button';
    node.addEventListener('click', handler);
    return node;
  }
  async function get(path) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 9000);
    try {
      const response = await fetch(api + path, {
        credentials: 'omit', referrerPolicy: 'no-referrer', signal: ctrl.signal
      });
      if (!response.ok) throw Error('GitHub ' + response.status);
      const items = await response.json();
      if (!Array.isArray(items)) throw Error('Unexpected response');
      return items;
    } finally { clearTimeout(timer); }
  }
  function avatar(user, name) {
    const icon = element('div', 'forum-avatar tone-' + (name.charCodeAt(0) % 4));
    icon.setAttribute('aria-hidden', 'true');
    const initial = element('span', '', name.charAt(0).toUpperCase());
    icon.append(initial);
    if (location.protocol === 'https:' && Number.isSafeInteger(user?.id) && user.id > 0) {
      const img = element('img');
      img.alt = '';
      img.loading = 'lazy';
      img.referrerPolicy = 'no-referrer';
      img.onload = () => initial.remove();
      img.onerror = () => img.remove();
      img.src = 'https://avatars.githubusercontent.com/u/' + user.id + '?s=80';
      icon.append(img);
    }
    return icon;
  }
  const dates = new Intl.DateTimeFormat('en', {month:'short', day:'numeric', year:'numeric'});
  function entry(item, url, root = false) {
    const row = element('div', 'forum-entry');
    const user = item.user;
    const name = user?.login || 'Deleted user';
    const main = element('div');
    const byline = element('div', 'forum-byline');
    byline.append(user?.login ? link(name, 'https://github.com/' + encodeURIComponent(name), 'forum-handle') : element('strong','',name));
    if (name.toLowerCase() === owner) byline.append(element('span','forum-author','Author'));
    const date = new Date(item.created_at);
    if (Number.isFinite(date.getTime())) {
      const stamp = element('time', '', dates.format(date));
      stamp.dateTime = date.toISOString();
      byline.append(stamp);
    }
    main.append(byline);
    if (root) {
      const heading = element('h3');
      heading.append(link(item.title, url));
      main.append(heading);
    }
    // Render public input as text. Leave Markdown and attachments on GitHub.
    const body = (item.body || '').trim();
    if (body) {
      const p = element('p', '', body.length > 800 ? body.slice(0,800) + '… ' : body);
      if (body.length > 800) p.append(link('Read more ↗',url));
      main.append(p);
    }
    row.append(avatar(user,name),main);
    return { row, main };
  }

  let topics = [], replies = [], ready = false, limited = false, pending = false;
  const folded = new Set();
  function makeThread(item) {
    const url = issues + '/' + item.number;
    const thread = element('section', 'forum-thread');
    thread.id = 'thread-' + item.number;
    const { row, main } = entry(item,url,true);
    const actions = element('div', 'forum-actions');
    const children = replies.filter(r => r.issue_url === api + '/' + item.number).slice(0,3).reverse();
    const group = element('div', 'forum-replies');
    group.id = 'replies-' + item.number;
    group.hidden = folded.has(item.number);
    if (children.length) {
      const toggle = button('', () => {
        group.hidden = !group.hidden;
        if (group.hidden) folded.add(item.number); else folded.delete(item.number);
        label();
      });
      const n = children.length;
      function label() {
        toggle.textContent = (group.hidden ? 'Show ' : 'Hide ') + n + (n === 1 ? ' reply' : ' replies');
        toggle.setAttribute('aria-expanded', String(!group.hidden));
      }
      label();
      toggle.setAttribute('aria-controls',group.id);
      actions.append(toggle);
      children.forEach(r => group.append(entry(r,url + '#issuecomment-' + r.id).row));
    }
    if (item.comments > children.length) {
      actions.append(link('View ' + item.comments + (item.comments === 1 ? ' reply ↗' : ' replies ↗'),url));
    }
    if (item.locked) actions.append(element('span','','Locked'));
    else actions.append(link('Reply ↗',url + '#new_comment_field','forum-reply'));
    main.append(actions);
    thread.append(row);
    if (children.length) thread.append(group);
    return thread;
  }
  function render() {
    const n = topics.length;
    count.textContent = n ? n + (limited ? '+' : '') + (n === 1 && !limited ? ' thread' : ' threads') : 'No threads yet';
    intro.hidden = n > 0;
    sort.hidden = n < 2;
    list.replaceChildren(...topics.map(makeThread));
  }
  async function load() {
    if (pending) return;
    pending = true;
    refresh.disabled = sort.disabled = true;
    list.setAttribute('aria-busy','true');
    count.textContent = ready ? 'Refreshing…' : 'Loading threads…';
    try {
      const page = await get('?state=all&direction=desc&per_page=100&sort=' + sort.value);
      const result = page.filter(i => !i.pull_request && Number.isSafeInteger(i.number) && i.number > 0);
      const comments = result.some(i => i.comments > 0)
        ? await get('/comments?sort=created&direction=desc&per_page=100').catch(() => []) : [];
      topics = result;
      replies = comments;
      limited = page.length === 100;
      render();
      ready = true;
    } catch {
      count.textContent = ready ? 'Showing saved threads' : 'Threads unavailable';
      list.querySelector('.forum-notice')?.remove();
      const note = element('p','forum-notice','Couldn’t refresh the discussion. ');
      note.append(button('Try again',load),' or ',link('read on GitHub ↗',issues + '?q=is%3Aissue'),'.');
      list.prepend(note);
    } finally {
      refresh.hidden = refresh.disabled = sort.disabled = pending = false;
      list.setAttribute('aria-busy','false');
    }
  }
  refresh.addEventListener('click',load);
  sort.addEventListener('change',load);
  if (!('IntersectionObserver' in window)) { load(); return; }
  const observer = new IntersectionObserver(records => {
    if (records.some(r => r.isIntersecting)) { observer.disconnect(); load(); }
  },{rootMargin:'400px 0px'});
  observer.observe(forum);
})();
