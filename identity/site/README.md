# 主站账号和联机游戏室

## 构建与隔离

本目录提供本地、预发和正式版。原独立身份实验 `staging/worker.mjs` 和旧联机 Worker 均保留。GitHub Pages 继续执行静态构建。整合版在 15 种语言的页面加载账号组件，组件提供中英文。原站游戏仍跳转到作者网站。

在 identity 目录执行以下命令。预发构建从主站重新生成 `.local/stage-site`。每次都清理该生成目录。

```sh
npm test
python3 site/build.py --origin https://gs-site-stg.491887095.workers.dev
wrangler deploy --config site/wrangler.json --dry-run
```

配置仅绑定 `.local/stage-site` 内的静态文件。请勿上传整个 `.local`。本地 mock、私钥、操作员接口和作品上传均未放入该目录。预发与本地不同，三个内置游戏由预发主站同源提供，通过 /_shelf/v1/ 加游戏代号连接各自的房间。只允许仓库内随版本审查的三款游戏使用这条路径。第三方投稿不能进入同源目录。

## 预发控制

- 入口为 `gs-site-stg`，只接受配置中的固定源，关闭额外版本预览。使用应用层临时访问码，未启用 Cloudflare Access。访问码和会话密钥各为独立的 32 字节随机值，使用无填充 base64url 编码。
- 所有资源、API 和 WebSocket 均需先通过访问码验证。入口为 /_preview 。服务器通过 HttpOnly、Secure、SameSite=Lax Cookie 限制浏览器访问。PREVIEW_UNTIL 为绝对 UTC 毫秒时间戳。当前设置为一小时，过期拒绝新请求。立即关闭可将 PREVIEW_UNTIL 设为 0。现有连接可能持续至单局时限。
- 私有文件 `.local/preview-secrets.json` 包含 PREVIEW_KEY、SESSION_SECRET、PREVIEW_UNTIL 及已启用的 OAuth 应用凭据。仅在本地以 0600 权限保存，预发通过 Wrangler 的 --secrets-file 读取。不要打印、提交或转发该文件。变更时核对 Worker 名称，使用 --strict，关闭源映射上传。
- 账号与房间采用各自独立的 SQLite Durable Object，账号库由服务初始化。每个游戏分配自己的玩家标识和房间集合。每小时清理过期记录和超过一小时未活动的预发测试用户。生产资料不迁入此库。
- 默认 OAUTH_ENABLED 为 0。预发没有模拟提供方。若启用真实提供方，应以加密配置写入指定环境的 GOOGLE_CLIENT_ID、GOOGLE_CLIENT_SECRET、GITHUB_CLIENT_ID、GITHUB_CLIENT_SECRET。回调分别为固定预发源下的 /v1/callback/google 和 /v1/callback/github 。每个 UTC 小时最多 40 次发起。不要复用其他项目的客户端。
- 测试覆盖访问限制、模拟签名及换码、回调取消与重放、登录后启动游戏、注销和 WebSocket 建房。真实供应商同意页、跨设备、真实授权后的联机和生产路由需要单独验证。预发令牌、测试数据、访问码与预发 Worker 配置不可直接用于正式站。

## 首次验收

2026-12-23 UTC 的预发版本为 adea9241-898f-4a2d-8b29-52c2f501d1f1。浏览器验证了访问码错误与成功、目录导航、游戏室、游客邀请和随机匹配、计分同步、合作通关及最近启动。测试使用 EgoLite 同一浏览器的两个标签页。真实 OAuth 未启用。生产部署未执行。

## 正式环境

主站保留 GitHub Pages 和原有统计。主干构建完成后执行 `python3 identity/site/build.py --pages`，仅将静态 UI 加入 _site。设置仓库变量 GAMESHELF_ROOMS 为 off 并重新运行 Pages 工作流可隐藏入口。首次匿名访问普通目录不会调用账号 API。2026-12-24 用户确认正式站不展示游客的玩家登录入口；保持游戏室、邀请与匹配可用，已有登录会话仍能管理/退出/删除账号。前端独立门禁 `playerLoginEnabled` 默认仅本地和预发开启，正式站不提供新登录操作；不要通过 GAMESHELF_ROOMS 关闭游客联机。本次只改变静态前端，不修改服务器 OAuth 配置、既有账号或预发。游戏室和已有账号管理使用带凭据的跨域请求，来源限定为 https://gameshelf.top 。

独立 Worker gs-site-play 绑定 play.gameshelf.top，游戏文件来自 identity/.local/production-games，禁止上传整个 .local。使用独立 Google 和 GitHub 正式应用，回调为 https://play.gameshelf.top/v1/callback/google 和 https://play.gameshelf.top/v1/callback/github 。.local/production-secrets.json 权限 0600，仅包含独立的 SESSION_SECRET 和四个正式 OAuth 配置项。不可混入预发设置。不要把凭据放在 Pages 或仓库内。

先从仓库根目录执行正式构建，再进入 identity 目录执行下列命令。发布前需先验收预发。若要暂停服务，省略两个 --var 参数重新部署，保留健康检查与隐私说明。暂停之前先关闭主站入口。

```sh
npm test
wrangler deploy --config site/wrangler.production.json --var READY:1 --var OAUTH_ENABLED:1 --secrets-file .local/production-secrets.json --no-upload-source-maps --strict
```

每个 UTC 小时共允许发起 400 次登录。浏览器会话 Cookie 有效期一小时。账号库仅使用派生标识、生成的玩家名和最近游戏时间，不保存供应商令牌。连续 90 天不活跃的账号由定期任务清理。用户可以在账号弹窗确认删除自己的当前账号。房间和账号数据与预发相互隔离。
