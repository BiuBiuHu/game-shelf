# 身份运行手册与入口清单

## 0. 版本历史

v0.1 · 2026-12-23 · 为未来账号环境建立核验清单，防止误用游戏预发和正式目录。
v0.2 · 2026-12-23 · 记录实际本地拓扑与关闭方式，远端参数仍待核验。

v0.3 · 2026-12-23 · 冻结独立预发候选接口，避免复用本地模拟器。

## 1. 当前决策

本地使用 id.localhost:8790 与 login.localhost:8791，D1 仅作 Miniflare 本机持久化。详见 [本地手册](../../../identity/README.md)。未接入云端 D1 或第三方回调。真实凭据只使用安全配置渠道。

## 2. 环境和配置

以下为 2026-12-23 已获批的 v0.3 预发配置顺序。当前云环境没有绑定本次 OAuth 客户端或 Cloudflare 部署密钥。已有 GitHub 仓库访问权限不能代替客户端凭据。先撤销或轮换曾在聊天中暴露的 Cloudflare API 令牌。不要把任何密钥粘贴到聊天、截图、前端或仓库。

1. 根据私有清单核实新 Worker 名称 gs-id-stg 和 workers.dev 子域。确认别名无占用、无正式路由、无预览入口，独立 Access 应用只允许指定测试者，全路径均受保护。检查平台和 Access 的回调日志、真实跨站 GET 以及 SameSite 设置，禁止给 callback 配置 Bypass。
2. 在 [Google Auth Platform](https://console.cloud.google.com/auth/clients) 选择独立测试项目，设置测试受众和测试用户，创建 Web 应用客户端。只登记清单的 Google 完整回调，无通配符。只要求 openid。域名若不被接受则停下重审。参照 [Google OIDC](https://developers.google.com/identity/openid-connect/openid-connect) 和[域名要求](https://developers.google.com/identity/protocols/oauth2/policies)。
3. 在 [GitHub Developer settings](https://github.com/settings/developers) 建立专属 OAuth App，主页填独立入口，回调仅限清单中的 GitHub 地址。不启用设备流或离线访问，不复用已有宽权限客户端。[授权码与 PKCE](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/authorizing-oauth-apps) 和[权限说明](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/scopes-for-oauth-apps)。
4. 仅通过专属 Worker 的加密 Secret 设置 GOOGLE_CLIENT_SECRET、GITHUB_CLIENT_SECRET 和 SESSION_SECRET。最后一项使用独立随机 32 字节的无填充 Base64URL 串。客户端 ID 分别使用 GOOGLE_CLIENT_ID、GITHUB_CLIENT_ID。凭据均只由服务端读取。密钥缺失时保持关闭。
5. 固定 MODE 为 identity-staging，STAGING_ORIGIN 为候选 HTTPS 源，不带尾斜杠。ACCESS_ISSUER 为团队 HTTPS 源，ACCESS_AUD 为专属应用的 64 位十六进制受众。参照 [Access JWT 校验](https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/authorization-cookie/validating-json/)。将 PILOT_DB 绑定至批准的空 D1。独立 SQL 仅在核对库 ID 后初始化。向 pilot_guard 写入唯一一条 id=1、origin 与 STAGING_ORIGIN 相同、epoch 与 EPOCH 相同的记录。EPOCH 使用本轮随机 32 字节的 Base64URL 串，每轮更换。
6. ENABLED 初始为 0。只有所有门禁通过才设为 1，并将 WINDOW_START_MS 固定为批准的 UTC 起点毫秒数。1 小时后应用拒绝访问。每轮最多 40 次登录发起，禁止移动起点绕过上限。关闭后停用该入口，核实账单。关停不等于物理删除，过期数据平时在下一次发起时清理，试验结束后由授权管理员核查并清理专用库，核对备份留存。

| 入口 | 已知状态 | 放行前验证 |
|---|---|---|
| https://gameshelf.top/ | 静态目录，原版外链 | 不改托管路由与统计 |
| 旧三款受保护预发 | 私有回执可查 | 与账号测试项目分开，不接收新会话 |
| 本地账号和测试提供方 | 本地 8790、8791 | HTTPS 回环源，库与凭据全为测试数据 |
| 独立账号 Web、API | 主机、别名和部署 ID 尚未分配 | 逐一回读环境、来源、Access、版本与 D1 |
| 两个提供方 | 拟定 /v1/callback/google 和 /v1/callback/github | 核对完整 HTTPS 回调、独立客户端及授权范围，不使用通配符 |
| 返回作品 | 仅登记的作品版本及固定路径 | 不接受任意 URL，单独核验入口和私有绑定 |

本轮不绑定游戏、作品、投稿或生产服务。

## 3. 发布门禁

[发布计划](release-plan.md)已获用户批准。授权与预算、专属应用、隔离入口及独立审查需全部核实后才能上传。当前没有部署 ID 或已启用地址。

## 4. 日常巡检

按环境核对授权完成率、失败原因、身份冲突、配额、写入量、拒绝原因、WS 升级与重连。原始请求和凭据禁入统计。

## 5. 告警和故障处理

身份错配或跨环境写入一次即停。先记录主机、提交、关联号和版本，再核对服务健康、回调登记、授权消费和数据库。停止对应入口，保留匿名直玩，禁止自动补授角色。

## 6. 回滚方案

仅回退新环境的服务与开关。撤销受影响会话，逐项复核写入口关闭、旧邀请可用和原站无变更。

## 7. 未解决问题

真实客户端注册、留存期、删除请求处理和预算告警待定。共享环境前须明确负责人。
