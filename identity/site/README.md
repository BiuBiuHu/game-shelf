# 主站整合预发

## 构建与隔离

本目录仅用于整合预发。原独立身份实验 `staging/worker.mjs` 和旧联机 Worker 均保留。GitHub Pages 继续执行静态构建。整合版在 15 种语言的页面加载账号组件，组件提供中英文。原站游戏仍跳转到作者网站。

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
- 私有文件 `.local/preview-secrets.json` 仅包含 PREVIEW_KEY、SESSION_SECRET、PREVIEW_UNTIL。仅在本地以 0600 权限保存，预发通过 Wrangler 的 --secrets-file 读取。不要打印、提交或转发该文件。变更时核对 Worker 名称，使用 --strict，关闭源映射上传。
- 账号与房间采用各自独立的 SQLite Durable Object，账号库由服务初始化。每个游戏分配自己的玩家标识和房间集合。每小时清理过期记录和超过一小时未活动的预发测试用户。生产资料不迁入此库。
- 默认 OAUTH_ENABLED 为 0。预发没有模拟提供方。若启用真实提供方，应以加密配置写入指定环境的 GOOGLE_CLIENT_ID、GOOGLE_CLIENT_SECRET、GITHUB_CLIENT_ID、GITHUB_CLIENT_SECRET。回调分别为固定预发源下的 /v1/callback/google 和 /v1/callback/github 。每个 UTC 小时最多 40 次发起。不要复用其他项目的客户端。
- 测试覆盖访问限制、模拟签名及换码、回调取消与重放、登录后启动游戏、注销和 WebSocket 建房。真实供应商同意页、跨设备、真实授权后的联机和生产路由需要单独验证。预发令牌、测试数据、访问码与预发 Worker 配置不可直接用于正式站。

## 首次验收

2026-12-23 UTC 的预发版本为 adea9241-898f-4a2d-8b29-52c2f501d1f1。浏览器验证了访问码错误与成功、目录导航、游戏室、游客邀请和随机匹配、计分同步、合作通关及最近启动。测试使用 EgoLite 同一浏览器的两个标签页。真实 OAuth 未启用。生产部署未执行。
