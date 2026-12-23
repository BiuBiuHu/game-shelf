# Game Shelf 交接 · 独立账号预发 v0.3

**交接日期 2026-12-23 · 用户已批准方案 · 云端尚未部署**

下一位 agent 的任务是让受邀测试者分别用 Google 和 GitHub 完成真实登录，验证冷启动、双设备身份一致和单端注销，最后关停测试入口。**第一步只读核对账号、权限、当期额度和域名归属。** 同一方案无需再向用户申请批准。代码、域名、权限、预算或范围变化时按 [v0.3 发布计划](06-ops/release-plan.md) 重新评审。

## 1. 可直接转发的任务

> 按 `opc-skills` 的 `release-gated` 模式接手 Game Shelf。先读本文件、[运行手册](06-ops/ops-runbook.md) 和 [发布计划](06-ops/release-plan.md)。使用能实际访问开发者控制台的本地环境，优先用 `$ego-browser`。核实已有资源，完成独立代码审查和费用检查，再按获批顺序接入两家 OAuth、部署并实测。仅操作独立账号预发 `gs-id-stg` 及其专用依赖。不改正式站、原三款游戏或账号级设置，不新增付费资源，不合并 main。遇到阻塞请说明已核实的事实、影响和最小解锁动作。不得索取明文凭据。

## 2. 当前进度与证据

