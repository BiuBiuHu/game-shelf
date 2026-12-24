import { art } from './art.js';

const $ = (s) => document.querySelector(s);
const production = location.origin === 'https://gameshelf.top';
// The public catalog prioritizes guest play; staging continues to expose the OAuth UI.
const playerLoginEnabled = !production;
const server = production ? 'https://play.gameshelf.top' : location.origin;
const lang = document.documentElement.lang;
const zh = lang.startsWith('zh');
const t = (cn, en) => (zh ? cn : en);
const nav = $('.header-nav');
const room = $('#gs-room-list');
const rooms = new URL('rooms/', nav.querySelector('a').href);
const names = {
  orbit: [t('星轨棋', 'Orbit'), t('轮流落子，率先连成一线。', 'Take turns to make three in a row.')],
  comet: [
    t('彗星猎手', 'Comet'),
    t('抢先点亮彗星，先拿到 5 分获胜。', 'Catch the comet. First to five wins.'),
  ],
  lights: [
    t('星灯搭档', 'Star Lights'),
    t('和搭档一起，点亮全部九盏星灯。', 'Work together to light all nine stars.'),
  ],
};
const link = document.createElement('a');
link.href = rooms.href;
link.className = 'gs-room-link';
link.textContent = t('联机游戏室', 'Multiplayer');
if (room) link.setAttribute('aria-current', 'page');
nav.lastElementChild.before(link);
const account = document.createElement('button');
account.type = 'button';
account.className = 'gs-account';
function showAccount(user) {
  // Do not insert an anonymous sign-in control on production pages. Keep existing
  // signed-in users' logout and deletion controls accessible.
  if (!playerLoginEnabled && !user) {
    account.remove();
    return;
  }
  if (!account.isConnected) $('.header-actions').append(account);
  account.classList.toggle('gs-guest', !user);
  if (user) {
    account.removeAttribute('aria-label');
    account.title = account.textContent = user.name;
    return;
  }
  account.title = t('账号 · 无需登录即可玩', 'Account · No sign-in required to play');
  account.setAttribute('aria-label', t('账号，登录可选', 'Account, sign-in optional'));
  account.innerHTML =
    '<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round">' +
    '<circle cx="12" cy="12" r="9.5"/><circle cx="12" cy="9" r="3"/><path d="M5.5 18.8a7.2 7.2 0 0 1 13 0"/></svg>';
}
showAccount(null);
account.setAttribute('aria-haspopup', 'dialog');
const modal = document.createElement('dialog');
modal.className = 'gs-modal';
modal.setAttribute('aria-labelledby', 'gs-title');
const notice = document.createElement('div');
notice.className = 'gs-notice';
notice.setAttribute('role', 'status');
document.body.append(modal, notice);
let me, busy, timer;
function say(text) {
  (modal.open ? modal : document.body).append(notice);
  notice.textContent = text;
  clearTimeout(timer);
  timer = setTimeout(() => (notice.textContent = ''), 4000);
}
function panel(title, html) {
  modal.innerHTML =
    '<button type="button" class="gs-x" data-gs="close" aria-label="' +
    t('关闭', 'Close') +
    '">×</button><h2 id="gs-title"></h2>' +
    html;
  $('#gs-title').textContent = title;
  if (!modal.open) modal.showModal();
}
const button = (action, label, primary = false) =>
  '<button type="button" data-gs="' +
  action +
  '" class="' +
  (primary ? 'gs-primary' : 'gs-outline') +
  '">' +
  label +
  '</button>';
