const messages = {
  cancel: '已取消授权，你可以重新选择。',
  retry: '授权已失效或未完成，请重新登录。',
  out: '已退出本次测试会话。',
};
export function page(user, csrf, status, nonce) {
  const button = (path, title) => `<form method="post" action="/v1/${path}">
    <input type="hidden" name="csrf" value="${csrf}"><button>${title}</button></form>`;
  const note = Object.hasOwn(messages, status) ? messages[status] : '';
  return `<!doctype html><html lang="zh-CN"><meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>账号验证 · Game Shelf</title>
    <style nonce="${nonce}">
    *{box-sizing:border-box}body{display:grid;place-items:center;min-height:100svh;margin:0;padding:20px;
      background:radial-gradient(ellipse at top,#33265c,#100f1e 72%);color:#faf8ff;font:16px/1.65 system-ui,sans-serif}
    main{width:min(100%,420px);padding:clamp(22px,5vw,38px);background:#1c192f;border:1px solid #473e66;border-radius:24px}
    header{letter-spacing:.12em;font-weight:750;color:#a1efd2;font-size:14px}h1{font-size:28px;margin:.8em 0 .3em}
    p{color:#d5cfea;margin:0 0 22px}button{display:block;cursor:pointer;font:inherit;font-weight:700;
    width:100%;border:0;background:#c5b3ff;color:#1b103a;border-radius:12px;padding:12px;margin:12px 0}
    form+form button{background:#383053;color:#fff}button:hover{filter:brightness(1.12)}
    small{display:block;color:#bbb3d4;margin-top:24px}aside{color:#ffda9d;margin-bottom:12px}
    </style><main><header>GAME SHELF　/　独立预发</header>
    ${note ? '<aside role="status">' + note + '</aside>' : ''}
    ${
      user
        ? `<h1>登录成功</h1><p>${user.provider === 'google' ? 'Google' : 'GitHub'} · 玩家 ${user.player}</p>
        ${button('logout', '退出登录')}<small>测试会话最长 1 小时。退出仅结束当前设备上的 Game Shelf 会话。</small>`
        : `<h1>验证游戏账号</h1><p>选择登录方式，验证这台设备上的登录与恢复。</p>
      ${button('login/google', '使用 Google 登录')}${button('login/github', '使用 GitHub 登录')}
      <small>仅限获邀测试者。使用提供方账号标识生成测试编号。会话最迟 1 小时后失效，不读取游戏记录或私有仓库。</small>`
    }
    </main></html>`;
}