| 范围 | 已确认 | 尚待完成 |
|---|---|---|
| GitHub | [BiuBiuHu/game-shelf 功能分支](https://github.com/BiuBiuHu/game-shelf/tree/feature/identity-oauth-staging) 已推送。审批记录 [3fe5a95](https://github.com/BiuBiuHu/game-shelf/commit/3fe5a958d47baa93cef4e4bc8cd7fb52fc3f4f7d) | 未合入 main。未创建 Code PR 或 Release PR。已有[自审](04-engineering/code-review.md)，独立审查待做 |
| 正式站与旧预发 | 正式站为静态目录。星轨棋、彗星猎手、星灯搭档此前独立部署，用户曾确认星轨棋双端对局 | 本轮仅保留只读快照。旧预发的用户重连实测未确认，不能拿来证明账号接入 |
| 本地平台 | `hosting/` 负责包校验，`multiplayer/` 负责房间与匹配，`identity/` 实现游客升级、记录导入、作者权限和注销。三款本地浏览器联机回归通过 | 云端本轮不开放游戏交接、作品上传、审核或历史记录同步 |
| 独立身份试验 | 已实现官方端点。11 项 Node 测试通过，含 5 项预发专项。桌面和触控模拟通过。Wrangler dry-run 与本地 D1 初始化通过 | 使用了模拟授权响应。无真实授权、云 D1 或 Access 验收，无账号 Worker 部署编号。不能报告已上线 |

详见[测试报告](05-testing/test-report.md)、[验收证据](04-engineering/evidence-manifest.md)和[排查记录](04-engineering/debug-report.md)。此前的 84 项全套结果来自较早的本地版本，不与本轮 11 项累加。

## 3. 从哪里接手

- **在本地接手**　将私有交接包解压到安装了 EgoLite 的电脑，在 Codex Desktop 使用本地任务打开解压目录。读根目录 `START.md` 和 `callbacks.md`，运行 `python3 verify.py`。快照没有 Git 历史，不能在此直接合并或推送。需要提交后续变更时用下方仓库路径。
- **从 GitHub 接手**　在新目录执行下列命令。若已有检出，先保护未提交工作，核对分支和候选差异。私有回调清单不在仓库，不要猜账号子域。
- **之前的阻塞**　上一会话运行在 Linux 云端，没有本地 `ego-browser`，Computer Use 未能读取窗口，Wrangler 未登录。GitHub 仓库写入权限不能创建用户的 OAuth App。接手后先确认能读到目标控制台、正确主体和当前角色，避免反复要求用户重选同一个标签页。[EgoLite 本地接入](https://www.egolite.ai/document/en/docs/codex)

```sh
git clone --branch feature/identity-oauth-staging https://github.com/BiuBiuHu/game-shelf.git
cd game-shelf
git status -sb
git diff --name-status b5239315126fabedf5f3d997cb0d5edac043be87 HEAD -- identity
git diff --name-status origin/main...HEAD
```

获批运行代码固定为 `b5239315126fabedf5f3d997cb0d5edac043be87`。交接时第一条 diff 无输出。若有变动，先核对，不要把新 HEAD 直接当作获批制品。仓库的 Pages 工作流会在推送 main 时运行。

**重建与核对**　在完整仓库或完整快照根目录执行。使用 Node 24、Python 3.12、OpenSSL、Chromium 和 Python Playwright。仅导出 identity 会漏掉投稿和房间测试的依赖。

```sh
(cd multiplayer && npm ci)
(cd identity && npm ci && npm run build:staging && npm test && npm run test:pilot)
python3 -c "from pathlib import Path; import hashlib; print(hashlib.sha256(Path('identity/.local/identity-staging.mjs').read_bytes()).hexdigest())"
```

预期 SHA-256 为 `9c79a06bc5cc34239e0426c5fc2e2126d3392a28d87e0957a66cd6351d18d2a0`。只发布这一份编译模块。私有包内的同一制品为 `worker/identity-staging.mjs`。禁止上传整包、`.local/`、`identity/local.mjs`、`mock.mjs` 或本地测试配置。`npm start` 只启动模拟环境。游戏回归另用 `(cd identity && npm run test:e2e)`。

## 4. 按顺序执行

1. **只读预检**　在 [Cloudflare](https://dash.cloudflare.com/) 核对账户、专属 workers.dev 子域、目标名是否被占用、操作权限和受邀测试者。记录现有正式站与三款旧预发的绑定快照。按当前账期核对 Workers 请求和 CPU、D1 行读写、容量与库数量、Access 席位。不得订阅、升级、改变全局限额或挤占正式业务额度。无法确认无新增付费时保持关闭。
2. **审查候选**　复核 [Worker](../../identity/staging/worker.mjs)、[提供方适配](../../identity/staging/providers.mjs)、[换码校验](../../identity/oauth.mjs) 和 [独立表结构](../../identity/staging/schema.sql)。独立记录结论。确认回调日志不会保存授权码、state、Cookie 或令牌。先查是否已有专属客户端，避免重建或覆盖其他应用。
3. **登记回调并保护入口**　使用下表的专属客户端。目标域若被拒，暂停并记录原因，不能借正式域。先对整个独立主机建立 Access 保护，只允许测试者，禁用额外入口及版本预览。回调也受保护，不能设置 Bypass。匿名访问首页、登录、回调、me 都应被拦截。
4. **专属数据与密钥**　确认 D1 ID 且为空库后才应用 `identity/staging/schema.sql`，禁止误用 `identity/schema.sql`。按[运行手册第 2 节](06-ops/ops-runbook.md)配置 `PILOT_DB` 和唯一的 `pilot_guard` 记录。检查 `origin`、`epoch` 与绑定一致。使用 `nodejs_compat`、兼容日期 `2026-12-14`。先以 `ENABLED=0` 上传并回读配置。
5. **限时实测**　两家客户端均配置完成、隔离与费用确认后才开启。固定 `WINDOW_START_MS` 为 UTC 毫秒数，`ENABLED=1`。全体测试者共享 **1 小时、最多 40 次登录发起**。不得移动起点绕过限额。这个限制无法封顶整个账号的费用。

| 提供方 | 类型与最小授权 | 固定回调路径 |
|---|---|---|
| [Google Auth Platform](https://console.cloud.google.com/auth/clients) | 独立测试项目，Web 客户端，测试用户，仅 `openid` | `/v1/callback/google` |
| [GitHub Developer Settings](https://github.com/settings/developers) | 独立 OAuth App，主页为预发根路径，不请求私有 scope 或离线访问 | `/v1/callback/github` |

完整地址见私有包根目录 `callbacks.md`。回调末尾不要添加斜杠。两家均须使用相同的固定 `STAGING_ORIGIN`。**不要复用曾贴进聊天的 Cloudflare 令牌**，先确认已撤销或轮换。用户本人处理登录、二次验证与授权确认。密钥仅进入专属 Worker 的加密 Secret，不得写入聊天、仓库、证据或截图。

## 5. 验收、关停和回报

- [ ] 先 Google、再 GitHub。分别验证取消后无会话、授权成功后地址清除敏感参数、`GET /v1/me` 与页面主体一致、重复回调不能再签发会话。任一提供方失败即停止扩展。
- [ ] 同一账号在设备 A 冷启动和设备 B 登录后预发编号相同。A 退出后旧会话失效，B 仍有效。两家提供方即使同名也不合并。仅记录比较结果。没有第二台设备时标明未测。
- [ ] 按[回退步骤](06-ops/release-plan.md)关闭独立入口，复验原测试者和匿名访问均不可登录。清理授权范围内的测试数据，保留脱敏计数，观察至少 10 分钟。核对用量和原站、旧预发绑定未变。费用不明、身份混用或日志泄露时立即执行同一回退。
- [ ] 将实测结果写回测试报告、执行证据和发布计划。IA-19 中的跨设备最近启动记录仍依赖后续游戏接入，不能用本轮临时编号核销整条用例。

**交回用户**　报告代码提交及制品摘要、实际部署编号和入口当前开关、两家各自的实测结果、双设备验证、关停复查、费用与原站影响。若有阻塞，明确停在哪一步、已经写入哪些资源及还缺什么。未执行的步骤保留为未执行。
