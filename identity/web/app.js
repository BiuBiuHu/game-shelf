import { art } from './art.js';
const $ = (id) => document.getElementById(id);
const dialog = $('panel');
const labels = {
  orbit: ['星轨棋', '策略', '轮流落子，率先连成一线。'],
  comet: ['彗星猎手', '竞速', '抢先点亮彗星，先拿到 5 分获胜。'],
  lights: ['星灯搭档', '合作', '和搭档一起，点亮全部九盏星灯。'],
};
const esc = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
const button = (act, label, style = 'secondary') =>
  `<button type="button" class="${style}" data-act="${act}">${label}</button>`;
let me,
  busy = false,
  timer;
function notice(message) {
  const el = $('notice');
  (dialog.open ? dialog : document.body).append(el);
  el.textContent = message;
  el.hidden = false;
  clearTimeout(timer);
  timer = setTimeout(() => (el.hidden = true), 3800);
}
function panel(title, html) {
  $('title').textContent = title;
  $('body').innerHTML = html;
  if (!dialog.open) dialog.showModal();
}
async function api(op, body = {}) {
  const headers = { 'X-CSRF-Token': me.csrf };
  if (!(body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(body);
  }
  const res = await fetch('/v1/' + op, { method: 'POST', headers, body, signal: AbortSignal.timeout(20000) });
  const data = await res.json();
  if (!res.ok) throw Error(data.error);
  return data;
}
const states = {
  pending: '待审核',
  returned: '需要修改',
  approved: '审核通过',
  revoked: '已撤权',
  creator: '已授权',
};
function studio() {
  const u = me.user;
  if (!u)
    return (
      '<div class="surface stack"><h2>从一份作品开始</h2><p>登录后申请创作者，上传自己有权发布的 HTML 或 ZIP。</p>' +
      button('login', '登录并继续', 'primary') +
      '</div>'
    );
  const apply = ['player', 'returned'].includes(u.role);
  $('projects').dataset.role = u.role;
  return (
    '<div class="surface stack"><h2>' +
    (states[u.role] || '申请创作者') +
    '</h2><p>' +
    esc(u.note || '只提交你拥有发布权的作品。每个新版本都将单独审核。') +
    '</p>' +
    (apply
      ? '<form id="apply"><label>作品及授权说明<textarea name="note" maxlength="300" required placeholder="简述作品和素材来源"></textarea></label><button class="primary">提交申请</button></form>'
      : u.role === 'creator'
        ? button('draft', '新建作品', 'primary')
        : '') +
    button('refresh', '刷新状态') +
    '</div>' +
    me.projects
      .map(
        (p) =>
          `<section class="row"><div><strong>${esc(p.title)}</strong><p>${states[p.state] || '草稿'} ${p.version ? ' · ' + esc(p.version.slice(0, 10)) : ''}</p><p>${esc(p.note)}</p></div>${u.role === 'creator' && p.state !== 'pending' ? button('upload:' + p.id, p.state === 'returned' ? '修改并重提' : '上传版本') : ''}</section>`,
      )
      .join('')
  );
}
function render() {
  const author = location.hash === '#studio';
  $('home').hidden = author;
  $('studio').hidden = !author;
  document.querySelectorAll('nav button').forEach((b) => {
    if (b.dataset.act === (author ? 'studio' : 'home')) b.setAttribute('aria-current', 'page');
    else b.removeAttribute('aria-current');
  });
  $('account').textContent = me.user?.name || '登录';
  $('games').innerHTML = me.games
    .map(({ game }) => {
      const [name, genre, desc] = labels[game];
      return `<article>${art(game)}<div class="info"><div class="meta"><h3>${name}</h3><span class="chip">${genre} · 2 人</span></div><p>${desc}</p><div class="actions">${button('play:' + game, '直接开玩　↗', 'primary')}${button('invite:' + game, '邀请好友')}</div></div></article>`;
    })
    .join('');
  $('recent').innerHTML = me.recent.length
    ? me.recent
        .map(
          (game) =>
            `<div class="row"><div class="thumb">${art(game, true)}</div><strong>${labels[game][0]}</strong>${button('play:' + game, '再玩一次')}</div>`,
        )
        .join('')
    : '<div class="row"><p>' +
      (me.track ? '从这里启动的游戏会出现在此处。' : '已暂停记录，仍可直接开玩。') +
      '</p>' +
      (!me.user ? button('login', '登录后跨设备保留 →', 'text') : '') +
      '</div>';
  $('projects').innerHTML = studio();
}
async function load() {
  const res = await fetch('/v1/me', { cache: 'no-store' });
  if (!res.ok) throw Error('无法读取账号，请刷新重试');
  me = await res.json();
  render();
}
function providerName(name) {
  return name === 'github' ? 'GitHub' : 'Google';
}
function login() {
  panel(
    '保留最近启动的作品',
    me.enabled
      ? '<p>当前是本地测试，提供方仅使用模拟身份。</p>' +
          button('auth:google', '使用 Google 继续', 'primary') +
          button('auth:github', '使用 GitHub 继续') +
          button('close', '暂不登录，继续玩', 'text')
      : '<p>账号暂时关闭，游客可以直接玩。</p>',
  );
}
function importPanel() {
  const add = me.pending.filter((g) => !me.recent.includes(g));
  panel(
    '导入本机记录？',
    '<p>当前账号为 ' +
      esc(me.user.name) +
      ' · ' +
      providerName(me.user.provider) +
      '。已有的游戏会去重。</p><strong>' +
      add.map((g) => labels[g][0]).join('、') +
      '</strong>' +
      button('import:yes', '导入 ' + add.length + ' 款', 'primary') +
      button('import:no', '跳过'),
  );
}
async function action([act, value]) {
  switch (act) {
    case 'close':
      return dialog.close();
    case 'home':
    case 'studio':
      location.hash = act === 'home' ? 'home' : 'studio';
      return;
    case 'account':
      if (!me.user) return login();
      return panel(
        me.user.name,
        '<p>已使用 ' +
          providerName(me.user.provider) +
          ' 测试身份登录。</p>' +
          button('settings', '最近启动设置') +
          button('logout', '退出当前设备'),
      );
    case 'login':
      return login();
    case 'auth': {
      sessionStorage.setItem('view', location.hash === '#studio' ? 'studio' : 'home');
      const { url } = await api('login/' + value);
      location.assign(url);
      return;
    }
    case 'settings':
      return panel(
        '管理最近启动',
        '<p>最多记录 10 款自托管作品。' +
          (me.user ? '清空会同步至此账号的其他设备。' : '游客记录只在当前浏览器可见。') +
          '</p>' +
          button(me.track ? 'pause' : 'resume', me.track ? '暂停记录' : '开启记录') +
          button('confirm', '清空记录') +
          (!me.user ? button('login', '登录后跨设备保留', 'primary') : ''),
      );
    case 'confirm':
      return panel(
        '清空最近启动？',
        '<p>清空后无法恢复，不影响作品和账号。</p>' +
          button('clear', '确认清空', 'primary') +
          button('close', '取消'),
      );
    case 'pause':
    case 'resume':
    case 'clear':
      await api('preferences', { action: act });
      break;
    case 'logout':
      await api('logout');
      break;
    case 'import':
      await api('imports', { accept: value === 'yes' });
      break;
    case 'invite':
    case 'play': {
      const { origin, ticket } = await api('launch', { game: value });

      const f = document.createElement('form');
      f.method = 'POST';
      f.action = origin + '/_shelf/entry' + (act === 'invite' ? '?invite=1' : '');
      const i = document.createElement('input');
      i.type = 'hidden';
      i.name = ticket ? 'ticket' : 'mode';
      i.value = ticket || 'guest';
      f.append(i);
      document.body.append(f);
      f.submit();
      return;
    }
    case 'draft':
      return panel(
        '新建作品',
        '<form id="draft" data-id="' +
          crypto.randomUUID() +
          '"><label>作品名称<input maxlength="60" name="title" required></label><button class="primary">保存草稿</button></form>',
      );
    case 'upload':
      return panel(
        '上传待审版本',
        '<form id="upload" data-id="' +
          value +
          '"><label>选择 HTML 或 ZIP<input name="file" type="file" accept=".zip,.html,.htm" required></label><p>单文件最多 20 MiB，解压后合计最多 50 MiB，ZIP 根目录需有 index.html。</p><label>授权依据<textarea name="rights" maxlength="1000" required></textarea></label><button class="primary">提交审核</button></form>',
      );
  }
  dialog.close();
  await load();
}
async function run(task) {
  if (busy) return;
  busy = true;
  const origin = document.activeElement;
  if (origin?.tagName === 'BUTTON') origin.disabled = true;
  try {
    await task();
  } catch (e) {
    notice(e.name === 'TimeoutError' ? '请求超时，请重试' : e.message);
  } finally {
    busy = false;
    if (origin?.tagName === 'BUTTON') origin.disabled = false;
  }
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-act]');
  if (b && me) run(() => action(b.dataset.act.split(':')));
});
document.addEventListener('submit', (e) => {
  e.preventDefault();
  const f = e.target,
    d = new FormData(f);
  run(async () => {
    if (f.id === 'apply') await api('creator-applications', { note: d.get('note') });
    if (f.id === 'draft') await api('projects', { title: d.get('title'), idem: f.dataset.id });
    if (f.id === 'upload') await api('projects/' + f.dataset.id + '/versions', d);
    dialog.close();
    await load();
    notice('已保存');
  });
});
window.addEventListener('hashchange', () => me && render());
window.addEventListener('pageshow', (e) => {
  if (e.persisted) location.reload();
});
try {
  const status = new URLSearchParams(location.search).get('status');
  if (status)
    history.replaceState(null, '', '/' + (sessionStorage.getItem('view') === 'studio' ? '#studio' : ''));
  await load();
  if (status === 'ok') notice('已登录');
  if (status === 'cancel' || status === 'retry') notice('授权未完成，游戏仍可继续。');
  if (me.pending.length) importPanel();
} catch (e) {
  notice(e.message);
}
