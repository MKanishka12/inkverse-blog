const view = document.getElementById('view');
const nav = document.getElementById('nav');
const message = document.getElementById('message');
const CATEGORIES = ['Stories', 'Culture', 'Tech', 'Travel'];
let user = null;

const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const date = s => new Date(s).toLocaleDateString('en-IN', { dateStyle: 'medium' });
const when = s => new Date(s).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
const minutes = p => Math.max(1, Math.round(p.content.split(/\s+/).length / 200));
const art = p => `/static/img/${(p.category || 'Stories').toLowerCase()}.svg`;
const image = (p, cls = '') => `<img class="${cls}" src="${esc(p.cover_url || art(p))}" data-fallback="${art(p)}" alt="">`;
const meta = p => `<p class="meta">By ${esc(p.author)}, ${date(p.created_at)}, ${minutes(p)} min read</p>`;
const show = text => { message.textContent = text; message.hidden = !text; };
const go = hash => { if (location.hash === hash) render(); else location.hash = hash; };

// A broken cover link falls back to the local artwork
document.addEventListener('error', e => {
  const fallback = e.target.dataset && e.target.dataset.fallback;
  if (fallback && !e.target.src.endsWith(fallback)) e.target.src = fallback;
}, true);

const watcher = new IntersectionObserver(entries => entries.forEach(e => {
  if (e.isIntersecting) { e.target.classList.add('seen'); watcher.unobserve(e.target); }
}));
const reveal = () => view.querySelectorAll('.reveal').forEach(el => watcher.observe(el));