async function request(path, body) {
  const r = await fetch(server + '/v1/' + path, {
    credentials: 'include',
    cache: 'no-store',
    signal: AbortSignal.timeout(15000),
    ...(body
      ? {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': me.csrf },
          body: JSON.stringify(body),
        }
      : {}),
  });
  if (!r.ok) throw Error(t('请求未完成，请刷新后重试。', 'Request failed. Refresh and try again.'));
  return r.json();
}
function render() {
  if (production) {
    try {
      if (me.user) localStorage.setItem('gs-member', '1');
      else localStorage.removeItem('gs-member');
    } catch {}
  }
  showAccount(me.user);
  if (!room) return;
  const games = me.games.filter((g) => Object.hasOwn(names, g.game));
  room.innerHTML =
    '<p>' +
    (me.user ? '' : t('无需登录，直接开玩。', 'No sign-in required. ')) +
    t('邀请好友或随机匹配。', 'Invite a friend or find a match.') +
    '</p>' +
    '<section class="gs-grid">' +
    games
      .map(
        ({ game }) =>
          '<article>' +
          art(game) +
          '<div><h2>' +
          names[game][0] +
          '</h2><p>' +
          names[game][1] +
          '</p><div class="gs-controls">' +
          button('play:' + game, t('直接开玩', 'Play'), true) +
          button('invite:' + game, t('邀请好友', 'Invite')) +
          '</div></div></article>',
      )
      .join('') +
    '</section>' +
    '<section class="gs-recent"><h2>' +
    t('最近启动', 'Recently played') +
    '</h2>' +
    (me.recent.length
      ? me.recent
          .filter((id) => Object.hasOwn(names, id))
          .map((id) => button('play:' + id, names[id][0]))
          .join('')
      : '<p>' + t('从这里启动的游戏会出现在此处。', 'Games you launch here will appear here.') + '</p>') +
    '</section>';
}
async function refresh() {
  const fresh = await request('me');
  if (JSON.stringify(me) !== JSON.stringify(fresh)) {
    me = fresh;
    render();
  }
}
const privacy = production
  ? '<p><a href="https://play.gameshelf.top/privacy/" target="_blank" rel="noopener">' +
    t('账号和联机隐私说明', 'Privacy policy') +
    '</a></p>'
  : '';
function profile() {
  if (!playerLoginEnabled && !me.user) return modal.close();
  if (me.user) {
    const provider = me.user.provider === 'google' ? 'Google' : 'GitHub';
    panel(
      me.user.name,
      '<p>' +
        provider +
        t(' 已登录', ' · Signed in') +
        '</p><a class="gs-primary" href="' +
        rooms.pathname +
        '">' +
        link.textContent +
        '</a>' +
        button('logout', t('退出登录', 'Sign out')) +
        privacy +
        (production ? button('delete', t('删除账号', 'Delete account')) : ''),
    );
  } else {
    const providers = me.providers || [];
    panel(
      t('我的账号', 'My account'),
      '<p>' +
        (!providers.length
          ? t('当前环境尚未配置登录。游客可继续联机。', 'Sign-in is unavailable. Guest play is open.')
          : t(
              '无需登录就能玩。登录后，可在其他设备查看最近玩过的联机游戏。',
              'Play without signing in. Sign in to see your recent multiplayer games on other devices.',
            )) +
        '</p>' +
        (me.local
          ? '<p>' + t('本地模拟授权，请使用测试身份。', 'Local simulation. Use a test identity.') + '</p>'
          : '') +
        providers
          .map((id) =>
            button(
              'login:' + id,
              t('使用 ', 'Continue with ') + (id === 'google' ? 'Google' : 'GitHub') + t(' 登录', ''),
            ),
          )
          .join('') +
        button('close', t('继续以游客身份玩', 'Continue as guest'), true) +
        privacy,
    );
  }
}
async function act(action) {
  if (busy) return;
  busy = true;
  try {
    const [op, id] = action.split(':');
    if (op === 'close') return modal.close();
    if (op === 'profile') {
      await refresh();
      return profile();
    }
    if (op === 'login') {
      if (!playerLoginEnabled) return;
      const { url } = await request('login/' + id, {});
      sessionStorage.setItem('gs-return', location.pathname + location.search + location.hash);
      location.assign(url);
      return;
    }
    if (op === 'delete' && production && me.user) {
      return panel(
        t('删除 Game Shelf 账号？', 'Delete Game Shelf account?'),
        '<p>' +
          t(
            '将永久删除当前账号及最近游戏记录，并退出所有设备。此操作无法撤销。',
            'Your account and recent games will be permanently deleted. All devices will be signed out. This cannot be undone.',
          ) +
          '</p>' +
          button('close', t('取消', 'Cancel'), true) +
          button('confirm-delete', t('确认删除', 'Confirm deletion')),
      );
    }
    if (op === 'confirm-delete' && production && me.user) {
      await request('delete', { confirm: true });
      modal.close();
      await refresh();
      say(t('账号已删除', 'Account deleted'));
      return;
    }
    if (op === 'logout' || op === 'import') {
      await request(op === 'logout' ? 'logout' : 'imports', { accept: id === 'yes' });
      modal.close();
      await refresh();
      if (op === 'logout') say(t('已退出登录', 'Signed out'));
      return;
    }
    if (op === 'play' || op === 'invite') {
      const { origin, ticket, path } = await request('launch', { game: id });
      if (path === '/play/' + id + '/')
        return location.assign(server + path + (op === 'invite' ? '?invite=1' : ''));
      if (!me.local || !me.games.some((g) => g.game === id && g.origin === origin))
        throw Error('Invalid game');
      const form = document.createElement('form');
      form.action = origin + '/_shelf/entry' + (op === 'invite' ? '?invite=1' : '');
      form.method = 'POST';
      const input = document.createElement('input');
      input.type = 'hidden';
      input.name = ticket ? 'ticket' : 'mode';
      input.value = ticket || 'guest';
      form.append(input);
      document.body.append(form);
      form.submit();
    }
  } catch (e) {
    say(e.message);
  } finally {
    busy = false;
  }
}
account.onclick = () => act('profile');
for (const region of [modal, room])
  region?.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-gs]');
    if (b) act(b.dataset.gs);
  });
