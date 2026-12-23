# 验收证据索引

## 0. 版本历史

v0.1 · 2026-12-23 · 建立首轮可追踪需求和验收证据清单。

v0.2 · 2026-12-23 · 归档本地回归结果与证据，版本 b66ecf4。

v0.3 · 2026-12-23 · 增加 b523931 构建与复验证据。

v0.3 执行补记 · 2026-12-23 · 用户已批准独立预发，候选和发布范围不变。

## 1. 证据摘要

### 预发执行前核对

- 本地起点 f14f950，运行代码 b523931。git ls-remote 和 git fetch origin main 确认远端 main 已更新至 5c069ea。按路径复核未改变本次部署模块或发布工作流。
- 对 git archive 导出的同一候选执行 npm ci 与 npm run build:staging。首次仅导出 identity，联机和投稿测试缺少依赖。补齐同一提交的 hosting、multiplayer 与图标后，npm test 11/11，npm run test:pilot 在两种尺寸均通过。测试入口和模拟响应仅限本机。
- Wrangler 4.177.0 执行 deploy --dry-run --no-bundle，关闭 workers.dev、预览、可观测和入口开关，D1 使用本地占位绑定。23.92 KiB gzip，输出与已审批模块逐字节相同。Wrangler d1 execute --local 实测 schema.sql，pilot_guard、pilot_sessions、pilot_quota 均已创建，初始保护记录 0 条。
- Wrangler whoami 未登录。无 Cloudflare 运行凭据、Google 或 GitHub OAuth 客户端绑定。云浏览器无法连接。未执行外部账号注册、Access 配置、云 D1、部署或真实 OAuth 验收。独立 CR 和当期额度证据待核实。未改变原站、旧预发或账号级预算。

### 本地测试基线

本次评审包 evidence/ 下 suite.log 为 11 项测试和构建摘要，browser4.log 为两种屏幕，lab.log 为三款游戏回归。shots/ 中 Google 和 GitHub 各含 start、cancel、restored 和 logout 四张实际功能页。REQ-IA-02、03、06、07 对应 tests/staging.test.mjs 和 tests/pilot-browser.py，REQ-IA-01、04、05 对应 tests/browser.py。IA-19 的真实验证缺失。

代码 b523931，构建模块 SHA-256 为 `9c79a06bc5cc34239e0426c5fc2e2126d3392a28d87e0957a66cd6351d18d2a0`。本机 Node 24.22.3、Miniflare 5.20261217.1、Chromium 156.0.8078.79。复查模块包含真实提供方 URL 和 pilot_guard，排除原站、旧预发、模拟入口、作品、游戏和审核工具。旧版证据记录在上一份本地包。

### v0.2 本地基线

已完成本地实现、复验及[逐项判定](../05-testing/test-report.md)。分发包内 evidence/ 保存测试摘要与截图，测试生成数据不入库。

## 2. 命令证据

2026-12-23 仓库根目录，git ls-remote --symref origin HEAD 确认 main，git rev-parse HEAD origin/main 确认同步。git show 1091ab8:hosting/hostctl.py 和预发 Worker 复核独立域、限额和连接策略。npm view 核对候选版本。

复现命令见[策略](../05-testing/test-strategy.md)。自动化套件通过 84 项，浏览器流程单列。

| 证据 | 脚本或套件 | 结果 | 归档日志 |
|---|---|---|---|
| 目录 | build.py、tests/*.test.cjs、test_indexnow.py | 115 款、15 种语言、2340 条 URL，55 + 4 通过，IndexNow 使用模拟响应 | catalog.log |
| 托管、边界 | hosting/tests、identity/tests/limits.py | 9 + 2 通过 | intake.log |
| 房间 | multiplayer/tests，启用 SHELF_TEST_EXPIRY | 8 通过，含真实等待计时器 | final-rooms.log |
| 授权、网关、创作、存储、房间 | identity/tests 下 auth、hub、creator、store、lobby 测试 | 6 通过 | units.log |
| 浏览器 | identity/tests/browser.py 调用 multiplayer/tests/play.py | 通过，含重启、注销和三款游戏 | e2e6.log |

## 3. 页面和客户端证据

evidence/shots/ 共 18 张。game-room 与 mobile 为首页，history-import 为历史导入，creator-approved 为审核结果，member-restored 为会员恢复，cross-game 为跨作品隔离。orbit、comet 和 lights 分别记录开局、断线、桌面和触控。冷启动、取消与撤销时间见浏览器日志及断言。

## 4. API 和数据证据

| P0 需求 | 目标 | 用例 |
|---|---|---|
| REQ-IA-01 | 游客直接游玩，邀请与匹配不强制登录 | IA-01、IA-02 |
| REQ-IA-02 | Google、GitHub 可选登录与游客数据继承 | IA-03、IA-04、IA-05、IA-06 |
| REQ-IA-03 | 会话可恢复、可注销，凭据与环境隔离 | IA-07、IA-08、IA-09 |
| REQ-IA-04 | 创作者审核、作品归属和逐版本发布权限 | IA-10、IA-11、IA-12 |
| REQ-IA-05 | 联机身份限定到作品，席位可恢复且不可冒领 | IA-13、IA-14、IA-15 |
| REQ-IA-06 | 配额、防滥用与隐私清理 | IA-16、IA-17、IA-18 |
| REQ-IA-07 | 真授权、兼容性及独立回退 | IA-19、IA-20 |

每个用例的 evidence 字段指定保留内容。使用匿名关联号衔接授权消费、会话变化、所有权与席位，禁止保存密钥、原始 Cookie 或授权头。

## 4.1 运行时和环境证据

仅记录环境标签、版本、入口比对结论、浏览器版本和时间窗。真实域名与部署编号写入私有回执。

## 5. 失败和复验

[排查记录](debug-report.md)保留首轮失败原因及修复。跨标签使用显式浏览器上下文后，重新执行完整浏览器流程通过。

## 6. 未执行验证

真实授权、跨设备与云回退未验。旧版预发的星轨棋实测不包含新账号链路。