async function api(path, method = 'GET', data) {
  const res = await fetch('/api' + path, {
    method,
    headers: data ? { 'Content-Type': 'application/json' } : {},
    body: data ? JSON.stringify(data) : undefined
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error);
  return json;
}

async function run(action) {
  show('');
  try { await action(); } catch (e) { show(e.message); window.scrollTo(0, 0); }
}

function onSubmit(handler) {
  const form = view.querySelector('form');
  form.onsubmit = async event => {
    event.preventDefault();
    const button = form.querySelector('button');
    button.disabled = true;
    await run(() => handler(Object.fromEntries(new FormData(form))));
    button.disabled = false;
  };
}

const card = p => `<article class="card reveal">
  <a href="#/post/${p.id}" aria-label="${esc(p.title)}">${image(p)}</a>
  <span class="tag">${esc(p.category)}</span>
  <h3><a href="#/post/${p.id}">${esc(p.title)}</a></h3>${meta(p)}</article>`;

async function home() {
  const { posts } = await api('/posts');
  const top = posts[0];
  view.innerHTML = `<section class="hero">
      <div><h1>Stories <em>beyond the</em> ordinary</h1>
        <p>Essays, ideas and field notes from people with something to say.</p>
        <a class="button" href="${user ? '#/new' : '#/register'}">Start writing</a></div>
      <div class="art" aria-hidden="true"><div class="blob"></div><div class="spin"></div><span class="sticker">Fresh ink inside</span></div>
    </section>
    ${top ? `<section class="feature reveal">${image(top)}<div><span class="tag">Featured</span>
      <h3><a href="#/post/${top.id}">${esc(top.title)}</a></h3>${meta(top)}
      <a class="button" href="#/post/${top.id}">Read the story</a></div></section>` : ''}
    <h2>Latest stories</h2>
    <div class="chips">${['All', ...CATEGORIES].map((c, i) => `<button class="ghost${i ? '' : ' on'}" data-cat="${c}">${c}</button>`).join('')}
      <input id="search" type="search" placeholder="Search stories" aria-label="Search stories"></div>
    <div class="grid" id="list"></div>`;
  let category = 'All';
  const search = view.querySelector('#search');
  const draw = () => {
    const term = search.value.trim().toLowerCase();
    const found = posts.filter(p => (category === 'All' || p.category === category)
      && (p.title + ' ' + p.content + ' ' + p.author).toLowerCase().includes(term));
    view.querySelector('#list').innerHTML = found.map(card).join('')
      || '<div class="empty"><h3>This page is still blank</h3><p>Try another category, or publish the first story here.</p></div>';
    reveal();
  };
  view.querySelectorAll('[data-cat]').forEach(b => b.onclick = () => {
    category = b.dataset.cat;
    view.querySelectorAll('[data-cat]').forEach(x => x.classList.toggle('on', x === b));
    draw();
  });
  search.oninput = draw;
  draw();
}

async function dashboard() {
  const mine = (await api('/posts')).posts.filter(p => p.user_id === user.id);
  view.innerHTML = `<h2>Your desk</h2><p>${mine.length} published</p>` + (mine.map(p => `<div class="manage reveal">
      ${image(p)}<div><span class="tag">Published in ${esc(p.category)}</span>
      <h3><a href="#/post/${p.id}">${esc(p.title)}</a></h3>${meta(p)}</div>
      <p class="row"><a class="button ghost" href="#/edit/${p.id}">Edit</a><button class="danger" data-id="${p.id}">Delete</button></p></div>`).join('')
    || '<div class="empty"><h3>Your desk is clear</h3><a class="button" href="#/new">Write your first story</a></div>');
  view.querySelectorAll('[data-id]').forEach(b => b.onclick = () => confirm('Delete this post?') &&
    run(async () => { await api('/posts/' + b.dataset.id, 'DELETE'); await render(); }));
}

function account(isNew) {
  view.innerHTML = `<form class="panel"><h2>${isNew ? 'Join the verse' : 'Welcome back'}</h2>
    ${isNew ? '<label>Username<input name="username" required></label>' : ''}
    <label>Email<input name="email" type="email" required></label>
    <label>Password<input name="password" type="password" minlength="8" required></label>
    <button>${isNew ? 'Register' : 'Log in'}</button></form>`;
  onSubmit(async data => {
    user = (await api(isNew ? '/register' : '/login', 'POST', data)).user;
    go('#/');
  });
}

async function editor(id) {
  const post = id ? (await api('/posts/' + id)).post : { title: '', content: '', category: 'Stories', cover_url: '' };
  if (id && post.user_id !== user.id) throw new Error('You can only edit your own posts.');
  view.innerHTML = `<form class="panel"><h2>${id ? 'Rework your story' : 'Write something bold'}</h2>
    <label>Title<input name="title" maxlength="150" value="${esc(post.title)}" required></label>
    <label>Category<select name="category">${CATEGORIES.map(c => `<option${c === post.category ? ' selected' : ''}>${c}</option>`).join('')}</select></label>
    <label>Cover image link (optional, https)<input name="cover_url" type="url" maxlength="500" value="${esc(post.cover_url)}"></label>
    <label>Story<textarea name="content" rows="14" maxlength="15000" required>${esc(post.content)}</textarea></label>
    <p class="meta">Leave a blank line between paragraphs. Start a paragraph with &gt; to make a pull quote.</p>
    <button>${id ? 'Save changes' : 'Publish'}</button></form>`;
  onSubmit(async data => {
    const saved = await api(id ? '/posts/' + id : '/posts', id ? 'PUT' : 'POST', data);
    go('#/post/' + saved.id);
  });
}

const prose = content => content.split(/\n\s*\n/).map(block => block.startsWith('>')
  ? `<blockquote>${esc(block.slice(1).trim())}</blockquote>` : `<p>${esc(block)}</p>`).join('');

async function reader(id) {
  const [{ post }, { comments }, { posts }, likes] = await Promise.all(
    [api('/posts/' + id), api(`/posts/${id}/comments`), api('/posts'), api(`/posts/${id}/likes`)]);
  const owns = item => user && item.user_id === user.id;
  const others = posts.filter(p => p.id !== post.id);
  others.sort((a, b) => (b.category === post.category) - (a.category === post.category));
  const written = posts.filter(p => p.user_id === post.user_id).length;
  view.innerHTML = `<article class="article"><span class="tag">${esc(post.category)}</span>
    <h1>${esc(post.title)}</h1>${meta(post)}${image(post, 'cover')}
    <div class="prose">${prose(post.content)}</div>
    <p><button id="like" type="button"></button></p>
    ${owns(post) ? `<p class="row"><a class="button ghost" href="#/edit/${post.id}">Edit</a><button class="danger" id="del">Delete</button></p>` : ''}
    <div class="author"><span class="avatar">${esc(post.author[0].toUpperCase())}</span>
      <div><b>${esc(post.author)}</b><br>Stories published: ${written}</div></div>
    <h2>Conversation (${comments.length})</h2>
    ${comments.map(c => `<div class="comment"><b>${esc(c.author)}</b> <span class="meta">${when(c.created_at)}</span>
      <p>${esc(c.content)}</p>${owns(c) ? `<button class="danger" data-id="${c.id}">Delete</button>` : ''}</div>`).join('')}
    ${user ? `<form><textarea name="content" rows="3" maxlength="1000" aria-label="Comment" placeholder="Add your voice" required></textarea>
      <button>Post comment</button></form>` : '<p><a href="#/login">Log in</a> to join the conversation.</p>'}</article>
    ${others.length ? `<h2>Read next</h2><div class="grid">${others.slice(0, 3).map(card).join('')}</div>` : ''}`;
  const likeButton = view.querySelector('#like');
  let state = likes;
  const drawLike = () => {
    likeButton.textContent = `${state.liked ? '♥ Liked' : '♡ Like'} (${state.count})`;
    likeButton.className = state.liked ? '' : 'ghost';
    likeButton.setAttribute('aria-pressed', state.liked);
  };
  drawLike();
  likeButton.onclick = () => user ? run(async () => {
    state = await api(`/posts/${id}/likes`, state.liked ? 'DELETE' : 'POST');
    drawLike();
  }) : go('#/login');
  if (user) onSubmit(async data => { await api(`/posts/${id}/comments`, 'POST', data); await render(); });
  const del = view.querySelector('#del');
  if (del) del.onclick = () => confirm('Delete this post?') &&
    run(async () => { await api('/posts/' + id, 'DELETE'); go('#/dashboard'); });
  view.querySelectorAll('[data-id]').forEach(b => b.onclick = () => confirm('Delete this comment?') &&
    run(async () => { await api('/comments/' + b.dataset.id, 'DELETE'); await render(); }));
}

function drawNav() {
  nav.innerHTML = '<a href="#/">Home</a>' + (user
    ? `<a href="#/dashboard">My desk</a><a href="#/new">Write</a><span class="tag">${esc(user.username)}</span><button id="out">Log out</button>`
    : '<a href="#/login">Log in</a><a class="button" href="#/register">Register</a>');
  const out = document.getElementById('out');
  if (out) out.onclick = () => run(async () => { await api('/logout', 'POST'); user = null; go('#/'); });
}

async function render() {
  const [, page = '', id] = location.hash.split('/');
  drawNav();
  view.innerHTML = '<div class="loader" role="status" aria-label="Loading"></div>';
  window.scrollTo(0, 0);
  await run(async () => {
    if (['dashboard', 'new', 'edit'].includes(page) && !user) return go('#/login');
    if (page === 'login') account(false);
    else if (page === 'register') account(true);
    else if (page === 'post') await reader(id);
    else if (page === 'new' || page === 'edit') await editor(id);
    else if (page === 'dashboard') await dashboard();
    else await home();
    reveal();
  });
}

window.onhashchange = render;
run(async () => { user = (await api('/me')).user; }).then(render);