async function init() {
  let status = new URLSearchParams(location.search).get('status');
  if (location.pathname === '/rooms/' && ['ok', 'retry', 'cancel'].includes(status)) {
    const saved = sessionStorage.getItem('gs-return');
    sessionStorage.removeItem('gs-return');
    const target = new URL(saved || '/', location.origin);
    if (
      target.origin === location.origin &&
      target.pathname !== '/rooms/' &&
      !target.pathname.startsWith('/v1/')
    ) {
      sessionStorage.setItem('gs-status', status);
      return location.replace(target.href);
    }
    history.replaceState(null, '', '/rooms/');
  } else {
    status = sessionStorage.getItem('gs-status');
    sessionStorage.removeItem('gs-status');
  }
  if (!status && !needsSession()) return;
  await refresh();
  if (status)
    say(
      status === 'ok' && me.user
        ? t('已登录', 'Signed in')
        : t('授权未完成，可继续以游客身份玩。', 'Sign-in cancelled. You can still play.'),
    );
  if (me.pending?.length)
    panel(
      t('导入本机记录？', 'Import local games?'),
      '<p>' +
        me.pending
          .filter((id) => Object.hasOwn(names, id))
          .map((id) => names[id][0])
          .join(' · ') +
        '</p>' +
        button('import:yes', t('导入', 'Import'), true) +
        button('import:no', t('跳过', 'Skip')),
    );
}
window.addEventListener('pageshow', (e) => {
  if (e.persisted) location.reload();
});
function needsSession() {
  if (!production || room || me?.user || modal.open) return true;
  try {
    return localStorage.getItem('gs-member') === '1';
  } catch {
    return true;
  }
}
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && !busy && needsSession()) refresh().catch(() => {});
});
init().catch(() => {
  if (room) room.textContent = t('游戏室暂不可用，请稍后刷新。', 'Multiplayer is temporarily unavailable.');
});
