# Game Shelf 本地身份实验室

在独立 HTTPS 页面体验游客开局、可选登录、记录导入、投稿与房间重连。仅在回环地址运行，D1 和三个游戏由 Miniflare 模拟。授权页只提供固定的测试身份，**请勿填写真实账号、密码或上传私有材料**。本项目没有对外部署配置。

## 启动

在 Linux 或 macOS 使用 Node 24、npm、Python 3.12、OpenSSL，以及 Chromium。当前验证环境为 Linux。项目根目录执行下列命令。

```sh
(cd multiplayer && npm ci)
cd identity
npm ci
npm start
```

本地首页为 https://id.localhost:8790/ 。授权模拟器使用 login.localhost:8791，游戏使用 8787 至 8789。首次启动生成本机证书，不更改系统信任库。推荐用下面的独立浏览器脚本打开测试窗口，只信任本地生成的证书公钥。需要图形桌面、Chromium 和 Python Playwright。

```sh
cd identity
python3 open_lab.py
```

打开游戏室后选「直接开玩」，或点「邀请好友」自动建房。把邀请链接在本机另一个浏览器上下文打开。回环地址无法用于两台物理设备。登录可选 Google 或 GitHub 的模拟授权，对应的同名测试身份互相独立。任选一个身份建立记录，再通过另一浏览器登录同一身份测试导入。

## 本地审核工具

在 identity 目录另开终端。仅当前操作系统用户可访问审核套接字。浏览器不能调用它。测试作者在「我的作品」提交申请后，先列出申请，使用实际编号替换下列占位符。

```sh
npm run review -- list
npm run review -- grant PERSON_ID '已检查申请'
npm run review -- return PERSON_ID '请补充权利说明'
npm run review -- approve BUILD_ID '已核验当前包和许可'
npm run review -- reject BUILD_ID '请更换素材'
npm run review -- revoke PERSON_ID '停止测试'
npm run review -- freeze PERSON_ID '暂停账号并撤销会话'
npm run review -- unfreeze PERSON_ID '恢复为普通玩家'
npm run review -- audit
```

每次只选择一个与当前状态匹配的操作。作者点击「刷新状态」，获准后新建草稿，再提交 HTML 或 ZIP。可使用 ../hosting/fixtures/tap-stars.html。包保存在私有目录，批准只改变当前提交的审核记录，不会开放游戏地址、触发上传或改变生产站点。

## 验证与边界

先停止本地服务，避免占用测试端口。测试使用临时数据目录。浏览器需能够执行 chromium，Python 需安装 playwright。运行身份测试时不需要 Cloudflare 或真实 OAuth 凭据。

```sh
npm test
python3 tests/limits.py
npm run test:e2e
```

状态保存在 .local 下，或用 SHELF_STATE 指定专属私有目录。关闭时按 Ctrl+C。切换空目录可从干净状态启动。SHELF_DISABLE_ACCOUNT=1 npm start 停用新登录、投稿写入和会员身份交接。测试截图默认位于 .local/evidence，支持 SHELF_EVIDENCE 覆盖。不要提交用户包、证书、数据库、会话或审核套接字。

服务端依赖单进程串行协调和 D1 batch，上传先在内存中校验大小，再交 Python 做单包校验。管理员依赖本机权限。正式接入前仍需实现和核验实际 OAuth 客户端、跨实例一致性、独立运维身份及远端存储与配额策略。不要把模拟提供方挂到任何共享入口。

## 独立 OAuth 预发候选

`npm start` 继续只启动本机模拟环境。独立的 `staging/worker.mjs` 使用 Google OpenID Connect 和 GitHub OAuth App 的固定官方端点。只验证身份、恢复与注销，当前不会访问三款游戏或写入正式账号。构建与离线验证如下。

```sh
npm ci
npm run build:staging
npm test
npm run test:pilot
```

输出位于 `.local/identity-staging.mjs`。测试用 Miniflare 拦截所有第三方请求，使用本机生成的签名和临时数据库。浏览器脚本将授权选择替换为本机跳转，无需真实凭据。测试不证明真实提供方同意页或 Access 已通过。不要将 .local 目录作为静态资源上传。

[发布评审](../docs/identity-access/06-ops/release-plan.md)和[配置与回退](../docs/identity-access/06-ops/ops-runbook.md)列出待核验的独立入口、访问控制、数据库和预算。只有编译后的 Worker 模块可进入评审。不要上传本地测试入口、测试密钥、浏览器测试或任何用户包。

## 主站整合版

在项目根目录安装上文的两组依赖后运行 `cd identity && npm run site`。该模式与 `npm start` 共用本机端口，二选一。整合版首页为 https://id.localhost:8790/zh/ ，联机入口为 https://id.localhost:8790/zh/rooms/ 。使用本地测试身份即可验证授权、取消、刷新、退出和最近启动。原静态构建及 8000 端口不处理账号请求。

[整合预发说明](site/README.md)记录了独立的部署入口和验证范围。
